(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ScenarioStudio=api})(globalThis,()=>{
'use strict';
const version='calendar-scenario-v1',MAX_BYTES=32768;
const checks=Object.freeze([
 ['offered','Offer at least one slot'],['day','Use the requested day'],['duration','Match the requested duration'],
 ['start','Start at or after the opening bound'],['deadline','Finish at or before the deadline'],['overlap','Avoid every busy block'],
].map(Object.freeze));
const sample=Object.freeze({title:'Finish by 3 p.m.',duration:45,earliest:'10:00',deadline:'15:00',busy:[['11:00','11:30']]});
const fail=message=>{throw Error(message)};
const own=(x,keys)=>x && typeof x==='object' && !Array.isArray(x) && Object.keys(x).length===keys.length && keys.every(k=>Object.hasOwn(x,k));
function minutes(time){
 if(typeof time!=='string'||!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time))fail('Use 24-hour HH:MM times, between 00:00 and 23:59.');
 return Number(time.slice(0,2))*60+Number(time.slice(3));
}
const time=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
function configure(x){
 if(!own(x,['title','duration','earliest','deadline','busy']))fail('Unexpected or missing scenario fields.');
 if(typeof x.title!=='string'||!x.title.trim()||x.title.length>90||/[\p{Cc}]/u.test(x.title))fail('Use a short scenario title (1–90 characters).');
 if(!Number.isInteger(x.duration)||x.duration<1||x.duration>480)fail('Duration must be 1–480 whole minutes.');
 const start=minutes(x.earliest),end=minutes(x.deadline);
 if(end-start<x.duration)fail('The requested time window is too short.');
 if(!Array.isArray(x.busy)||x.busy.length>12)fail('Use at most 12 busy blocks.');
 const busy=x.busy.map(b=>{
  if(!Array.isArray(b)||b.length!==2)fail('Each busy block needs a start and end.');
  const [a,z]=b.map(minutes);
  if(a>=z)fail('A busy block must end after it starts on the same day.');
  return [a,z];
 }).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 return {scenario:{title:x.title.trim(),duration:x.duration,earliest:time(start),deadline:time(end),busy:busy.map(b=>b.map(time))},start,end,busy};
}
function selected(ids){
 if(!Array.isArray(ids)||ids.length>checks.length||new Set(ids).size!==ids.length||ids.some(id=>!checks.some(c=>c[0]===id)))fail('Use unique, supported checks.');
 return checks.map(x=>x[0]).filter(x=>ids.includes(x));
}
const overlaps=(a,z,busy)=>busy.some(([from,to])=>a<to&&z>from);
function grade(data,slots,ids){
 const {scenario,start,end,busy}=data;
 const verdicts={
  offered:slots.length>0,day:slots.every(s=>s.day===1),
  duration:slots.every(s=>s.end-s.start===scenario.duration),
  start:slots.every(s=>s.start>=start),deadline:slots.every(s=>s.end<=end),
  overlap:slots.every(s=>!overlaps(s.start,s.end,busy)),
 };
 const results=ids.map(id=>({id,verdict:verdicts[id]?'PASS':'FAIL'}));
 return {verdict:!ids.length?'NOT SCORED':results.some(r=>r.verdict==='FAIL')?'FAIL':'PASS',checks:results};
}
const slot=(start,end,day=1)=>({start,end,day});
function execute(input,chosen){
 const data=configure(input),ids=selected(chosen),{scenario,start,end,busy}=data,d=scenario.duration;
 // Schedule by removing merged busy ranges; grade separately by checking each returned slot.
 const gaps=[];
 let cursor=start;
 for(const [a,b] of busy){
  if(b<=cursor)continue;
  if(a>=end)break;
  if(a>cursor)gaps.push([cursor,a]);
  cursor=Math.max(cursor,b);
 }
 if(cursor<end)gaps.push([cursor,end]);
 const fit=gaps.filter(([a,b])=>b-a>=d);
 if(!fit.length)fail('No valid slot fits this scenario. This exercise needs at least one known-good option.');
 const known=slot(fit[0][0],fit[0][0]+d);
 const last=fit.at(-1)[1], alternate=slot(last-d,last);
 const overlapStart=busy.flatMap(([a,b])=>{
  const s=Math.max(start,a-d+1);
  return s<=Math.min(end-d,b-1)?[s]:[];
 })[0];
 const shiftedStart=start-1,tooLate=end+1;
 const controls=[['reference','First valid slot',known],['alternate','Another valid slot',alternate===known||alternate.start===known.start?null:alternate]];
 const mutants=[
  ['late','Ends one minute after the deadline',tooLate<1440?slot(tooLate-d,tooLate):null],
  ['early','Starts one minute too early',shiftedStart>=0?slot(shiftedStart,shiftedStart+d):null],
  ['busy','Overlaps a busy block',overlapStart===undefined?null:slot(overlapStart,overlapStart+d)],
  ['duration','Wrong duration',known.end+1<1440?slot(known.start,known.end+1):null],
  ['day','Wrong day',slot(known.start,known.end,2)],
  ['empty','No slot despite availability',[]],
 ];
 const pack=(entry,isControl)=>{
  const [id,label,candidate]=entry;
  if(candidate===null)return {id,label,status:'NOT APPLICABLE',slot:null,checks:[]};
  const options=Array.isArray(candidate)?candidate:[candidate];
  const g=grade(data,options,ids);
  const status=g.verdict==='NOT SCORED'?g.verdict:isControl?(g.verdict==='PASS'?'CONTROL PASSED':'CONTROL REJECTED'):(g.verdict==='FAIL'?'CAUGHT':'ESCAPED');
  return {id,label,status,slot:candidate.length===0?null:{day:candidate.day,start:time(candidate.start),end:time(candidate.end)},checks:g.checks};
 };
 const rows=[...controls.map(x=>pack(x,true)),...mutants.map(x=>pack(x,false))];
 const bad=rows.slice(2).filter(r=>r.status!=='NOT APPLICABLE');
 const caught=bad.filter(r=>r.status==='CAUGHT').length;
 return {scenario,selectedChecks:ids,rows,caught,applicable:bad.length,verdict:!ids.length?'NOT SCORED':rows.some(r=>r.status==='CONTROL REJECTED')||caught!==bad.length?'SUITE HAS GAPS':'CONTROLS AND MUTATIONS PASS'};
}
function compareDeadlineFixtures(withDeadline){
 const ids=checks.map(([id])=>id).filter(id=>id!=='deadline'||withDeadline===true);
 const isolated={...sample,title:'Deadline only at 15:00'};
 const masked={...sample,title:'Busy block starts at 15:00',busy:[...sample.busy,['15:00','15:30']]};
 return [isolated,masked].map(scenario=>execute(scenario,ids));
}
function readReplay(text){
 if(typeof text!=='string'||text.length>MAX_BYTES)fail('Use a scenario JSON file no larger than 32 KiB.');
 const data=JSON.parse(text);
 if(!data||data.schemaVersion!==version)fail('This is not a supported Scenario Studio file.');
 return execute(data.scenario,data.selectedChecks);
}
const exportReplay=result=>JSON.stringify({schemaVersion:version,scenario:result.scenario,selectedChecks:result.selectedChecks,observed:result},null,2);
return {version,MAX_BYTES,checks,sample:()=>JSON.parse(JSON.stringify(sample)),execute,compareDeadlineFixtures,readReplay,exportReplay};
});
