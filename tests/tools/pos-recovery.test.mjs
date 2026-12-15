import test from "node:test";
import assert from "node:assert/strict";
import {checkpoints,simulate} from "../../src/app/tools/pos-recovery/model.mjs";
for (const [i,checkpoint] of checkpoints.entries()) {
 test("reconcile exactly once after "+checkpoint,()=>{
  const r=simulate({checkpoint,policy:"resume"});
  assert.equal(r.pass,true);
  assert.deepEqual(Object.values(r.effects),[1,1,1,1]);
  assert.deepEqual(r.journalAtCrash,checkpoints.slice(0,i));
  assert.equal(r.interrupted[checkpoint],1);
  assert.ok(r.trace.some(t=>t.phase==="recovery"&&t.stage===checkpoint&&t.outcome.includes("reconciled")));
 });
 test("blind replay duplicates completed effects after "+checkpoint,()=>{
  const r=simulate({checkpoint,policy:"restart"});
  assert.equal(r.pass,false);
  assert.deepEqual(Object.values(r.effects),checkpoints.map((_,j)=>j<=i?2:1));
  assert.equal(r.checks.filter(c=>!c.pass).length,i+1);
 });
}
test("reject unknown scenario",()=>assert.throws(()=>simulate({checkpoint:"network",policy:"resume"})));
