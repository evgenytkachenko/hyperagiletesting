import {test} from "node:test";
import assert from "node:assert/strict";
import {cases,checks,quote,quickSuite,evaluateSuite,checkBudget} from "../../src/app/tools/test-design-lab/engine.mjs";

test("reference matches all independently authored expectations and accepts integer cents only",()=>{
  for(const c of cases) assert.deepEqual(quote(c.input),c.expected,c.id);
  assert.throws(()=>quote({...cases[0].input,subtotal:5000.1}),TypeError);
  assert.throws(()=>quote({...cases[0].input,zone:"unknown"}),TypeError);
});
test("below and above do not detect strict comparison; exact boundary does",()=>{
  const first=evaluateSuite(quickSuite);
  const select=first.results.find(x=>x.id==="strict-threshold");
  assert.equal(select.status,"passed");
  assert.equal(select.counterexample.caseId,"standard-at");
  const changed=evaluateSuite([...quickSuite,{caseId:"remote-at",field:"base"}]);
  assert.deepEqual(changed.results.find(x=>x.id==="strict-threshold").failures,[{caseId:"remote-at",field:"base",expected:0,actual:600}]);
});
test("total alone cannot catch wrong component allocation; either component detects it",()=>{
  const sel=(field)=>evaluateSuite([{caseId:"remote-at",field}]).results.find(x=>x.id==="wrong-breakdown");
  assert.equal(sel("total").status,"passed");
  assert.equal(sel("base").status,"failed");
  assert.equal(sel("surcharge").status,"failed");
});
test("a first-class suite can find all variants inside the eight-check budget",()=>{
  const suite=[
    {caseId:"pickup-remote",field:"total"},
    {caseId:"standard-below",field:"total"},
    {caseId:"remote-at",field:"total"},
    {caseId:"remote-at",field:"surcharge"},
    {caseId:"express-high",field:"total"},
  ];
  const result=evaluateSuite(suite);
  assert.equal(result.detected,6);
  assert.equal(result.results[0].status,"passed");
  assert.ok(result.coverage.every(r=>r.caseIds.length>0));
  assert.deepEqual(evaluateSuite(suite.toReversed()),result);
  assert.ok(suite.length<=checkBudget);
});
test("bounded evaluation rejects empty, over-budget, duplicate, and unknown checks",()=>{
  assert.throws(()=>evaluateSuite([]),TypeError);
  assert.throws(()=>evaluateSuite(cases.slice(0,9).map(c=>({caseId:c.id,field:checks[0].id}))),TypeError);
  assert.throws(()=>evaluateSuite([quickSuite[0],quickSuite[0]]),TypeError);
  assert.throws(()=>evaluateSuite([{caseId:cases[0].id,field:"other"}]),TypeError);
});
