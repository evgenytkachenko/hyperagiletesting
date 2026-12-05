import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {fileURLToPath} from "node:url";
import test from "node:test";
import {gate} from "./gate.mjs";
import {candidate, now, policy, options} from "./demo.mjs";

test("demo dispositions have different operational meanings",()=>{
  assert.deepEqual(options.map(o=>gate(policy,candidate,o.rows,now).state),["HOLD","HOLD","FAIL","PASS"]);
});
test("wrong context, duplicates, freshness and missing rows do not become success",()=>{
  const [a,b] = options.at(-1).rows;
  for(const [code, other] of Object.entries({
    duplicate:[b,b], missing:[], producer:[{...b,producer:"other"}],
    run:[{...b,run:"183-1"}], environment:[{...b,environment:"other"}],
    stale:[{...b,completedAt:"2026-12-05T17:29:59Z"}], future:[{...b,completedAt:"2026-12-05T18:00:01Z"}],
  })) {
    const result = gate(policy,candidate,[a,...other],now);
    assert.equal(result.state,"HOLD");
    assert.equal(result.checks[1].code,code);
  }
  assert.equal(gate(policy,candidate,[{...a,status:"fail"}],now).state,"FAIL");
  assert.equal(gate(policy,candidate,[a,{...b,completedAt:"2026-12-05T17:30:00Z"}],now).state,"PASS");
});
test("bad input and empty trusted policy cannot pass",()=>{
  assert.throws(()=>gate({...policy,checks:[]},candidate,[],now));
  assert.throws(()=>gate(policy,candidate,[{status:"pass"}],now));
  assert.throws(()=>gate(policy,candidate,[],"2026-02-30T18:00:00Z"));
});
test("CLI emitted receipt and exit code agree",()=>{
  for(const [id,code] of [["complete",0],["wrong-build",2],["failure",3],["typo",4]]){
    const r=spawnSync(process.execPath,[fileURLToPath(new URL("./run.mjs",import.meta.url)),"--demo",id],{encoding:"utf8"});
    assert.equal(r.status,code);
    if(code!==4) assert.equal(JSON.parse(r.stdout).state,({0:"PASS",2:"HOLD",3:"FAIL"})[code]);
  }
});

test("the packaged JSON files use the ordinary input path and reproduce the prior-build demo",()=>{
  const file = name => fileURLToPath(new URL(name,import.meta.url));
  const result = spawnSync(process.execPath,[
    file("./run.mjs"), file("./example-policy.json"), file("./example-evidence.json"),
    candidate.revision,candidate.run,candidate.environment,now,
  ],{encoding:"utf8"});
  assert.equal(result.status,2);
  assert.deepEqual(JSON.parse(result.stdout),gate(policy,candidate,options[0].rows,now));
});
