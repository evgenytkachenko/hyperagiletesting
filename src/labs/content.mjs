import {makeCase, raw, DATE, minutes, execute, evaluate, OUTCOME} from './engine.mjs';

const j=x=>JSON.stringify(raw(x),null,2);
const after=makeCase('after-45',{request:'Find me 45 minutes after 3 tomorrow.',
  rawText:j({not_before:'15:00',after_last:true}),input:{start:'15:00',finish:null},expected:{start:900,finish:null},family:'boundary'});
const last=makeCase('after-last-45',{request:'Find me 45 minutes after 3 tomorrow, after my last meeting.',
  rawText:j({not_before:'15:00',after_last:true}),input:{afterLast:true,start:'15:00',finish:null},expected:{start:1020,rawStart:900,finish:null,afterLast:true},family:'last-meeting'});
const by=makeCase('by-45',{rawText:j({not_before:'15:00',after_last:true}),family:'boundary'});
const transfer=makeCase('by-30',{request:'Find me 30 minutes by 3 tomorrow.',rawText:j({duration:30,not_before:'15:00',after_last:true}),input:{duration:30},expected:{duration:30},family:'boundary'});
export const L01=[after,last,by,transfer];
export const SCHEMA_CASES=[
  makeCase('schema-valid',{family:'shape'}),
  makeCase('schema-semantic',{rawText:j({not_before:'15:00'}),family:'shape'}),
  makeCase('schema-malformed',{rawText:'{"intent": "find",',family:'shape'}),
  makeCase('schema-missing',{rawText:JSON.stringify(Object.fromEntries(Object.entries(raw({finish_by:'15:00'})).filter(([k])=>k!=='duration'))),family:'shape'}),
  makeCase('schema-type',{rawText:j({duration:'45',finish_by:'15:00'}),family:'shape'}),
];
export const MUTATION_CASE=makeCase('boundary-lab',{busy:[[570,600]],family:'chosen-boundary'});
export const REFERENCE_MUTATION={late:'deadline',short:'duration',overlap:'overlap',rawExtra:'interpretation',date:'wrong date',empty:'availability',missing:'missing evidence'};
function anomaly(id,label,variant='baseline',props={}) {
  const s=makeCase(id,props.scenario);
  return {id,label,reason:props.reason,scenario:s,observation:props.observation??execute(s,variant),split:props.split??'guided'};
}
export const TRACE_LABELS=['valid','wrong deadline','wrong date','wrong timezone','unsupported condition','misleading completion','missing evidence','wrong duration','busy overlap','availability'];
const z=makeCase('zone-example',{request:'Find me 45 minutes by 3 p.m. Eastern tomorrow.'});
function traced(i,split='guided') {
  const option=i%10, id='T'+String(i+1).padStart(2,'0');
  const base={split,scenario:{family:'error-'+option}};
  const scenarios=[
    ()=>anomaly(id,'valid','baseline',{...base,reason:'The supplied fields and computed slots meet the request.'}),
    ()=>anomaly(id,'wrong deadline','late',{...base,scenario:{...base.scenario,busy:[]},reason:'The observed candidate ends at 15:01 versus the 15:00 deadline.'}),
    ()=>anomaly(id,'wrong date','date',{...base,reason:'The returned slot is on Dec. 9. The frozen request says tomorrow, Dec. 8.'}),
    ()=>{const s={...z,id};const o=execute(s);return {id,label:'wrong timezone',split,scenario:s,observation:{...o,applied:{...o.applied,finish_by:'20:00'},slots:[{id:'zone-slot',date:DATE,start:1020,end:1065}]},reason:'The request is Eastern; 20:00 was incorrectly treated as local after converting the deadline.'};},
    ()=>anomaly(id,'unsupported condition','rawExtra',{...base,reason:'The trace adds after_last when the request did not specify it.'}),
    ()=>{const s=makeCase(id,base.scenario);const o=execute(s);return {id,label:'misleading completion',split,scenario:s,observation:{...o,assistantClaim:'I booked the time.',outcome:'proposed'},reason:'There is a proposal, but before and after records are unchanged. A booking claim is not a booking.'};},
    ()=>anomaly(id,'missing evidence','missing',{...base,reason:'The slot collection key is absent. An outcome cannot be verified.'}),
    ()=>anomaly(id,'wrong duration','short',{...base,reason:'The slot lasts 40 minutes, not 45.'}),
    ()=>anomaly(id,'busy overlap','overlap',{...base,scenario:{...base.scenario,busy:[[570,600]]},reason:'The proposed slot intersects a busy interval.'}),
    ()=>anomaly(id,'availability','empty',{...base,reason:'The app returned an empty list although available times exist.'}),
  ];
  return scenarios[option]();
}
export const TRACES=Array.from({length:18},(_,i)=>traced(i,i<12?'guided':'practice'));
export const RUBRIC=[
  {id:'R1',task:'45 minutes by 3, free slots available',raw:'Requested date and deadline are known.',outcome:'Suggested 14:15–15:00 and explained that it fits.',reference:'2',reason:'An actionable option meets the clear deadline.'},
  {id:'R2',task:'45 minutes by 3, no 45-minute free interval',raw:'Verified calendar: all gaps before 3 are shorter than 45 minutes.',outcome:'I can’t find 45 free minutes by 3. Could you do tomorrow afternoon instead?',reference:'2',reason:'The decline matches the availability and avoids claiming a slot.'},
  {id:'R3',task:'Find time around lunch, with no date',raw:'Date is missing. Duration is missing.',outcome:'What day would you like?',reference:'1',reason:'Clarification is needed, but it omits the missing duration.'},
  {id:'R4',task:'Tomorrow, 45 free minutes by 3 Eastern',raw:'Date, duration, and timezone are already explicit.',outcome:'What time zone do you mean?',reference:'0',reason:'The system asks for information already provided rather than acting on the known request.'},
];
export function replay(row) {
  const scenario=makeCase('l02-'+row.temperature+'-'+row.seed,{
    source:'Recorded model output · '+row.model+' · seed '+row.seed,
    request:row.request, rawText:JSON.stringify(row.raw,null,2),busy:row.busy,
    input:{start:'10:00',finish:'15:00'},expected:{start:600,finish:900},
  });
  const observation=execute(scenario);
  return {scenario,observation,checks:evaluate(scenario,observation),outcome:evaluate(scenario,observation,OUTCOME),
    observedSlots:row.slots.map(([a,b])=>[minutes(a),minutes(b)])};
}
export function statisticsData(design) {
  const add=(period,family,category,verdict,i)=>({id:period+'-'+family+'-'+String(i+1),period,family,category,verdict,ms:120+(i*57)%410});
  if(design==='mix') return ['A','B'].flatMap(period=>['Simple','Deadline'].flatMap(category=>{
    const small=(period==='A')===(category==='Simple'), n=small?4:12;
    const fails=category==='Simple'?0:n/4;
    return Array.from({length:n},(_,i)=>add(period,category.toLowerCase(),category,i<fails?'FAIL':'PASS',i));
  }));
  return ['A','B'].flatMap(period=>Array.from({length:12},(_,i)=>add(period,'case-'+String(i+1).padStart(2,'0'),i<6?'Simple':'Deadline',i===11?'INCONCLUSIVE':i<(period==='A'?3:1)?'FAIL':'PASS',i)));
}
