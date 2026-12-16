import { copyFile, mkdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// Pages serves the exported route.html at /route. A directory index also
// makes /route/ usable without changing Next's canonical URLs or reading
// the fragment on the server. Identical HTML preserves lesson deep links.
const skills = JSON.parse(await readFile(new URL("../src/app/skills/catalog.json", import.meta.url), "utf8"));
export const labRouteAliases = [ "academy", "newsletter", "skills", ...skills.map(s => `skills/${s.slug}`), "research", "projects", "tools/pos-recovery", "tools/retry-evidence", "tools/automation-economics", "practice", "casebook", "tools", "labs", "labs/trust-calendar", "labs/vanishing-delivery", "labs/retail/inventory", "labs/retail/renewal", "labs/retail/terminal", "labs/retail/split-tender-return", "courses", "signals", "companion", "companion/plan", "companion/checkout", "companion/challenge", "companion/field-guide", "companion/showcase", "companion/eval-slices", "companion/rehearsal", "companion/ci-evidence-gate", "companion/break-green-build", "tools/release-workspace", "tools/qe-simulator", "tools/maturity-assessment", "tools/threshold-lab", "tools/test-design-lab", "tools/automation-strategy", "tools/eval-evidence-handoff", "tools/calendar-datasets", "tools/eval-monitoring", "tools/eval-project", "tools/eval-workshop", "tools/incident-room", "tools/judge-drift", "tools/green-test-trap", "tools/release-evidence-diff", "missions", "missions/refund-review", "missions/twenty-minute-release", "missions/same-count-wrong-data" ];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const out = fileURLToPath(new URL("../out/", import.meta.url));
  for (const route of labRouteAliases) {
    const dest = join(out, route);
    await mkdir(dest, { recursive: true });
    await copyFile(join(out, route + ".html"), join(dest, "index.html"));
  }
}
