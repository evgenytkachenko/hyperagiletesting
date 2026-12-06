import assert from 'node:assert/strict';
import test from 'node:test';
const setup = import('../../src/app/tools/qe-simulator/model.mjs');

test('default comparison ties outputs to versioned inputs and hand-calculated totals', async () => {
  const {compare,PRESETS}=await setup;
  const report=compare(PRESETS.nearTerm,PRESETS.build);
  const {a,b}=report.strategies;
  assert.deepEqual(a.months.map(m=>m.completed),[6,7,9,10]);
  assert.deepEqual(b.months.map(m=>m.completed),[0,3,9,12]);
  assert.deepEqual([a.totalCompleted,b.totalCompleted],[32,24]);
  assert.deepEqual([a.endBacklog,b.endBacklog],[56,76]);
  assert.deepEqual(report,compare(JSON.parse(JSON.stringify(a.plan)),JSON.parse(JSON.stringify(b.plan))));
  assert.deepEqual(report.scenario,{id:'alder-quay.qe-investment',version:1});
});
test('benefits are delayed and capped; same-month risk validation is immediate', async () => {
  const {simulate}=await setup;
  const months=simulate({enablement:8,maintenance:7,delivery:3,risk:6});
  assert.deepEqual(months.map(m=>m.enablementDays),[0,0,4,6]);
  assert.deepEqual(months.map(m=>m.maintenanceDays),[0,3,6,6]);
  assert.deepEqual(months.map(m=>m.deliveryDays),[0,1,3,4]);
  assert.deepEqual(months.map(m=>m.rework),[1,1,1,1]);
});
test('over-budget, malformed, and missing allocations cannot run', async () => {
  const {simulate,PRESETS}=await setup;
  const b=PRESETS.baseline;
  assert.throws(()=>simulate({...b,enablement:24,delivery:1}),/exceed/);
  for (const amount of [NaN,Infinity,-1,1.5,'1']) assert.throws(()=>simulate({...b,risk:amount}),TypeError);
  assert.throws(()=>simulate({}),TypeError);
  assert.throws(()=>simulate({...b,other:0}),TypeError);
  assert.throws(()=>simulate(b,'other'),RangeError);
});
test('overcommitting investment surfaces review shortfall without exceeding capacity', async () => {
  const {simulate,PRESETS,ORG}=await setup;
  const m=simulate({...PRESETS.baseline,risk:24})[0];
  assert.deepEqual([m.reviewNeeded,m.review,m.reviewShortfall,m.available],[10,0,10,0]);
  assert.equal(m.investment+m.review+m.completed,ORG.capacity);
});
test('each month balances work and capacity for boundary allocations and both demand profiles', async () => {
  const {simulate,ORG}=await setup;
  for (let enablement=0;enablement<=24;enablement+=3) {
    for (let maintenance=0;maintenance<=24-enablement;maintenance+=2) {
      for (let risk=0;risk<=24-enablement-maintenance;risk+=2) {
        for (const profile of ['steady','spike']) {
          const delivery=24-enablement-maintenance-risk;
          for (const m of simulate({enablement,maintenance,risk,delivery},profile)) {
            assert.equal(m.reviewNeeded,m.review+m.reviewShortfall);
            assert.ok(m.investment+m.review+m.completed<=ORG.capacity+m.deliveryDays);
            assert.equal(m.backlog,m.startBacklog+m.demand+m.rework-m.completed);
            assert.ok(m.backlog>=0 && m.completed>=0);
          }
        }
      }
    }
  }
});
test('demand spike adds sixteen items without rewriting funding or capacity', async () => {
  const {compare,PRESETS}=await setup;
  const steady=compare(PRESETS.nearTerm,PRESETS.build,'steady');
  const spike=compare(PRESETS.nearTerm,PRESETS.build,'spike');
  for (const id of ['a','b']) {
    assert.deepEqual(spike.strategies[id].months.map(m=>m.demand),[12,20,20,12]);
    assert.equal(spike.strategies[id].endBacklog,steady.strategies[id].endBacklog+16);
    assert.equal(spike.strategies[id].totalCompleted,steady.strategies[id].totalCompleted);
  }
});
