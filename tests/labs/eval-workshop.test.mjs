import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dataset, importDataset, serializeDataset } from '../../src/labs/dataset-studio.mjs'
import { availableEvidence, compareWorkshop, defaultDataset, workshopBrief } from '../../src/labs/eval-workshop.mjs'

const form = {recommendation:'hold',caseId:'after-three',checkId:'meaning',owner:'Eval owner',
  reasoning:'The request did not specify after the last meeting.',next:'Add a regression case and compare before/after.',
  uncertainty:'We have not sampled other phrasings.'}

test('identical datasets catch an unsupported condition only when the interpretation is checked', () => {
  const {starter, strengthened, before, after, added} = compareWorkshop()
  assert.deepEqual(starter.rows, strengthened.rows)
  assert.deepEqual(before.cases.map(c => c.observation), after.cases.map(c => c.observation))
  assert.equal(before.summary.assessment.passed, 2)
  assert.equal(after.summary.assessment.passed, 1)
  assert.equal(after.summary.assessment.failed, 1)
  assert.deepEqual(added.map(x => x.id), ['meaning','day','start','finish'])
  assert.equal(after.cases.find(c => c.id === 'exact-deadline').status, 'PASS')
  assert.equal(after.cases.find(c => c.id === 'after-three').checks.find(c => c.kind === 'meaning').verdict, 'FAIL')
})

test('brief binds a decision to real reviewed assessment evidence and protects against a false green', () => {
  const run = compareWorkshop()
  const brief = workshopBrief(run, form)
  assert.match(brief, /Case: after-three/)
  assert.match(brief, /after-three:response/)
  assert.match(brief, /"after_last":true/)
  assert.match(brief, /Owner: Eval owner/)
  assert.match(brief, /not production approval/)
  assert.throws(() => workshopBrief(run, {...form,caseId:'finish-by-three'}), /assessment case/)
  assert.throws(() => workshopBrief(run, {...form,recommendation:'scoped'}), /unresolved assessment/)
  assert.throws(() => workshopBrief(run, {...form,owner:'  '}), /complete the decision/)
})

test('compatible import canonicalizes both runs, and review/leakage still gate decisions', () => {
  const run = compareWorkshop(importDataset(serializeDataset(defaultDataset())))
  assert.equal(run.after.gate, 'RAN')
  const rows = defaultDataset().rows
  const allDrafts = dataset(rows.map(row => ({...row, review:{status:'draft',reason:''}})))
  assert.equal(availableEvidence(compareWorkshop(allDrafts)).length, 0)
  const leak = dataset(rows.map(row => ({...row,family:'one-shared-family'})))
  const blocked = compareWorkshop(leak)
  assert.equal(blocked.before.gate, 'BLOCKED')
  assert.equal(blocked.after.gate, 'BLOCKED')
  assert.deepEqual(availableEvidence(blocked), [])
})

test('an excluded assessment draft prevents proceeding on a green reviewed subset',()=>{
  const rows=defaultDataset().rows.map(row=>row.id==='after-three'?{...row,review:{status:'draft',reason:''}}:row)
  const run=compareWorkshop(dataset(rows))
  assert.equal(run.after.summary.assessment.passed,1)
  assert.equal(run.after.summary.assessment.drafts,1)
  assert.throws(()=>workshopBrief(run,{...form,caseId:'exact-deadline',recommendation:'scoped'}),/unresolved assessment/)
  assert.match(workshopBrief(run,{...form,caseId:'exact-deadline',recommendation:'expand'}),/Collect more evidence/)
})
