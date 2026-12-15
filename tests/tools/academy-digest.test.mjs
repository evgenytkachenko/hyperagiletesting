import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {renderFeed} from "../../scripts/export-digest-feed.mjs";
import {labRouteAliases} from "../../scripts/export-lab-route-aliases.mjs";
const read=path=>readFile(new URL("../../"+path,import.meta.url),"utf8");
const tracks=JSON.parse(await read("src/app/academy/tracks.json"));
const issues=JSON.parse(await read("src/app/newsletter/issues.json"));
const sitemap=await read("src/app/sitemap.ts");
test("academy paths have unique ids, exercises and observable evidence",()=>{
assert.equal(new Set(tracks.map(t=>t.id)).size,tracks.length);
for(const t of tracks){assert.ok(t.steps.length>=3);assert.equal(new Set(t.steps.map(s=>s.href)).size,t.steps.length);for(const s of t.steps){assert.ok(s.evidence.trim());assert.ok(sitemap.includes('"'+s.href.split("#")[0]+'"'),s.href)}}
});
test("digest archive has unique safe ids, dates and valid internal links",async()=>{
assert.equal(new Set(issues.map(i=>i.id)).size,issues.length);
for(const i of issues){assert.match(i.id,/^[a-z0-9-]+$/);assert.equal(new Date(i.date+"T12:00:00Z").toISOString().slice(0,10),i.date);assert.ok(i.summary.trim());for(const s of i.sections){const [route,anchor]=s.href.split("#");assert.ok(sitemap.includes('"'+route+'"'),s.href);if(anchor){assert.match(anchor,/^[a-z0-9-]+$/);assert.ok((await read("src/app"+route+"/page.tsx")).includes('id="'+anchor+'"'),s.href)}}}
});
test("RSS is deterministic, escapes XML, and links to archive anchors",()=>{
const result=renderFeed(issues);assert.equal(result,renderFeed([...issues].reverse()));for(const i of issues)assert.ok(result.includes("https://hyperagiletesting.com/newsletter#"+i.id));assert.ok(renderFeed([{id:"sample",date:"2026-12-14",title:"A & B < C",summary:"\"quoted\""}]).includes("A &amp; B &lt; C"));assert.match(result,/<rss version="2.0"/);
});
test("academy and digest are indexed and have clean URL aliases",()=>{for(const route of ["academy","newsletter"]){assert.ok(labRouteAliases.includes(route));assert.ok(sitemap.includes('"/'+route+'"'));}});
test("second digest issue links to both rehearsals and their worksheets",async()=>{
const issue=issues.find(issue=>issue.id==="002-faster-feedback");
for(const [href,worksheet] of [["/tools/automation-strategy#regression-rehearsal","regression-planning-worksheet.md"],["/courses#rollout-rehearsal","ai-rollout-decision.md"]]){
assert.ok(issue.sections.some(section=>section.href===href));
const [route]=href.split("#");
assert.ok((await read("src/app"+route+"/page.tsx")).includes("/downloads/"+worksheet));
assert.ok((await read("public/downloads/"+worksheet)).includes("https://hyperagiletesting.com"+href));
}
assert.ok(renderFeed(issues).indexOf("#002-faster-feedback")<renderFeed(issues).indexOf("#001-evidence-before-approval"));
});
