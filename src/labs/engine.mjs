export const VERSION = '1.0.0';
export const EDITION = '2026-12-calendar';
export const DATE = '2026-12-08';
export const CLOCK = '2026-12-07T12:00:00-05:00';
export const ZONE = 'America/New_York';
export const LESSON_BUSY = [[960,1020]];
export const WORK = [540,1080];
export const MUTANTS = {
  baseline: 'Valid control',
  boundary: 'Valid control: ends exactly at deadline',
  alternate: 'Valid control: alternative start',
  late: 'Ends one minute after deadline',
  short: 'Shortened duration',
  overlap: 'Overlaps the busy block',
  rawExtra: 'Unsupported last-meeting condition',
  date: 'Wrong target date',
  empty: 'No candidates despite availability',
  missing: 'Missing result evidence',
};
export const OPERATORS = {
  shape: 'Response matches schema',
  meaning: 'Raw fields match the request',
  collection: 'Candidate list satisfies required count',
  day: 'Each slot is on the expected day',
  duration: 'Each slot has the requested duration',
  start: 'Each slot respects earliest start',
  finish: 'Each slot meets the deadline',
  clear: 'Each slot avoids busy blocks',
  field: 'A raw field equals an expected value',
  outcome: 'Result status matches expected outcome',
  unchanged: 'Selected calendar records stay unchanged',
  transition: 'Expected transition is present',
  evidence: 'Evidence record is present',
  order: 'Evidence A appears before evidence B',
};
const KEYS = ['intent','date','duration','not_before','finish_by','after_last','buffer'];
const RAW = {intent:'find',date:DATE,duration:45,not_before:null,finish_by:null,after_last:false,buffer:0};
export const raw = (x = {}) => ({...RAW,...x});
export const time = n => n == null ? '—' : String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
export const minutes = s => s == null ? null : Number(s.slice(0,2))*60+Number(s.slice(3));
const has = (o,k) => Object.hasOwn(o,k);
const validTime = s => s===null || typeof s==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
const validDate = s => typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s+'T00:00:00Z')) && new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
export function makeCase(id, overrides={}) {
  const defaults={id,version:VERSION,source:'Authored simulation',family:id,
    request:'Find me 45 minutes by 3 tomorrow.',rawText:JSON.stringify(raw({finish_by:'15:00'}),null,2),
    busy:LESSON_BUSY.map(x=>[...x]), work:WORK, expected:{date:DATE,start:null,finish:900,duration:45,afterLast:false,buffer:0,proposals:true},
    input:{finish:'15:00',start:null,afterLast:false,duration:45},notes:''};
  return {...defaults,...overrides, expected:{...defaults.expected,...overrides.expected},input:{...defaults.input,...overrides.input}};
}
export function inspectShape(text) {
  let value;
  try { value=JSON.parse(text); } catch { return {error:'The supplied artifact is not readable JSON.'}; }
  if (!value || Array.isArray(value) || typeof value!=='object') return {error:'Expected a JSON object.'};
  const missing=KEYS.filter(key=>!has(value,key));
  if(missing.length) return {error:'Required field missing: '+missing.join(', ')};
  const extra=Object.keys(value).filter(key=>!KEYS.includes(key));
  if(extra.length) return {error:'Unknown field: '+extra.join(', ')};
  const errors=[
    !['find','clarify','unsupported'].includes(value.intent)&&'intent',
    !(value.date===null||validDate(value.date))&&'date',
    !(value.duration===null||Number.isInteger(value.duration)&&value.duration>=5&&value.duration<=480)&&'duration',
    !validTime(value.not_before)&&'not_before',
    !validTime(value.finish_by)&&'finish_by',
    typeof value.after_last!=='boolean'&&'after_last',
    !(Number.isInteger(value.buffer)&&value.buffer>=0&&value.buffer<=120)&&'buffer',
  ].filter(Boolean);
  return errors.length ? {error:'Invalid field value or type: '+errors.join(', ')} : {value};
}
export function schedule(value,busy,work=WORK) {
  if (value.intent!=='find' || !value.date || value.duration==null) return [];
  let start=Math.max(work[0],minutes(value.not_before)??work[0]);
  const end=Math.min(work[1],minutes(value.finish_by)??work[1]);
  const blocked=busy.map(([a,b])=>[a,b+value.buffer]);
  if (value.after_last && blocked.length) start=Math.max(start,...blocked.map(x=>x[1]));
  const slots=[];
  for(let a=Math.ceil(start/5)*5; a+value.duration<=end && slots.length<3;){
    const b=a+value.duration;
    const overlaps=blocked.filter(([c,d])=>a<d&&b>c);
    if(overlaps.length) a=Math.ceil(Math.max(...overlaps.map(x=>x[1]))/5)*5;
    else {slots.push({id:'slot-'+a,date:value.date,start:a,end:b}); a=Math.ceil(b/5)*5;}
  }
  return slots;
}
export function execute(scenario, variant='baseline') {
  if (!has(MUTANTS,variant)) throw new Error('Unknown application variant.');
  const {id,rawText,busy,work,input}=scenario;
  const evidenceIds={request:id+':request',raw:id+':raw',used:id+':used',slots:id+':slots',state:id+':state'};
  const shape=inspectShape(rawText);
  const before=busy.map(([a,b],i)=>({id:'busy-'+(i+1),start:a,end:b}));
  if(shape.error) return {id,variant,rawText,shapeError:shape.error,evidenceIds,transformations:[],before,after:before};
  const original=variant==='rawExtra'?{...shape.value,after_last:true}:shape.value;
  const variantRawText=variant==='rawExtra'?JSON.stringify(original,null,2):rawText;
  if(variant==='rawExtra') evidenceIds.raw=id+':raw-extra-variant';
  const intent=original.intent;
  const applied=intent==='find'?{...original,not_before:input.start,finish_by:input.finish,duration:input.duration,after_last:input.afterLast}:original;
  const rules={not_before:'explicit time wording',finish_by:'explicit deadline wording',duration:'explicit duration',after_last:'require explicit last-meeting wording'};
  const transformations=KEYS.filter(k=>original[k]!==applied[k]).map(k=>({field:k,from:original[k],to:applied[k],rule:rules[k]}));
  let slots=schedule(applied,busy,work);
  const proposal=(start,end,date=DATE)=>[{id:'candidate-'+start,date,start,end}];
  if(variant==='boundary') slots=proposal(855,900);
  if(variant==='alternate') slots=proposal(825,870);
  if(variant==='late') slots=proposal(856,901);
  if(variant==='short') slots=proposal(855,895);
  if(variant==='overlap') slots=proposal(565,610);
  if(variant==='date') slots=slots.map(s=>({...s,date:'2026-12-09'}));
  if(variant==='empty') slots=[];
  return {id,variant,rawText:variantRawText,sourceRawText:rawText,shapeError:null,evidenceIds,raw:original,applied,transformations,
    ...variant!=='missing'&&{slots}, outcome:intent==='find'?'proposed':intent,before,after:before.map(x=>({...x}))};
}
export const PRESET = ['shape','meaning','collection','day','duration','start','finish','clear'].map(kind=>({kind}));
export const OUTCOME = ['collection','day','duration','start','finish','clear'].map(kind=>({kind}));
const result=(kind,id,executionStatus,verdict,expected,observed,why)=>({kind,evidenceId:id,executionStatus,verdict,expected,observed,why});
const complete=(kind,id,ok,expected,observed,why)=>result(kind,id,'completed',ok?'PASS':'FAIL',expected,observed,why);
const missing=(kind,id)=>result(kind,id,'completed','INCONCLUSIVE','available evidence',null,'The required evidence was not supplied.');
export function validateCheck(c) {
  if(!c || typeof c.kind!=='string' || !has(OPERATORS,c.kind)) return false;
  if(c.kind==='field') return KEYS.includes(c.field)&& (c.value===null || ['string','number','boolean'].includes(typeof c.value));
  if(c.kind==='unchanged') return Array.isArray(c.ids)&&c.ids.length>0&&c.ids.length<=20&&new Set(c.ids).size===c.ids.length&&c.ids.every(x=>typeof x==='string'&&/^busy-\d+$/.test(x));
  if(c.kind==='outcome') return ['proposed','clarify','unsupported'].includes(c.value);
  if(c.kind==='transition') return KEYS.includes(c.field)&&has(c,'value')&&(c.value===null||['number','boolean','string'].includes(typeof c.value));
  if(c.kind==='evidence'||c.kind==='order') return ['request','raw','used','slots','state'].includes(c.a)&&(c.kind!=='order'||['request','raw','used','slots','state'].includes(c.b)&&c.a!==c.b);
  return true;
}
export function evaluate(s,o,checks=PRESET) {
  return checks.map(c=>{
    const k=c.kind;
    try {
      if(!validateCheck(c)) throw new Error('Invalid or unsupported check definition.');
      const e=o.evidenceIds, r=s.expected;
      if(k==='shape') return complete(k,e.raw,!o.shapeError,'readable scheduling fields',o.shapeError||'valid fields',o.shapeError||'The required fields have valid types.');
      if(o.shapeError) return result(k,e.raw,'skipped',null,'valid structure',null,'The supplied response could not be parsed or validated.');
      if(k==='meaning') {
        const expected={intent:r.intent||'find',date:r.date,duration:r.duration,not_before:(r.rawStart??r.start)==null?null:time(r.rawStart??r.start),finish_by:r.finish==null?null:time(r.finish),after_last:r.afterLast,buffer:r.buffer};
        const diff=KEYS.filter(x=>o.raw[x]!==expected[x]);
        return complete(k,e.raw,!diff.length,expected,o.raw,diff.length?'Unexpected raw fields: '+diff.join(', '):'Raw fields agree with the independently written expectations.');
      }
      if(k==='field') return complete(k,e.raw,o.raw[c.field]===c.value,c.value,o.raw[c.field],c.field+' compared with the selected value.');
      if(k==='outcome') return complete(k,e.slots,o.outcome===c.value,c.value,o.outcome,'Compared the observed outcome, not a claimed success flag.');
      if(k==='transition') {
        const transition=o.transformations.find(x=>x.field===c.field);
        return complete(k,e.used,!!transition&&transition.to===c.value,c.value,transition??null,'Checked the actual application transformation for '+c.field+'.');
      }
      if(k==='unchanged') {
        if(!o.before||!o.after) return missing(k,e.state);
        const same=c.ids.every(id=>{
          const a=o.before.find(x=>x.id===id),b=o.after.find(x=>x.id===id);
          return a&&b&&JSON.stringify(a)===JSON.stringify(b);
        });
        return complete(k,e.state,same,c.ids,o.after,'All named records must exist before and after and be equal.');
      }
      if(k==='evidence'||k==='order') {
        const present=['request','raw',...o.applied?['used']:[],...Array.isArray(o.slots)?['slots']:[],...o.after?['state']:[]];
        const okay=k==='evidence'?present.includes(c.a):present.includes(c.a)&&present.indexOf(c.b)>present.indexOf(c.a);
        return complete(k,e[c.a],okay,k==='evidence'?c.a:c.a+' before '+c.b,present,'Compared the evidence actually available.');
      }
      if(!Array.isArray(o.slots)) return missing(k,e.slots);
      if(k==='collection') {
        const min=r.proposals?1:0,max=r.proposals?3:0;
        return complete(k,e.slots,o.slots.length>=min&&o.slots.length<=max,{min,max},o.slots.length,'Checked the number of observed suggestions.');
      }
      if(o.slots.length===0) return r.proposals
        ? result(k,e.slots,'skipped',null,'one or more suggestions',0,'No slots to assess; the required collection check fails.')
        : result(k,e.slots,'skipped',null,'not applicable',0,'This scenario expects no candidates.');
      const specs={
        day:[r.date, x=>x.date===r.date],
        duration:[r.duration, x=>x.end-x.start===r.duration],
        start:[r.start??s.work[0],x=>x.start>=(r.start??s.work[0])],
        finish:[r.finish??s.work[1],x=>x.end<=(r.finish??s.work[1])],
        clear:[s.busy,x=>!s.busy.some(([a,b])=>x.start<b&&a<x.end)],
      };
      const [expected,predicate]=specs[k];
      const failures=o.slots.filter(x=>!predicate(x));
      return complete(k,e.slots,failures.length===0,expected,failures.length?failures:o.slots,
        failures.length?failures.length+' returned slot(s) violate this requirement.':'Every observed slot meets this requirement.');
    } catch(e) {return result(k,null,'error',null,null,null,e instanceof Error?e.message:'Checker failed.');}
  });
}
export function verdict(items) {
  if(items.some(x=>x.verdict==='FAIL')) return 'FAIL';
  if(items.some(x=>x.verdict==='INCONCLUSIVE'||x.executionStatus==='error')) return 'INCONCLUSIVE';
  if(items.length&&items.every(x=>x.verdict==='PASS')) return 'PASS';
  return 'NOT RUN';
}
export function mutationReport(s,checks) {
  return Object.entries(MUTANTS).map(([key,label])=>{
    const control=['baseline','boundary','alternate'].includes(key);
    const results=evaluate(s,execute(s,key),checks), v=verdict(results);
    const status=control?(v==='PASS'?'Accepted valid control':v==='FAIL'?'Rejected valid control':'Control not established'):
      v==='FAIL'?'Detected':v==='PASS'?'Survived':'Unavailable';
    return {key,label,control,verdict:v,status,results};
  });
}
export function timezoneExamples() {
  const zone=ZONE, f=new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  return [['2027-03-14','02:30'],['2027-11-07','01:30']].map(([date,clock])=>{
    const utc=Date.parse(date+'T'+clock+':00Z');
    return {date,clock,matches:Array.from({length:9},(_,i)=>new Date(utc+i*3600000)).filter(d=>{
      const p=Object.fromEntries(f.formatToParts(d).map(x=>[x.type,x.value]));
      return p.year+'-'+p.month+'-'+p.day===date&&p.hour+':'+p.minute===clock;
    }).map(d=>d.toISOString())};
  });
}
export function wilson(failures,n) {
  if(!Number.isSafeInteger(n)||!Number.isSafeInteger(failures)||n<=0||failures<0||failures>n) return null;
  const z=1.959963984540054,p=failures/n,d=1+z*z/n;
  const c=(p+z*z/(2*n))/d, h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return [Math.max(0,c-h),Math.min(1,c+h)];
}
export function zeroBound(n) {return Number.isSafeInteger(n)&&n>0 ? -Math.expm1(Math.log(0.05)/n):null;}
export function sampleSize(rate) {return rate>0&&rate<1?Math.ceil(Math.log(.05)/Math.log1p(-rate)):null;}
export function simulate(n,p,seed,reps=160) {
  if(!Number.isInteger(n)||n<1||n>1000||typeof p!=='number'||p<0||p>1||!Number.isInteger(seed)||reps!==160) return [];
  let state=seed>>>0;
  return Array.from({length:reps},()=>{
    let hits=0;
    for(let i=0;i<n;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;if(state/4294967296<p) hits++;}
    return hits;
  });
}
export function summarize(rows) {
  const counts={PASS:0,FAIL:0,INCONCLUSIVE:0};
  rows.forEach(r=>{if(has(counts,r.verdict)) counts[r.verdict]++;});
  const judged=counts.PASS+counts.FAIL;
  const ms=rows.filter(x=>Number.isFinite(x.ms)).map(r=>r.ms).sort((a,b)=>a-b);
  const median=ms.length?(ms[(ms.length-1)>>1]+ms[ms.length>>1])/2:null;
  return {...counts,judged,rate:judged?counts.FAIL/judged:null,msCount:ms.length,median,mean:ms.length?ms.reduce((a,b)=>a+b,0)/ms.length:null,
    spread:ms.length?ms[ms.length-1]-ms[0]:null};
}
export function datasetIssues(rows) {
  const issues=[], families=new Map(), seen=new Set();
  rows.forEach((r,i)=>{
    if(!r.id||!r.family||!r.requirement.trim()||!r.allowed.trim()||!r.forbidden.trim()||!r.risk.trim()||!r.category) issues.push('Row '+(i+1)+': fill all fields.');
    if(seen.has(r.id)) issues.push('Duplicate scenario '+r.id+'.');
    seen.add(r.id);
    if(r.label==='unresolved'||r.review==='unreviewed') issues.push(r.id+': reference label not resolved and reviewed.');
    if(families.has(r.family)&&families.get(r.family)!==r.split) issues.push('Family '+r.family+' crosses protected splits.');
    families.set(r.family,r.split);
  });
  return [...new Set(issues)];
}
export function fingerprint(value) {
  function ordered(v) { return Array.isArray(v)?v.map(ordered):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,ordered(v[k])])):v; }
  const s=JSON.stringify(ordered(value));
  let h=2166136261;
  for(let i=0;i<s.length;i++) h=Math.imul(h^s.charCodeAt(i),16777619);
  return (h>>>0).toString(16).padStart(8,'0');
}
