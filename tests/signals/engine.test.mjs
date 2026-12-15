import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {makeRss, normalize, refresh} from "../../src/signals/engine.mjs";

const sources = JSON.parse(await readFile(new URL("../../src/signals/sources.json", import.meta.url),"utf8"));
const now = Date.parse("2026-12-07T05:00:00Z");
const source = sources[0];
function release(repo, tag, extra={}) {
 return {tag_name:tag,published_at:"2026-12-01T16:00:00Z",html_url:`https://github.com/${repo}/releases/tag/${tag}`,draft:false,prerelease:false,...extra};
}
const at=(tag,extra)=>release(source.repo,tag,extra);

test("stable only, newest first, no duplicates, no more than three",()=>{
 const input=[at("v1"),at("v2",{published_at:"2026-12-03T16:00:00Z"}),at("v2"),at("v3",{published_at:"2026-12-05T16:00:00Z"}),at("v4",{published_at:"2026-12-06T16:00:00Z"}),at("beta",{prerelease:true}),at("draft",{draft:true})];
 assert.deepEqual(normalize(input,source,now).map(x=>x.version),["v4","v3","v2"]);
});

test("rejects malformed tags, invalid timestamps, credentials, wrong repos and untrusted links",()=>{
 const input=[
  null,{},at("<script>"),at("v2",{published_at:"2026-02-30T16:00:00Z"}),at("v3",{published_at:"2027-02-02T00:00:00Z"}),
  at("v4",{html_url:"https://other.example/a"}),at("v5",{html_url:"https://github.com/someone/playwright/releases/tag/v5"}),
  at("v6",{html_url:`https://name@github.com/${source.repo}/releases/tag/v6`}),
  at("v7",{html_url:`https://github.com/${source.repo}/releases/tag/%E0%A4%A`}),
  at("v8",{html_url:`https://github.com/${source.repo}/releases/tag/not-v8`}),
  at("v9",{html_url:`https://github.com/${source.repo}/releases/tag/v9?tracking=1`}),
  at("v10",{body:"<script>alert(0)</script>",name:"arbitrary markup"})];
 assert.deepEqual(normalize(input,source,now),[{repo:source.repo,version:"v10",published:"2026-12-01T16:00:00Z",url:`https://github.com/${source.repo}/releases/tag/v10`}]);
});

test("mixed upstream repositories include product versions, not auxiliary packages",()=>{
 const s=sources.find(x=>x.tagPrefix==="version");
 const make=(tag)=>release(s.repo,tag);
 assert.deepEqual(normalize([make("code-scan-action-0.2.3"),make("v1.2.0"),make("1.3.0-rc.1")],s,now).map(x=>x.version),["v1.2.0"]);
});

test("request is restricted to official endpoints with redirects blocked and timeout",async()=>{
 const called=[];
 const shot=await refresh(sources,{clock:()=>now,request:(url,opts)=>{
   called.push(url.pathname);
   assert.equal(url.origin,"https://api.github.com");
   assert.equal(opts.redirect,"error");
   assert.ok(opts.signal instanceof AbortSignal);
   const repo=url.pathname.slice(7,-9);
   return Response.json([release(repo,"v1.0.0")]);
 }});
 assert.equal(called.length,sources.length);
 assert.equal(shot.entries.length,sources.length);
 assert.equal(shot.checkedAt,new Date(now).toISOString());
});

test("rejects partial upstream response instead of replacing existing output",async()=>{
 await assert.rejects(refresh(sources,{clock:()=>now,request:url=>url.pathname.includes("playwright")?new Response("busy",{status:503}):Response.json([release(url.pathname.slice(7,-9),"v1")])}),/playwright: HTTP 503/);
 await assert.rejects(refresh(sources,{clock:()=>now,request:()=>Response.json([])}),/No valid stable releases/);
});

test("rejects unexpected media and declared or actual oversize before parsing",async()=>{
 const run = request=>refresh([source],{clock:()=>now,request});
 await assert.rejects(run(()=>new Response("<html>no</html>")), /Expected a JSON response/);
 await assert.rejects(run(()=>new Response("{}",{headers:{"content-type":"application/json","content-length":"4194305"}})), /Response too large/);
 await assert.rejects(run(()=>new Response("x".repeat(4194305),{headers:{"content-type":"application/json"}})), /Response too large/);
});

test("RSS contains dated canonical stable entries and safely escapes editorial text",()=>{
 const entries=normalize([at("v1")],source,now);
 const result=makeRss({entries,checkedAt:new Date(now).toISOString()},[{...source,name:"Test & Verify",check:'Check <x> & "y".'}]);
 assert.match(result,/Test &amp; Verify v1/);
 assert.match(result,/Check &lt;x&gt; &amp; &quot;y&quot;/);
 assert.match(result,/<guid isPermaLink="true">https:\/\/github.com\/microsoft\/playwright\/releases\/tag\/v1<\/guid>/);
 assert.match(result,/<pubDate>Tue, 01 Dec 2026 16:00:00 GMT<\/pubDate>/);
});

test("committed snapshot holds the same bounded set of verified links for offline builds",async()=>{
 const snapshot=JSON.parse(await readFile(new URL("../../src/signals/snapshot.json",import.meta.url),"utf8"));
 const upstreamTime=Date.parse(snapshot.checkedAt);
 assert.equal(snapshot.entries.length,sources.length*3);
 assert.deepEqual(snapshot.entries.map(e=>e.published),snapshot.entries.map(e=>e.published).sort().reverse());
 for(const s of sources){
  const entries=snapshot.entries.filter(e=>e.repo===s.repo);
  assert.deepEqual(normalize(entries.map(e=>at(e.version,{published_at:e.published,html_url:e.url})),s,upstreamTime),entries);
 }
});

 test("optional token is sent only to official API with redirects blocked",async()=>{
 await refresh([source],{clock:()=>now,token:"test-token",request:(url,opts)=>{assert.equal(url.origin,"https://api.github.com");assert.equal(opts.redirect,"error");assert.equal(opts.headers.Authorization,"Bearer test-token");return Response.json([release(source.repo,"v1.0.0")]);}});
 await refresh([source],{clock:()=>now,request:(url,opts)=>{assert.equal(opts.headers.Authorization,undefined);return Response.json([release(source.repo,"v1.0.0")]);}});
 });
