import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {labRouteAliases} from "../../scripts/export-lab-route-aliases.mjs";
const data=JSON.parse(await readFile(new URL("../../src/app/skills/catalog.json",import.meta.url),"utf8"));
test("skill names and slugs are unique and marketplace links match",()=>{
 assert.ok(data.length>0);
 assert.equal(new Set(data.map(s=>s.slug)).size,data.length);
 assert.equal(new Set(data.map(s=>s.name)).size,data.length);
 for(const s of data){
  assert.match(s.slug,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(s.url,"https://agensi.io/skills/"+s.slug);
  assert.ok(["live","pending"].includes(s.status));
  assert.ok(s.name.trim()&&s.category.trim()&&s.version.trim());
 }
});
test("all catalog routes support clean and trailing-slash links",()=>{
 assert.ok(labRouteAliases.includes("skills"));
 for(const s of data)assert.ok(labRouteAliases.includes("skills/"+s.slug));
 assert.equal(new Set(labRouteAliases).size,labRouteAliases.length);
 assert.ok(labRouteAliases.includes("research"));
 assert.ok(labRouteAliases.includes("tools/pos-recovery"));
});
