const checks = [
  {id:"last-unit", label:"Two shoppers try to reserve the final unit", role:"Inventory engineer", note:"Check stored reservations, not just both API responses. At most one may be active."},
  {id:"ack-lost", label:"The first reservation succeeds, but its response is lost", role:"API engineer", note:"Retry with the same request ID and verify the original reservation is returned without decrementing stock twice."},
  {id:"cleanup", label:"An expired reservation releases stock", role:"Inventory engineer", note:"Useful coverage for the expiry flow, but it does not exercise the changed retry path."},
  {id:"browser", label:"A shopper opens the pickup page and sees an item", role:"Product engineer", note:"Useful smoke coverage, but it never attempts a reservation."},
  {id:"p95", label:"Normal-traffic latency stays under its limit", role:"Performance engineer", note:"Useful, but a fast response alone does not prove inventory or retries are correct."},
];

export const packet = {
  title:"The last item on the shelf",
  cast:[
    {name:"Product lead", task:"Name what a customer should be able to count on."},
    {name:"Engineering lead", task:"Choose checks and defend what they establish."},
    {name:"Release lead", task:"Own the rollout decision and name the next check."},
  ],
  checks,
  ci:[
    {id:"ci-214", evidence:"pickup-v17 · inventory contract check · two concurrent requests for one unit", result:"PASS"},
    {id:"ci-215", evidence:"pickup-v17 · lost acknowledgment and same-key retry · fault injector unavailable", result:"NOT RUN"},
    {id:"ci-216", evidence:"pickup-v17 · smoke flow and normal-traffic p95", result:"PASS"},
  ],
  policy:{revision:"pickup-v17", minPairs:200, maxAgeMinutes:10},
  variants:[
    {id:"late", name:"Late mobile feed", sample:{revision:"pickup-v17", age:17, compared:240, duplicates:0}, next:"Get a fresh mobile window for pickup-v17 and keep exposure at 5% until it arrives."},
    {id:"duplicate", name:"Duplicate reservation", sample:{revision:"pickup-v17", age:2, compared:240, duplicates:1}, next:"Recommend rollback and verify the offending reservation records after restoring the prior build. The measured breach does not explain its cause."},
    {id:"clear", name:"Healthy checkpoint", sample:{revision:"pickup-v17", age:2, compared:240, duplicates:0}, next:"Widen only to the next approved stage. Recheck the same invariant before widening again."},
  ],
  ciActions:[
    {id:"approve", label:"Approve because the normal flow passed"},
    {id:"reject", label:"Report that the retry test proved a defect"},
    {id:"target", label:"Hold and run the missing lost-response check"},
  ],
  learning:[
    {id:"signal", label:"Turn this checkpoint’s finding into a named regression check and owner"},
    {id:"rerun", label:"Repeat the same dashboard review on the next release"},
    {id:"blanket", label:"Demand more tests from all teams without defining a check"},
  ],
};

export function recommend(sample, policy = packet.policy) {
  if (!sample || sample.revision !== policy.revision || !Number.isInteger(sample.age) ||
      sample.age < 0 || sample.age > policy.maxAgeMinutes || !Number.isInteger(sample.compared) ||
      sample.compared < 0 || !Number.isInteger(sample.duplicates) || sample.duplicates < 0 ||
      sample.duplicates > sample.compared) return "HOLD";
  // One verified violation is a stop signal even in a small sample. In contrast,
  // absence of violations does not justify widening until there is enough signal.
  if (sample.duplicates > 0) return "ROLLBACK";
  return sample.compared < policy.minPairs ? "HOLD" : "WIDEN";
}

export function rollout(variant) {
  const scenario = packet.variants.find(v => v.id === variant);
  if (!scenario) throw new TypeError("Unknown rehearsal variation");
  return { ...scenario, decision: recommend(scenario.sample) };
}

const sanitize = (v, size) => String(v ?? "").replace(/[\r\n\x00-\x1f<>]/g, " ").trim().slice(0, size);
export function decisionRecord({checks, ci, variant, call, learning, owner, assumption}) {
  const {name, decision, next, sample} = rollout(variant);
  if (!Array.isArray(checks) || checks.length !== 2 || new Set(checks).size !== 2 ||
      !checks.every(id => packet.checks.some(c => c.id === id)) ||
      !packet.ciActions.some(c => c.id === ci) || !["WIDEN","HOLD","ROLLBACK"].includes(call) ||
      !packet.learning.some(c => c.id === learning)) throw new TypeError("Complete all four decisions first");
  return [
    "# Team rehearsal decision\n", "Fictional exercise only. No live deployment.\n",
    "## Change", "pickup-v17 • Preserve the single-reservation rule when a response is lost.\n",
    "## Chosen verification",
    ...checks.map(id => "- " + packet.checks.find(c => c.id === id).label),
    "\n## CI call", packet.ciActions.find(c => c.id === ci).label,
    "ci-215 did not run at the initial decision point; it did not prove a defect.",
    "\n## Canary call", name + " • 5% exposure",
    "Mobile evidence: " + sample.revision + ", age " + sample.age + " min; " + sample.duplicates + "/" + sample.compared + " duplicate observations.",
    "Team decision: " + call + "; example policy recommendation: " + decision,
    "Policy follow-up: " + next,
    "\n## Learning", packet.learning.find(c => c.id === learning).label,
    "Owner: " + (sanitize(owner,100) || "Not assigned"),
    "Assumption to verify: " + (sanitize(assumption,240) || "Not recorded"),
    "",
  ].join("\n");
}
