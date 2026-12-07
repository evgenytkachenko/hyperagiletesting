import assert from "node:assert/strict";
import test from "node:test";
import {incidents, inspectionBudget} from "../../workshops/incident-room/cases.mjs";
import {decisionMarkdown, inspect, openIncident, reviewDecision} from "../../workshops/incident-room/engine.mjs";

test("both cases state their promise and have discoverable, distinct evidence", () => {
  assert.equal(new Set(incidents.map(i => i.id)).size, 2);
  for (const i of incidents) {
    assert.ok(i.invariant && i.limitation && i.followup);
    assert.equal(new Set(i.probes.map(p => p.id)).size, i.probes.length);
    assert.deepEqual(i.actions.map(a => a.id), ["contain", "hold", "continue"]);
    assert.equal(i.required.length, 2);
    assert.ok(i.probes.length > inspectionBudget && inspectionBudget >= i.required.length);
    for (const id of i.required) assert.ok(i.probes.some(p => p.id === id && p.observation && p.meaning));
  }
});
test("duplicate or over-budget actions don't mutate the inspection ledger", () => {
  for (const i of incidents) {
    const [first, second, third, fourth] = i.probes.map(p => p.id);
    const ledger = Object.freeze([first, second]);
    assert.equal(inspect(i.id, ledger, first), ledger);
    const full = inspect(i.id, ledger, third);
    assert.deepEqual(full, [first, second, third]);
    assert.equal(inspect(i.id, full, fourth), full);
    assert.deepEqual(ledger, [first, second]);
  }
});
test("reject unknown input and forged histories", () => {
  const {id, required: [a,b]} = incidents[0];
  assert.throws(() => openIncident("typo"), /Unknown incident/);
  assert.throws(() => inspect(id, [], "typo"), /Unknown evidence source/);
  for (const history of [null, [a,a], ["other-case"], [a,b,"traffic","status"]]) {
    assert.throws(() => reviewDecision(id, history, "contain"), /Invalid inspection history/);
  }
  assert.throws(() => reviewDecision(id, [], "hold"), /Inspect at least one/);
  assert.throws(() => reviewDecision(id, [a], "wrong"), /Unknown response/);
});
for (const i of incidents) {
  test(i.id + ": decisive sources, incomplete evidence and risky calls stay distinct", () => {
    const [a,b] = i.required;
    const complete = reviewDecision(i.id, [b,a], "contain");
    assert.equal(complete.assessment, "Containment supported");
    assert.equal(complete.complete, true);
    assert.deepEqual(complete.selected, [b,a]);
    const incomplete = reviewDecision(i.id, [a], "contain");
    assert.equal(incomplete.assessment, "Cautious action, evidence incomplete");
    assert.deepEqual(incomplete.missing,[b]);
    assert.equal(reviewDecision(i.id, [a,b], "hold").assessment, "Exposure is still open");
    assert.equal(reviewDecision(i.id, [a,b], "continue").assessment, "Expansion not supported");
  });
  test(i.id + ": downloaded brief tells opened evidence from debrief findings", () => {
    const [opened, unopened] = i.required.map(id => i.probes.find(p => p.id === id));
    const md = decisionMarkdown(reviewDecision(i.id, [opened.id], "contain"));
    assert.ok(md.includes(opened.observation));
    assert.ok(!md.includes(unopened.observation));
    assert.ok(md.includes("Not inspected: " + unopened.label));
    assert.ok(md.includes(i.limitation));
    assert.match(md, /Practice scenario.*no production data/);
  });
}
