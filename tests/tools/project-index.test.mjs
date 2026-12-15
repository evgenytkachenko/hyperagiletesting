import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL("../../"+path,import.meta.url),"utf8");
test("curated project directory has distinct repository and related route entries",()=>{const rows=JSON.parse(read("src/app/projects/projects.json"));assert.ok(rows.length>=5);assert.equal(new Set(rows.map(p=>p.repo)).size,rows.length);for(const p of rows){assert.match(p.repo,/^[a-z0-9-]+$/);assert.ok(p.name&&p.description&&p.type&&p.relatedLabel);assert.ok(read("src/app"+p.related+"/page.tsx").length>0,p.related);}});
