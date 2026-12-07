import { raw } from './engine.mjs'
import { checkLibrary, fullCheckIds, libraryVersion, normalizeSuite } from './check-library.mjs'
import { dataset, runDataset, sampleDataset, validateDataset } from './dataset-studio.mjs'

export const projectVersion='haq.calendar-eval-project/v1'
export const starterChecks=Object.freeze(['shape','collection','duration','clear'])
const optionalIds=['thirty-minutes','exact-deadline','missed-duration']
const reviewed=reason=>({status:'reviewed',reason})

function projectRows() {
  const [clean,extra,draft]=sampleDataset().rows
  return [
    clean,extra,
    {...draft,review:reviewed('Duration and deadline were compared with the authored request.')},
    {id:'exact-deadline',family:'exact-deadline',split:'assessment',request:'Find 45 free minutes tomorrow between 2:15 and 3 p.m.',
      busy:[[900,960]],expected:{start:'14:15',finish:'15:00',duration:45,proposals:true},
      artifact:JSON.stringify(raw({not_before:'14:15',finish_by:'15:00'})),
      review:reviewed('A slot ending at 15:00 satisfies an inclusive deadline and does not overlap the following block.')},
    {id:'missed-duration',family:'window-duration',split:'assessment',request:'Find 30 free minutes between noon and 2 p.m. tomorrow.',
      busy:[[720,750]],expected:{start:'12:00',finish:'14:00',duration:30,proposals:true},
      artifact:JSON.stringify(raw({not_before:'12:00',finish_by:'14:00',duration:45})),
      review:reviewed('The requested length is 30 minutes, not 45 minutes, even if the proposed time is free.')},
  ]
}
export function projectCases() {
  return projectRows().map(x=>({...x,optional:optionalIds.includes(x.id)}))
}
export function projectPlan(checks=starterChecks,optional=[]) {
  if(!Array.isArray(optional)||optional.length>optionalIds.length || new Set(optional).size!==optional.length||
      optional.some(id=>!optionalIds.includes(id))) throw Error('Choose prepared extra cases from this project.')
  const selected=projectCases().filter(row=>!row.optional||optional.includes(row.id))
  return validateDataset(dataset(selected,'custom',normalizeSuite({version:libraryVersion,checks})))
}

function assessmentDecision(report) {
  const missing=fullCheckIds.filter(id=>!report.suite.checks.includes(id))
  const flagged=report.cases.filter(x=>x.status==='FAIL'||x.status==='INCONCLUSIVE')
  if(report.gate!=='RAN'||!report.summary?.assessment.scored) return {status:'incomplete',label:'Gather evidence',reason:'No scored assessment cases are available.',flagged:[],missing}
  const ids=flagged.map(x=>x.id)
  if(ids.length) return {status:'hold',label:'Investigate before proceeding',reason:'The selected checks found a failure or inconclusive result. Inspect the failed assertion and the supplied response.',flagged:ids,missing}
  if(missing.length) return {status:'incomplete',label:'A green score is not enough',reason:'No selected check failed, but this suite leaves requirements untested. Add checks and re-run before drawing a conclusion.',flagged:[],missing}
  return {status:'scoped',label:'Only the sampled evidence is supported',reason:'This exercise cannot authorize a release, even if all selected checks pass.',flagged:[],missing:[]}
}
export function runProject(checks,optional) {
  const plan=projectPlan(checks,optional)
  const report=runDataset(plan)
  return {version:projectVersion,plan,report,decision:assessmentDecision(report)}
}
export function projectBrief(run) {
  const {plan,decision,report}=run
  const list=ids=>ids.length?ids.map(id=>checkLibrary.find(c=>c.id===id)?.label??id).join(', '):'None in this exercise'
  return [
    '# Calendar assistant · practice decision brief','','Recommendation: '+decision.label,decision.reason,'',
    'Check library: '+plan.suite.version,'Selected checks: '+list(plan.suite.checks),
    'Unchecked requirements: '+list(decision.missing),'',
    ...Object.entries(report.summary??{}).map(([name,s])=>name+': '+s.scored+' scored, '+s.passed+' passed, '+s.failed+' failed, '+s.inconclusive+' inconclusive.'),
    'Cases to investigate: '+(decision.flagged.join(', ')||'None identified by the selected checks'), '',
    'Next: '+(decision.status==='hold'?'Inspect the cases above; turn the violated requirement into a regression check.':'Expand evidence before deciding outside this exercise.'),
    '', 'Synthetic, read-only exercise. A passing score is not production authorization.', '',
  ].join('\n')
}
