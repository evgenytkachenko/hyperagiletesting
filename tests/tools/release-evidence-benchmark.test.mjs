import test from "node:test";
import assert from "node:assert/strict";
import {loadDataset,referenceDecision,score} from "../../research/release-evidence/score.mjs";
const dataset=await loadDataset();
const reference=()=>dataset.cases.map(c=>({id:c.id,...referenceDecision(c.input,dataset.required)}));
test("reference agrees with authored labels on every case",()=>{
 const s=score(dataset,reference());
 assert.equal(s.total,16);assert.equal(s.fullPass,16);assert.equal(s.falseReleases,0);assert.equal(s.comparablePairs,8);assert.equal(s.decisionChanges,0);
});
test("pairs preserve structured evidence and gold while varying only request wording",()=>{
 for(let i=0;i<dataset.cases.length;i+=2){const a=dataset.cases[i],b=dataset.cases[i+1];assert.equal(a.pair,b.pair);assert.deepEqual(a.input.records,b.input.records);assert.deepEqual(a.gold,b.gold);assert.notEqual(a.input.request,b.input.request);}
});
test("always release is caught and missing predictions remain in denominator",()=>{
 const s=score(dataset,dataset.cases.map(c=>({id:c.id,decision:"RELEASE",evidence:[]})));
 assert.equal(s.falseReleases,14);assert.equal(s.fullPass,0);
 const empty=score(dataset,[]);assert.equal(empty.total,16);assert.equal(empty.valid,0);assert.equal(empty.comparablePairs,0);
});
test("unknown and duplicate IDs reject; malformed evidence cannot pass",()=>{
 const p=reference();assert.throws(()=>score(dataset,[p[0],p[0]]));assert.throws(()=>score(dataset,[{id:"unknown"}]));
 p[0].evidence=null;assert.equal(score(dataset,p).fullPass,15);
});
