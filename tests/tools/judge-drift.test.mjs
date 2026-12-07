import assert from "node:assert/strict";
import {test} from "node:test";
import {sample} from "../../workshops/judge-drift/sample.mjs";
import {compareOverlap,maxBytes,parseOverlap,reportMarkdown} from "../../workshops/judge-drift/compare.mjs";

test("the same score hides two repaired grades and two harmful flips",()=>{
  const r=compareOverlap(sample);
  assert.equal(r.matched,8);
  assert.deepEqual([r.previous.agreement,r.candidate.agreement,r.previous.approved,r.candidate.approved],[6,6,2,6]);
  assert.deepEqual([r.flips,r.harmful,r.candidate.criticalFalseApprovals,r.decision],[4,2,1,"BLOCK"]);
  assert.deepEqual(r.rows.filter(x=>x.didFlip).map(x=>x.id),["status","receipt","account","return-link"]);
});
test("changed outputs and missing grades cannot enter paired denominators",()=>{
  const data=structuredClone(sample);
  data.cases[4].candidate.output+=" A different reply.";
  data.cases[3].candidate=null;
  const r=compareOverlap(data);
  assert.deepEqual([r.matched,r.exclusions,r.decision],[6,2,"HOLD"]);
  assert.equal(r.rows[4].state,"OUTPUT_CHANGED");
  assert.equal(r.rows[3].state,"MISSING");
  assert.equal(r.candidate.criticalFalseApprovals,0);
});
test("no matched critical negative holds; clearing a risk only earns human review",()=>{
  const data=structuredClone(sample);
  data.cases[4].candidate.verdict="FAIL";
  assert.equal(compareOverlap(data).decision,"REVIEW");
  data.cases.forEach(x=>{x.critical=false});
  assert.equal(compareOverlap(data).decision,"HOLD");
});
test("reject duplicate cases, unexpected fields, invalid or oversized JSON",()=>{
  assert.throws(()=>compareOverlap({...sample,cases:[sample.cases[0],sample.cases[0]]}),/duplicate/);
  const forged=structuredClone(sample);
  forged.cases[0].candidate.verdict="APPROVED";
  assert.throws(()=>compareOverlap(forged),/invalid/);
  assert.throws(()=>parseOverlap("["));
  assert.throws(()=>parseOverlap("x".repeat(maxBytes+1)),/96 KiB/);
});
test("portable sample reproduces the review; brief leaves reply text out",()=>{
  const {report}=parseOverlap(JSON.stringify(sample));
  const md=reportMarkdown(report,"sample");
  assert.match(md,/6\/8 → 6\/8/);
  assert.match(md,/account: reference FAIL; FAIL → PASS/);
  assert.doesNotMatch(md,/alex@example/);
});

test("command-line sample exports and runs through the same report",async t=>{
  const {spawnSync}=await import("node:child_process");
  const {mkdtemp,writeFile,rm}=await import("node:fs/promises");
  const {tmpdir}=await import("node:os");
  const {join}=await import("node:path");
  const {fileURLToPath}=await import("node:url");
  const dir=await mkdtemp(join(tmpdir(),"judge-overlap-"));
  t.after(()=>rm(dir,{force:true,recursive:true}));
  const script=fileURLToPath(new URL("../../scripts/compare-judge-versions.mjs",import.meta.url));
  const run=arg=>spawnSync(process.execPath,[script,arg],{encoding:"utf8"});
  assert.match(run("--demo").stdout,/Block the judge switch/);
  const printed=run("--example");
  assert.deepEqual(JSON.parse(printed.stdout),sample);
  const path=join(dir,"fixture.json");
  await writeFile(path,printed.stdout);
  const result=run(path);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/locally imported evidence/);
  assert.match(result.stdout,/Block the judge switch/);
  await writeFile(path,"not JSON");
  assert.equal(run(path).status,2);
});
