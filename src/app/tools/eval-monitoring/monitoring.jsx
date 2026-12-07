'use client';
import { useRef, useState } from 'react';
import { checkpoints, monitoringReport } from '@/labs/eval-monitoring.mjs';
import s from './monitoring.module.css';

const percent=x=>x===null?'—':(100*x).toFixed(1)+'%';
const label=g=>g==='routine'?'Routine':'Exceptions';
const guessOptions=[['worse','A regression is confirmed'],['wait','Not enough cases have been reviewed'],['same','Performance is unchanged']];
const nextLabels=['Open Tuesday’s early dashboard','Reveal Tuesday’s completed review','Open Wednesday’s completed window'];
const focusable='input,select,textarea,[contenteditable],[role="radiogroup"],[role="region"]';

function save(payload) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download='eval-monitoring-'+payload.observation.cohort+'-step-'+payload.observation.step+'.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function MonitoringLab(){
  const [step,setStep]=useState(0);
  const [guess,setGuess]=useState(null);
  const title=useRef(null);
  const report=monitoringReport(step);
  const {observation:o,comparison:c}=report;
  const advance=step<3 && (step!==1 || guess!==null);
  function showCheckpoint(){
    requestAnimationFrame(()=>{
      title.current?.focus({preventScroll:true});
      title.current?.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  function go(target){
    if(target<0||target>3||target===step||(!advance&&target>step))return;
    setStep(target);
    showCheckpoint();
  }
  function reset(){setGuess(null);setStep(0);showCheckpoint();}

  const why=step===0?'Save this reference point, including the group counts. The overall number alone is not enough.'
    :step===1?'Coverage is uneven. The reviewed rate is not the rate for all Tuesday emails.'
    :step===2?'The mix changed. Both group pass rates match Monday. The lower overall rate alone is not evidence of worse routing.'
    :'The mix is unchanged. Exceptions fell from 50.0% to 30.0%. Inspect those failures and replay matched cases before attributing a cause.';
  return <section className={s.lab} onKeyDown={e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.repeat||e.target.closest(focusable))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(step+(e.key==='ArrowRight'?1:-1));}
  }}>
    <header>
      <p className={s.kicker}>Field exercise · AI Trust Engineering</p>
      <h1>The dashboard dropped. What actually changed?</h1>
      <p className={s.intro}>You’re on call for an inbox-routing assistant. Replay three traffic windows and decide when to wait for evidence, when to check the mix, and when to investigate a group’s failures.</p>
    </header>
    <ol className={s.steps} aria-label="Replay checkpoints">{checkpoints.map((item,i)=><li key={item.asOf} aria-current={i===step?'step':undefined}>
      <span>0{i+1} / 04</span>{item.title}</li>)}</ol>
    <div className={s.panel}>
      <div className={s.header}>
        <div><p className={s.kicker}>Checkpoint {step+1} · synthetic inbox</p><h2 className={s.title} ref={title} tabIndex={-1}>{o.title}</h2></div>
        <dl className={s.time}><dt>Traffic window</dt><dd>{o.eventWindow}</dd><dt>Reviews as of</dt><dd>{o.asOf}</dd></dl>
      </div>
      <div className={s.cards}>
        <div className={s.metric}><span>Reviewed pass rate</span><strong>{percent(o.reviewedRate)}</strong><span>{o.passed} passed / {o.reviewed} reviewed</span></div>
        <div className={s.metric}><span>Review coverage</span><strong>{percent(o.coverage)}</strong><span>{o.reviewed} of {o.total} reviewed · {o.pending} pending</span></div>
        <div className={s.metric}><span>Full-window pass rate</span><strong data-incomplete={o.fullRate===null?true:undefined}>{o.fullRate===null?'Not known yet':percent(o.fullRate)}</strong>
          <span>{o.fullRate===null?'The pending cases may pass or fail.':'All labels available'}</span></div>
      </div>
      <div className={s.mix} aria-hidden="true">{Object.entries(o.groups).map(([key,g])=><span key={key} style={{width:percent(g.total/o.total)}}/>)}</div>
      <p className={s.meta}>Traffic mix: {percent(o.groups.routine.total/o.total)} routine · {percent(o.groups.exception.total/o.total)} exceptions</p>
      <div className={s.scroll} tabIndex={0} role="region" aria-label="Review coverage and results by group"><table className={s.table}>
        <thead><tr><th scope="col">Group</th><th scope="col">Reviewed</th><th scope="col">Passed</th><th scope="col">Pending</th></tr></thead>
        <tbody>{Object.entries(o.groups).map(([g,x])=><tr key={g}><th scope="row">{label(g)}</th><td>{x.reviewed}/{x.total}</td>
          <td>{x.passed}/{x.reviewed} reviewed ({percent(x.reviewedRate)})</td><td>{x.pending}</td></tr>)}</tbody>
      </table></div>

      {step===1?<fieldset><legend>What can you conclude from this dashboard?</legend>
        <div className={s.choices} role="radiogroup" aria-label="Predict what the early evidence supports">
          {guessOptions.map(([id,text])=><label key={id}><input type="radio" name="monitoring-guess" value={id} checked={guess===id} onChange={()=>setGuess(id)}/>{text}</label>)}
        </div><p className={s.meta}>Make one prediction, then advance the review clock for this same traffic window.</p>
      </fieldset>:<div className={s.callout}><strong>{step===0?'Keep the baseline':step===2?'Wait for labels, then compare the mix':'Investigate the exception group'}.</strong>
        <p>{step===2&&guess&&(guess==='wait'?'Good call: all 70 pending cases were exceptions. ':'The early score couldn’t establish that: all 70 pending cases were exceptions. ')}{why}</p></div>}
      {c&&c.kind!=='await-labels'&&<details><summary>Show the comparison math</summary>
        <p>Change from the reference: {(c.delta*100).toFixed(1)} percentage points. Changing the weights at the old group rates accounts for {(c.mixEffect*100).toFixed(1)} points. Changes in group rates at the current weights account for {(c.withinSliceEffect*100).toFixed(1)} points.</p>
        <p className={s.meta}>This decomposes the difference in these synthetic cases. It does not prove why the rate changed.</p></details>}
      {step===3&&<details><summary>Open sample failed exceptions</summary><ul>
        {o.decisions.filter(x=>x.group==='exception'&&x.status==='fail').slice(0,6).map(x=><li key={x.id}>{x.id} · expected {x.reference}; routed to {x.route}.</li>)}
      </ul><p className={s.meta}>Six examples. The report contains all reviewed cases.</p>
      <p><a href="/companion/eval-slices">Practice comparing versions on matched cases</a></p></details>}
      <div className={s.actions}>
        <button type="button" disabled={step===0} onClick={()=>go(step-1)}>Previous</button>
        {step<3&&<button type="button" className={s.primary} disabled={!advance} onClick={()=>go(step+1)}>{nextLabels[step]}</button>}
        <button type="button" onClick={reset}>Reset replay</button>
        <button type="button" onClick={()=>save(report)}>Download current evidence</button>
      </div>
      <p className={s.meta}>Keyboard: Tab to a control, then use Enter or the left and right arrows. Downloads include only the current checkpoint’s evidence.</p>
    </div>
    <details><summary>Replay the same checkpoint from the command line</summary><p className={s.meta}><code>node scripts/replay-eval-monitoring.mjs {step}</code> from the site source checkout.</p></details>
    <p className={s.meta}><a href="/companion/eval-slices#course-slices">Start with the Lesson 6 traffic-mix projection</a> · <a href="/tools">Explore the Engineering Lab</a></p>
  </section>;
}
