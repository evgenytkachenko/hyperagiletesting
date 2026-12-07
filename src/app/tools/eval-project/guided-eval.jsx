'use client';
import { useRef, useState } from 'react';
import { starterChecks, projectCases, projectPlan, runProject, projectBrief } from '@/labs/guided-eval.mjs';
import { checkLibrary, fullCheckIds } from '@/labs/check-library.mjs';
import { serializeDataset } from '@/labs/dataset-studio.mjs';
import { time } from '@/labs/engine.mjs';
import s from '@/labs/labs.module.css';

const steps=['Choose the checks','Build the dataset','Read the evidence'];
const catalog=projectCases();
const getCheck=id=>checkLibrary.find(c=>c.id===id);
const modeText={development:'Development',assessment:'Assessment'};
function download(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function GuidedEval(){
  const [step,setStep]=useState(0);
  const [checks,setChecks]=useState([...starterChecks]);
  const [optional,setOptional]=useState([]);
  const heading=useRef(null);
  const run=step===2?runProject(checks,optional):null;
  function go(n){
    setStep(n);
    requestAnimationFrame(()=>{
      heading.current?.focus({preventScroll:true});
      heading.current?.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  function toggleCheck(id){
    setChecks(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  }
  function toggleCase(id){
    setOptional(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  }
  function reset(){setChecks([...starterChecks]);setOptional([]);go(0);}
  return <section className={s.shell}>
    <header className={s.workHeader}><div>
      <a className={s.kicker} href="/tools">Hyper-Agile Engineering Lab</a>
      <h1>An AI eval from start to decision</h1>
      <p>A scheduling assistant proposes a valid time. Would your checks catch an interpretation error that never shows up on the calendar?</p>
    </div><span className={s.local}>Guided project · Synthetic cases</span></header>
    <ol className="mb-5 grid gap-2 sm:grid-cols-3" aria-label="Project stages">{steps.map((label,i)=><li key={label}
      className="rounded border border-charcoal-line px-3 py-2" aria-current={step===i?'step':undefined}>
      <span className={step===i?'font-bold text-gold-300':'text-mist-300'}>0{i+1} · {label}</span></li>)}</ol>
    <section className={s.card}>
      <span className={s.kicker}>Step {step+1} of 3</span>
      <h2 ref={heading} tabIndex={-1} className="scroll-mt-24">{steps[step]}</h2>
      {step===0&&<>
        <p>Start with a small suite, or add checks for what you want the evidence to support. The readable-response check always runs so malformed responses can’t quietly pass.</p>
        <fieldset className={s.prediction}><legend>Check library</legend>
          {checkLibrary.map(c=><label key={c.id} className="mb-2 rounded border border-charcoal-line p-2">
            <input type="checkbox" checked={checks.includes(c.id)} disabled={c.id==='shape'} onChange={()=>toggleCheck(c.id)}/>
            {' '}<strong>{c.label}</strong> <span className={s.meta}>· {c.layer}{c.id==='shape'?' · Required':''}</span>
            <small className="ml-5 block text-mist-300">{c.description}</small>
          </label>)}
        </fieldset>
        <div className={s.buttons}><button type="button" onClick={()=>setChecks([...fullCheckIds])}>Use all library checks</button>
          <button type="button" className={s.primary} onClick={()=>go(1)}>Continue to dataset</button></div>
      </>}
      {step===1&&<>
        <p>Use Development to adjust your suite and Assessment to check new cases. The prepared case families stay in one split. These are authored examples, not an independent benchmark.</p>
        {Object.entries(modeText).map(([split,label])=><section key={split} aria-label={label}>
          <h3>{label}</h3>
          {catalog.filter(x=>x.split===split).map(row=><article key={row.id} className="mb-2 rounded border border-charcoal-line p-3">
            {row.optional?<label className="!m-0"><input type="checkbox" checked={optional.includes(row.id)} onChange={()=>toggleCase(row.id)}/>{' '} {row.request}</label>
              :<strong>{row.request}<small className="ml-2 text-mist-300">Included</small></strong>}
            <p className={s.meta}>{row.review.reason}</p>
          </article>)}
        </section>)}
        <div className={s.buttons}>
          <button type="button" onClick={()=>go(0)}>Back to checks</button>
          <button type="button" onClick={()=>download('guided-calendar-dataset.json',serializeDataset(projectPlan(checks,optional)),'application/json')}>Download current dataset</button>
          <button type="button" className={s.primary} onClick={()=>go(2)}>Run and review evidence</button>
        </div>
      </>}
      {run&&<>
        <div className={s.hint} aria-live="polite"><h3>{run.decision.label}</h3><p>{run.decision.reason}</p></div>
        {run.decision.missing.length>0&&<p>Unchecked: {run.decision.missing.map(id=>getCheck(id).label).join(', ')}.</p>}
        <div className={s.metrics}>{Object.entries(run.report.summary).map(([key,n])=><div key={key}>
          <h3>{modeText[key]}</h3><p><strong>{n.passed}/{n.scored}</strong> passed selected checks · {n.failed} failed · {n.inconclusive} inconclusive</p>
        </div>)}</div>
        {run.report.cases.map(x=><details key={x.id}>
          <summary>{x.id} · {x.status} · {modeText[x.split]}</summary>
          <p>{x.request}</p><p>Suggested: {x.observation.slots?.length?x.observation.slots.map(z=>time(z.start)+'–'+time(z.end)).join(', '):'None'}</p>
          {x.observation.raw&&<p>Supplied interpretation: “after last meeting” {x.observation.raw.after_last?'yes':'no'}.</p>}
          <ul>{x.checks.map(c=><li key={c.kind}>{getCheck(c.kind).label}: <strong>{c.verdict??c.executionStatus}</strong>. {c.why}</li>)}</ul>
        </details>)}
        <div className={s.buttons}>
          <button type="button" onClick={()=>go(0)}>Revise the checks</button>
          <button type="button" onClick={()=>download('guided-calendar-dataset.json',serializeDataset(run.plan),'application/json')}>Download dataset and checks</button>
          <button type="button" className={s.primary} onClick={()=>download('calendar-decision-brief.md',projectBrief(run),'text/markdown')}>Download decision brief</button>
        </div>
        <p className={s.meta}>Reproduce the same checks in <a className="underline" href="/tools/calendar-datasets">Dataset Studio</a> by importing the dataset, or use the command line: <code>node scripts/run-calendar-dataset.mjs --run guided-calendar-dataset.json</code>.</p>
      </>}
    </section>
    <div className={s.buttons}><button type="button" onClick={reset}>Reset project</button><a href="/tools">Back to the Engineering Lab</a></div>
  </section>;
}
