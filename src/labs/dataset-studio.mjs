import { DATE, CLOCK, ZONE, WORK, VERSION, raw, inspectShape, schedule, evaluate, makeCase, minutes } from './engine.mjs'
import { suiteFor } from './check-library.mjs'

export const schema = 'haq.calendar-dataset'
export const schemaVersion = 1
export const maxBytes = 64 * 1024
export const maxCases = 40
export const profiles = Object.freeze(['outcome', 'interpretation-and-outcome', 'custom'])
const slug = /^[a-z0-9][a-z0-9-]{0,39}$/
const isObj = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const clock = x => typeof x === 'string' && (x === '' || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x))
const cleanText = (x, limit) => typeof x === 'string' && x.trim().length > 0 && x.length <= limit
const origin = 'Authored synthetic fixture'
const work = () => [...WORK]

// Check the reference independently of the candidate scheduler. Each free gap
// contributes at most one earliest eligible grid start to the feasibility test.
function hasReferenceSlot({start,finish,duration},busy) {
  let freeStart=Math.max(WORK[0],start ? minutes(start) : WORK[0])
  const latestFinish=Math.min(WORK[1],finish ? minutes(finish) : WORK[1])
  const fits=freeEnd=>Math.ceil(freeStart/5)*5+duration<=freeEnd
  for(const [a,b] of busy) {
    if(b<=freeStart) continue
    if(fits(Math.min(a,latestFinish))) return true
    freeStart=Math.max(freeStart,b)
    if(freeStart>=latestFinish) return false
  }
  return fits(latestFinish)
}

function normalizeRow(row) {
  if (!isObj(row) || typeof row.id !== 'string' || !slug.test(row.id) || typeof row.family !== 'string' || !slug.test(row.family)) {
    throw new Error('Use lowercase letters, numbers and hyphens for the case ID and family (max 40 characters).')
  }
  if (!cleanText(row.request,300)) throw new Error(row.id + ': write a request under 300 characters.')
  if (!['development','assessment'].includes(row.split)) throw new Error(row.id + ': choose a supported split.')
  if (!Array.isArray(row.busy) || row.busy.length > 12 || row.busy.some(x => !Array.isArray(x) || x.length!==2 ||
      !x.every(y=>Number.isInteger(y)&&y>=WORK[0]&&y<=WORK[1]) || x[0]>=x[1])) {
    throw new Error(row.id + ': busy intervals must be ordered minute ranges within 09:00–18:00.')
  }
  const e=row.expected
  if (!isObj(e) || !clock(e.start) || !clock(e.finish) || !Number.isInteger(e.duration) ||
      e.duration<5 || e.duration>180 || typeof e.proposals!=='boolean' ||
      (e.start && e.finish && minutes(e.start)>=minutes(e.finish))) {
    throw new Error(row.id + ': expected rules need a valid window and a duration from 5 to 180 minutes.')
  }
  const review=row.review
  if (!isObj(review) || !['draft','reviewed'].includes(review.status) ||
      typeof review.reason!=='string' || review.reason.length>500 ||
      (review.status==='reviewed' && !cleanText(review.reason,500))) {
    throw new Error(row.id + ': a reviewed reference needs a reason (max 500 characters).')
  }
  const busy=row.busy.map(x=>[...x]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  if (review.status==='reviewed' && e.proposals && !hasReferenceSlot(e,busy)) {
    throw new Error(row.id + ': the reference requires a suggestion, but no free slot fits the duration and window. Adjust the expectation before marking it reviewed.')
  }
  if (typeof row.artifact!=='string'||row.artifact.length>2000) throw new Error(row.id + ': supply response text of at most 2,000 characters.')
  return {
    id:row.id,family:row.family,split:row.split,request:row.request.trim(),busy,
    expected:{start:e.start,finish:e.finish,duration:e.duration,proposals:e.proposals},
    artifact:row.artifact,review:{status:review.status,reason:review.reason.trim()},
  }
}

export const dataset = (rows,profile='interpretation-and-outcome',suite) => ({schema,schemaVersion,profile,rows,...profile==='custom'&&{suite}})

export function validateDataset(input) {
  if (!isObj(input) || input.schema!==schema || input.schemaVersion!==schemaVersion ||
      !profiles.includes(input.profile) || !Array.isArray(input.rows) || input.rows.length<1 || input.rows.length>maxCases) {
    throw new Error('Use a compatible dataset with 1 to 40 cases and a supported check profile.')
  }
  const rows=input.rows.map(normalizeRow).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)
  if (new Set(rows.map(x=>x.id)).size!==rows.length) throw new Error('Case IDs must be unique.')
  const spec=dataset(rows,input.profile,suiteFor(input.profile,input.suite))
  if (new TextEncoder().encode(JSON.stringify(spec)).length>maxBytes) throw new Error('Dataset exceeds 64 KiB.')
  return spec
}

// Download the same canonical bytes that were checked against the import cap.
export function serializeDataset(input) {
  return JSON.stringify(validateDataset(input))
}

export function importDataset(text) {
  if (typeof text!=='string' || new TextEncoder().encode(text).length>maxBytes) throw new Error('Choose a dataset no larger than 64 KiB.')
  let input
  try {input=JSON.parse(text)} catch {throw new Error('The dataset file is not valid JSON.')}
  return validateDataset(input)
}

// Case families catch labeled near-duplicates; the normalized request is a secondary exact-text guard.
const normalizeRequest = s => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]+/gu,' ').trim()
function leakage(rows) {
  const groups = [['Family', x=>x.family],['Equivalent request text', x=>normalizeRequest(x.request)]]
  return groups.flatMap(([kind,key])=>{
    const by = new Map()
    for(const row of rows) {
      const k=key(row)
      if(!by.has(k)) by.set(k,[])
      by.get(k).push(row)
    }
    return [...by].flatMap(([value,items])=>new Set(items.map(x=>x.split)).size>1
      ? [{kind,value,cases:items.map(x=>x.id)}] : [])
  })
}

function score(row,suite) {
  const e=row.expected
  const scenario=makeCase(row.id,{family:row.family,request:row.request,work:work(),busy:row.busy,rawText:row.artifact,
    expected:{start:e.start ? minutes(e.start) : null, finish:e.finish ? minutes(e.finish) : null,duration:e.duration,proposals:e.proposals}})
  const output=inspectShape(row.artifact)
  const shapeError=output.error??null
  // Schedule from the supplied response, never from the reference labels.
  const slots=shapeError ? null : schedule(output.value,row.busy,scenario.work)
  const selected=suite.checks.map(kind=>({kind}))
  const evidenceIds={raw:row.id+':response',slots:row.id+':slots'}
  const checks=evaluate(scenario,{evidenceIds,shapeError,raw:output.value,slots},selected)
  const status=checks.some(x=>x.verdict==='FAIL')?'FAIL':checks.some(x=>x.verdict==='INCONCLUSIVE'||x.executionStatus==='error')?'INCONCLUSIVE':'PASS'
  return {id:row.id,split:row.split,family:row.family,request:row.request,provenance:origin,label:row.review,
    admission:row.review.status==='reviewed'?'scored':'draft',status:row.review.status==='reviewed'?status:null,
    observation:{raw:output.value??null,slots},checks}
}

export function runDataset(input) {
  const spec=validateDataset(input)
  const suite=suiteFor(spec.profile,spec.suite)
  const conflicts=leakage(spec.rows)
  if (conflicts.length) return {schema,schemaVersion,engineVersion:VERSION,virtualClock:CLOCK,timeZone:ZONE,
    profile:spec.profile,suite,provenance:origin,gate:'BLOCKED',conflicts,summary:null,cases:[]}
  const cases=spec.rows.map(x=>score(x,suite))
  const summary=Object.fromEntries(['development','assessment'].map(split=>{
    const rows=cases.filter(x=>x.split===split)
    return [split,{total:rows.length,scored:rows.filter(x=>x.admission==='scored').length,drafts:rows.filter(x=>x.admission==='draft').length,
      passed:rows.filter(x=>x.status==='PASS').length,failed:rows.filter(x=>x.status==='FAIL').length,inconclusive:rows.filter(x=>x.status==='INCONCLUSIVE').length}]
  }))
  return {schema,schemaVersion,engineVersion:VERSION,virtualClock:CLOCK,timeZone:ZONE,profile:spec.profile,suite,provenance:origin,gate:'RAN',conflicts,summary,cases}
}

export function sampleDataset() {
  const by={id:'finish-by-three',family:'deadline',split:'development',request:'Find me 45 minutes by 3 tomorrow.',busy:[[960,1020]],
    expected:{start:'',finish:'15:00',duration:45,proposals:true},artifact:JSON.stringify(raw({finish_by:'15:00'}),null,2),
    review:{status:'reviewed',reason:'Supplied practice label: the slot must end by 15:00. The sample includes one available block.'}}
  const after={id:'after-three',family:'earliest-start',split:'assessment',request:'Find me 45 minutes after 3 tomorrow.',busy:[[960,1020]],
    expected:{start:'15:00',finish:'',duration:45,proposals:true},artifact:JSON.stringify(raw({not_before:'15:00',after_last:true}),null,2),
    review:{status:'reviewed',reason:'Supplied practice label: a start at or after 15:00 is enough; the request does not say after the last meeting.'}}
  const draft={id:'thirty-minutes',family:'deadline',split:'development',request:'Find me 30 minutes by 3 tomorrow.',busy:[],
    expected:{start:'',finish:'15:00',duration:30,proposals:true},artifact:JSON.stringify(raw({duration:30,finish_by:'15:00',date:DATE}),null,2),
    review:{status:'draft',reason:''}}
  return dataset([by,after,draft])
}
