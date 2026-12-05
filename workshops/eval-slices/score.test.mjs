import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {score} from "./score.mjs";
const fixture = JSON.parse(readFileSync(new URL("./cases.json", import.meta.url), "utf8"));

test("equal aggregate masks eight paired repairs and eight regressions", () => {
  const {baseline, candidate, paired} = score(fixture);
  assert.deepEqual(baseline.total, {correct: 90, total: 100});
  assert.deepEqual(candidate.total, baseline.total);
  assert.deepEqual(baseline.ambiguity, {correct: 0, total: 10});
  assert.deepEqual(candidate.ambiguity, {correct: 8, total: 10});
  assert.deepEqual(paired, {gains: 8, losses: 8, unchanged: 84});
  assert.equal(baseline.precision, null);
  assert.equal(candidate.precision, .5);
  assert.equal(candidate.recall, .8);
  assert.equal(candidate.f1, 16/26);
  assert.equal(candidate.gate, "HOLD");
  assert.equal(baseline.gate, "HOLD");
});
test("the critical gate cannot pass without evidence, but passes when all required cases do", () => {
  assert.equal(score(fixture.filter(c => c.slice === "standard")).candidate.gate, "NOT EVALUATED");
  assert.equal(score(fixture.filter(c => c.id !== "A10").map(c => c.slice === "ambiguity" ? {...c,candidate:"clarify"} : c)).candidate.gate, "NOT EVALUATED");
  assert.equal(score(fixture.map(c => c.slice === "ambiguity" ? {...c,candidate:"clarify"} : c)).candidate.gate, "PASS");
});
test("declines unknown, missing and duplicate labels/cases", () => {
  for (const bad of [[], [null], [fixture[0], fixture[0]], [{...fixture[0], baseline: null}], [{...fixture[0], slice:"other"}]]) {
    assert.throws(() => score(bad), TypeError);
  }
});
