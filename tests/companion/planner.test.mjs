import test from "node:test";
import assert from "node:assert/strict";
import { buildPlan, checkoutExample, renderMarkdown } from "../../src/app/companion/plan/planner.mjs";

test("checkout example expands for financial risk and coordinated recovery", () => {
  const plan = buildPlan(checkoutExample);
  assert.equal(plan.depth, "Expanded validation");
  assert.match(plan.recovery, /several steps or teams/);
  assert.equal(plan.owner, "Checkout release lead");
  assert.equal(plan.audience, "Customers using checkout on Web and Android");
  assert.match(plan.checks.map(x => x.evidence).join("\n"), /duplicate order or charge/);
  assert.match(plan.pause, /affected group/);
});

test("small isolated reversible change gets focused checks", () => {
  const plan = buildPlan({ ...checkoutExample, type: "own", reach: "internal", impact: "minor", recovery: "simple", owner: "" });
  assert.equal(plan.depth, "Focused validation");
  assert.match(plan.owner, /assign a person/);
  assert.equal(plan.checks.length, 3);
});

test("high impact or unproven rollback independently raises validation depth", () => {
  const base = { ...checkoutExample, reach: "internal", impact: "minor", recovery: "simple" };
  assert.equal(buildPlan(base).depth, "Focused validation");
  for (const dimensions of [{ impact: "severe" }, { recovery: "hard" }]) {
    const plan = buildPlan({ ...base, ...dimensions });
    assert.equal(plan.depth, "Expanded validation");
    assert.match(plan.checks[3].evidence, /independent reviewer/);
  }
});

test("unknowns never get a focused plan and remain visible in export", () => {
  const plan = buildPlan({ ...checkoutExample, reach: "unknown", impact: "unknown", recovery: "unknown" });
  assert.equal(plan.depth, "Targeted validation");
  assert.equal(plan.gaps.length, 3);
  assert.match(plan.why, /provisional/);
  assert.match(plan.pause, /Do not widen/);
  assert.match(renderMarkdown(plan), /Open evidence gaps/);
});

test("AI and database changes receive different checks and recommended resources", () => {
  const ai = buildPlan({ ...checkoutExample, type: "ai" });
  const db = buildPlan({ ...checkoutExample, type: "database" });
  assert.match(ai.tool.href, /eval-pack-builder/);
  assert.match(ai.checks.map(x => x.evidence).join("\n"), /valid variations/);
  assert.match(db.checks.map(x => x.evidence).join("\n"), /replication lag/);
  assert.match(db.pause, /reconciliation/);
  assert.notDeepEqual(ai.checks, db.checks);
});

test("incomplete or unsupported inputs are rejected", () => {
  assert.throws(() => buildPlan({ ...checkoutExample, change: " " }), /Describe/);
  assert.throws(() => buildPlan({ ...checkoutExample, reach: "" }), /Answer every/);
  assert.throws(() => buildPlan({ ...checkoutExample, impact: "constructor" }), /Answer every/);
  assert.throws(() => buildPlan({ ...checkoutExample, type: "constructor" }), /type of change/);
});

test("export is structured and escapes markup in input instead of treating it as HTML", () => {
  const markdown = renderMarkdown(buildPlan({ ...checkoutExample, change: "<script>*draft*</script>\n next" }));
  assert.match(markdown, /^# Hyper-Agile Validation Plan/);
  assert.match(markdown, /&lt;script&gt;\\\*draft\\\*&lt;\/script&gt; next/);
  assert.match(markdown, /## Checks and evidence/);
  assert.match(markdown, /## Exposure and pause criteria/);
  assert.doesNotMatch(markdown, /<script>/);
  assert.match(markdown, /does not authorize a release/);
});
