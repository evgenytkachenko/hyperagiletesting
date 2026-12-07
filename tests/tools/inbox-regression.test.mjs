import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { replayInbox, releaseBrief, workbenchRun } from "../../workshops/incident-room/inbox-regression.mjs";
const workbench=createRequire(import.meta.url)("../../tools-src/regression/engine.js");
const tally=(total,passed,failed,unresolved=0)=>({total,passed,failed,unresolved});

test("a better aggregate can coexist with a blocked critical regression",()=>{
  const run=replayInbox("incident");
  assert.deepEqual(run.baseline,tally(100,91,9));
  assert.deepEqual(run.candidate,tally(100,94,6));
  assert.deepEqual(run.urgent,tally(8,5,3));
  assert.equal(run.policy,"BLOCK");
  assert.deepEqual(run.comparison.filter(({candidate})=>candidate.critical && candidate.verdict==="FAIL").map(({candidate})=>candidate.id),
    ["inbox.urgent-06","inbox.urgent-07","inbox.urgent-08"]);
});

test("corrected control and missing-evidence what-if remain distinct",()=>{
  const corrected=replayInbox("corrected"),missing=replayInbox("unverified");
  assert.deepEqual(corrected.candidate,tally(100,97,3));
  assert.deepEqual(corrected.urgent,tally(8,8,0));
  assert.deepEqual(missing.candidate,tally(100,96,3,1));
  assert.deepEqual(missing.urgent,tally(8,7,0,1));
  assert.deepEqual(missing.routine,corrected.routine);
  assert.equal(corrected.policy,"READY_FOR_REVIEW");
  assert.equal(missing.policy,"HOLD");
  assert.match(releaseBrief(missing),/inbox.urgent-08: INCONCLUSIVE/);
  assert.throws(()=>replayInbox("nope"),/Unknown candidate/);
  assert.throws(()=>workbenchRun(missing,"wrong"),/Unknown comparison side/);
});

test("Workbench pairs all stable criteria and can separate lost evidence from a failure",()=>{
  for(const [id,r,i,l] of [["incident",3,6,0],["corrected",0,6,0],["unverified",0,6,1]]){
    const replay=replayInbox(id);
    const [a,b]=["baseline","candidate"].map(side=>workbench.parse(JSON.stringify(workbenchRun(replay,side))));
    const paired=workbench.compare(a,b);
    assert.equal(paired.counts.regression,r);
    assert.equal(paired.counts.improvement,i);
    assert.equal(paired.counts.lost,l);
    assert.equal(paired.counts.incompatible,0);
    assert.equal(paired.matched.baseline.total,100-l);
  }
});

test("CLI and browser share exact artifact bytes and CLI never overwrites a target",()=>{
  const tmp=mkdtempSync(join(tmpdir(),"haq-inbox-"));
  try{
    const out=join(tmp,"packet"), script="scripts/replay-inbox-regression.mjs";
    const first=spawnSync(process.execPath,[script,"unverified","--out",out],{encoding:"utf8"});
    assert.equal(first.status,0,first.stderr);
    const run=replayInbox("unverified");
    assert.deepEqual(JSON.parse(readFileSync(join(out,"inbox-baseline.json"),"utf8")),workbenchRun(run,"baseline"));
    assert.deepEqual(JSON.parse(readFileSync(join(out,"inbox-unverified.json"),"utf8")),workbenchRun(run,"candidate"));
    assert.equal(readFileSync(join(out,"inbox-unverified-review.md"),"utf8"),releaseBrief(run));
    assert.notEqual(spawnSync(process.execPath,[script,"corrected","--out",out]).status,0);
    const runCompare = (baseline,candidate)=>spawnSync(process.execPath,["scripts/compare-eval-runs.cjs","--gate",baseline,candidate],{encoding:"utf8"});
    const base=join(out,"inbox-baseline.json");
    const held=runCompare(base,join(out,"inbox-unverified.json"));
    assert.equal(held.status,1);
    assert.match(held.stderr,/Lost evidence: 1/);
    for(const [name,status] of [["incident",1],["corrected",0]]){
      const target=join(tmp,name);
      assert.equal(spawnSync(process.execPath,[script,name,"--out",target]).status,0);
      assert.equal(runCompare(base,join(target,`inbox-${name}.json`)).status,status);
    }
  }finally{rmSync(tmp,{recursive:true,force:true});}
});
