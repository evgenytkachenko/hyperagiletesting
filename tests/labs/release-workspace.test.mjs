import test from "node:test";
import assert from "node:assert/strict";
import {assessRelease,decisionReport,defaultPolicy,scenarios} from "../../src/app/tools/release-workspace/release-model.mjs";

test("old green evidence does not cover this candidate or clear a critical gap",()=>{
  const r=assessRelease("false-green",{...defaultPolicy,minCoverage:0,maxFailures:6});
  assert.equal(r.result,"hold");
  assert.equal(r.counts.accepted,5);
  assert.equal(r.findings.find(x=>x.id==="one-claim").validation.code,"revision");
  assert.equal(r.reasons[0].id,"one-claim");
});
test("a critical failure cannot be averaged away or accepted by adjusting limits",()=>{
  const r=assessRelease("critical-break",{...defaultPolicy,minCoverage:0,maxFailures:6});
  assert.equal(r.result,"blocked");
  assert.equal(r.counts.passed,5);
  assert.equal(r.counts.coverage,100);
  assert.equal(r.reasons[0].id,"customer-scope");
});
test("bounded configurable policies affect noncritical evidence only",()=>{
  assert.equal(assessRelease("reviewable-gap").result,"hold");
  assert.equal(assessRelease("reviewable-gap",{...defaultPolicy,minCoverage:83}).result,"eligible");
  assert.equal(assessRelease("reviewable-gap",{...defaultPolicy,minCoverage:84}).result,"hold");
  assert.equal(assessRelease("noncritical-failure").result,"hold");
  assert.equal(assessRelease("noncritical-failure",{...defaultPolicy,maxFailures:1}).result,"eligible");
  assert.equal(assessRelease("ready-evidence",{...defaultPolicy,maxMinutes:15}).result,"eligible");
  assert.equal(assessRelease("ready-evidence",{...defaultPolicy,maxMinutes:14}).result,"hold");
  assert.throws(()=>assessRelease("ready-evidence",{...defaultPolicy,maxFailures:-1}),TypeError);
});
test("same replay is identical; learner disposition and export do not override policy",()=>{
  for(const {id} of scenarios) assert.equal(JSON.stringify(assessRelease(id)),JSON.stringify(assessRelease(id)));
  const r=assessRelease("critical-break");
  const report=decisionReport(r,{recommendation:"limited-pilot",owner:" Team lead ",rationale:"x".repeat(512)});
  assert.equal(report.result,"blocked");
  assert.equal(report.learner.owner,"Team lead");
  assert.equal(report.learner.rationale.length,500);
  assert.equal(report.learner.conflictsWithPolicy,true);
});
