(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ReleaseBrief=api})(globalThis,()=>{
'use strict';
const MAX_BYTES=2*1024*1024, MAX_TESTS=5000, MAX_METRICS=500, MAX_THRESHOLDS=500;
const fail=message=>{throw new Error(message)};
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>Object.hasOwn(x,k);
const whole=x=>Number.isSafeInteger(x)&&x>=0;
const number=x=>Number.isFinite(x)&&x>=0;
const clean=(value,max=200)=>String(value).replace(/[\p{Cc}\p{Cf}]/gu,' ').trim().slice(0,max);
const required=(value,label,max=300)=>{
 if(typeof value!=='string'||!value.trim()||value.length>max)fail('Invalid '+label+'.');
 return value;
};
function json(raw){
 if(typeof raw!=='string'||raw.length>MAX_BYTES||new TextEncoder().encode(raw).length>MAX_BYTES)fail('Use a JSON file up to 2 MiB.');
 let val;try{val=JSON.parse(raw.replace(/^\uFEFF/,''));}catch{fail('This file is not valid JSON. Import an end-of-run report, not a log or NDJSON stream.');}
 if(!object(val))fail('The report must be a JSON object.');
 return val;
}
function playwright(raw){
 const d=json(raw);
 if(!Array.isArray(d.suites)||!object(d.stats)||!Array.isArray(d.errors))fail('Expected a Playwright JSON reporter file with suites, stats, and errors.');
 const allowed=new Set(['expected','unexpected','flaky','skipped']);
 const attempts=new Set(['passed','failed','timedOut','skipped','interrupted']);
 const totals={pass:0,flaky:0,fail:0,skipped:0,known:0,incomplete:0};
 const categories={expected:0,unexpected:0,flaky:0,skipped:0};
 const tests=[];let seenSuites=0;
 function visit(suites,parents=[],file=''){
  if(parents.length>20)fail('Playwright suite nesting is too deep.');
  for(const s of suites){
   if(++seenSuites>MAX_TESTS||!object(s)||!Array.isArray(s.specs)||(s.suites!==undefined&&!Array.isArray(s.suites)))fail('Malformed or oversized Playwright suite tree.');
   const trail=[...parents,required(s.title,'Playwright suite title',500)];
   const fallback=typeof s.file==='string'&&s.file?s.file:file;
   for(const spec of s.specs){
    if(!object(spec)||!Array.isArray(spec.tests)||!spec.tests.length)fail('Malformed Playwright test specification.');
    const title=required(spec.title,'Playwright test title',500);
    const path=required(spec.file||fallback,'Playwright test file',700);
    for(const t of spec.tests){
     if(tests.length>=MAX_TESTS)fail('Use Playwright reports with at most 5,000 test instances.');
     if(!object(t)||!allowed.has(t.status)||!['passed','failed','skipped'].includes(t.expectedStatus)||!Array.isArray(t.results)||t.results.length>100||t.results.some(x=>!object(x)||!attempts.has(x.status)||!whole(x.retry)))fail('Unexpected Playwright test status, expectation, or attempt structure.');
     if(typeof t.projectName!=='string'||t.projectName.length>160)fail('Missing or invalid Playwright project name.');
     const last=t.results.at(-1)?.status;
     let status;
     if(t.status==='skipped')status='skipped';
     else if(!last||last==='interrupted'||last==='skipped')status='incomplete';
     else if(t.status==='unexpected')status='fail';
     else if(t.status==='flaky')status='flaky';
     else if(t.expectedStatus==='failed'&&last==='failed')status='known';
     else if(t.expectedStatus==='passed'&&last==='passed')status=t.results.length===1&&t.results[0].retry===0?'pass':'flaky';
     else status='incomplete';
     const key=JSON.stringify([path,...trail.slice(1),title,t.projectName]);
     const name=clean(trail.slice(1).concat(title).join(' › '),175);
     const label=clean((t.projectName||'default')+' · '+name+' ('+path+')',240);
     totals[status]++;categories[t.status]++;
     tests.push({key,label,status});
    }
   }
   if(s.suites)visit(s.suites,trail,fallback);
  }
 }
 visit(d.suites);
 const consistent=Object.entries(categories).every(([k,v])=>whole(d.stats[k])&&d.stats[k]===v);
 const version=typeof d.config?.version==='string'?clean(d.config.version,80):'not included';
 return {totals,tests,consistent,errors:d.errors.length,version};
}
const selectors=[['requests','HTTP requests','http_reqs','count','count'],['p95','HTTP p95','http_req_duration','p(95)','ms'],['p99','HTTP p99','http_req_duration','p(99)','ms'],['errorRate','HTTP failure rate','http_req_failed','rate','percentage points']];
function k6(raw){
 const d=json(raw);
 const thresholds=[];
 let shape,metrics;
 if(own(d,'version')||own(d,'results')){
  if(d.version!=='1.0.0'||!object(d.results)||!Array.isArray(d.results.metrics)||d.results.metrics.length>MAX_METRICS)fail('Expected k6 machine-readable summary schema 1.0.0 (results.metrics).');
  shape='machine-readable 1.0.0';
  metrics=Object.create(null);
  for(const m of d.results.metrics){
   if(!object(m)||!object(m.values))fail('Invalid entry in k6 results.metrics.');
   const name=required(m.name,'k6 metric name');
   if(own(metrics,name))fail('Duplicate k6 metric name.');
   metrics[name]=m.values;
  }
 }else{
  if(!object(d.metrics)||Object.keys(d.metrics).length>MAX_METRICS)fail('Expected k6 end-of-test JSON containing a metrics map (maximum 500 metrics).');
  shape='legacy metric map';
  metrics=Object.create(null);
  for(const [name,m] of Object.entries(d.metrics)){
   required(name,'k6 metric name');if(!object(m))fail('Invalid k6 metric value.');
   const nested=own(m,'values');
   if(nested&&!object(m.values))fail('Invalid k6 nested values.');
   metrics[name]=nested?m.values:m;
   if(own(m,'thresholds')){
    if(!object(m.thresholds))fail('Invalid k6 thresholds map.');
    for(const [rule,result] of Object.entries(m.thresholds)){
     required(rule,'k6 threshold name');
     const ok=nested?(object(result)&&typeof result.ok==='boolean'?result.ok:null):(typeof result==='boolean'?!result:null);
     if(ok===null)fail('Invalid k6 threshold verdict.');
     if(thresholds.length>=MAX_THRESHOLDS)fail('Use a k6 report with at most 500 threshold results.');
     thresholds.push({metric:clean(name),rule:clean(rule),ok});
    }
   }
  }
 }
 const values=Object.create(null);
 for(const [id,,metric,stat] of selectors){
  const m=metrics[metric];if(!m){values[id]=null;continue;}
  const val=id==='errorRate'&&own(m,'value')?m.value:m[stat];
  if(val===undefined||val===null){values[id]=null;continue;}
  if(!number(val)||(id==='errorRate'&&val>1)||(id==='requests'&&!whole(val)))fail('Invalid numeric value for '+metric+' '+stat+'.');
  values[id]=val;
 }
 return {shape,values,thresholds};
}
function compareTests(base,next){
 const byKey=list=>{
  const keys=new Map();
  for(const t of list){if(keys.has(t.key))keys.set(t.key,null);else keys.set(t.key,t);}
  return keys;
 };
 const old=byKey(base.tests),now=byKey(next.tests);
 const regressions=[],unstable=[],recoveries=[],removed=[],added=[];
 let ambiguous=0,matched=0;
 for(const key of new Set([...old.keys(),...now.keys()])){
  const b=old.get(key),c=now.get(key);
  if(b===null||c===null){ambiguous++;continue;}
  if(!c){removed.push(b.label);continue;}
  if(!b){added.push(c.label);continue;}
  matched++;
  if(b.status==='pass'&&c.status==='fail')regressions.push(c.label);
  else if(b.status==='pass'&&c.status!=='pass')unstable.push(c.label+' → '+({known:'expected failure',incomplete:'incomplete'}[c.status]||c.status));
  else if(b.status!=='pass'&&c.status==='pass')recoveries.push(c.label);
 }
 return {regressions,unstable,recoveries,removed,added,ambiguous,matched};
}
const matchingContext=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length<=120&&b.length<=120&&!/[\p{Cc}\p{Cf}]/u.test(a+b)&&Boolean(a.trim())&&a.trim()===b.trim();
function report({currentPlaywright:cp,baselinePlaywright:bp,currentK6:ck,baselineK6:bk,currentContext='',baselineContext='',functionalConfirmed=false,synthetic=false}={}){
 if(!cp&&!ck)fail('Add at least one current report or load the synthetic example.');
 const a=clean(currentContext,120),b=clean(baselineContext,120);
 const comparisonOk=functionalConfirmed===true&&cp&&bp&&cp.consistent&&bp.consistent&&!cp.errors&&!bp.errors;
 const functional=comparisonOk?compareTests(bp,cp):null;
 const performanceContext=Boolean(ck&&bk&&matchingContext(currentContext,baselineContext));
 const performanceComparable=performanceContext&&ck.values.requests>0&&bk.values.requests>0;
 const comparison=selectors.map(([id,label,,,unit])=>{
  const now=ck?.values[id]??null,prev=bk?.values[id]??null;
  const canCompare=(id==='requests'?performanceContext:performanceComparable)&&now!==null&&prev!==null;
  return {id,label,unit,now,prev,delta:canCompare?(now-prev)*(id==='errorRate'?100:1):null};
 });
 const violations=ck?.thresholds.filter(x=>!x.ok)??[];
 const missing=[],concerns=[];
 if(!cp)missing.push('No current Playwright report.');
 else {
  if(!cp.tests.length||cp.totals.pass+cp.totals.fail+cp.totals.flaky+cp.totals.known===0)missing.push('Current Playwright report has no completed test outcomes.');
  if(cp.errors)missing.push(cp.errors+' Playwright run-level error(s); functional evidence may be incomplete.');
  if(!cp.consistent)missing.push('Playwright stats do not match the reported test outcomes. Check report completeness.');
  if(cp.totals.incomplete||cp.totals.skipped)missing.push(cp.totals.incomplete+' incomplete and '+cp.totals.skipped+' skipped Playwright test instance(s).');
  if(cp.totals.flaky)concerns.push(cp.totals.flaky+' flaky or retry-dependent Playwright test instance(s).');
  if(cp.totals.known)concerns.push(cp.totals.known+' expected Playwright failure(s), not clean passes.');
 }
 if(cp&&!bp)missing.push('No baseline Playwright report; regressions not assessed.');
 if(cp&&bp&&!functional)missing.push('Functional comparison withheld: confirm full comparable suites and check both reports for run errors and incomplete counts.');
 if(functional?.ambiguous)missing.push(functional.ambiguous+' ambiguous repeated test identity/identities could not be matched.');
 if(functional?.removed.length)missing.push(functional.removed.length+' baseline test identity/identities are absent from the current report.');
 if(!ck)missing.push('No current k6 summary.');
 else {
  if(!ck.thresholds.length)missing.push('Current k6 summary contains no threshold verdicts; threshold compliance is unknown.');
  if(ck.values.requests===0||ck.values.requests===null)missing.push('Current summary has no verified positive HTTP request count.');
  if(!bk)missing.push('No baseline k6 summary; performance change not assessed.');
  if(bk&&!performanceContext)missing.push('Performance deltas withheld until you provide matching load and environment context labels.');
  if(performanceContext&&!performanceComparable)missing.push('Latency and error-rate deltas withheld: a run has no verified positive HTTP request count.');
  const absent=comparison.filter(x=>x.now===null||(bk&&x.prev===null)).map(x=>x.label);
  if(absent.length)missing.push('Unavailable metric(s): '+absent.join(', ')+'.');
 }
 return {synthetic,cp,bp,ck,bk,a,b,performanceContext,functional,comparison,violations,missing,concerns,
  headline:cp?.totals.fail||violations.length?'Failures observed in the supplied evidence':missing.length||concerns.length?'Evidence needs review':'No failures shown in the supplied evidence'};
}
function sample(){
 const p=(candidate)=>{
  const specs=[
   ['Search calendar','expected','passed',['passed']],
   ['Schedule respects deadline',candidate?'unexpected':'expected','passed',[candidate?'failed':'passed']],
   ['Show overlapping appointment warning',candidate?'flaky':'expected','passed',candidate?['failed','passed']:['passed']],
   ['Keyboard navigation','expected','passed',['passed']],
   ['Calendar sync on offline device','skipped','skipped',[]]
  ].map(([title,status,expectedStatus,results],i)=>({title,file:'tests/calendar.spec.ts',id:'calendar-'+i,tests:[{projectName:'chromium',projectId:'chromium',expectedStatus,status,results:results.map((status,retry)=>({status,retry,duration:250+retry*30}))}]}));
  return {config:{version:'synthetic',projects:[{name:'chromium',retries:1}]},suites:[{title:'tests/calendar.spec.ts',file:'tests/calendar.spec.ts',specs}],errors:[],stats:{expected:candidate?2:4,unexpected:candidate?1:0,flaky:candidate?1:0,skipped:1}};
 };
 const k=(candidate)=>({metrics:{http_reqs:{count:1800,rate:30},http_req_duration:{'p(95)':candidate?280:200,'p(99)':candidate?450:300,thresholds:{'p(95)<250':candidate,'p(99)<500':false}},http_req_failed:{value:candidate?0.006:0.002,thresholds:{'rate<0.01':false}}},root_group:{groups:{},checks:{}}});
 return {currentPlaywright:p(true),baselinePlaywright:p(false),currentK6:k(true),baselineK6:k(false),context:'Staging A / calendar mix / 30 RPS / 60 seconds'};
}
const display=(v,id)=>{
 if(v===null||v===undefined)return 'Not available';
 const n=id==='errorRate'?v*100:v;
 return n.toLocaleString('en-US',{maximumFractionDigits:id==='errorRate'?4:2})+(id==='errorRate'?'%':id==='requests'?'':' ms');
};
const deltaDisplay=(v,id)=>{
 if(v===null)return 'Not assessed';
 return (v>0?'+':'')+v.toLocaleString('en-US',{maximumFractionDigits:id==='errorRate'?4:2})+(id==='errorRate'?' pp':id==='requests'?'':' ms');
};
const md=s=>clean(s,380).replace(/[\\`*_{}\[\]()#+.!<>|~@:\-]/g,'\\$&');
function markdown(r){
 const items=(xs)=>xs.length?xs.slice(0,5).map(x=>'- '+md(x)).concat(xs.length>5?['- '+(xs.length-5)+' more; see workspace.']:[]):['- None shown.'];
 const counts=r.cp?.totals;
 const lines=['# Release Confidence Brief','',r.synthetic?'**Synthetic example. No real release tested.**':'**Advisory only. Not release approval.**','',r.headline,'','## Playwright',counts?
  counts.pass+' clean pass · '+counts.fail+' unexpected · '+counts.flaky+' flaky/retry-dependent · '+counts.known+' expected failure · '+counts.skipped+' skipped · '+counts.incomplete+' incomplete.':'Current report missing.'];
 if(r.functional){
  const f=r.functional;
  lines.push('','Matched scope (user-confirmed): '+f.matched+' matched, '+f.added.length+' new, '+f.removed.length+' missing, '+f.ambiguous+' ambiguous.',
   ...items(f.regressions.map(x=>'Clean pass → unexpected: '+x).concat(f.unstable.map(x=>'No longer a clean pass: '+x))));
 }else lines.push('Functional baseline comparison not assessed.');
 if(r.cp?.totals.fail)lines.push('','Unexpected current outcomes:',...items(r.cp.tests.filter(x=>x.status==='fail').map(x=>x.label)));
 lines.push('','## k6','Load context: '+(r.performanceContext?md(r.a)+' (user-entered; not verified)':'not established.'),'',
  '| Metric | Baseline | Current | Change |','| --- | ---: | ---: | ---: |',
  ...r.comparison.map(x=>'| '+x.label+' | '+display(x.prev,x.id)+' | '+display(x.now,x.id)+' | '+deltaDisplay(x.delta,x.id)+' |'),
  '',r.ck?.thresholds.length?'Reported threshold breaches: '+r.violations.length+' of '+r.ck.thresholds.length+'.':'Threshold verdicts unavailable; not a pass.',
  ...items(r.violations.map(x=>x.metric+' · '+x.rule)),'','## Review and missing evidence',...items([...r.concerns,...r.missing]),'','Metric changes are descriptive, not statistical proof of a regression. Review evidence and your release policy before acting.','');
 return lines.join('\n');
}
return {MAX_BYTES,playwright,k6,report,sample,display,deltaDisplay,markdown};
});
