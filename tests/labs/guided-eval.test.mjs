import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {checkLibrary, fullCheckIds, libraryVersion, normalizeSuite, outcomeCheckIds} from '../../src/labs/check-library.mjs'
import {projectBrief, projectCases, runProject, starterChecks} from '../../src/labs/guided-eval.mjs'
import {importDataset, runDataset, serializeDataset} from '../../src/labs/dataset-studio.mjs'

test('a green outcome suite does not cover a known interpretation fault',()=>{
  const x=runProject()
  assert.equal(x.report.summary.assessment.passed,1)
  assert.equal(x.decision.status,'incomplete')
  assert.ok(x.decision.missing.includes('meaning'))
  assert.deepEqual(x.report.suite.checks,starterChecks)
  const improved=runProject([...starterChecks,'meaning'])
  assert.equal(improved.report.summary.assessment.failed,1)
  assert.equal(improved.decision.status,'hold')
  assert.deepEqual(improved.decision.flagged,['after-three'])
  const cases=[x,improved].map(p=>p.report.cases.find(c=>c.id==='after-three'))
  assert.deepEqual(cases[0].observation,cases[1].observation)
})

test('the authored boundary positive passes and the wrong-duration control fails',()=>{
  const x=runProject(fullCheckIds,['exact-deadline','missed-duration'])
  assert.equal(x.report.summary.assessment.scored,3)
  assert.deepEqual(x.decision.flagged,['after-three','missed-duration'])
  assert.equal(x.report.cases.find(c=>c.id==='exact-deadline').status,'PASS')
  assert.equal(x.report.cases.find(c=>c.id==='exact-deadline').observation.slots[0].end,900)
  assert(Object.values(x.report.summary).every(s=>s.passed+s.failed+s.inconclusive===s.scored))
  const brief=projectBrief(x)
  assert.match(brief,/Check library: haq.calendar-checks\/v1/)
  assert.match(brief,/Cases to investigate: after-three, missed-duration/)
  assert.match(brief,/not production authorization/)
})

test('selection is canonical, closed to custom logic, and always checks readable format',()=>{
  assert.deepEqual(checkLibrary.map(x=>x.id),fullCheckIds)
  assert.deepEqual(normalizeSuite({version:libraryVersion,checks:['meaning','shape']}).checks,['shape','meaning'])
  for(const checks of [['shape','new-code'],['shape','shape'],['meaning'],[]]) {
    assert.throws(()=>normalizeSuite({version:libraryVersion,checks}))
  }
  assert.throws(()=>normalizeSuite({version:'old',checks:['shape']}))
  assert.throws(()=>runProject(fullCheckIds,['unknown']))
  assert.throws(()=>runProject(fullCheckIds,['exact-deadline','exact-deadline']))
  const x=runProject()
  assert.throws(()=>importDataset(JSON.stringify({...x.plan,suite:{version:libraryVersion,checks:['shape','new-code']}})),/Check IDs/)
})

test('the same custom suite replays in Dataset Studio and the existing CLI',()=>{
  const x=runProject([...outcomeCheckIds,'meaning'],['exact-deadline','thirty-minutes'])
  const canonical=serializeDataset({...x.plan,rows:[...x.plan.rows].reverse()})
  const restored=importDataset(canonical)
  assert.deepEqual(restored,x.plan)
  assert.deepEqual(runDataset(restored),x.report)
  const dir=mkdtempSync(join(tmpdir(),'guided-eval-replay-'))
  try{
    const input=join(dir,'project.json')
    writeFileSync(input,canonical)
    const cli=spawnSync(process.execPath,['scripts/run-calendar-dataset.mjs','--run',input],{encoding:'utf8'})
    assert.equal(cli.status,1)
    assert.deepEqual(JSON.parse(cli.stdout),x.report)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('prepared options are in separate case families rather than development lookalikes',()=>{
  const all=projectCases()
  const dev=new Set(all.filter(x=>x.split==='development').map(x=>x.family))
  assert(all.filter(x=>x.split==='assessment').every(x=>!dev.has(x.family)))
  assert.equal(runProject(fullCheckIds,['exact-deadline','thirty-minutes','missed-duration']).report.gate,'RAN')
})
