import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {reconcile} from '../../public/missions/reconcile/reconcile.mjs';
import {minutes,validPlan,runChecks,review,makeFixture} from '../../src/app/missions/same-count-wrong-data/mission-engine.mjs';
const folder='public/missions/reconcile/';
const csv=name=>readFileSync(folder+name+'.csv','utf8');
const format=rows=>'pickup_id,store,eligible\n'+rows.map(r=>[r.id,r.store,r.eligible].join(',')).join('\n')+'\n';
test('downloadable fixtures reproduce the mission rather than a separate example',()=>{
 const fixture=makeFixture();
 assert.equal(format(fixture.source),csv('source'));
 assert.equal(format(fixture.target),csv('candidate'));
 const diff=reconcile(csv('source'),csv('candidate'));
 assert.equal(diff.sourceRows,100);assert.equal(diff.targetRows,100);
 assert.ok(diff.groups.every(row=>row.source===row.target));
 assert.deepEqual(diff.missing,[{id:'P071',store:'RIVERSIDE'}]);
 assert.deepEqual(diff.duplicates,[{id:'P044',count:2,stores:['RIVERSIDE']}]);
 assert.deepEqual(diff,runChecks(['keys']).keys);
});
test('the budget and decision rule distinguish counts, known gaps and scoped pilot evidence',()=>{
 assert.equal(minutes(['keys','isolation']),14);
 assert.equal(validPlan(['keys','keys']),false);
 assert.equal(validPlan(['counts','shape','isolation']),false);
 assert.equal(validPlan(['nothing']),false);
 assert.equal(runChecks([]),null);
 const count=runChecks(['counts','shape']);
 assert.equal(review(count,'all').supported,false);
 assert.equal(review(count,'pilot').supported,false);
 assert.equal(review(count,'hold').supported,true);
 assert.equal(review(runChecks(['keys']),'pilot').supported,false);
 assert.equal(review(runChecks(['keys','isolation']),'pilot').supported,true);
 assert.equal(review(runChecks(['keys','isolation']),'all').supported,false);
});
test('checker reports changes and unexpected ids, and rejects ambiguous source keys',()=>{
 const before='pickup_id,store,eligible\nP1,NORTH,yes\nP2,NORTH,no\n';
 const after='pickup_id,store,eligible\nP1,NORTH,no\nP2,RIVERSIDE,no\nP3,NORTH,yes\n';
 const r=reconcile(before,after);
 assert.deepEqual(r.changed.map(q=>[q.id,q.differences[0].field]),[['P1','eligible'],['P2','store']]);
 assert.equal(r.unexpected[0].id,'P3');assert.equal(r.clean,false);
 assert.throws(()=>reconcile(before+'P1,NORTH,no\n',after),/not unique/);
 assert.throws(()=>reconcile(before,'pickup_id,store,eligible\n'),/no records/);
});
test('bundled CLI returns different codes for faults, clean control and unavailable input',()=>{
 for(const [name,expected] of [['candidate',1],['clean-control',0],['unavailable',2]]){
   const result=spawnSync(process.execPath,[folder+'check.mjs',folder+'source.csv',folder+name+'.csv'],{encoding:'utf8'});
   assert.equal(result.status,expected,result.stderr);
   if(expected===2)assert.match(result.stderr,/Not evaluated/);
   else assert.equal(JSON.parse(result.stdout).clean,expected===0);
 }
});
