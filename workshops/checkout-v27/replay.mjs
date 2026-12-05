import { readFileSync } from "node:fs";
import { replay } from "../../tools-src/rollout/engine.mjs";
import { exerciseData } from "./case.mjs";

const sample = JSON.parse(readFileSync(new URL("../../tools-src/rollout/fixtures/hidden-cohort.json", import.meta.url), "utf8"));
const data = exerciseData(sample, replay);
if (process.argv.length === 2) {
  const fmt = ({errors, requests}) => errors + "/" + requests + " (" + (100 * errors / requests).toFixed(2) + "%)";
  console.log("checkout-v27 | synthetic workshop | no deployment changes");
  console.log("All candidate traffic:", fmt(data.groupTotals));
  console.log("Android candidate:", fmt(data.android.candidate), "| Android control:", fmt(data.android.control));
  for (const [scenario, reports] of Object.entries(data.decisions)) {
    console.log("\n" + (scenario === "bound" ? "Android signal matches candidate revision" : "Same Android counts, previous revision"));
    for (const r of reports) {
      console.log(r.exposure + "%: " + r.decision);
      for (const f of r.findings) console.log("  " + f.subject + ": " + f.message + " | " + f.owner);
    }
  }
} else if (process.argv.length === 3 && process.argv[2] === "--json") {
  console.log(JSON.stringify(data, null, 2));
} else {
  console.error("Usage: node workshops/checkout-v27/replay.mjs [--json]");
  process.exitCode = 2;
}
