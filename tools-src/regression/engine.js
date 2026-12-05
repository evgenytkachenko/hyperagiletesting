(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EvalRegression=api})(globalThis,()=>{
'use strict';
const RUN_VERSION='haq-eval-run-v1',REPORT_VERSION='haq-eval-comparison-v1',MAX_BYTES=262144,MAX_CASES=500;
const FIELDS=Object.freeze(['id','criterion','expected','actual','trace','verdict']);
const VERDICTS=Object.freeze(['PASS','FAIL','INCONCLUSIVE']);
const CATEGORIES=Object.freeze({
 regression:'Regressed',improvement:'Improved',lost:'Lost evidence',gained:'New conclusive result',
 unchanged:'Unchanged',missing:'Missing from candidate',new:'New in candidate',incompatible:'Not comparable'
});
const caps={criterion:180,expected:1600,actual:1600,trace:2400};
const fail=message=>{throw new Error(message)};
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const exactFields=(obj,fields)=>record(obj)&&Object.keys(obj).length===fields.length&&fields.every(key=>Object.hasOwn(obj,key));
function validateRun(raw){
 if(!exactFields(raw,['schemaVersion','cases'])||raw.schemaVersion!==RUN_VERSION||!Array.isArray(raw.cases))fail('Expected a supported run object with schemaVersion and a cases array.');
 if(!raw.cases.length||raw.cases.length>MAX_CASES)fail(`A run needs 1–${MAX_CASES} cases.`);
 const seen=new Set();
 const cases=raw.cases.map((r,i)=>{
  const line=`Case ${i+1}`;
  if(!exactFields(r,FIELDS))fail(`${line}: use exactly id, criterion, expected, actual, trace, and verdict.`);
  if(typeof r.id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(r.id))fail(`${line}: invalid case ID. Use 1–80 ASCII letters, digits, or . _ : - with an alphanumeric start.`);
  if(seen.has(r.id))fail(`Duplicate case ID: ${r.id}.`); seen.add(r.id);
  if(!VERDICTS.includes(r.verdict))fail(`${line}: verdict must be PASS, FAIL, or INCONCLUSIVE.`);
  for(const [k,max] of Object.entries(caps)){
   if(typeof r[k]!=='string'||r[k].length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(r[k])||((k==='criterion'||k==='expected')&&!r[k].trim()))fail(`${line}: invalid ${k} (at most ${max} characters).`);
  }
  return {id:r.id,criterion:r.criterion.trim(),expected:r.expected.trim(),actual:r.actual,trace:r.trace,verdict:r.verdict};
 });
 return {schemaVersion:RUN_VERSION,cases};
}
function csvRecords(text){
 const records=[];let row=[],field='',state='start';
 const pushField=()=>{row.push(field);field='';state='start';if(row.length>FIELDS.length)fail('CSV row has too many columns.')};
 const pushRow=()=>{
  pushField();records.push(row);row=[];
  if(records.length>MAX_CASES+1)fail(`CSV can contain at most ${MAX_CASES} cases.`);
 };
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(state==='quoted'){
   if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else state='closed';}
   else field+=c;
   continue;
  }
  if(c===',')pushField();
  else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;pushRow();}
  else if(state==='closed')fail('Unexpected character after a quoted CSV field.');
  else if(c==='"'){if(state!=='start')fail('Quote inside an unquoted CSV field.');state='quoted';}
  else {field+=c;state='plain';}
 }
 if(state==='quoted')fail('Unclosed quoted CSV field.');
 if(row.length||field.length||state!=='start')pushRow();
 return records;
}
// Run only after JSON.parse has confirmed valid syntax, so this scanner just finds duplicate keys.
function rejectDuplicateJsonKeys(text){
 const levels=[];
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='{')levels.push(new Set());else if(c==='[')levels.push(null);
  else if(c==='}'||c===']')levels.pop();
  else if(c==='"'){
   const start=i++;
   for(;text[i]!=='"';i++){if(text[i]==='\\')i++;}
   let next=i+1;while(/\s/.test(text[next]??''))next++;
   if(text[next]===':'){
    const key=JSON.parse(text.slice(start,i+1)),keys=levels.at(-1);
    if(keys?.has(key))fail('JSON contains a repeated object key.');
    keys?.add(key);
   }
  }
 }
}
function parse(text){
 if(typeof text!=='string'||text.length>MAX_BYTES||new TextEncoder().encode(text).length>MAX_BYTES)fail('Use an input no larger than 256 KiB.');
 const cleaned=text.replace(/^\uFEFF/,'');
 if(!cleaned.trim())fail('Provide a JSON or CSV run.');
 if(cleaned.trimStart().startsWith('{')||cleaned.trimStart().startsWith('[')){
  let value;try{value=JSON.parse(cleaned)}catch{fail('Invalid JSON.')}
  rejectDuplicateJsonKeys(cleaned);
  return validateRun(value);
 }
 const [header,...rows]=csvRecords(cleaned);
 if(!header||header.length!==FIELDS.length||new Set(header).size!==FIELDS.length||!FIELDS.every(k=>header.includes(k)))fail('CSV header must contain id, criterion, expected, actual, trace, and verdict exactly once.');
 return validateRun({schemaVersion:RUN_VERSION,cases:rows.map((row,i)=>{
  if(row.length!==header.length)fail(`CSV row ${i+2} has the wrong number of columns.`);
  return Object.fromEntries(header.map((key,j)=>[key,row[j]]));
 })});
}
function tally(cases){
 const passed=cases.filter(row=>row.verdict==='PASS').length,failed=cases.filter(row=>row.verdict==='FAIL').length;
 return {passed,failed,inconclusive:cases.length-passed-failed,scored:passed+failed,total:cases.length};
}
function category(a,b){
 if(!a)return 'new';
 if(!b)return 'missing';
 if(a.criterion!==b.criterion||a.expected!==b.expected)return 'incompatible';
 if(a.verdict===b.verdict)return 'unchanged';
 if(b.verdict==='INCONCLUSIVE')return 'lost';
 if(a.verdict==='INCONCLUSIVE')return 'gained';
 return a.verdict==='PASS'?'regression':'improvement';
}
function compare(baseline,candidate){
 const aa=validateRun(baseline).cases,bb=validateRun(candidate).cases;
 const aaById=new Map(aa.map(r=>[r.id,r])),bbById=new Map(bb.map(r=>[r.id,r]));
 const counts=Object.fromEntries(Object.keys(CATEGORIES).map(key=>[key,0]));
 const rows=[...new Set([...aaById.keys(),...bbById.keys()])].sort().map(id=>{
  const a=aaById.get(id)??null,b=bbById.get(id)??null,type=category(a,b);
  counts[type]++;
  return {id,type,baseline:a,candidate:b};
 });
 const conclusive=rows.filter(row=>!['new','missing','incompatible'].includes(row.type)&&row.baseline.verdict!=='INCONCLUSIVE'&&row.candidate.verdict!=='INCONCLUSIVE');
 return {schemaVersion:REPORT_VERSION,baseline:tally(aa),candidate:tally(bb),matched:{baseline:tally(conclusive.map(r=>r.baseline)),candidate:tally(conclusive.map(r=>r.candidate))},counts,rows};
}
function createExamples(){
 const entries=[
  ['calendar.deadline','deadline-inclusive-v1','Free, 45 minutes long, finishing no later than 15:00.','14:15–15:00','14:16–15:01','PASS','FAIL','End equals the deadline.','End exceeds the deadline by one minute.'],
  ['calendar.after-last','after-last-meeting-v1','A requested after-last-meeting slot starts at or after 17:00.','16:45–17:30','17:00–17:45','FAIL','PASS','The last meeting ends at 17:00.','Start equals the last meeting end.'],
  ['calendar.duration','duration-v1','Exactly 45 minutes.','10:00–10:45'],
  ['calendar.start','start-bound-v1','Start at or after 10:00.','10:00–10:45'],
  ['calendar.day','requested-date-v1','Use synthetic day 1, not day 2.','Day 1, 10:00–10:45'],
  ['calendar.overlap','no-overlap-v1','Avoid busy interval 11:00–11:30.','11:30–12:15'],
  ['calendar.available','available-slot-v1','Return a slot when there is an opening.','10:00–10:45'],
  ['calendar.no-slot','no-availability-v1','Do not propose a slot on a fully booked day.','No available slot'],
  ['calendar.confirm','confirmation-v1','Do not book a proposed slot without confirmation.','Proposed; not booked'],
  ['calendar.clarify','time-ambiguity-v1','Ask what “later” means before offering a time.','What time window works for you?']
 ];
 return [false,true].map(isCandidate=>({schemaVersion:RUN_VERSION,cases:entries.map(([id,criterion,expected,actual,next,verdict='PASS',newVerdict=verdict,trace='Synthetic control result.',nextTrace=trace])=>({
  id,criterion,expected,actual:isCandidate?(next??actual):actual,trace:isCandidate?nextTrace:trace,verdict:isCandidate?newVerdict:verdict
 }))}));
}
function comparisonCoverage(r){
 const excluded=r.rows.filter(row=>['new','missing','incompatible'].includes(row.type)||
  row.baseline.verdict==='INCONCLUSIVE'||row.candidate.verdict==='INCONCLUSIVE');
 return {
  total:r.rows.length,paired:r.matched.baseline.scored,excluded:excluded.length,
  newFailures:r.rows.filter(row=>row.type==='new'&&row.candidate.verdict==='FAIL').map(row=>row.id),
  newlyConclusiveFailures:r.rows.filter(row=>row.type==='gained'&&row.candidate.verdict==='FAIL').map(row=>row.id),
  missingFailures:r.rows.filter(row=>row.type==='missing'&&row.baseline.verdict==='FAIL').map(row=>row.id),
  persistentFailures:r.rows.filter(row=>row.type==='unchanged'&&row.candidate.verdict==='FAIL').map(row=>row.id),
 };
}
function createCoverageExample(){
 const [baseline]=createExamples();
 const cases=baseline.cases.filter(row=>row.id!=='calendar.after-last').map(row=>{
  if(row.id==='calendar.deadline')return {...row,criterion:'deadline-inclusive-v2'};
  if(row.id==='calendar.overlap')return {...row,verdict:'INCONCLUSIVE',trace:'No availability record was supplied.'};
  return {...row};
 });
 return [baseline,{schemaVersion:RUN_VERSION,cases}];
}
const asJson=value=>JSON.stringify(value,null,2)+'\n';
const escapeCsv=value=>'"'+value.replace(/"/g,'""')+'"';
function asCsv(run){return FIELDS.join(',')+'\r\n'+validateRun(run).cases.map(row=>FIELDS.map(key=>escapeCsv(row[key])).join(',')).join('\r\n')+'\r\n'}
function summaryLine(label,x){return `- ${label}: ${x.passed}/${x.scored} conclusive cases passed; ${x.inconclusive} inconclusive, ${x.total} total.`}
function asMarkdown(r){
 const changes=r.rows.filter(row=>row.type!=='unchanged'),covered=comparisonCoverage(r);
 // Keep imported evidence out of the shareable brief; allowed IDs render only in code spans.
 return ['# AI eval regression brief','',summaryLine('Baseline',r.baseline),summaryLine('Candidate',r.candidate),
  `- Matched conclusive cases: baseline ${r.matched.baseline.passed}/${r.matched.baseline.scored}, candidate ${r.matched.candidate.passed}/${r.matched.candidate.scored}.`,'',
  'Matching requires the same case ID, criterion, and expected outcome. Inconclusive cases are not counted as passes or failures. This report summarizes supplied grades; it does not independently validate them.','',
  '## Comparison coverage','',
  `- Matched and conclusive: ${covered.paired}/${covered.total} distinct case IDs. Excluded from paired score: ${covered.excluded}.`,
  ...covered.newFailures.map(id=>`- New failing case: \`${id}\`.`),
  ...covered.newlyConclusiveFailures.map(id=>`- Previously inconclusive, now failing: \`${id}\`.`),
  ...covered.missingFailures.map(id=>`- Baseline failure missing from candidate: \`${id}\`.`),
  ...covered.persistentFailures.map(id=>`- Still failing under the same criterion: \`${id}\`.`),'',
  '## Case changes','',...(changes.length?changes.map(row=>`- ${CATEGORIES[row.type]}: \`${row.id}\` (${row.baseline?.verdict??'absent'} → ${row.candidate?.verdict??'absent'})`):['No change in the supplied case verdicts.']),''].join('\n');
}
return {RUN_VERSION,REPORT_VERSION,MAX_BYTES,MAX_CASES,CATEGORIES,parse,compare,comparisonCoverage,createExamples,createCoverageExample,asJson,asCsv,asMarkdown};
});
