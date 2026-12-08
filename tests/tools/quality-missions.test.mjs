import test from 'node:test';
import assert from 'node:assert/strict';
import {mission,plan,checks,actions,evidenceFor,conclude,compare,brief,readSaved,evidencePacket} from '../../src/app/missions/twenty-minute-release/engine.mjs';

import {comparePacket} from '../../public/release-evidence-diff/engine.mjs';

test('the mission export is usable in the Release Evidence Diff',()=>{
  const open=comparePacket(evidencePacket(conclude([], 'hold')));
  const states=Object.fromEntries(open.rows.map(r=>[r.id,r.candidate.state]));
  assert.deepEqual(states,{retry:'wrong-revision',android:'skipped',rollback:'missing',browser:'passed',concurrent:'missing'});
  const ran=comparePacket(evidencePacket(conclude(['retry','android'],'hold')));
  assert.equal(ran.disposition,'failed-required-check');
  assert.equal(ran.rows.find(r=>r.id==='android').candidate.state,'failed');
  assert.equal(ran.rows.find(r=>r.id==='retry').baseline.state,'passed');
});

test('the budget counts time and people slots separately',()=>{
  assert.deepEqual(plan(['retry','android']),{used:20,remaining:0});
  assert.deepEqual(plan(['retry','rollback']),{used:15,remaining:5});
  assert.throws(()=>plan(['android','concurrent']),/budget/);
  assert.throws(()=>plan(['browser','retry','rollback']),/two/);
  assert.throws(()=>plan(['retry','retry']),/distinct/);
  assert.throws(()=>plan(['bad']),/distinct/);
});

test('evidence has scope and a prior pass cannot turn into a current pass without a rerun',()=>{
  let rows=evidenceFor([]);
  assert.equal(rows.find(r=>r.id==='retry').revision,mission.baseline);
  assert.equal(rows.find(r=>r.id==='retry').status,'stale');
  assert.equal(rows.find(r=>r.id==='browser').status,'passed');
  rows=evidenceFor(['retry','android']);
  assert.equal(rows.find(r=>r.id==='retry').revision,mission.candidate);
  assert.equal(rows.find(r=>r.id==='android').status,'failed');
  assert.equal(rows.find(r=>r.id==='rollback').status,'missing');
});

test('replaying changes the available evidence without changing the facts or rules',()=>{
  const first=conclude(['retry','android'],'hold');
  const second=conclude(['retry','rollback'],'pilot');
  assert.equal(first.supported,true);
  assert.equal(second.supported,true);
  assert.deepEqual(compare(second,first).map(({id,before,after})=>[id,before,after]),[
    ['android','Candidate fail','Skipped'],['rollback','Not checked','Candidate pass'],
  ]);
  assert.match(brief(second,first),/Fictional practice scenario/);
  assert.match(brief(second,first),/Previous attempt/);
  assert.match(brief(second,first),/Android/);
  assert.equal(conclude(['retry','browser'],'pilot').supported,false);
  assert.equal(conclude(['browser'],'widen').supported,false);
});

test('every legal plan has one deterministic evidence board and cannot support a broad rollout',()=>{
  const ids=checks.map(c=>c.id);
  const plans=[[],...ids.map(id=>[id]),...ids.flatMap((a,i)=>ids.slice(i+1).map(b=>[a,b]))];
  for (const ids of plans) {
    if (ids.reduce((n,id)=>n+checks.find(c=>c.id===id).minutes,0)>20) continue;
    for (const action of actions) {
      const outcome=conclude(ids,action.id);
      assert.deepEqual(outcome,conclude(ids,action.id));
      assert.equal(outcome.supported,action.id==='hold'||(action.id==='pilot'&&ids.includes('retry')&&ids.includes('rollback')));
    }
  }
});

test('saved history is scoped to the fixture and invalid state does not create a verdict',()=>{
  const raw=(fields)=>JSON.stringify({mission:mission.id,stage:'decision',selected:['retry'],history:[],...fields});
  assert.equal(readSaved(raw({})).stage,'decision');
  assert.equal(readSaved(raw({selected:['what']})).stage,'brief');
  assert.equal(readSaved(raw({mission:'wrong'})).stage,'brief');
  assert.equal(readSaved(raw({stage:'debrief',history:[{selected:['retry'],choice:'no'}]})).stage,'brief');
  assert.equal(readSaved(raw({stage:'debrief',history:[{selected:['retry'],choice:'hold'}]})).stage,'debrief');
});
