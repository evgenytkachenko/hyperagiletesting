import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {caseAgents,inspectCase,variants} from "../../src/app/casebook/incidents.mjs";
import {labRouteAliases} from "../../scripts/export-lab-route-aliases.mjs";

const read = path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");
for(const {id} of caseAgents) {
  for(const variant of variants) test("Casebook "+id+" / "+variant,()=>{
    const run=inspectCase(id,variant);
    assert.equal(run.disposition,{fixed:"evidence-found",partial:"incomplete",mismatch:"contradicted",control:"contradicted"}[variant]);
    assert.equal(run.packet.schema,"haq-pilot-v1");
    const seen=new Set(run.trace.filter(s=>s.result==="observed").map(s=>s.id));
    for (const f of run.findings) assert.ok(f.refs.length>0 && f.refs.every(ref=>seen.has(ref)));
    if(variant==="partial") assert.ok(run.trace.some(s=>s.result==="missing"));
    assert.deepEqual(run,inspectCase(id,variant));
  });
}
test("Casebook remains discoverable and excluded from the marketing tag",()=>{
  for(const path of ["src/app/sitemap.ts","src/app/page.tsx","src/app/practice/page.tsx","src/lib/config.ts"]) {
    assert.ok(read(path).includes('"/casebook"'),path);
  }
  assert.ok(labRouteAliases.includes("casebook"));
  assert.match(read("src/lib/googleTag.ts"),/\|casebook\|/);
});
test("All three incidents link to primary reports and have runnable exercises",()=>{
  const data=read("src/app/casebook/cases.ts");
  assert.equal((data.match(/report: "https:\/\//g)||[]).length,caseAgents.length);
  for(const {id} of caseAgents) assert.ok(data.includes('id: "'+id+'"'));
  for(const site of ["status.cloud.google.com/incidents/","blog.cloudflare.com/18-november-2025-outage/","github.blog/news-insights/company-news/oct21-post-incident-analysis/"]) assert.ok(data.includes(site));
});
