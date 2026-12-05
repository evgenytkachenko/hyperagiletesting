import { openSync, readSync, closeSync } from "node:fs";
import { gate } from "./gate.mjs";
import { candidate, now, policy, options } from "./demo.mjs";

function readJSON(path) {
  const fd = openSync(path, "r");
  try {
    const buf = Buffer.alloc(256_001);
    let n = 0, read;
    while (n < buf.length && (read=readSync(fd,buf,n,buf.length-n,null)) > 0) n += read;
    if (n > 256_000) throw new Error("Input exceeds 256 KB");
    return JSON.parse(buf.subarray(0,n).toString("utf8"));
  } finally { closeSync(fd); }
}
const args = process.argv.slice(2);
try {
  let result;
  if (args[0] === "--demo" && args.length === 2) {
    const example = options.find(o=>o.id===args[1]);
    if (!example) throw new Error("Unknown demo");
    result = gate(policy,candidate,example.rows,now);
  } else if (args.length === 6) {
    const [policyFile,evidenceFile,revision,run,environment,clock] = args;
    result = gate(readJSON(policyFile),{revision,run,environment},readJSON(evidenceFile),clock);
  } else throw new Error("Usage: node run.mjs --demo wrong-build|skipped|failure|complete OR node run.mjs POLICY.json EVIDENCE.json REVISION RUN ENVIRONMENT UTC_TIME");
  console.log(JSON.stringify(result,null,2));
  process.exitCode = {PASS:0,HOLD:2,FAIL:3}[result.state];
} catch (error) {
  console.error(error.message);
  process.exitCode = 4;
}
