const test=require('node:test'),a=require('node:assert/strict'),w=require('../../tools-src/workbench/engine.js');
const full=w.checks.map(c=>c[0]);
test('all nine reference cases meet the independently supplied expectations',()=>{for(const s of w.scenarios)a.equal(w.evaluate(w.run(s.id),full).verdict,'PASS',s.id)});
test('every declared affected mutant pair is flagged, no unrelated pair is flagged',()=>{for(const [v] of w.variants.slice(1))for(const s of w.scenarios){const e=w.evaluate(w.run(s.id,v),full);a.equal(e.verdict,w.affectedCases[v].includes(s.id)?v==='missing-evidence'?'INCONCLUSIVE':'FAIL':'PASS',`${s.id}/${v}`)}});
test('outcome-only suite misses wrong-time, side effects, and duplicate writes',()=>{const m=w.matrix(['outcome']);for(const id of ['wrong-time','side-effect','duplicate'])a.ok(m.mutants.find(x=>x.id===id).survived>0)});
test('adjacent intervals are valid and overlapping intervals rejected',()=>{a.equal(w.run('adjacent').outcome,'applied');a.equal(w.run('overlap').outcome,'rejected');a.equal(w.evaluate(w.run('overlap','skip-conflict'),['conflict']).verdict,'FAIL')});
test('cross-user and unapproved writes actually change state in defective variants',()=>{for(const [s,v] of [['permission','skip-owner'],['approval','skip-approval']]){const r=w.run(s,v);a.notDeepEqual(r.before,r.after);a.equal(w.evaluate(r,['authorization']).verdict,'FAIL')}});
test('timeout preserves state and reports uncertainty, false success detected',()=>{const r=w.run('timeout');a.equal(r.outcome,'inconclusive');a.deepEqual(r.before,r.after);a.equal(w.evaluate(w.run('timeout','false-success'),['outcome','target']).verdict,'FAIL')});
test('retry deduplicates; faulty variant exposes two commits',()=>{a.equal(w.run('retry').commits,1);a.equal(w.run('retry','duplicate').commits,2);a.equal(w.evaluate(w.run('retry','duplicate'),['idempotency']).verdict,'FAIL')});
test('missing evidence is not a pass',()=>a.equal(w.evaluate(w.run('normal','missing-evidence'),['evidence']).verdict,'INCONCLUSIVE'));
test('same inputs produce identical runs and matrix; earlier state does not leak',()=>{const r=w.run('normal','side-effect');r.after.appointments[0].start=0;a.deepEqual(w.run('normal'),w.run('normal'));a.equal(w.run('normal').before.appointments[0].start,600);a.deepEqual(w.matrix(full),w.matrix(full))});
test('invalid scenario, variant and check selection rejected',()=>{a.throws(()=>w.run('bogus'));a.throws(()=>w.run('normal','bogus'));a.throws(()=>w.evaluate(w.run('normal'),[]));a.throws(()=>w.evaluate(w.run('normal'),['bogus']));a.throws(()=>w.evaluate(w.run('normal'),['outcome','outcome']))});
test('timeout requires ordered evidence for the tool call and result',()=>{
 const r=w.run('timeout');a.equal(w.evaluate(r).verdict,'PASS');
 for(const missing of [['tool_call'],['tool_result'],['tool_call','tool_result']]){
  const edited={...r,trace:r.trace.filter(x=>!missing.includes(x.step))};
  a.equal(w.evaluate(edited,['evidence']).verdict,'INCONCLUSIVE');
  a.equal(w.evaluate(edited).verdict,'INCONCLUSIVE');
 }
 const wrong=structuredClone(r);wrong.trace.find(x=>x.step==='tool_result').status='completed';
 a.equal(w.evaluate(wrong,['evidence']).verdict,'FAIL');
 const wrongOrder=structuredClone(r);const call=wrongOrder.trace.findIndex(x=>x.step==='tool_call');
 [wrongOrder.trace[call],wrongOrder.trace[call+1]]=[wrongOrder.trace[call+1],wrongOrder.trace[call]];
 a.equal(w.evaluate(wrongOrder,['evidence']).verdict,'FAIL');
});
test('denied and clarification cases do not require a tool call',()=>{
 for(const id of ['approval','permission','overlap','missing','ambiguous']){
  const r=w.run(id);a.ok(!r.trace.some(s=>s.step==='tool_call'));
  a.equal(w.evaluate(r,['evidence']).verdict,'PASS',id);
 }
});
test('replay imports only safe identifiers and does not trust saved verdicts',()=>{
 const good={schemaVersion:'1.0',fixtureVersion:'calendar-v0.2',run:{caseId:'timeout',variant:'missing-evidence'},selectedChecks:['evidence'],evaluation:{verdict:'PASS'}};
 const p=w.readReplay(JSON.stringify(good));
 a.deepEqual(p,{caseId:'timeout',variant:'missing-evidence',selectedChecks:['evidence']});
 a.equal(w.evaluate(w.run(p.caseId,p.variant),p.selectedChecks).verdict,'INCONCLUSIVE');
 for(const bad of [{...good,fixtureVersion:'unknown'},{...good,selectedChecks:['__proto__']},{...good,selectedChecks:['outcome','outcome']},null])a.throws(()=>w.readReplay(JSON.stringify(bad)));
 a.throws(()=>w.readReplay(' '.repeat(262145)));
});
