'use client';
import {useState} from 'react';
import {Data,ResultRows} from './Workspace.jsx';
import {TRACES,TRACE_LABELS,RUBRIC,MUTATION_CASE,statisticsData} from './content.mjs';
import {OPERATORS,MUTANTS,OUTCOME,execute,evaluate,mutationReport,time,timezoneExamples,wilson,zeroBound,sampleSize,simulate,summarize,datasetIssues} from './engine.mjs';
import styles from './labs.module.css';

const rowBlank={label:'',tag:'',reason:'',severity:'low',evidence:''};
const pct=n=>n===null?'Unavailable':(100*n).toFixed(2)+'%';
const whole=(raw,min,max)=>Math.max(min,Math.min(max,Math.trunc(Number(raw)||0)));
const fields=['intent','date','duration','not_before','finish_by','after_last','buffer'];
const stages=['request','raw','used','slots','state'];
const comparison=(v,options)=>options.map(x=><option key={x} value={x}>{x}</option>);
function getValue(field,txt){
  if(field==='duration'||field==='buffer')return Number(txt);
  if(field==='after_last')return txt==='true';
  return txt===''?null:txt;
}
export function CheckBuilder({checks,set,allowed=Object.keys(OPERATORS),labels=OPERATORS}){
  const [kind,setKind]=useState(allowed[0]);
  const [field,setField]=useState('after_last');
  const [value,setValue]=useState('false');
  const [first,setFirst]=useState('request');
  const [second,setSecond]=useState('slots');
  const [ids,setIds]=useState(['busy-1']);
  const typed=kind==='field'||kind==='transition';
  const add=()=>{
    const def={kind}; if(typed){def.field=field;def.value=getValue(field,value);}
    if(kind==='outcome')def.value=['proposed','clarify','unsupported'].includes(value)?value:'proposed';
    if(kind==='evidence'||kind==='order')def.a=first;
    if(kind==='order')def.b=second;
    if(kind==='unchanged')def.ids=ids;
    set([...checks,def]);
  };
  return <div className={styles.builder}><label>Check to add <select value={kind} onChange={e=>setKind(e.target.value)}>{allowed.map(k=><option key={k} value={k}>{labels[k]??OPERATORS[k]}</option>)}</select></label>
    {typed&&<><label>Field <select value={field} onChange={e=>{setField(e.target.value);setValue(e.target.value==='after_last'?'false':'');}}>{comparison(field,fields)}</select></label>
    <label>Expected value {field==='after_last'?<select value={value} onChange={e=>setValue(e.target.value)}>{comparison(value,['false','true'])}</select>:<input value={value} onChange={e=>setValue(e.target.value)} maxLength={80} type={field==='duration'||field==='buffer'?'number':'text'}/>}</label></>}
    {kind==='outcome'&&<label>Expected outcome <select value={['proposed','clarify','unsupported'].includes(value)?value:'proposed'} onChange={e=>setValue(e.target.value)}>{comparison(value,['proposed','clarify','unsupported'])}</select></label>}
    {(kind==='evidence'||kind==='order')&&<label>Evidence A <select value={first} onChange={e=>setFirst(e.target.value)}>{comparison(first,stages)}</select></label>}
    {kind==='order'&&<label>Evidence B <select value={second} onChange={e=>setSecond(e.target.value)}>{comparison(second,stages)}</select></label>}
    {kind==='unchanged'&&<label><input type="checkbox" checked={ids.length>0} onChange={e=>setIds(e.target.checked?['busy-1']:[])}/> Protect the named busy-1 record</label>}
    <button disabled={checks.length>=20||kind==='order'&&first===second||kind==='unchanged'&&!ids.length} onClick={add}>Add check</button>
    {checks.length?<ul className={styles.checks}>{checks.map((c,i)=><li key={i}><span>{labels[c.kind]??OPERATORS[c.kind]}{c.field?' · '+c.field+' = '+String(c.value):''}</span>
      <button aria-label={'Remove '+(labels[c.kind]??OPERATORS[c.kind])} onClick={()=>set(checks.filter((_,j)=>i!==j))}>Remove</button></li>)}</ul>:<p>No checks selected. A missing check cannot pass the exercise.</p>}
  </div>;
}
function tableSlots(slots){
  return slots?.length?slots.map(s=>time(s.start)+'–'+time(s.end)+' ('+s.date+')').join(', '):Array.isArray(slots)?'Empty candidate list':'Missing outcome evidence';
}
function saveFile(name,data,type='text/plain'){
  const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
  a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function TraceLab({d,set}){
  const pack=TRACES.filter(t=>t.split===d.traceSet), t=pack.find(x=>x.id===d.record)??pack[0];
  const [revealed,setRevealed]=useState(false);
  const v=d.annotations[t.id]??rowBlank;
  const patch=p=>set({annotations:{...d.annotations,[t.id]:{...v,...p}}});
  const annotated=pack.filter(x=>d.annotations[x.id]?.label);
  const count=Object.entries(annotated.reduce((s,x)=>{const k=d.annotations[x.id].label;s[k]=(s[k]??0)+1;return s;},{}));
  const o=t.observation;
  return <section className={styles.card}><span className={styles.kicker}>Triage workbench · L04</span><h2>Find recurring failure modes</h2>
    <p>Start with 12 worked examples. For each, pick the main problem and where you spotted it. Then try six more on your own.</p>
    <div className={styles.buttons}>{['guided','practice'].map(x=><button key={x} aria-pressed={d.traceSet===x} onClick={()=>{set({traceSet:x,record:x==='guided'?'T01':'T13'});setRevealed(false);}}>{x==='guided'?'12 guided cases':'6 practice cases'}</button>)}</div>
    <label>Sample <select value={t.id} onChange={e=>{set({record:e.target.value});setRevealed(false);}}>{pack.map(x=><option key={x.id}>{x.id}</option>)}</select></label>
    <blockquote>{t.scenario.request}</blockquote>
    <p><strong>Observed:</strong> {tableSlots(o.slots)}{o.assistantClaim?' · Assistant claimed: '+o.assistantClaim:''}</p>
    <details><summary>See what the model said and what the calendar changed (JSON)</summary><Data value={{raw:o.raw,applied:o.applied,slots:o.slots,before:o.before,after:o.after,ids:o.evidenceIds}}/></details>
    <div className={styles.form}><label>Main issue <select value={v.label} onChange={e=>patch({label:e.target.value})}><option value="">Unlabeled</option>{comparison(v.label,TRACE_LABELS)}</select></label>
      <label>Extra label (optional) <input maxLength={80} value={v.tag} onChange={e=>patch({tag:e.target.value})}/></label>
      <label>Severity <select value={v.severity} onChange={e=>patch({severity:e.target.value})}>{comparison(v.severity,['low','medium','high'])}</select></label>
      <label>What supports your answer? <select value={v.evidence} onChange={e=>patch({evidence:e.target.value})}><option value="">Choose what supports it</option>{Object.entries(o.evidenceIds).map(([key,value])=><option key={key} value={value}>{({raw:'Model reply',request:'Request',used:'Rules the calendar used',slots:'Suggested times',state:'Calendar before and after'})[key]??key} · {value}</option>)}</select></label>
      <label>Why does it matter? <textarea maxLength={400} value={v.reason} onChange={e=>patch({reason:e.target.value})}/></label></div>
    <button disabled={!v.label||!v.evidence||!v.reason.trim()} onClick={()=>setRevealed(true)}>Compare with the example answer</button>
    {revealed&&<p className={styles.hint}><strong>{t.label}:</strong> {t.reason} Your rationale remains your own, not automatically graded.</p>}
    <h3>Cases reviewed: {annotated.length}/{pack.length}</h3><ul>{count.map(([k,n])=><li key={k}>{k}: {n}</li>)}</ul>
  </section>;
}
export function DatasetLab({d,set}){
  const [selected,setSelected]=useState(TRACES[0].id);
  const [checked,setChecked]=useState(false);
  const add=(ids)=>{const next=[...d.dataset];for(const id of ids){if(next.some(x=>x.id===id)||next.length>=20)continue;
    const t=TRACES.find(x=>x.id===id);
    next.push({id,family:t.scenario.family,requirement:t.scenario.request,allowed:'',forbidden:'',risk:'',category:'',split:'development',label:'unresolved',review:'unreviewed'});
  }set({dataset:next});setChecked(false);};
  const patch=(i,x)=>{set({dataset:d.dataset.map((r,j)=>j===i?{...r,...x}:r)});setChecked(false);};
  const issues=datasetIssues(d.dataset);
  function exportCsv(){
    const keys=['id','family','requirement','allowed','forbidden','category','risk','split','label','review'];
    const cell=v=>'"'+(/^[=+@\-\t\r]/.test(v)?"'":"")+v.replaceAll('"','""')+'"';
    saveFile('trust-calendar-dataset.csv',[keys.join(','),...d.dataset.map(r=>keys.map(k=>cell(r[k]??'')).join(','))].join('\n'),'text/csv');
  }
  return <section className={styles.card}><span className={styles.kicker}>Dataset workspace · L05</span><h2>Build a golden dataset</h2>
    <p>Build a set of ten cases with agreed answers. Describe what can happen and what must not happen. Keep similar cases together when you divide the set. If you can’t agree on an answer, leave it unresolved.</p>
    <div className={styles.buttons}><label>Case catalog <select value={selected} onChange={e=>setSelected(e.target.value)}>{comparison(selected,TRACES.map(t=>t.id))}</select></label>
      <button onClick={()=>add([selected])}>Add case</button><button onClick={()=>add(TRACES.slice(0,10).map(x=>x.id))}>Load ten unlabeled cases</button></div>
    <p>{d.dataset.length} cases · {d.dataset.filter(x=>x.label!=='unresolved'&&x.review!=='unreviewed').length} labeled and reviewed by learner</p>
    {d.dataset.map((r,i)=><details key={r.id}><summary>{r.id} · {r.family} · {r.split} · {r.label}</summary><div className={styles.form}>
      {Object.entries({requirement:'Requirement',allowed:'Acceptable alternatives',forbidden:'Forbidden effects',risk:'Risk rationale',family:'Family ID'}).map(([key,label])=><label key={key}>{label}<input maxLength={400} value={r[key]} onChange={e=>patch(i,{[key]:e.target.value})}/></label>)}
      <label>Category <select value={r.category} onChange={e=>patch(i,{category:e.target.value})}><option value="">Select</option>{comparison(r.category,TRACE_LABELS)}</select></label>
      <label>Split <select value={r.split} onChange={e=>patch(i,{split:e.target.value})}>{comparison(r.split,['development','assessment'])}</select></label>
      <label>Reference label <select value={r.label} onChange={e=>patch(i,{label:e.target.value,review:'unreviewed'})}>{comparison(r.label,['unresolved','supported','defective'])}</select></label>
      <label><input type="checkbox" checked={r.review==='author_reviewed'} disabled={r.label==='unresolved'} onChange={e=>patch(i,{review:e.target.checked?'author_reviewed':'unreviewed'})}/> I reviewed this label</label>
    </div><button onClick={()=>{set({dataset:d.dataset.filter((_,j)=>i!==j)});setChecked(false);}}>Remove {r.id}</button></details>)}
    <div className={styles.buttons}><button onClick={()=>setChecked(true)}>Validate dataset</button><button disabled={!d.dataset.length} onClick={exportCsv}>Download dataset CSV</button></div>
    {checked&&<div role="status">{d.dataset.length<10&&<p>Add at least ten cases for this exercise.</p>}
      {issues.length?<ul>{issues.map(x=><li key={x}>{x}</li>)}</ul>:d.dataset.length>=10?<p>The set has the required fields and reviews, and related cases stay together. The app doesn’t decide whether your labels are right.</p>:null}</div>}
    <p className={styles.hint}>Try placing two versions of the same case in different groups. Check the set, then fix the warning.</p>
  </section>;
}
export function RubricLab({d,set}){
  const [record,select]=useState(RUBRIC[0].id), [reveal,setReveal]=useState(false);
  const r=RUBRIC.find(x=>x.id===record), v=d.rubric.scores[record]??{score:'',evidence:'',reason:''};
  const patch=change=>set({rubric:{...d.rubric,scores:{...d.rubric.scores,[record]:{...v,...change}}}});
  return <section className={styles.card}><span className={styles.kicker}>Semantic evaluation · L07</span><h2>Draft a rubric and apply it by hand</h2>
    <p>Write what earns 2 (supported and useful), 1 (partly useful), or 0 (unsupported or unhelpful). Skip a score if you don’t have enough evidence. You’re scoring by hand, not running an AI judge.</p>
    <label>Your scoring guide<textarea value={d.rubric.criteria} maxLength={1000} onChange={e=>set({rubric:{...d.rubric,criteria:e.target.value}})}/></label>
    <div className={styles.buttons}>{RUBRIC.map(x=><button aria-pressed={record===x.id} key={x.id} onClick={()=>{select(x.id);setReveal(false);}}>{x.id}</button>)}</div>
    <blockquote>{r.task}</blockquote><p><strong>{r.id}:source</strong> · {r.raw}</p><p><strong>{r.id}:reply</strong> · {r.outcome}</p>
    <div className={styles.form}><label>Your score <select value={v.score} onChange={e=>patch({score:e.target.value})}><option value="">Unscored</option>{comparison(v.score,['0','1','2','abstain'])}</select></label>
    <label>Evidence reference <select value={v.evidence} onChange={e=>patch({evidence:e.target.value})}><option value="">Select</option>{comparison(v.evidence,[r.id+':source',r.id+':reply'])}</select></label>
    <label>Explanation<textarea value={v.reason} maxLength={600} onChange={e=>patch({reason:e.target.value})}/></label></div>
    <button disabled={!v.score||!v.evidence||!v.reason.trim()||!d.rubric.criteria.trim()} onClick={()=>setReveal(true)}>Compare with authored example</button>
    {reveal&&<p className={styles.hint}>Authored example: <strong>{r.reference}</strong>. {r.reason} Your explanation is not automatically graded.</p>}
    <p>{Object.values(d.rubric.scores).filter(x=>x.score&&x.evidence&&x.reason).length}/4 examples scored. Transfer: explain why a justified decline can earn full credit.</p>
  </section>;
}
function pythonStarter(checks){
  const supported=checks.filter(c=>OUTCOME.some(o=>o.kind===c.kind)).map(c=>c.kind);
  const checksByKind={
    collection:'    assert 1 <= len(slots) <= 3',
    day:'    assert all(s["date"] == "2026-12-08" for s in slots)',
    duration:'    assert all(s["end"] - s["start"] == 45 for s in slots)',
    start:'    assert all(s["start"] >= 540 for s in slots)',
    finish:'    assert all(s["end"] <= 900 for s in slots)',
    clear:'    assert all(not (s["start"] < 600 and 570 < s["end"]) for s in slots)',
  };
  return ['# Standalone pytest starter. Browser does not execute Python.',
    '# Exported slot checks only; raw/evidence operators are not translated.',
    'from pathlib import Path','import json','import pytest','','DATA = json.loads(Path(__file__).with_name("trust_calendar_slots.json").read_text())',
    '@pytest.mark.parametrize("example", DATA)','def test_slots(example):','    slots = example["slots"]',
    '    assert isinstance(slots, list)  # absent evidence cannot pass',
    ...supported.map(k=>checksByKind[k]),''].join('\n');
}
export function MutationLab({d,set,builder=false}){
  const s=MUTATION_CASE, o=execute(s,d.variant), matrix=d.run&&!builder?mutationReport(s,d.checks):null;
  const controls=matrix?.filter(x=>x.control), faults=matrix?.filter(x=>!x.control);
  const detected=faults?.filter(x=>x.status==='Detected').length??0, survived=faults?.filter(x=>x.status==='Survived').length??0;
  const missing=faults?.length-detected-survived, concrete=faults?.filter(x=>x.key!=='missing')??[];
  const complete=!!matrix&&controls.every(x=>x.status==='Accepted valid control')&&concrete.every(x=>x.status==='Detected')&&matrix.find(x=>x.key==='missing').status!=='Survived';
  const allowed=Object.keys(OPERATORS);
  return <section className={styles.card}><span className={styles.kicker}>{builder?'Typed assertion builder · L06':'Mutation workbench · L08'}</span>
    <h2>{builder?'Write repeatable checks':'Test whether your checks catch real defects'}</h2>
    <blockquote>{s.request}</blockquote><p>{builder?'Choose one result to check. Write separate rules for what the model understood, what it returned, and what changed on the calendar.':'Can your checks catch a bad result without rejecting a good one? Missing evidence should never count as a pass.'}</p>
    {builder&&<label>Observation <select value={d.variant} onChange={e=>set({variant:e.target.value,run:false})}>{Object.entries(MUTANTS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
    <CheckBuilder checks={d.checks} set={checks=>set({checks,run:false})} allowed={allowed}/>
    <div className={styles.buttons}>
      <button onClick={()=>set({checks:[{kind:'meaning'},...OUTCOME],run:false})}>Load reference checks</button>
      <button className={styles.primary} onClick={()=>set({run:true})}>{builder?'Execute selected checks':'Run controls and mutations'}</button>
    </div>
    {builder&&<><p><strong>Observed slots:</strong> {tableSlots(o.slots)}</p><details><summary>Inspect evidence JSON</summary><Data value={o}/></details>
      {d.run&&<ResultRows rows={evaluate(s,o,d.checks)}/>}
      <details><summary>Explore ambiguous and nonexistent local times</summary><p>Policy: reject a nonexistent wall time; ask which occurrence for an ambiguous one. Eastern, independent of the browser clock.</p>
        <ul>{timezoneExamples().map(x=><li key={x.date}>{x.date} {x.clock}: {x.matches.length?x.matches.join(' or '):'No matching instant'}.</li>)}</ul></details>
      <div className={styles.buttons}><button onClick={()=>saveFile('test_trust_calendar_slots.py',pythonStarter(d.checks))}>Download pytest starter</button>
      <button onClick={()=>saveFile('trust_calendar_slots.json',JSON.stringify(['boundary','alternate'].map(v=>execute(s,v)).map(x=>({variant:x.variant,slots:x.slots})),null,2),'application/json')}>Download valid control fixtures</button></div>
      <p className={styles.hint}>Add a check that allows a time ending exactly at the deadline. Try an on-time result and one that ends a minute late.</p></>}
    {matrix&&<><div className={styles.metrics}><div>{detected}/{detected+survived} assessable faults detected</div><div>{missing} unavailable · {controls.filter(x=>x.status==='Accepted valid control').length}/{controls.length} valid controls accepted</div></div>
      <p role="status">{complete?'Challenge complete: valid controls accepted, concrete defects detected, and missing evidence did not pass.':'See which bad results slipped through or which good ones were rejected. Then revise your checks.'}</p>
      {matrix.map(x=><details key={x.key}><summary>{x.label} · {x.status}</summary><ResultRows rows={x.results}/></details>)}
      <p className={styles.hint}>Remove the deadline check and run again. Does the late time slip through?</p></>}
  </section>;
}
export function SliceLab({d,set}){
  const dataset=statisticsData(d.design), rows=dataset.filter(r=>d.slice==='All'||r.category===d.slice);
  const by=['A','B'].map(period=>({period,...summarize(rows.filter(r=>r.period===period))}));
  return <section className={styles.card}><span className={styles.kicker}>Statistics workspace · L09</span><h2>Look past the overall rate</h2>
    <p>An overall rate can improve even if the system doesn’t. Compare the same requests, then compare what happens when the mix of requests changes. These are practice numbers.</p>
    <div className={styles.buttons}>{['paired','mix'].map(x=><button key={x} aria-pressed={d.design===x} onClick={()=>set({design:x,slice:'All'})}>{x==='paired'?'Matched cases':'Population mix'}</button>)}</div>
    <label>Request type <select value={d.slice} onChange={e=>set({slice:e.target.value})}>{comparison(d.slice,['All','Simple','Deadline'])}</select></label>
    <div className={styles.bars} aria-hidden="true">{by.map(r=><div key={r.period}><span>{r.period}</span><meter min={0} max={1} value={r.rate??0}/></div>)}</div>
    <div className={styles.scroll}><table><caption>Failure rate among cases with a pass or fail</caption><thead><tr><th>Period</th><th>Failures / judged</th><th>Inconclusive</th><th>Mean ms</th><th>Median ms</th><th>Range ms</th></tr></thead>
      <tbody>{by.map(r=><tr key={r.period}><td>{r.period}</td><td>{r.FAIL}/{r.judged} · {pct(r.rate)}</td><td>{r.INCONCLUSIVE}</td><td>{r.mean?.toFixed(1)??'—'}</td><td>{r.median??'—'}</td><td>{r.spread??'—'}</td></tr>)}</tbody></table></div>
    <details><summary>Inspect the {rows.length} underlying records</summary><div className={styles.scroll}><table><thead><tr><th>Record</th><th>Family</th><th>Slice</th><th>Verdict</th><th>Authored ms</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.id}</td><td>{r.family}</td><td>{r.category}</td><td>{r.verdict}</td><td>{r.ms}</td></tr>)}</tbody></table></div></details>
    <p className={styles.hint}>{d.design==='mix'?'Compare the overall rates, then choose Deadline. Did the system change, or did the mix of requests change?':'Look at the excluded cases. Why do we divide by 11 instead of 12?'}</p>
  </section>;
}
export function IntervalLab({d,set}){
  const values=wilson(d.fails,d.n), bound=d.fails===0?zeroBound(d.n):null;
  const sim=simulate(d.n,d.probability/100,d.seed);
  const histogram=Object.entries(sim.reduce((s,n)=>{s[n]=(s[n]??0)+1;return s;},{}));
  return <section className={styles.card}><span className={styles.kicker}>Statistics workspace · L10</span><h2>Know what a small sample cannot tell you</h2>
    <p>How much should you trust a clean run? This exercise treats each trial as an independent draw from the same group. Repeating one request doesn’t establish independence.</p>
    <div className={styles.form}>
      <label>Trials (0–1,000) <input type="number" min={0} max={1000} value={d.n} onChange={e=>{const n=whole(e.target.value,0,1000);set({n,fails:Math.min(n,d.fails)});}}/></label>
      <label>Observed failures <input type="number" min={0} max={d.n} value={d.fails} onChange={e=>set({fails:whole(e.target.value,0,d.n)})}/></label>
      <label>Target upper failure bound (%) <input type="number" min={1} max={99} value={d.risk} onChange={e=>set({risk:whole(e.target.value,1,99)})}/></label>
    </div><div className={styles.metrics}><div><strong>{d.fails}/{d.n}</strong> observed failures</div>
      <div><strong>{values?values.map(pct).join(' to '):'Unavailable'}</strong> Wilson · two-sided 95%</div><div><strong>{pct(bound)}</strong> Zero-failure upper bound · one-sided 95%</div></div>
    <p>With zero observed failures, at least <strong>{sampleSize(d.risk/100)}</strong> independent trials are needed for a one-sided bound at or below {d.risk}%.</p>
    {d.fails!==0&&<p>The zero-failure bound is not applicable when failures were observed.</p>}
    <h3>Simulate repeated samples</h3><p>The browser generates 160 practice samples at the failure probability you choose. No model is called.</p>
    <div className={styles.form}><label>Assumed failure probability (%) <input type="number" min={0} max={100} value={d.probability} onChange={e=>set({probability:whole(e.target.value,0,100)})}/></label>
    <label>Simulation seed <input type="number" min={0} max={4294967295} value={d.seed} onChange={e=>set({seed:whole(e.target.value,0,4294967295)})}/></label></div>
    {sim.length?<><p>{sim.filter(x=>x===0).length}/{sim.length} simulated samples observed zero failures.</p>
    <div className={styles.bars} aria-hidden="true">{histogram.slice(0,15).map(([x,n])=><div key={x}><span>{x}</span><meter min={0} max={Math.max(...histogram.map(([,x])=>x))} value={n}/></div>)}</div>
    <details><summary>Histogram table · {histogram.length} bins</summary><div className={styles.scroll}><table><thead><tr><th>Failures in one simulated sample</th><th>Frequency</th></tr></thead><tbody>{histogram.map(([x,n])=><tr key={x}><td>{x}</td><td>{n}</td></tr>)}</tbody></table></div></details></>:<p>No samples simulated when the trial count is zero.</p>}
    <p className={styles.hint}>Compare zero failures in 20 trials with zero in 200. Does either put the upper limit at or below 1%?</p>
  </section>;
}
