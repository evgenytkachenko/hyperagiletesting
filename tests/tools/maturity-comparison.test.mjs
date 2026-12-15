import test from "node:test";
import assert from "node:assert/strict";
import {parseReport,compareAssessments} from "../../src/app/tools/maturity-assessment/comparison.mjs";
const a=(level)=>({level,evidence:""});
test("matched comparison ignores coverage changes and uses original weights",()=>{
 const result=compareAssessments({"risk-depth":a(1),"critical-behavior":a(2),"actionable-ci":a(3)},{"risk-depth":a(2),"critical-behavior":a(1),"recovery":a(3)});
 assert.equal(result.comparable,2); assert.equal(result.improved,1); assert.equal(result.declined,1); assert.equal(result.unchanged,0);
 assert.ok(Math.abs(result.deltaPoints-100/9)<1e-9);
 assert.equal(result.rows.find(q=>q.id==="actionable-ci").delta,null);
});
test("no comparable answers is unknown, not zero",()=>assert.equal(compareAssessments({"risk-depth":a(3)},{"recovery":a(3)}).deltaPoints,null));
test("unchanged and level zero are comparable",()=>{const r=compareAssessments({"risk-depth":a(0)},{"risk-depth":a(0)});assert.equal(r.unchanged,1);assert.equal(r.deltaPoints,0);});
test("report validation rejects malformed answers and ignores precomputed result",()=>{
 const wrap=answers=>JSON.stringify({version:1,answers,result:{known:99}});
 assert.deepEqual(parseReport(wrap({"risk-depth":a(0)})),{"risk-depth":a(0)});
 for(const bad of [{oops:a(1)},{"risk-depth":a(4)},{"risk-depth":{level:1,evidence:5}},{"risk-depth":a("1")}, {"risk-depth":null}]) assert.throws(()=>parseReport(wrap(bad)));
 assert.throws(()=>parseReport(JSON.stringify({version:2,answers:{}})));
});
