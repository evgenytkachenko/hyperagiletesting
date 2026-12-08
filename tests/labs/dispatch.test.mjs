import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,copyFileSync,writeFileSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {act,check,replay,report,schema,start,testSource} from "../../public/labs/dispatch/engine.mjs";

const steps=["offline","deliver","reconnect","refresh"];
const suite={schema,steps,surface:"board",expected:"Delivered"};

test("offline delivery remains on the device until it syncs",()=>{
  const state=replay(steps.slice(0,2));
  assert.equal(state.pending,true);
  assert.equal(state.handheld,"Delivered");
  assert.equal(state.board,"Out for delivery");
  assert.deepEqual(start(),start("candidate"));
});

test("late older refresh reverses candidate despite acknowledged delivery",()=>{
  const before=replay(steps.slice(0,3));
  const after=act(before,"refresh");
  assert.equal(before.board,"Delivered");
  assert.equal(before.boardRevision,2);
  assert.equal(after.board,"Out for delivery");
  assert.equal(after.boardRevision,1);
  assert.equal(after.handheld,"Delivered");
  assert.equal(after.pending,false);
  const applied=after.trace.find(e=>e.title==="Applied cached snapshot");
  assert.equal(applied.step,4);
  assert.equal(applied.board,"Out for delivery");
});

test("fixed drops the older refresh and keeps the same queued delivery",()=>{
  const state=replay(steps,"fixed");
  assert.equal(state.boardRevision,2);
  assert.equal(state.board,"Delivered");
  assert.equal(state.handheld,"Delivered");
  assert.equal(state.trace.find(e=>e.title==="Ignored older snapshot").tick,4);
});

test("online delivery and reconnect without a queued write are controls",()=>{
  for (const build of ["candidate","fixed"]) {
    assert.equal(replay(["deliver","refresh"],build).board,"Delivered");
    assert.equal(replay(["offline","reconnect","refresh"],build).board,"Out for delivery");
  }
});

test("checking the wrong surface or stopping too early misses the regression",()=>{
  assert.deepEqual(["candidate","fixed"].map(build=>check(suite,build).pass),[false,true]);
  assert.deepEqual(["candidate","fixed"].map(build=>check({...suite,surface:"handheld"},build).pass),[true,true]);
  assert.deepEqual(["candidate","fixed"].map(build=>check({...suite,steps:steps.slice(0,-1)},build).pass),[true,true]);
});

test("reject invalid steps and assertions rather than claiming a pass",()=>{
  for (const surface of ["__proto__","unknown"]) assert.throws(()=>check({...suite,surface},"candidate"));
  assert.throws(()=>replay(["reconnect"],"fixed"));
  assert.throws(()=>replay(Array(65).fill("refresh")));
  assert.throws(()=>check({...suite,steps:[]},"fixed"));
  assert.throws(()=>replay(steps,"unrecognized"));
});

test("pinned evidence and report reference the audit snapshot, not a mutable current view",()=>{
  const state=replay(steps);
  const pin=state.trace.find(e=>e.title==="Board applied delivery");
  const notes=report(state,pin.id,suite,[check(suite,"candidate"),check(suite,"fixed")]);
  assert.match(notes,/board = Delivered; handheld = Delivered/);
  assert.doesNotMatch(notes,/4\. Wait/);
  assert.match(notes,/candidate: FAIL \(observed "Out for delivery"\)/);
});

test("the portable Node test executes the same assertion and gives real exit codes",()=>{
  const dir=mkdtempSync(join(tmpdir(),"dispatch-regression-"));
  try {
    copyFileSync(fileURLToPath(new URL("../../public/labs/dispatch/engine.mjs",import.meta.url)),join(dir,"engine.mjs"));
    writeFileSync(join(dir,"dispatch-regression.test.mjs"),testSource(suite));
    const env={...process.env};
    delete env.NODE_TEST_CONTEXT;
    for (const [build,expected] of [["candidate",1],["fixed",0]]) {
      const run=spawnSync(process.execPath,["--test","dispatch-regression.test.mjs"],{cwd:dir,env:{...env,DISPATCH_BUILD:build},encoding:"utf8"});
      assert.equal(run.status,expected,run.stdout+run.stderr);
    }
  } finally {rmSync(dir,{recursive:true,force:true});}
});
