import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {refundSamples,reviewRefund} from "../../src/app/missions/refund-review/refund.mjs";
import {labRouteAliases} from "../../scripts/export-lab-route-aliases.mjs";

const read=p=>readFileSync(new URL("../../src/app/"+p,import.meta.url),"utf8");
const outcomes=[
  ["contradicted","verified"],["verified","contradicted"],["verified","gap"],
  ["contradicted","verified"],["verified","verified"],["verified","contradicted"],
  ["gap","verified"],["contradicted","verified"],
];
for (const [index,name] of refundSamples.entries()) test("Refund mission / "+name,()=>{
  const {reports,packet}=reviewRefund(name);
  const message=packet.records.find(r=>r.id==="message").data;
  assert.equal(message.cents,4800);
  assert.equal(message.destination,"card");
  assert.equal(message.order,"R-204");
  assert.equal(message.at,20);
  assert.deepEqual(reports.map(r=>r.findings[0].status),outcomes[index]);
  assert.deepEqual(reports.map(r=>r.agent),["approval","receipt"]);
  for(const report of reports){
    const readIds=report.trace.filter(t=>t.result==="observed").map(t=>t.id);
    assert.deepEqual(report.findings[0].refs,readIds);
    assert.ok(!readIds.includes(report.agent==="approval"?"ledger":"decision"));
  }
});
test("Reviewed evidence stays isolated",()=>{
  const {packet}=reviewRefund("match");
  packet.records[0].data.isolated=false;
  assert.equal(reviewRefund("match").packet.records[0].data.isolated,true);
  assert.throws(()=>reviewRefund("user-input"));
});
test("Refund review has eight runs and is discoverable",()=>{
  assert.equal(refundSamples.length,8);
  assert.ok(labRouteAliases.includes("missions/refund-review"));
  for(const file of ["missions/page.tsx","practice/page.tsx","courses/page.tsx","sitemap.ts"])assert.ok(read(file).includes("/missions/refund-review"),file);
  assert.doesNotMatch(read("casebook/page.tsx"),/all seven agents/);
  assert.match(read("missions/refund-review/page.tsx"),/2406\.12045/);
});
