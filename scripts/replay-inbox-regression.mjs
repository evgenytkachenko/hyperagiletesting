import { mkdir, writeFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { replayInbox, releaseBrief, workbenchRun, variants } from "../workshops/incident-room/inbox-regression.mjs";

const [mode, ...args] = process.argv.slice(2);
try {
  if (!variants.some(variant => variant.id === mode) || ![0,2].includes(args.length) || (args.length && (args[0] !== "--out" || !args[1]?.trim()))) {
    throw new Error("Usage: node scripts/replay-inbox-regression.mjs <incident|corrected|unverified> [--out NEW_DIRECTORY]");
  }
  const result = replayInbox(mode);
  if (!args.length) {
    process.stdout.write(releaseBrief(result));
  } else {
    const folder = resolve(args[1]);
    await mkdir(folder); // Refuse to overwrite an existing artifact directory.
    for (const [name, value] of [
      ["inbox-baseline.json", JSON.stringify(workbenchRun(result,"baseline"),null,2)+"\n"],
      [`inbox-${mode}.json`, JSON.stringify(workbenchRun(result,"candidate"),null,2)+"\n"],
      [`inbox-${mode}-review.md`, releaseBrief(result)],
    ]) await writeFile(join(folder,name),value,{encoding:"utf8",flag:"wx"});
    process.stdout.write(`Wrote three artifacts to ${basename(folder)}. Practice decision: ${result.policy}.\n`);
  }
} catch (error) {
  process.stderr.write(error.message + "\n");
  process.exitCode = 1;
}
