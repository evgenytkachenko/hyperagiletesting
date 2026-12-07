import assert from "node:assert/strict";
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import {test} from "node:test";
import {checkRoutes} from "./gate.mjs";

const source = name => JSON.parse(readFileSync(new URL(name,import.meta.url),"utf8"));
const policy = source("policy.json");
const corrected = source("corrected.json");
const missing = source("unverified.json");
const incident = source("incident.json");
const expected = {incident:["BLOCK",1,5,3,0],corrected:["READY_FOR_REVIEW",0,8,0,0],unverified:["HOLD",3,7,0,1]};
const cli = (...args) => spawnSync(process.execPath,[fileURLToPath(new URL("run.mjs",import.meta.url)),...args],{encoding:"utf8"});

test("real CLI distinguishes wrong routes, verified routes and missing records", () => {
  for (const [name, [decision,exit,passed,failed,unverified]] of Object.entries(expected)) {
    const result = cli(...["policy.json",name+".json"].map(path=>fileURLToPath(new URL(path,import.meta.url))));
    assert.equal(result.status,exit,result.stderr);
    const report = JSON.parse(result.stdout);
    assert.deepEqual([report.decision,report.passed,report.failed,report.unverified],[decision,passed,failed,unverified]);
    assert.equal(report.total,8);
    assert.match(report.inputs.policySha256,/^[a-f0-9]{64}$/);
    assert.match(report.inputs.evidenceSha256,/^[a-f0-9]{64}$/);
  }
});

test("missing rows hold; known failures win when a record is also missing", () => {
  assert.equal(checkRoutes(policy,{...corrected,routes:[]}).unverified,8);
  assert.equal(checkRoutes(policy,{...incident,routes:incident.routes.slice(0,-1)}).decision,"BLOCK");
  assert.equal(checkRoutes(policy,missing).cases.at(-1).observed,null);
});

test("rejects forged grades, different suites, unknown IDs and duplicate records", () => {
  const entry = corrected.routes[0];
  for (const variant of [
    {...corrected,suite:"other-suite"},
    {...corrected,routes:[{...entry,id:"inbox.other"}]},
    {...corrected,routes:[entry,entry]},
    {...corrected,routes:[{...entry,verdict:"PASS"}]},
  ]) assert.throws(()=>checkRoutes(policy,variant));
  assert.throws(()=>checkRoutes({...policy,routes:[]},corrected));
  assert.throws(()=>checkRoutes({...policy,routes:[policy.routes[0],policy.routes[0]]},corrected));
});

test("invalid and oversized files fail without emitting a passing report", (t) => {
  const dir=mkdtempSync(join(tmpdir(),"haq-gate-"));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const policyPath=fileURLToPath(new URL("policy.json",import.meta.url));
  const path=join(dir,"input.json");
  for (const input of ["not JSON"," ".repeat(128*1024+1),Buffer.from([255])]) {
    writeFileSync(path,input);
    const result=cli(policyPath,path);
    assert.equal(result.status,2);
    assert.equal(result.stdout,"");
  }
});
