import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync, writeFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {dataset, importDataset, runDataset, sampleDataset, serializeDataset, validateDataset} from '../../src/labs/dataset-studio.mjs'

test('profile isolates a supported or invented constraint without changing observed slots',()=>{
  const spec=sampleDataset()
  const strict=runDataset(spec), outcomes=runDataset({...spec,profile:'outcome'})
  assert.equal(strict.gate,'RAN')
  assert.equal(strict.summary.assessment.failed,1)
  assert.equal(outcomes.summary.assessment.passed,1)
  const [a,b]=[strict,outcomes].map(x=>x.cases.find(c=>c.id==='after-three'))
  assert.deepEqual(a.observation,b.observation)
  assert.equal(a.observation.slots[0].start,1020)
  assert.equal(a.checks.find(c=>c.kind==='meaning').verdict,'FAIL')
  assert.equal(a.checks.find(c=>c.kind==='start').verdict,'PASS')
})

test('assessment leakage is caught by family and normalized wording independently',()=>{
  const spec=sampleDataset(), [by,after]=spec.rows
  const cases=[by,{...after,family:by.family}]
  const sameFamily=runDataset(dataset(cases))
  assert.equal(sameFamily.gate,'BLOCKED')
  assert.equal(sameFamily.summary,null)
  assert.deepEqual(sameFamily.conflicts.map(x=>x.kind),['Family'])
  const sameText=runDataset(dataset([by,{...after,request:'FIND ME 45 minutes BY 3 tomorrow!'}]))
  assert.equal(sameText.gate,'BLOCKED')
  assert.deepEqual(sameText.conflicts.map(x=>x.kind),['Equivalent request text'])
})

test('drafts have reasons and computed checks but do not inflate the published denominator',()=>{
  const spec=sampleDataset()
  const run=runDataset(spec)
  assert.deepEqual(run.summary.development,{total:2,scored:1,drafts:1,passed:1,failed:0,inconclusive:0})
  assert.equal(run.cases.find(x=>x.id==='thirty-minutes').status,null)
  const reviewed={...spec.rows[2],review:{status:'reviewed',reason:'Expected duration and deadline verified against request.'}}
  assert.equal(runDataset(dataset([reviewed])).summary.development.passed,1)
  assert.throws(()=>validateDataset(dataset([{...reviewed,review:{status:'reviewed',reason:' '}}])),/needs a reason/)
})

test('input from a candidate cannot affect independent expected duration and boundaries',()=>{
  const [row]=sampleDataset().rows
  let packet=JSON.parse(row.artifact)
  let evaluated=runDataset(dataset([{...row,artifact:JSON.stringify({...packet,finish_by:'21:00'})}])).cases[0]
  assert.equal(evaluated.checks.find(c=>c.kind==='meaning').verdict,'FAIL')
  packet={...packet,duration:30}
  evaluated=runDataset(dataset([{...row,artifact:JSON.stringify(packet)}])).cases[0]
  assert.equal(evaluated.checks.find(c=>c.kind==='duration').verdict,'FAIL')
  assert.equal(runDataset(dataset([{...row,artifact:'not json'}])).cases[0].status,'FAIL')
  assert.equal(runDataset(dataset([{...row,artifact:JSON.stringify({...packet,not_before:'16:00'})}])).cases[0].checks.find(c=>c.kind==='collection').verdict,'FAIL')
})

test('requires labeled no-option case and does not mis-grade non-applicable slot assertions',()=>{
  const [row]=sampleDataset().rows
  const blocked={...row,busy:[[540,1080]], expected:{...row.expected,proposals:false}}
  const result=runDataset(dataset([blocked])).cases[0]
  assert.equal(result.status,'PASS')
  assert.equal(result.checks.find(c=>c.kind==='collection').verdict,'PASS')
  assert.equal(result.checks.find(c=>c.kind==='duration').executionStatus,'skipped')
})

test('bounded imports reject duplicate IDs and restore only inputs, not stored scores',()=>{
  const spec=sampleDataset()
  const untrusted={...spec,summary:{passed:999},rows:spec.rows.map(x=>({...x,status:'PASS'}))}
  assert.deepEqual(runDataset(importDataset(JSON.stringify(untrusted))),runDataset(spec))
  assert.throws(()=>validateDataset(dataset([spec.rows[0],spec.rows[0]])),/unique/)
  assert.throws(()=>importDataset(' '.repeat(65537)),/64 KiB/)
  assert.throws(()=>validateDataset({...spec,schemaVersion:2}),/compatible/)
  assert.throws(()=>validateDataset(dataset([{...spec.rows[0],busy:[[800,799]]}])),/busy/)
})

test('CLI uses the identical engine, stable ordering, and separate exit codes for failure and stale data',()=>{
  const dir=mkdtempSync(join(tmpdir(),'dataset-replay-'))
  try{
    const spec=sampleDataset(), file=join(dir,'dataset.json')
    const cli=()=>spawnSync(process.execPath,['scripts/run-calendar-dataset.mjs','--run',file],{encoding:'utf8',env:{...process.env,TZ:'Asia/Tokyo'}})
    writeFileSync(file,JSON.stringify({...spec,rows:[...spec.rows].reverse()}))
    const r=cli()
    assert.equal(r.status,1,r.stderr)
    assert.deepEqual(JSON.parse(r.stdout),runDataset(spec))
    writeFileSync(file,JSON.stringify({...spec,profile:'outcome'}))
    assert.equal(cli().status,0)
    writeFileSync(file,JSON.stringify(dataset([spec.rows[2]])))
    assert.equal(cli().status,2)
    writeFileSync(file,JSON.stringify({...spec,schemaVersion:2}))
    assert.equal(cli().status,2)
  }finally{rmSync(dir,{recursive:true,force:true})}
})

test('near-limit accepted datasets serialize to the same bytes accepted on reimport',()=>{
  const spec=sampleDataset(),row=spec.rows[0]
  const rows=Array.from({length:40},(_,i)=>({...row,id:'near-'+i,artifact:row.artifact.padEnd(1100,' ')}))
  const input={...spec,rows}
  const pretty=JSON.stringify(validateDataset(input),null,2)
  assert.ok(Buffer.byteLength(pretty)>65536)
  assert.throws(()=>importDataset(pretty),/64 KiB/)
  const compact=serializeDataset(input)
  assert.ok(Buffer.byteLength(compact)>56000 && Buffer.byteLength(compact)<=65536)
  assert.deepEqual(importDataset(compact),validateDataset(input))
})

test('reviewed labels requiring a slot need a feasible free gap but drafts stay editable',()=>{
  const [row]=sampleDataset().rows
  const make=(start,finish,busy=[],proposals=true)=>({...row,busy,expected:{start,finish,duration:45,proposals}})
  const impossible=make('15:00','15:30')
  assert.throws(()=>validateDataset(dataset([impossible])),/no free slot fits/)
  assert.throws(()=>validateDataset(dataset([make('15:01','15:46')])),/no free slot fits/)
  assert.throws(()=>validateDataset(dataset([make('15:00','16:30',[[947,960],[930,945],[900,935]])])),/no free slot fits/)
  assert.doesNotThrow(()=>validateDataset(dataset([make('15:00','15:45')])))
  assert.doesNotThrow(()=>validateDataset(dataset([make('15:00','16:45',[[930,960],[900,940]])])))
  assert.doesNotThrow(()=>validateDataset(dataset([{...impossible,review:{status:'draft',reason:''}}])))
  assert.doesNotThrow(()=>validateDataset(dataset([make('15:00','15:30',[],false)])))
})
