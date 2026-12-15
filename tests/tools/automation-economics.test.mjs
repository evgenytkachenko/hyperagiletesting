import test from "node:test";
import assert from "node:assert/strict";
import {estimate,defaults} from "../../src/app/tools/automation-economics/model.mjs";
test("baseline, triage, maintenance, payback and investment use human effort",()=>{const r=estimate(defaults);assert.equal(r.baselineHours,30);assert.equal(r.futureHours,13);assert.equal(r.netHours,17);assert.equal(r.monthlyValue,1090);assert.equal(r.upfront,5600);assert.equal(r.paybackMonths,5600/1090);assert.equal(r.yearOneValue,7480);assert.equal(r.yearOneNetHours,124);assert.equal(r.machineHours,10);});
test("machine runtime does not change human savings or payback",()=>{const a=estimate(defaults);const b=estimate({...defaults,automatedMachineMinutesPerRun:60});assert.equal(a.monthlyValue,b.monthlyValue);assert.equal(b.machineHours,20);});
test("zero run volume and negative monthly value do not claim payback",()=>{const r=estimate({...defaults,runsPerMonth:0});assert.equal(r.paybackMonths,null);assert.equal(r.netHours,-8);assert.ok(r.yearOneValue<0);});
test("invalid assumptions rejected and zero investment handled",()=>{for(const v of [-1,Infinity,NaN,"",undefined])assert.throws(()=>estimate({...defaults,buildHours:v}));assert.equal(estimate({...defaults,buildHours:0}).paybackMonths,0);});
