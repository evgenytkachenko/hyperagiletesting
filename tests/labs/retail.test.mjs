import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {rehearse, runs} from "../../src/labs/retail.mjs";
import {labRouteAliases} from "../../scripts/export-lab-route-aliases.mjs";

for (const scenario of ["inventory","renewal"]) {
  const control=scenario==="inventory"?"incomplete":"evidence-found";
  const expected={mismatch:"contradicted",partial:"incomplete",fixed:"evidence-found",control};
  for(const run of runs) test(scenario+" / "+run+" returns cited evidence",()=>{
    const r=rehearse(scenario,run);
    assert.equal(r.disposition,expected[run]);
    const observed=new Set(r.trace.filter(t=>t.result==="observed").map(t=>t.id));
    for (const f of r.findings) {
      assert.ok(f.refs.length>0);
      assert.ok(f.refs.every(id=>observed.has(id)));
    }
  });
  test("discoverable retail route / "+scenario,()=>{
    const route="labs/retail/"+scenario;
    assert.ok(labRouteAliases.includes(route));
    for(const path of ["sitemap.ts","labs/page.tsx","practice/page.tsx"]) {
      const source=readFileSync(new URL("../../src/app/"+path,import.meta.url),"utf8");
      assert.ok(source.includes("/"+route),path);
    }
  });
}

test("only the verified replay is compared to the final count",()=>{
  for(const n of [1,8,50]){
    assert.equal(rehearse("inventory","fixed",n).packet.records.at(-1).data.sellable,4+n);
    assert.equal(rehearse("inventory","mismatch",n).packet.records.at(-1).data.sellable,4+2*n);
    assert.ok(!rehearse("inventory","control",n).trace.some(t=>t.id==="web-stock"));
  }
  for(const n of [0,51,1.5,"8"])assert.throws(()=>rehearse("inventory","fixed",n));
});
test("a repeated acknowledgment and a duplicate shipment have different effects",()=>{
  const control=rehearse("renewal","control");
  assert.equal(control.packet.records.at(-1).data.entries.length,2);
  assert.equal(control.findings.at(-1).status,"verified");
  const mismatch=rehearse("renewal","mismatch");
  assert.equal(mismatch.findings.at(-1).status,"contradicted");
  assert.equal(mismatch.findings[2].status,"gap");
  assert.equal(mismatch.packet.records.find(r=>r.id==="payments").data.entries.length,1);
});
