'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import courses from './course.json';
import storedTrials from './trials.json';
import {CLOCK,DATE,EDITION,VERSION,ZONE,OPERATORS,PRESET,execute,evaluate,verdict,fingerprint,time,validateCheck,datasetIssues,summarize,wilson,zeroBound,simulate,sampleSize} from './engine.mjs';
import {L01,SCHEMA_CASES,MUTATION_CASE,replay,TRACES,RUBRIC,statisticsData} from './content.mjs';
import {TraceLab, DatasetLab, RubricLab, MutationLab, SliceLab, IntervalLab, CheckBuilder} from './Activities.jsx';
import styles from './labs.module.css';
import { CALENDAR_PACKET, parseCalendarPacket, replayCalendar } from './calendar-replay.mjs';
import {L01_GUESSES,actualL01Guess,l01ResultExplanation,validL01Guess} from './prediction.mjs';

import AdvancedActivities from './AdvancedActivities.jsx';
import {advancedEvidence,validAdvanced} from './advanced.mjs';

const STORAGE='hyper-agile-labs:session:1';
const STEPS=['Read the request and make a guess','Look at the suggested times','Compare what the model said with what the calendar used','Run the checks'];
const BASE=()=>({caseId:'after-45',busySet:false,step:0,run:false,profile:'0.95',trial:0,checks:[{kind:'collection'},{kind:'duration'},{kind:'clear'}],
  annotations:{},dataset:[],rubric:{criteria:'',scores:{}},record:'T01',traceSet:'guided',schema:'schema-valid',variant:'baseline',
  design:'paired',slice:'All',n:20,fails:0,risk:1,seed:42,probability:5,decision:'',finding:'',
});
const MODES=['Guided','Practice','Presentation'];
const included=courses.filter(x=>x.release==='included');
const serverHash=()=>'';
const getHash=()=>window.location.hash;
function subscribe(cb){window.addEventListener('hashchange',cb);return()=>window.removeEventListener('hashchange',cb);}
function safeStrings(o, keys, max=1000){return o&&keys.every(k=>typeof o[k]==='string'&&o[k].length<=max);}
function boundedInt(n,lo,hi){return Number.isInteger(n)&&n>=lo&&n<=hi;}
function safeMap(o,max,validate){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length<=max&&Object.entries(o).every(([k,v])=>validate(k,v));}
function validateData(d){
  const keys=['criteria'];
  return d&&validAdvanced(d.advanced)&&L01.some(x=>x.id===d.caseId)&&boundedInt(d.step,0,3)&&typeof d.run==='boolean'
    &&validL01Guess(d.prediction)&&typeof d.busySet==='boolean'&&['0','0.95'].includes(d.profile)&&boundedInt(d.trial,0,4)&&Array.isArray(d.checks)&&d.checks.length<=20&&d.checks.every(validateCheck)
    &&safeMap(d.annotations,18,(k,v)=>/^T(?:0[1-9]|1[0-8])$/.test(k)&&safeStrings(v,['label','reason','evidence','tag'],400)&&['low','medium','high'].includes(v.severity))
    &&Array.isArray(d.dataset)&&d.dataset.length<=20&&d.dataset.every(x=>safeStrings(x,['id','family','requirement','allowed','forbidden','risk','category'],400)
      &&['development','assessment'].includes(x.split)&&['unresolved','supported','defective'].includes(x.label)&&['unreviewed','author_reviewed'].includes(x.review))
    &&safeStrings(d.rubric,keys,1000)&&safeMap(d.rubric.scores,4,(k,v)=>/^R[1-4]$/.test(k)&&safeStrings(v,['score','evidence','reason'],600))
    &&['guided','practice'].includes(d.traceSet)&&TRACES.some(t=>t.id===d.record)&&SCHEMA_CASES.some(t=>t.id===d.schema)
    &&['baseline','boundary','alternate','late','short','overlap','rawExtra','date','empty','missing'].includes(d.variant)
    &&['paired','mix'].includes(d.design)&&['All','Simple','Deadline'].includes(d.slice)
    &&boundedInt(d.n,0,1000)&&boundedInt(d.fails,0,d.n)&&boundedInt(d.seed,0,4294967295)
    &&boundedInt(d.probability,0,100)&&boundedInt(d.risk,1,99)&&safeStrings(d,['decision','finding'],1800);
}
function readSession(){
  if(typeof window==='undefined') return {};
  try {
    const s=JSON.parse(localStorage.getItem(STORAGE)||'null');
    if(s?.edition===EDITION&&s.version===VERSION&&s.sessions&&typeof s.sessions==='object'){
      return Object.fromEntries(Object.entries(s.sessions).filter(([id,d])=>included.some(x=>x.id===id)&&validateData(d)));
    }
  } catch {}
  return {};
}
export function Badge({value}) {
  return <span className={styles.badge} data-status={value}>{value}</span>;
}
export function Data({value}){
  return <pre className={styles.data}>{JSON.stringify(value,null,2)??'No evidence available'}</pre>;
}
export function ResultRows({rows}){
  if(!rows?.length) return <p>No checks have run yet.</p>;
  return <div className={styles.results}>{rows.map((r,i)=><details key={r.kind+i}>
    <summary><Badge value={r.verdict??r.executionStatus.toUpperCase()}/>{' '}{OPERATORS[r.kind]??r.kind}</summary>
    <p>{r.why}</p>
    <p className={styles.meta}>Evidence: {r.evidenceId??'not available'}</p>
    <Data value={{expected:r.expected, observed:r.observed}}/>
  </details>)}</div>;
}
function Calendar({busy,slots,work}){
  return <div className={styles.calendar}>
    <div className={styles.axis}><span>09:00</span><span>12:00</span><span>15:00</span><span>18:00</span></div>
    <div className={styles.timeline} aria-hidden="true">{busy.map(([a,b],i)=><i key={i} style={{left:(a-work[0])/5.4+'%',width:(b-a)/5.4+'%'}}/>)}
      {slots?.map(s=><b key={s.id} style={{left:(s.start-work[0])/5.4+'%',width:(s.end-s.start)/5.4+'%'}}/>)}</div>
    <p className={styles.meta}>Busy: {busy.map(([a,b])=>time(a)+'–'+time(b)).join(', ')||'none'}</p>
    {slots&&<><h3>Suggested times</h3><ol className={styles.pills}>{slots.map(s=><li key={s.id}>{time(s.start)}–{time(s.end)}</li>)}</ol>{!slots.length&&<p>No candidates offered.</p>}</>}
  </div>;
}
function Observation({scenario,observation:o,details=true,showChanges=true}){
  return <section className={styles.card}><span className={styles.kicker}>{scenario.source}</span><h2>Decision trace</h2>
    <dl className={styles.compare}>
      <div><dt>What the model returned</dt><dd>{o.raw?<>Start {o.raw.not_before??'—'} · Finish {o.raw.finish_by??'—'}<br/>{o.raw.duration??'—'} min · Buffer {o.raw.buffer} min<br/>After last meeting: {o.raw.after_last?'yes':'no'}</>:(o.shapeError??'Unavailable')}</dd></div>
      <div><dt>What the calendar used</dt><dd>{o.applied?<>Start {o.applied.not_before??'—'} · Finish {o.applied.finish_by??'—'}<br/>{o.applied.duration??'—'} min · Buffer {o.applied.buffer} min<br/>After last meeting: {o.applied.after_last?'yes':'no'}</>:'No applied constraints'}</dd></div>
    </dl>
    {showChanges&&!!o.transformations?.length&&<ul>{o.transformations.map(t=><li key={t.field}>{t.field}: {String(t.from)} → {String(t.to)} ({t.rule})</li>)}</ul>}
    {details&&<details><summary>See technical details (JSON)</summary><pre className={styles.data}>{o.rawText}</pre><Data value={o.evidenceIds}/></details>}
  </section>;
}
function demoStep(d){
  if(d.step===0) return d.busySet?'Make a guess or go straight to Find options.':'Add the practice meeting to begin.';
  if(d.step===1) return 'Do the suggested times fit the request?';
  if(d.step===2) return 'Look for a difference between what the model returned and what the calendar used.';
  return 'Is a correct time proof that the model understood the request? Run the checks to find out.';
}
function FirstLesson({d,set,presentation,practice}) {
  const s=L01.find(x=>x.id===d.caseId)??L01[0], o=execute(s);
  const checks=d.run&&d.busySet&&(d.step===3||practice)?evaluate(s,o):null;
  const packet=checks?replayCalendar(s.id):null;
  const actual=checks?actualL01Guess(checks[1].verdict,verdict(checks.slice(2))):null;
  const showSlots=d.busySet&&(d.step>=1||practice), showTrace=d.busySet&&(d.step>=2||practice);
  return <>
    <div className={styles.split}><section className={styles.card}><span className={styles.kicker}>Calendar workspace · L01</span><h2>Run your first AI eval</h2>
      <p>Will the AI understand the request? Will the calendar suggest a time that fits? Check both.</p>
      <p className={styles.meta}>{DATE} · Eastern time · practice calendar</p>
      <div className={styles.buttons}>{['After 3','Explicit after last meeting','By 3','Transfer: 30 minutes'].map((label,i)=><button key={label} type="button" aria-pressed={s===L01[i]} onClick={()=>set({caseId:L01[i].id,step:0,run:false,prediction:null})}>{label}</button>)}</div>
      <blockquote>{s.request}</blockquote><Calendar busy={d.busySet?s.busy:[]} slots={showSlots?o.slots:null} work={s.work}/>
      {!d.busySet&&<button className={styles.primary} onClick={()=>set({busySet:true})}>Add 16:00–17:00 practice busy block</button>}
      {d.busySet&&!practice&&d.step===0&&<fieldset className={styles.prediction}>
        <legend>What do you think will pass?</legend>
        <p>Guess whether the suggested times fit and whether the model understood the request.</p>
        <div className={styles.buttons}>{Object.entries(L01_GUESSES).map(([key,label])=>
          <button key={key} type="button" aria-pressed={d.prediction===key} onClick={()=>set({prediction:key})}>{label}</button>)}</div>
      </fieldset>}
      {d.step>0&&d.prediction&&<p className={styles.meta}>Your guess: {L01_GUESSES[d.prediction]}</p>}
      <p className={styles.hint}>{checks?'Read the two verdicts below.':practice?'Choose what to inspect first. Nothing is booked.':demoStep(d)}</p>
      {d.busySet&&!practice&&<div className={styles.buttons}><button disabled={d.step===0} onClick={()=>set({step:d.step-1,run:false})}>Previous step</button>
      {d.step<3&&<button className={styles.primary} onClick={()=>set({step:d.step+1})}>{['Find options','Show decision trace','Get ready to check'][d.step]}</button>}</div>}
      {d.busySet&&(d.step===3||practice)&&<button className={checks?undefined:styles.primary} onClick={()=>set({run:true})}>{checks?'Run again':'Run checks'}</button>}
    </section><aside className={styles.rail}><section className={styles.card}><span className={styles.kicker}>Investigation</span><h2>{presentation?'Recording cues':'Exercise steps'}</h2>
      <ol>{STEPS.map((x,i)=><li key={x} aria-current={d.step===i?'step':undefined}>{x}</li>)}</ol>
      <p>The proposed times and the model’s reading are checked separately.</p></section>
      {showTrace&&<Observation scenario={s} observation={o} showChanges={!!checks}/>}</aside></div>
    {checks&&<section className={styles.card} aria-live="polite"><h2>Independent check results</h2>
      <div className={styles.hint}>
        {d.prediction&&actual&&<p>Your guess: <strong>{L01_GUESSES[d.prediction]}</strong>. Result: <strong>{L01_GUESSES[actual]}</strong>.</p>}
        <p>{d.prediction&&actual===d.prediction&&<strong>Nice catch. </strong>}{l01ResultExplanation(actual,o.raw,o.applied)}</p>
      </div>
      <div className={styles.metrics}><div>Format <Badge value={checks[0].verdict}/></div><div>Interpretation <Badge value={checks[1].verdict}/></div>
      <div>Final slots <Badge value={verdict(checks.slice(2))}/></div></div><ResultRows rows={checks}/>
      <p><strong>What the evidence supports:</strong> {packet.policy.reason}</p>
    </section>}
  </>;
}
function SecondLesson({d,set}){
  const items=storedTrials.filter(x=>String(x.temperature)===d.profile), row=items[d.trial], live=replay(row);
  const computed=items.map(replay);
  const lists=new Set(computed.map(x=>JSON.stringify(x.observation.slots))).size;
  const raw=new Set(items.map(x=>JSON.stringify(x.raw))).size;
  const slotPass=computed.filter(x=>verdict(x.outcome)==='PASS').length;
  const buffers=items.filter(x=>x.raw.buffer>0).length;
  const rawPass=computed.filter(x=>x.checks[1].verdict==='PASS').length;
  return <><section className={styles.card}><span className={styles.kicker}>Recorded locally · replayed here</span><h2>Same request, different results</h2>
    <blockquote>{row.request}</blockquote>
    <p>Compare ten saved runs: five at each temperature. Start by comparing the times. Then look at what the model returned. These buttons replay past runs; they don’t call the model.</p>
    <div className={styles.buttons}>{['0.95','0'].map(x=><button aria-pressed={d.profile===x} key={x} onClick={()=>set({profile:x,trial:0,run:false})}>Temperature {x}</button>)}</div>
    <div className={styles.buttons}>{items.map((x,i)=><button aria-pressed={i===d.trial} key={x.seed} onClick={()=>set({trial:i,run:false})}>Trial {i+1}</button>)}</div>
    <p className={styles.meta}>{row.model} · seed {row.seed} · {DATE} New York · stored output, no new call</p>
    <Calendar busy={live.scenario.busy} slots={live.observation.slots} work={live.scenario.work}/>
    <p className={styles.meta}>Times from the original run: {row.slots.map(x=>x.join('–')).join(', ')}. The browser builds the timeline above from the saved model reply.</p>
    <button className={styles.primary} onClick={()=>set({run:true})}>Score five saved trials</button>
  </section><Observation scenario={live.scenario} observation={live.observation}/>
  {d.run&&<section className={styles.card}><h2>What changed across five runs?</h2><div className={styles.metrics}>
    <div><strong>{slotPass}/5</strong> valid slot lists</div><div><strong>{buffers}/5</strong> replies added a buffer</div><div><strong>{raw}</strong> distinct interpretations · {lists} distinct slot lists</div><div><strong>{rawPass}/5</strong> model replies match the request</div></div>
    <div className={styles.scroll}><table><caption>The same five run seeds were used at both temperatures</caption><thead><tr><th>Seed</th><th>Model’s extra time</th><th>Model asked for after last meeting</th><th>Outcome</th></tr></thead><tbody>
      {computed.map((x,i)=><tr key={items[i].seed}><td>{items[i].seed}</td><td>{items[i].raw.buffer} min</td><td>{items[i].raw.after_last?'Yes':'No'}</td><td>{verdict(x.outcome)}</td></tr>)}
    </tbody></table></div><p>Five attempts at one request, not five requests. These checks do not score closeness to noon or establish overall model accuracy.</p></section>}</>;
}
function ThirdLesson({d,set}) {
  const s=SCHEMA_CASES.find(x=>x.id===d.schema)??SCHEMA_CASES[0], o=execute(s);
  return <><section className={styles.card}><span className={styles.kicker}>Deadline boundary</span><h2>Write a check that catches the right failure</h2>
    <p>Both times are free and last 45 minutes. The request says to finish by 15:00. Add a check so 14:15–15:00 passes and 14:16–15:01 doesn’t.</p>
    <CheckBuilder checks={d.checks} set={checks=>set({checks,run:false})} allowed={['collection','duration','finish','clear']}
      labels={{collection:'At least one time is offered',duration:'Each time lasts 45 minutes',finish:'Each time ends by 15:00',clear:'The times avoid busy blocks'}}/>
    <button className={styles.primary} onClick={()=>set({run:true})}>Check both times</button>
    {d.run&&<div className={styles.compare}>{['boundary','late'].map((v,i)=>{
      const checks=evaluate(MUTATION_CASE,execute(MUTATION_CASE,v),d.checks);
      return <div key={v}><h3>{i?'14:16–15:01':'14:15–15:00'}</h3><Badge value={verdict(checks)}/><ResultRows rows={checks}/></div>;
    })}</div>}<p className={styles.hint}>Try removing the 15:00 check. Can the late time pass now?</p>
  </section><details className={styles.card}><summary>Optional: check the format separately</summary><p>An answer can be readable by the app and still misunderstand the request.</p>
    <label>Choose a model reply <select value={s.id} onChange={e=>set({schema:e.target.value})}>{SCHEMA_CASES.map((x,i)=><option key={x.id} value={x.id}>{['Valid format and intent','Valid format, wrong meaning','Malformed JSON','Missing duration','Wrong duration type'][i]}</option>)}</select></label>
    <details><summary>See the model reply (JSON)</summary><pre className={styles.data}>{s.rawText}</pre></details><ResultRows rows={evaluate(s,o,PRESET.slice(0,2))}/></details></>;
}
function download(name,body,type){
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function snapshot(id,d){
  if(/^L1[1-4]$/.test(id))return advancedEvidence(id,d);
  if(id==='L01'){
    const scenario=L01.find(x=>x.id===d.caseId),observed=d.busySet?execute(scenario):null;
    return {scenario,observed,checks:d.run&&observed?evaluate(scenario,observed):PRESET.map(c=>({kind:c.kind,executionStatus:'not_run',verdict:null}))};
  }
  if(id==='L02'){
    const rows=storedTrials.filter(x=>String(x.temperature)===d.profile);
    return {recorded:rows,computed:rows.map(row=>{const o=replay(row);return {scenario:o.scenario,observed:o.observation,checks:d.run?o.checks:[]};})};
  }
  if(id==='L03'||id==='L06'||id==='L08'){
    const variants=id==='L03'?['boundary','late']:id==='L06'?[d.variant]:Object.keys({baseline:1,boundary:1,alternate:1,late:1,short:1,overlap:1,rawExtra:1,date:1,empty:1,missing:1});
    return {scenario:MUTATION_CASE,checks:d.checks,variants:variants.map(v=>{const o=execute(MUTATION_CASE,v);return {observed:o,results:d.run?evaluate(MUTATION_CASE,o,d.checks):[]};})};
  }
  if(id==='L04'){const t=TRACES.find(x=>x.id===d.record);return {scenario:t.scenario,observed:t.observation,annotations:d.annotations};}
  if(id==='L05') return {referenceOrigin:'learner_submission',dataset:d.dataset,issues:datasetIssues(d.dataset)};
  if(id==='L07') return {rubricState:'not_run_by_model',reference:RUBRIC,learner:d.rubric};
  if(id==='L09'){
    const rows=statisticsData(d.design).filter(r=>d.slice==='All'||r.category===d.slice);
    return {origin:'authored_simulation',design:d.design,rows,summary:Object.fromEntries(['A','B'].map(p=>[p,summarize(rows.filter(r=>r.period===p))]))};
  }
  if(id==='L10') return {population:'independent binary trials',observed:{n:d.n,failures:d.fails,wilson:wilson(d.fails,d.n),upperWhenZero:d.fails===0?zeroBound(d.n):null},
    simulation:{generator:'LCG32 v1',seed:d.seed,p:d.probability/100,samples:simulate(d.n,d.probability/100,d.seed)},requiredForTarget:sampleSize(d.risk/100)};
  return {lesson:id,inputs:d};
}
export default function Workspace(){
  const hash=useSyncExternalStore(subscribe,getHash,serverHash);
  const match=/^#(L0[1-9]|L1[0-4])(?:-(presentation|practice))?$/.exec(hash);
  const id=match?.[1]??'L01', lesson=included.find(x=>x.id===id);
  const mode=match?.[2]==='presentation'?'Presentation':match?.[2]==='practice'?'Practice':'Guided';
  const [sessions,setSessions]=useState({});
  const [message,setMessage]=useState('');
  const titleRef=useRef(null);
  const focusOnHash=useRef(null);
  useEffect(()=>{
    if(!/^#L(?:0[1-9]|1[0-4])(?:-(presentation|practice))?$/.test(hash))return;
    window.scrollTo({top:0,behavior:'instant'});
    if(focusOnHash.current===hash)titleRef.current?.focus({preventScroll:true});
    focusOnHash.current=null;
  },[hash]);
  function onLessonLink(event,target){
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    // Keyboard and assistive-technology clicks have no pointer click count.
    const keyboard=event.detail===0;
    focusOnHash.current=keyboard?target:null;
    if(target===window.location.hash){
      window.scrollTo({top:0,behavior:'instant'});
      if(keyboard)titleRef.current?.focus({preventScroll:true});
      focusOnHash.current=null;
    }
  }
  const d=sessions[id]??BASE();
  const set=(patch)=>setSessions(prev=>({...prev,[id]:{...(prev[id]??BASE()),...patch}}));
  const href=(target,newMode=mode)=>'#'+target+(newMode==='Guided'?'':'-'+newMode.toLowerCase());
  function save(){
    try {localStorage.setItem(STORAGE,JSON.stringify({edition:EDITION,version:VERSION,sessions:{...readSession(),...sessions,[id]:d}}));setMessage('Progress saved in this browser. Use Restore saved progress after reloading.');}
    catch {setMessage('Browser storage is unavailable. Download the JSON bundle instead.');}
  }
  function restore() {const saved=readSession();if(!Object.keys(saved).length){setMessage('No compatible saved progress found.');return;}setSessions(saved);setMessage('Restored compatible local progress.');}
  function clear(){try{localStorage.removeItem(STORAGE);setSessions({});setMessage('All local Labs progress is cleared.');}catch{setMessage('Browser storage could not be cleared.');}}
  async function importFile(file){
    if(!file)return;
    try {
      if(file.size>1024*1024) throw Error('Choose a Labs bundle under 1 MB.');
      const text=await file.text();
      const bundle=JSON.parse(text);
      if(bundle?.schema===CALENDAR_PACKET){
        const packet=parseCalendarPacket(text);
        setSessions(old=>({...old,L01:{...BASE(),caseId:packet.scenario.id,busySet:true,step:3,run:true,...packet.learner}}));
        window.location.hash=href('L01','Guided');
        setMessage('Replayed Lesson 1 from local inputs. Checks were recomputed; no saved verdict was accepted.');
        return;
      }
      if(bundle.edition!==EDITION||bundle.version!==VERSION)throw Error('This bundle needs a different course edition or engine version. Your existing work was not changed.');
      if(!included.some(x=>x.id===bundle.lesson)||!validateData(bundle.data))throw Error('The file contains unsupported lesson inputs.');
      setSessions(old=>({...old,[bundle.lesson]:bundle.data}));window.location.hash=href(bundle.lesson);
      setMessage('Imported lesson inputs. The app uses those inputs, not the saved verdicts.');
    } catch(e){setMessage(e.message||'Could not read a Labs bundle.');}
  }
  function exportBundle(markdown=false){
    const evidence=snapshot(id,d),identity={edition:EDITION,version:VERSION,lesson:id,data:d,evidence};
    const stamp=fingerprint(identity), metadata={...identity,semanticFingerprint:stamp,virtualClock:CLOCK,timeZone:ZONE,
      reproducibleAt:'/labs/trust-calendar'+href(id,'Guided'),exportedAt:new Date().toISOString()};
    if(markdown)download('trust-calendar-'+id+'.md',['# Trust Calendar · '+lesson.title,'','Edition '+EDITION+' · engine '+VERSION+' · fingerprint '+stamp,
      '','Frozen scenario clock '+CLOCK+' · '+ZONE,'','Reopen: '+metadata.reproducibleAt,'','## Finding',d.finding||'Not recorded.',
      '','## Decision and limits',d.decision||'Not recorded.','',
      'The report separates supplied examples from results computed in the browser. Its fingerprint identifies the report’s inputs and results; it does not certify them.',
      '','## Inspectable evidence','', '    '+JSON.stringify(evidence,null,2).replaceAll('\n','\n    ')].join('\n'),'text/markdown');
    else download('trust-calendar-'+id+'.json',JSON.stringify(metadata,null,2),'application/json');
    setMessage('Downloaded the '+id+' report.');
  }
  function exportCalendarReplay(){
    const packet=replayCalendar(d.caseId,{finding:d.finding,decision:d.decision});
    download('trust-calendar-'+d.caseId+'-replay.json',JSON.stringify(packet,null,2),'application/json');
    setMessage('Downloaded a replay for the local reference runner.');
  }
  return <div className={styles.shell} data-mode={mode.toLowerCase()}>
    <header className={styles.workHeader}><div><a className={styles.kicker} href="/labs">Hyper-Agile Labs</a><h1>Trust Calendar</h1>
      <p>Practice with a real scheduler and supplied AI evidence. Nothing connects to a personal calendar.</p></div><span className={styles.local}>Browser-local practice</span></header>
    <nav className={styles.lessonNav} aria-label="Lab lessons">{included.map(x=><a key={x.id} href={href(x.id)} onClick={event=>onLessonLink(event,href(x.id))} aria-current={id===x.id?'page':undefined} title={x.title}>{x.id}</a>)}</nav>
    <div className={styles.toolbar}><span ref={titleRef} tabIndex={-1} className={styles.meta}>{id} · {lesson.title}</span><div className={styles.buttons}>{MODES.map(x=><a href={href(id,x)} onClick={event=>onLessonLink(event,href(id,x))} key={x} aria-current={x===mode?'page':undefined}>{x}</a>)}</div></div>
    <div className={styles.stack} key={id}>
      {id==='L01'&&<FirstLesson d={d} set={set} presentation={mode==='Presentation'} practice={mode==='Practice'}/>}
      {id==='L02'&&<SecondLesson d={d} set={set}/>}
      {id==='L03'&&<ThirdLesson d={d} set={set}/>}
      {id==='L04'&&<TraceLab d={d} set={set}/>}
      {id==='L05'&&<DatasetLab d={d} set={set}/>}
      {id==='L06'&&<MutationLab d={d} set={set} builder/>}
      {id==='L07'&&<RubricLab d={d} set={set}/>}
      {id==='L08'&&<MutationLab d={d} set={set}/>}
      {id==='L09'&&<SliceLab d={d} set={set}/>}
      {id==='L10'&&<IntervalLab d={d} set={set}/>}
      {/^[L]1[1-4]$/.test(id)&&<AdvancedActivities id={id} d={d} set={set}/>}
    </div>
    {mode!=='Presentation'&&<details key={id+'-save'} className={styles.card}><summary>Save or share</summary>
      <div className={styles.form}><label>Finding<textarea maxLength={1800} value={d.finding} onChange={e=>set({finding:e.target.value})}/></label>
      <label>Decision, owner, and any limits<textarea maxLength={1800} value={d.decision} onChange={e=>set({decision:e.target.value})}/></label></div>
      <div className={styles.buttons}><button onClick={save}>Save progress</button><button onClick={restore}>Restore saved progress</button>
      <button onClick={()=>{setSessions(prev=>({...prev,[id]:BASE()}));setMessage('Reset current exercise. Saved progress remains until you overwrite or clear it.');}}>Reset exercise</button>
      <button className={styles.primary} onClick={()=>exportBundle()}>Download JSON evidence</button><button onClick={()=>exportBundle(true)}>Download Markdown report</button></div>
      {id==='L01'&&d.run&&d.busySet&&<p><button onClick={exportCalendarReplay}>Download reproducible replay</button> <small>Reopen it here, run it with the local reference CLI, or <a className="underline underline-offset-4" href="/tools/eval-evidence-handoff">use it in an evidence handoff</a>.</small></p>}
      <label>Import evidence JSON <input type="file" accept=".json,application/json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value='';}}/></label>
      <details><summary>Clear all locally saved progress</summary><button onClick={clear}>Confirm clear all</button></details>
    </details>}
    <p role="status" className={styles.meta}>{message}</p>
  </div>;
}
