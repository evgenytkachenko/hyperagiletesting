'use client';

import { useState } from 'react';
import { scoreThreshold, thresholdFixtureVersion } from '@/labs/threshold.mjs';
import s from '@/labs/labs.module.css';

const score = x => (x / 100).toFixed(2);
const percent = x => x === null ? 'Undefined' : (x * 100).toFixed(1) + '%';

function Summary({ result }) {
  const { counts:{tp,fp,fn}, flagged, overCapacity, cutoff, recall, precision, f1 } = result;
  return <section className={s.card}>
    <h2>Cutoff {score(cutoff)}</h2>
    <p><strong>{flagged} flagged.</strong> {overCapacity ? `${overCapacity} beyond today’s review capacity.`:'The whole queue fits today.'}</p>
    <ul>
      <li>Precision: {percent(precision)} · {tp}/{tp+fp} flagged emails actually need review.</li>
      <li>Recall: {percent(recall)} · {tp}/{tp+fn} emails that need review were flagged.</li>
      <li>F1: {percent(f1)} · A summary of precision and recall, not a measure of workload.</li>
    </ul>
  </section>;
}

export default function ThresholdLab() {
  const [cutoff,setCutoff] = useState(50);
  const [capacity,setCapacity] = useState(3);
  const [show,setShow] = useState(false);
  const baseline=scoreThreshold(80,capacity), candidate=scoreThreshold(cutoff,capacity);
  function reset(){setCutoff(50);setCapacity(3);setShow(false);}
  const recommendation=[baseline,candidate].filter(r=>!r.overCapacity).sort((a,b)=>b.recall-a.recall||a.flagged-b.flagged||b.cutoff-a.cutoff)[0];
  return <div className={s.landing}>
    <span className={s.kicker}>Course activity · Lesson 5 · Synthetic inbox</span>
    <h1 className="mb-4 text-4xl font-semibold sm:text-6xl">Choose a threshold</h1>
    <p>Ten emails, one review queue. The assistant flags an email if its score is at or above the cutoff. Higher scores put an email closer to review; they aren’t calibrated probabilities.</p>
    <p>Compare the current cutoff of 0.80 with a second one. The goal is to catch as many emails that need review as possible without leaving flagged work in the queue overnight.</p>
    <section className={s.card}>
      <div className={s.form}>
        <label>Compare with cutoff {score(cutoff)}<input type="range" min="0" max="100" value={cutoff} onChange={e=>{setCutoff(Number(e.target.value));setShow(false);}}/></label>
        <label>Reviews the team can finish today: {capacity}<input type="range" min="0" max="10" value={capacity} onChange={e=>{setCapacity(Number(e.target.value));setShow(false);}}/></label>
      </div>
      <div className={s.scroll}><table><caption>The same ten labeled emails at both cutoffs</caption><thead><tr><th>Email</th><th>Score</th><th>Reference label</th>{show&&<><th>At 0.80</th><th>At {score(cutoff)}</th></>}</tr></thead><tbody>
        {candidate.rows.map((r,i)=><tr key={r.id}><th scope="row">{r.id}</th><td>{score(r.score)}</td><td>{r.needsReview?'Needs review':'Can stay'}</td>{show&&<><td>{baseline.rows[i].flagged?'Flag':'Leave'}</td><td>{r.flagged?'Flag':'Leave'}</td></>}</tr>)}
      </tbody></table></div>
      <div className={s.buttons}>{!show&&<button type="button" className={s.primary} onClick={()=>setShow(true)}>Compare the queues</button>}<button type="button" onClick={reset}>Reset example</button></div>
    </section>
    {show&&<div aria-live="polite"><div className={s.compare}><Summary result={baseline}/><Summary result={candidate}/></div>
      <section className={s.card}><h2>Decision for this inbox</h2>
        {recommendation?<p>Of the two cutoffs, <strong>{score(recommendation.cutoff)}</strong> fits the review limit and catches {recommendation.counts.tp} of the {recommendation.counts.tp+recommendation.counts.fn} emails that need review. {recommendation.counts.fn>0?`${recommendation.counts.fn} still go unflagged.`:'None go unflagged.'}</p>:<p>Neither queue fits today. Compare a higher cutoff or increase staffing, and explicitly check how many emails could be missed.</p>}
        <p>Flagged doesn’t mean reviewed. The lab does not assume which emails a reviewer would finish in an overloaded queue.</p>
      </section></div>}
    <p className={s.meta}>Authored practice labels · {thresholdFixtureVersion} · not measured model performance</p>
  </div>;
}
