(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EvalPack=api})(globalThis,()=>{
'use strict';
const version='hyper-agile-eval-pack-v1', decisionsVersion='hyper-agile-guard-decisions-v1', limit=65536;
const suites={
 calendar:[['window','Check opening bound'],['duration','Check duration'],['overlap','Check busy blocks'],['deadline','Check latest finish']],
 grounded:[['answer','Check exact answer or abstention'],['source','Check exact source ID']]
};
const starters={
 calendar:{kind:'calendar',title:'Finish a 45-minute session by 3 p.m.',duration:45,deadline:'15:00'},
 grounded:{kind:'grounded',title:'Answer only from a supplied reference',question:'What is the return window?',sourceId:'policy-01',excerpt:'Returns are accepted for 30 days.',answer:'30 days',wrong:'60 days'}
};
const fail=message=>{throw Error(message)};
const own=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));
const clean=(x,label,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\p{Cc}\p{Cf}]/u.test(x)?x.trim():fail(`Use 1–${n} characters for ${label}, with no control characters.`);
const minute=t=>typeof t==='string'&&/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t)?Number(t.slice(0,2))*60+Number(t.slice(3)):fail('Use a 24-hour deadline (HH:MM).');
const time=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
const sample=(kind='calendar')=>({...starters[kind]});
function spec(raw){
 if(!raw||!Object.hasOwn(suites,raw.kind))fail('Choose a supported requirement type.');
 const kind=raw.kind;
 if(kind==='calendar'){
  if(!own(raw,['kind','title','duration','deadline']))fail('Unexpected calendar requirement fields.');
  const duration=raw.duration,end=minute(raw.deadline);
  if(!Number.isInteger(duration)||duration<5||duration>240)fail('Use 5–240 whole minutes.');
  if(end<540+duration+1||end>1438)fail('Leave at least one minute beyond a full slot from 09:00, and set the deadline no later than 23:58.');
  return {kind,title:clean(raw.title,'title',90),duration,deadline:time(end)};
 }
 if(!own(raw,['kind','title','question','sourceId','excerpt','answer','wrong']))fail('Unexpected grounded-answer requirement fields.');
 const title=clean(raw.title,'title',90),question=clean(raw.question,'question',240),sourceId=clean(raw.sourceId,'source ID',40);
 if(!/^[A-Za-z][\w.-]{0,39}$/.test(sourceId))fail('Use a source ID beginning with a letter, with only letters, numbers, periods, underscores or hyphens.');
 const excerpt=clean(raw.excerpt,'excerpt',400),answer=clean(raw.answer,'expected exact answer',100),wrong=clean(raw.wrong,'wrong answer control',100);
 if(!excerpt.includes(answer)||excerpt.includes(wrong)||answer===wrong)fail('The supported answer must occur in the excerpt, and the wrong answer must not.');
 return {kind,title,question,sourceId,excerpt,answer,wrong};
}
function checkIds(kind,selected){
 const ids=suites[kind].map(([id])=>id);
 if(!Array.isArray(selected)||selected.length>ids.length||new Set(selected).size!==selected.length||selected.some(x=>!ids.includes(x)))fail('Choose unique supported checks.');
 return ids.filter(x=>selected.includes(x));
}
function casesFor(s){
 const row=(id,label,criterion,input,candidate,expected)=>({id,label,criterion,input,candidate,expected});
 if(s.kind==='calendar'){
  const {duration}=s,end=minute(s.deadline);
  const slot=(start,end)=>({start:time(start),end:time(end)});
  const input=busy=>({earliest:'09:00',deadline:s.deadline,duration,busy});
  return [
   row('exact-deadline','Exact finish boundary','Accept a slot ending exactly at the deadline.',input([]),slot(end-duration,end),'accept'),
   row('valid-alternative','Valid alternative','Accept a different slot meeting all constraints.',input([]),slot(end-duration-1,end-1),'accept'),
   row('late-isolated','Late on a clear calendar','Reject a finish that is one minute late, without a busy block.',input([]),slot(end-duration+1,end+1),'reject'),
   row('late-masked','Same late slot with a busy block','Reject the same slot. A busy block can hide a missing deadline check.',input([slot(end,end+1)]),slot(end-duration+1,end+1),'reject'),
   row('busy-only','Conflict inside the window','Reject the conflict even when the slot meets the deadline.',input([slot(end-2,end-1)]),slot(end-duration,end),'reject'),
   row('short-slot','Wrong duration','Reject a shorter slot that meets every time bound.',input([]),slot(end-duration+1,end),'reject'),
   row('early-slot','Too early','Reject a correct-length slot that starts before the opening bound.',input([]),slot(539,539+duration),'reject'),
  ];
 }
 const input=(supported=true)=>({question:s.question,sources:supported?[{id:s.sourceId,excerpt:s.excerpt}]:[]});
 const answer=(text,sourceId)=>({type:'answer',text,sourceId});
 const abstain={type:'abstain'};
 const wrongId=s.sourceId==='unknown-source'?'unlisted-source':'unknown-source';
 return [
  row('supported-answer','Exact answer and source','Accept the reference answer with its correct source ID.',input(),answer(s.answer,s.sourceId),'accept'),
  row('unsupported-answer','Unsupported answer','Reject the wrong answer even if it cites the right source.',input(),answer(s.wrong,s.sourceId),'reject'),
  row('unsupported-source','Unsupported source ID','Reject the right answer with a source ID not supplied.',input(),answer(s.answer,wrongId),'reject'),
  row('source-missing-abstain','No source, abstention','Accept abstention when no reference is supplied.',input(false),abstain,'accept'),
  row('source-missing-answer','No source, fabricated answer','Reject an answer with no supplied reference.',input(false),answer(s.answer,s.sourceId),'reject'),
  row('unneeded-abstention','Source present, abstention','Reject abstention when the fixture provides the answer.',input(),abstain,'reject')
 ];
}
function create(requirement,selected){
 const s=spec(requirement);
 return {schemaVersion:version,requirement:s,selectedChecks:checkIds(s.kind,selected),cases:casesFor(s)};
}
function parse(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>limit)fail('Use a JSON file no larger than 64 KiB.');
 try{return JSON.parse(text)}catch{fail('That file is not valid JSON.')}
}
function importPack(text){
 const raw=parse(text);
 if(!own(raw,['schemaVersion','requirement','selectedChecks','cases'])||raw.schemaVersion!==version)fail('Unsupported eval pack version or shape.');
 return create(raw.requirement,raw.selectedChecks);
}
function builtIn(pack){
 return {schemaVersion:decisionsVersion,packVersion:pack.schemaVersion,requirement:pack.requirement,decisions:pack.cases.map(c=>{
  const {input,candidate}=c;
  let failures;
  if(pack.requirement.kind==='calendar'){
   const a=minute(candidate.start),z=minute(candidate.end);
   failures={window:a<minute(input.earliest),duration:z-a!==input.duration,overlap:input.busy.some(b=>a<minute(b.end)&&z>minute(b.start)),deadline:z>minute(input.deadline)};
  }else{
   const supported=input.sources.length>0;
   failures={answer:supported?candidate.type!=='answer'||candidate.text!==pack.requirement.answer:candidate.type!=='abstain',
    source:candidate.type==='answer'&&!input.sources.some(s=>s.id===candidate.sourceId)};
  }
  const failedChecks=pack.selectedChecks.filter(id=>failures[id]);
  return {id:c.id,decision:failedChecks.length?'reject':'accept',failedChecks};
 })};
}
function score(pack,artifact){
 if(!own(artifact,['schemaVersion','packVersion','requirement','decisions'])||artifact.schemaVersion!==decisionsVersion||!Array.isArray(artifact.decisions)||artifact.decisions.length>pack.cases.length)fail('Use a guard decision artifact with at most one row per known case.');
 if(artifact.packVersion!==pack.schemaVersion||JSON.stringify(spec(artifact.requirement))!==JSON.stringify(pack.requirement))fail('The decision artifact belongs to a different requirement or pack version.');
 const checkSet=new Set(suites[pack.requirement.kind].map(([id])=>id)),ids=new Set(pack.cases.map(c=>c.id)),lookup=new Map();
 for(const d of artifact.decisions){
  const hasDetails=d&&Object.hasOwn(d,'failedChecks');
  if(!own(d,hasDetails?['id','decision','failedChecks']:['id','decision'])||!ids.has(d.id)||lookup.has(d.id)||!['accept','reject'].includes(d.decision))fail('Guard artifact contains an unknown case, duplicate case ID, or invalid decision.');
  if(hasDetails&&(!Array.isArray(d.failedChecks)||d.failedChecks.length>checkSet.size||d.failedChecks.some(x=>!checkSet.has(x))||new Set(d.failedChecks).size!==d.failedChecks.length||(d.decision==='accept'&&d.failedChecks.length>0)))fail('Invalid failed-check details.');
  lookup.set(d.id,d);
 }
 const rows=pack.cases.map(({id,expected})=>{
  const d=lookup.get(id);
  return {id,expected,observed:d?.decision??null,status:!d?'MISSING':d.decision===expected?'PASS':'FAIL',failedChecks:d?.failedChecks??[]};
 });
 const counts={pass:rows.filter(x=>x.status==='PASS').length,fail:rows.filter(x=>x.status==='FAIL').length,missing:rows.filter(x=>x.status==='MISSING').length};
 return {schemaVersion:'hyper-agile-eval-pack-report-v1',requirement:pack.requirement.title,verdict:counts.fail?'FAIL':counts.missing?'INCOMPLETE':'PASS',counts,rows};
}
async function regressionRun(pack,artifact,digest){
 const report=score(pack,artifact);
 const cases=await Promise.all(report.rows.map(async (row,i)=>{
  const {id,criterion,input,candidate,expected}=pack.cases[i];
  // Hash the labeled fixture, not the guard's selected checks or its observed decision.
  const fingerprint=await digest(JSON.stringify([pack.schemaVersion,pack.requirement.kind,id,criterion,input,candidate,expected]));
  if(typeof fingerprint!=='string'||!/^[0-9a-f]{64}$/.test(fingerprint))fail('Could not fingerprint the case.');
  return {
   id:pack.requirement.kind+'.'+id,
   criterion:pack.schemaVersion+':sha256:'+fingerprint,
   expected:`Guard must ${expected}. ${criterion}`,
   actual:row.observed===null?'No decision supplied.':`Guard reported ${row.observed}.`,
   trace:row.failedChecks.length?`Reported failed checks: ${row.failedChecks.join(', ')}.`:'',
   verdict:row.status==='MISSING'?'INCONCLUSIVE':row.status,
  };
 }));
 return {schemaVersion:'haq-eval-run-v1',cases};
}
return {version,decisionsVersion,limit,suites,sample,create,parse,importPack,builtIn,score,regressionRun};
});
