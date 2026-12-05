"use client";

import { useRef, useState } from "react";
import { decisionRecord, packet, rollout } from "../../../../workshops/team-rehearsal/scenario.mjs";

const steps = ["Design checks", "Review CI", "Decide at 5%", "Follow up"];
const calls = [
  {id:"WIDEN",label:"Widen to the next stage"},
  {id:"HOLD",label:"Hold at 5%"},
  {id:"ROLLBACK",label:"Recommend rollback"},
];
const button = "inline-flex min-h-11 items-center rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper hover:bg-charcoal-700 disabled:opacity-55";
const rule = "rounded-lg border border-paper-line bg-paper-dim p-4 text-sm leading-relaxed text-ink-900";

export function Rehearsal() {
  const [index,setIndex] = useState(0);
  const [variant,setVariant] = useState("late");
  const [checks,setChecks] = useState<string[]>([]);
  const [ci,setCi] = useState("");
  const [call,setCall] = useState("");
  const [learning,setLearning] = useState("");
  const [owner,setOwner] = useState("");
  const [assumption,setAssumption] = useState("");
  const [review,setReview] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const route = rollout(variant);
  const move = (n: number) => {setIndex(n); setReview(false); requestAnimationFrame(()=>heading.current?.focus());};
  const choose = (id: string) => setChecks(list => list.includes(id) ? list.filter(v=>v!==id) : list.length < 2 ? [...list,id] : list);
  const ok = [checks.length === 2, !!ci, !!call, !!learning][index];
  const download = () => {
    const text = decisionRecord({checks,ci,variant,call,learning,owner,assumption});
    const href = URL.createObjectURL(new Blob([text], {type:"text/markdown;charset=utf-8"}));
    const a = document.createElement("a");
    a.href=href; a.download="pickup-v17-team-decision.md"; a.click();
    setTimeout(()=>URL.revokeObjectURL(href),500);
  };
  const extras: Record<string,string> = {
    late: "Add a check that stale mobile evidence blocks widening. Alert when the feed misses its freshness window.",
    duplicate: "Add a mobile retry and delayed-sync regression case. Verify the actual cause before labeling it.",
    clear: "Keep checking the one-reservation rule at the next dial. Assign someone to watch the signal and decide when to check again.",
  };
  const choices = (items: {id:string;label:string}[], value: string, update: (v:string)=>void, label: string) => (
    <fieldset disabled={review} className="mt-5 space-y-2">
      <legend className="font-semibold">{label}</legend>
      {items.map(x=><label key={x.id} className="flex min-h-11 items-center gap-3 rounded border border-paper-line bg-white px-3 py-2 text-sm">
        <input type="radio" name="round-choice" checked={value===x.id} onChange={()=>update(x.id)} className="accent-gold-600" />
        {x.label}
      </label>)}
    </fieldset>
  );
  return <section aria-labelledby="run-title" className="rounded-lg border border-paper-line bg-white p-5 sm:p-8">
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Rehearsal stages">
      {steps.map((s,i)=><li aria-current={index===i?"step":undefined} key={s}
        className={"rounded-md border px-2 py-2 text-xs font-semibold sm:text-sm " + (index===i?"border-charcoal-line bg-charcoal-900 text-paper":"border-paper-line bg-paper-dim text-ink-700")}>{i+1}. {s}</li>)}
    </ol>
    <h2 id="run-title" tabIndex={-1} ref={heading} className="mt-6 scroll-mt-24 font-serif text-3xl font-semibold focus:not-focus-visible:outline-none">{steps[index]}</h2>
    {index===0 && <>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">A customer retries a pickup reservation after a network interruption. They should keep their original reservation, not consume another unit. And when two customers want the last item, only one can reserve it.</p>
      <div className="mt-4">
        <label htmlFor="exercise-version" className="block text-sm font-semibold">Rollout packet</label>
        <select id="exercise-version" className="mt-1 min-h-11 rounded border border-ink-500 bg-white px-2 text-sm" disabled={review}
          value={variant} onChange={e=>{setVariant(e.target.value);setCall("");setLearning("");}}>
          {packet.variants.map((v,i)=><option key={v.id} value={v.id}>Packet {i+1}</option>)}
        </select>
      </div>
      <fieldset disabled={review} className="mt-5 space-y-2">
        <legend className="font-semibold">You have time for two checks. Which do you run first?</legend>
        {packet.checks.map(c=><label key={c.id} className="flex min-h-11 items-center gap-3 rounded border border-paper-line bg-white px-3 py-2 text-sm">
          <input type="checkbox" checked={checks.includes(c.id)} disabled={checks.length===2 && !checks.includes(c.id)} onChange={()=>choose(c.id)} className="accent-gold-600"/>
          {c.label}
        </label>)}
      </fieldset>
      <p aria-live="polite" className="mt-2 text-sm text-ink-700">{checks.length} of 2 selected</p>
    </>}
    {index===1 && <>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">The CI report is in. The status of the retry check matters more than the color of the overall dashboard.</p>
      <ul className="mt-4 divide-y divide-paper-line rounded border border-paper-line px-4">
        {packet.ci.map(x=><li key={x.id} className="py-3 text-sm"><strong>{x.result}</strong> · {x.id}<p className="mt-1 text-ink-700">{x.evidence}</p></li>)}
      </ul>
      {choices(packet.ciActions,ci,setCi,"What does the team do next?")}
    </>}
    {index===2 && <>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">For this round, the missing check has been run and passed. The release is now at 5%. Read the mobile signal before recommending the next move.</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {([["Duplicates observed",route.sample.duplicates+"/"+route.sample.compared],["Signal age",route.sample.age+" min"],["Build observed",route.sample.revision]]).map(([k,v])=>
          <div key={k} className="rounded-md border border-paper-line bg-paper-dim p-3"><dt className="text-sm text-ink-700">{k}</dt><dd className="mt-1 font-mono font-bold break-words">{v}</dd></div>)}
      </dl>
      <p className={rule+" mt-4"}><strong>Policy:</strong> Require readings for {packet.policy.revision} at most {packet.policy.maxAgeMinutes} minutes old. A verified duplicate is enough to stop. Widening requires at least {packet.policy.minPairs} observations with no duplicates.</p>
      {choices(calls,call,setCall,"Choose your call")}
    </>}
    {index===3 && <>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">A rehearsal only helps if the next release is better prepared. Capture one change to the checks or the evidence, and name who owns it.</p>
      {choices(packet.learning,learning,setLearning,"What should the team take forward?")}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Decision owner (optional)
          <input maxLength={100} value={owner} onChange={e=>setOwner(e.target.value)} className="mt-1 min-h-11 w-full rounded border border-ink-500 px-2 font-normal" placeholder="e.g. Pickup release lead"/>
        </label>
        <label className="text-sm font-semibold">Assumption to verify (optional)
          <input maxLength={240} value={assumption} onChange={e=>setAssumption(e.target.value)} className="mt-1 min-h-11 w-full rounded border border-ink-500 px-2 font-normal" placeholder="e.g. Mobile events arrive within ten minutes"/>
        </label>
      </div>
    </>}
    <div aria-live="polite" aria-atomic="true">
      {review && <aside className={rule+" mt-5"}>
        {index===0 && <><strong>{checks.includes("last-unit")&&checks.includes("ack-lost")?"You covered both failure modes.":"Compare your checks with the change."}</strong><ul className="mt-2 list-disc space-y-1 pl-5">{packet.checks.filter(c=>c.id==="last-unit"||c.id==="ack-lost").map(c=><li key={c.id}>{c.note}</li>)}</ul></>}
        {index===1 && <><strong>{ci==="target"?"That resolves the gap.":"The evidence does not support that call."}</strong><p className="mt-1">Not run isn’t a pass or a defect. Hold until Engineering reruns the fault case and verifies the stored reservation and stock count.</p></>}
        {index===2 && <><strong>Team: {call}. Policy: {route.decision}.</strong><p className="mt-1">{route.next}</p></>}
        {index===3 && <><strong>{learning==="signal"?"Make the follow-up specific.":"A specific check is more useful than a general reminder."}</strong><p className="mt-1">{extras[variant]}</p><p className="mt-2">The export preserves the team’s choices, even when they differ from the policy.</p></>}
      </aside>}
    </div>
    <div className="mt-6 flex flex-wrap items-center gap-4">
      {index>0 && <button type="button" onClick={()=>move(index-1)} className="min-h-11 font-semibold underline underline-offset-4">Previous stage</button>}
      {!review && <button type="button" className={button} disabled={!ok} onClick={()=>setReview(true)}>Reveal feedback</button>}
      {review && index<3 && <button type="button" className={button} onClick={()=>move(index+1)}>Next stage</button>}
      {review && index===3 && <>
        <button type="button" className={button} onClick={download}>Download team decision</button>
        <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={()=>{setChecks([]);setCi("");setCall("");setLearning("");setOwner("");setAssumption("");move(0);}}>Start a new rehearsal</button>
      </>}
    </div>
  </section>;
}
