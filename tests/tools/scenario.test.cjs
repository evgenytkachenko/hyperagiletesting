const test=require('node:test'),a=require('node:assert/strict'),s=require('../../tools-src/scenario/engine.js');
const all=s.checks.map(([id])=>id),row=(r,id)=>r.rows.find(x=>x.id===id);
test('authored deadline accepts the exact boundary and rejects a minute late',()=>{
 const r=s.execute(s.sample(),all);
 a.equal(row(r,'alternate').slot.end,'15:00');
 a.equal(row(r,'alternate').status,'CONTROL PASSED');
 a.equal(row(r,'late').slot.end,'15:01');
 a.equal(row(r,'late').status,'CAUGHT');
 a.equal(r.caught,6);a.equal(r.applicable,6);
});
test('a duration-only grader misses the deadline and allows a false empty result',()=>{
 const r=s.execute(s.sample(),['duration']);
 a.equal(row(r,'late').status,'ESCAPED');a.equal(row(r,'empty').status,'ESCAPED');
 a.equal(row(r,'duration').status,'CAUGHT');a.equal(r.verdict,'SUITE HAS GAPS');
 a.equal(s.execute(s.sample(),[]).verdict,'NOT SCORED');
});
test('accepts touching intervals and merges overlapping blocks in the reference scheduler',()=>{
 const x={...s.sample(),duration:30,earliest:'10:00',deadline:'12:00',busy:[['10:00','10:30'],['10:15','11:00'],['11:30','12:00']]};
 const r=s.execute(x,all);
 a.deepEqual(row(r,'reference').slot,{day:1,start:'11:00',end:'11:30'});
 a.equal(row(r,'reference').status,'CONTROL PASSED');
 a.equal(row(r,'alternate').status,'NOT APPLICABLE');
 a.equal(row(r,'busy').status,'CAUGHT');
});
test('excludes a mutation that has no applicable fixture and bounds input',()=>{
 const r=s.execute({...s.sample(),earliest:'00:00',deadline:'23:59',busy:[]},all);
 for(const id of ['early','late','busy'])a.equal(row(r,id).status,'NOT APPLICABLE');
 a.equal(r.applicable,3);
 a.throws(()=>s.execute({...s.sample(),duration:0},all),/Duration/);
 a.throws(()=>s.execute({...s.sample(),busy:[['09:00','16:00']]},all),/No valid slot/);
 a.throws(()=>s.execute({...s.sample(),busy:[['11:30','11:00']]},all),/must end/);
 a.throws(()=>s.execute(s.sample(),['__proto__']),/supported/);
});
test('export and import reproduce grades, never accepting a stored score',()=>{
 const r=s.execute(s.sample(),['duration']), x=JSON.parse(s.exportReplay(r));
 x.observed.verdict='CONTROLS AND MUTATIONS PASS';
 a.deepEqual(s.readReplay(JSON.stringify(x)),r);
 a.throws(()=>s.readReplay(' '.repeat(s.MAX_BYTES+1)),/32 KiB/);
 a.throws(()=>s.readReplay(JSON.stringify({...x,schemaVersion:'two'})),/not a supported/);
});
test('paired fixtures expose the deadline check hidden by an overlap',()=>{
 const [clear,masked]=s.compareDeadlineFixtures(false);
 a.deepEqual(clear.selectedChecks,masked.selectedChecks);
 a.equal(clear.selectedChecks.includes('deadline'),false);
 a.deepEqual(masked.scenario.busy,[...clear.scenario.busy,['15:00','15:30']]);
 a.deepEqual(row(clear,'late').slot,row(masked,'late').slot);
 a.equal(row(clear,'late').status,'ESCAPED');
 a.deepEqual(row(masked,'late').checks.filter(x=>x.verdict==='FAIL').map(x=>x.id),['overlap']);
 a.deepEqual([clear.caught,masked.caught],[5,6]);
});
test('paired fixture repair catches 15:01 without rejecting the 15:00 control',()=>{
 for(const [i,result] of s.compareDeadlineFixtures(true).entries()){
  a.deepEqual(row(result,'alternate').slot,{day:1,start:'14:15',end:'15:00'});
  a.equal(row(result,'alternate').status,'CONTROL PASSED');
  a.equal(row(result,'late').status,'CAUGHT');
  a.deepEqual(row(result,'late').checks.filter(x=>x.verdict==='FAIL').map(x=>x.id),i===0?['deadline']:['deadline','overlap']);
 }
});
