import test from "node:test";
import assert from "node:assert/strict";
import {decisionRecord, recommend, rollout} from "./scenario.mjs";

test("stored branches are genuinely different policy decisions", () => {
  assert.deepEqual(["late","duplicate","clear"].map(v=>rollout(v).decision),["HOLD","ROLLBACK","WIDEN"]);
  assert.throws(()=>rollout("unknown"));
});
test("coverage, freshness, correct revision and nonnegative counts are mandatory", () => {
  let clean = {revision:"pickup-v17",age:10,compared:200,duplicates:0};
  assert.equal(recommend(clean),"WIDEN");
  for(const mutation of [{compared:199},{age:11},{revision:"pickup-v16"},{duplicates:-1},{age:-1},{compared:0,duplicates:1},{compared:0}]) {
    assert.equal(recommend({...clean,...mutation}),"HOLD");
  }
  assert.equal(recommend({...clean,compared:3,duplicates:1}),"ROLLBACK");
  assert.equal(recommend({...clean,age:11,duplicates:1}),"HOLD");
});
test("exports team decision separately from policy, rejects incomplete selections", () => {
  const input={checks:["last-unit","ack-lost"],ci:"target",variant:"late",call:"WIDEN",learning:"signal",owner:"Release lead\n<script>",assumption:"Is the feed timely?"};
  const out=decisionRecord(input);
  assert.match(out,/Team decision: WIDEN; example policy recommendation: HOLD/);
  assert.doesNotMatch(out,/<script>/);
  assert.match(out,/Is the feed timely\?/);
  for (const bad of [{checks:[]},{checks:["ack-lost","ack-lost"]},{call:"unknown"},{learning:""}]) assert.throws(()=>decisionRecord({...input,...bad}));
});
