import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
const html=readFileSync(new URL("../../public/labs/retail/split-tender-return.html",import.meta.url),"utf8");
const context={module:{exports:null}};
runInNewContext(html.split("<script>")[1].split("// Browser controls")[0],context);
const sim=context.module.exports;
test("both refund splits match the expected payment methods",()=>{
  const evidence=sim.run("correct");
  assert.equal(sim.total(evidence.posted),7000);
  assert.equal(sim.assess(evidence).result,"PASS");
});
test("matching total cannot hide a $10 refund to the wrong payment method",()=>{
  const evidence=sim.run("wrong");
  assert.equal(sim.total(evidence.posted),sim.total(sim.planned));
  const verdict=sim.assess(evidence);
  assert.equal(verdict.result,"FAIL");
  assert.equal(verdict.findings.length,2);
  assert.equal(JSON.stringify(verdict.findings),JSON.stringify([
    {returns:"Second return",tender:"card",expected:2000,actual:3000},
    {returns:"Second return",tender:"credit",expected:1000,actual:0}
  ]));
});
test("partial processor evidence is explicitly inconclusive",()=>{
  const evidence=sim.run("incomplete");
  assert.equal(sim.total(evidence.posted),4000);
  assert.equal(sim.assess(evidence).result,"INCOMPLETE");
  assert.equal(sim.assess({...evidence,complete:true}).result,"FAIL");
});
test("duplicate entries and unknown returns fail on a complete ledger",()=>{
  const evidence=sim.run("correct");
  assert.equal(sim.assess({...evidence,posted:[...evidence.posted,evidence.posted[0]]}).result,"FAIL");
  assert.equal(sim.assess({...evidence,posted:[...evidence.posted,{returns:"Unknown return",card:0,credit:0}]}).result,"FAIL");
});
