import assert from 'node:assert/strict';
import test from 'node:test';
import {costExercise, summarize} from '../../src/app/tools/eval-evidence-handoff/cost-engine.mjs';

test('the paired task bank produces the cost reversal and only B meets the gate', () => {
  const [a, b, c] = costExercise();
  for (const row of [a, b, c]) {
    assert.deepEqual(row.taskResults.map(({id,slice})=>[id,slice]), a.taskResults.map(({id,slice})=>[id,slice]));
    assert.equal(row.tasks, 100);
    assert.equal(row.boundaryTasks, 10);
  }
  assert.deepEqual([a,b,c].map(r=>[r.calls,r.verified,r.boundaryVerified,r.retries]), [[120,60,7,20],[100,90,9,0],[100,95,8,0]]);
  assert.deepEqual([a,b,c].map(r=>[r.centsPerCall.toFixed(2),r.centsPerVerified.toFixed(2),r.gate]), [
    ['6.67','13.33','misses'], ['10.00','11.11','meets'], ['7.00','7.37','misses'],
  ]);
});
test('retries count as calls, not extra verified successes, and spend includes failures', () => {
  const row = summarize([{id:'T1',slice:'boundary',calls:2,verified:true},{id:'T2',slice:'standard',calls:1,verified:false}], 90_000, 1);
  assert.deepEqual([row.tasks,row.calls,row.verified,row.retries,row.centsPerCall,row.centsPerVerified], [2,3,1,1,3,9]);
});
test('no successes or missing spend yield unavailable ratios, not a free success', () => {
  const t = {id:'T1',slice:'boundary',calls:1,verified:false};
  assert.equal(summarize([t],10_000,1).centsPerVerified, null);
  const missing = summarize([{...t,verified:true}],null,1);
  assert.equal(missing.centsPerVerified, null);
  assert.equal(missing.centsPerCall, null);
  assert.equal(summarize([],0,1).gate,'not-evaluated');
  assert.throws(() => summarize([t,t],0,1), /unique/);
  assert.throws(() => summarize([t],-1,1), /spend/);
});
