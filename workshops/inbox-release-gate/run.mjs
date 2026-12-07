import {constants, open} from "node:fs/promises";
import {createHash} from "node:crypto";
import {checkRoutes} from "./gate.mjs";

const limit = 128 * 1024;
async function read(path) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > limit) throw Error("Inputs must be ordinary files of at most 128 KiB.");
    const bytes = Buffer.alloc(limit + 1);
    let offset = 0;
    while (offset < bytes.length) {
      const {bytesRead} = await handle.read(bytes, offset, bytes.length - offset, null);
      if (!bytesRead) break;
      offset += bytesRead;
    }
    if (offset > limit) throw Error("Input grew beyond the size limit.");
    const input = bytes.subarray(0, offset);
    return {
      data: JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(input)),
      sha256: createHash("sha256").update(input).digest("hex"),
    };
  } finally {
    await handle.close();
  }
}

try {
  const args = process.argv.slice(2);
  if (args.length !== 2) throw Error("Usage: node run.mjs POLICY.json OBSERVATIONS.json");
  const [policy, evidence] = await Promise.all(args.map(read));
  const report = checkRoutes(policy.data, evidence.data);
  process.stdout.write(JSON.stringify({...report, inputs:{policySha256:policy.sha256, evidenceSha256:evidence.sha256}}, null, 2) + "\n");
  process.exitCode = {READY_FOR_REVIEW:0, BLOCK:1, HOLD:3}[report.decision];
} catch (error) {
  process.stderr.write("Could not run the route gate: " + String(error.message).replace(/[\r\n\u0000-\u001f]+/g," ").slice(0,300) + "\n");
  process.exitCode = 2;
}
