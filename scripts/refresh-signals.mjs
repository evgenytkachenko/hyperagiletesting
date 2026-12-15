import {readFile, writeFile, rename} from "node:fs/promises";
import {makeRss, refresh} from "../src/signals/engine.mjs";
const sourcesPath = new URL("../src/signals/sources.json",import.meta.url);
const snapshotPath = new URL("../src/signals/snapshot.json",import.meta.url);
const rssPath = new URL("../public/signals.xml",import.meta.url);
const sources = JSON.parse(await readFile(sourcesPath,"utf8"));

if (process.argv.includes("--check")) {
  const snapshot = JSON.parse(await readFile(snapshotPath,"utf8"));
  if ((await readFile(rssPath,"utf8"))!==makeRss(snapshot,sources)) throw new Error("Quality Signals RSS does not match the snapshot");
} else {
  // Do not change either artifact if one source fails. A failed scheduled
  // build leaves the last published snapshot online.
  const snapshot = await refresh(sources, {token:process.env.GITHUB_TOKEN});
  const output = [[snapshotPath, JSON.stringify(snapshot,null,2)+"\n"],[rssPath, makeRss(snapshot,sources)]];
  for (const [path,data] of output) await writeFile(new URL(path.href+".tmp"), data);
  for (const [path] of output) await rename(new URL(path.href+".tmp"), path);
  console.log(`Quality Signals: ${snapshot.entries.length} releases from ${sources.length} sources · ${snapshot.checkedAt}`);
}
