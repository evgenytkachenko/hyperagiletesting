import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {monitoringSnapshot,monitoringReport,compareMonitoring} from '../../src/labs/eval-monitoring.mjs'

test('the Lesson 6 baseline is derived from all 100 recorded synthetic decisions',()=>{
  const x=monitoringSnapshot(0)
  assert.equal(x.decisions.length,100)
  assert.equal(new Set(x.decisions.map(r=>r.id)).size,100)
  assert.deepEqual([x.groups.routine.passed,x.groups.routine.total],[85,90])
  assert.deepEqual([x.groups.exception.passed,x.groups.exception.total],[5,10])
  assert.equal(x.fullRate,.9)
})

test('a partial review computes coverage but never exposes pending results or claims a cohort pass rate',()=>{
  const {observation:x,comparison:c}=monitoringReport(1)
  assert.deepEqual([x.passed,x.reviewed,x.total,x.pending],[95,110,180,70])
  assert.deepEqual([x.groups.routine.pending,x.groups.exception.pending],[0,70])
  assert.equal(x.fullRate,null)
  assert.equal(x.reviewedRate,95/110)
  assert.equal(x.coverage,110/180)
  assert.deepEqual(x.unresolvedBounds,[95/180,165/180])
  assert(x.decisions.filter(y=>y.status==='pending').every(y=>y.reference===null&&y.route===null))
  assert.equal(c.kind,'await-labels')
  assert.equal(c.delta,null)
})

test('later reviews change the evidence clock, not the traffic or past decisions',()=>{
  const a=monitoringSnapshot(1),b=monitoringSnapshot(2)
  assert.equal(a.cohort,b.cohort)
  assert.equal(a.eventWindow,b.eventWindow)
  assert.notEqual(a.asOf,b.asOf)
  assert.deepEqual(a.decisions.map(x=>x.id),b.decisions.map(x=>x.id))
  for(const item of a.decisions.filter(x=>x.status!=='pending')){
    assert.deepEqual(item,b.decisions.find(x=>x.id===item.id))
  }
  assert.equal(b.fullRate,130/180)
  assert.equal(b.pending,0)
})

test('fixed group rates isolate a mix shift; fixed mix isolates a drop in one slice',()=>{
  const a=monitoringReport(2),b=monitoringReport(3)
  assert.equal(a.comparison.kind,'mix-only')
  assert.equal(a.comparison.withinSliceEffect,0)
  assert.equal(b.observation.fullRate,112/180)
  assert.equal(b.comparison.kind,'slice-change')
  assert.equal(b.comparison.mixEffect,0)
  assert.equal(b.comparison.changes.find(x=>x.group==='exception').rate,.3)
  assert.equal(b.comparison.changes.find(x=>x.group==='exception').previousRate,.5)
  assert.equal(compareMonitoring(monitoringSnapshot(2),monitoringSnapshot(2)).kind,'unchanged')
  assert.equal(compareMonitoring(monitoringSnapshot(0),monitoringSnapshot(3)).kind,'both')
  assert.ok(Math.abs(b.comparison.withinSliceEffect+0.1)<1e-12)
})

test('CLI is deterministic, decoupled from the actual clock, and rejects invalid steps',()=>{
  const run=arg=>spawnSync(process.execPath,['scripts/replay-eval-monitoring.mjs',arg],{encoding:'utf8',env:{...process.env,TZ:'Asia/Tokyo'}})
  assert.deepEqual(JSON.parse(run('1').stdout),monitoringReport(1))
  assert.deepEqual(JSON.parse(run('3').stdout),monitoringReport(3))
  assert.equal(run('4').status,2)
  assert.throws(()=>monitoringSnapshot(0.5))
})
