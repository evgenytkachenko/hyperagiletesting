import test from "node:test";
import assert from "node:assert/strict";
import {checks,runCheck,runSuite} from "./challenge.mjs";

test("the smoke passes while all deliberate faults survive",()=>{
  const run = runSuite(["smoke"]);
  assert.equal(run.control[0].passes,true);
  assert.equal(run.caught,0);
  assert.equal(run.outcomes.length,3);
});
test("healthy control passes and each targeted check detects the intended fault only",()=>{
  const all = runSuite(checks.map(c=>c.id));
  assert.ok(all.control.every(c=>c.passes));
  assert.equal(all.caught,3);
  assert.deepEqual(all.outcomes.map(m=>m.results.filter(x=>!x.passes).map(x=>x.id)),[["last-unit"],["lost-response"],["revision"]]);
  assert.match(all.outcomes[0].results.find(x=>x.id==="last-unit").observed,/2 saved; stock -1/);
  assert.match(all.outcomes[1].results.find(x=>x.id==="lost-response").observed,/2 saved; stock 0/);
  assert.match(all.outcomes[2].results.find(x=>x.id==="revision").trace.join(" "),/another revision/);
});
test("reject invalid input and reset state between executions",()=>{
  for (const x of [[],["smoke","smoke"],["unknown"],null]) assert.throws(()=>runSuite(x));
  assert.throws(()=>runCheck("smoke","unknown"));
  assert.deepEqual(runSuite(["lost-response"]),runSuite(["lost-response"]));
});
