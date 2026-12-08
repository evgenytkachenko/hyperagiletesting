"use client";

import {useRef, useState, useSyncExternalStore} from "react";
import {mission, checks, actions, statusNames, plan, evidenceFor, conclude, compare, brief, readSaved, evidencePacket} from "./engine.mjs";

const key = "haq:mission:twenty-minute-release:v1";
let volatile;
function snapshot() {
  if (volatile !== undefined) return volatile;
  try { return localStorage.getItem(key); } catch { return null; }
}
function subscribe(notify) {
  const onStorage = event => { if (event.key === key || event.key === null) notify(); };
  window.addEventListener("storage",onStorage);
  window.addEventListener(key,notify);
  return () => { window.removeEventListener("storage",onStorage); window.removeEventListener(key,notify); };
}
function save(state) {
  const raw = JSON.stringify({...state,mission:mission.id});
  try { localStorage.setItem(key,raw); volatile=undefined; } catch { volatile=raw; }
  window.dispatchEvent(new Event(key));
}
const initial = {selected:[], stage:"brief", history:[]};
const phases = [["brief","Brief"],["plan","Choose checks"],["decision","Make a call"],["debrief","Debrief"]];
const button = "inline-flex min-h-11 items-center justify-center rounded-lg bg-ink-900 px-4 py-2 font-semibold text-white hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2";
const secondary = "inline-flex min-h-11 items-center justify-center rounded-lg border border-paper-line bg-white px-4 py-2 font-semibold hover:bg-paper-dim focus-visible:outline-2 focus-visible:outline-offset-2";
const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
const board = "min-w-0 rounded-xl border border-paper-line bg-white p-4 sm:p-6";
const label = "text-xs font-semibold uppercase tracking-wider text-ink-700";
const chips = {passed:"bg-emerald-50 text-emerald-900", failed:"bg-red-50 text-red-900", stale:"bg-amber-100 text-amber-950", missing:"bg-slate-100 text-slate-900", skipped:"bg-slate-100 text-slate-900"};
const namedAction = id=>actions.find(action=>action.id===id).name;
const fileUrl = text=>`data:text/markdown;charset=utf-8,${encodeURIComponent(text)}`;

function ResultChip({status}) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${chips[status]}`}>{statusNames[status]}</span>;
}

function Evidence({rows}) {
  return <section className={board} aria-labelledby="mission-board">
    <h3 id="mission-board" className="font-serif text-xl font-semibold">Evidence board</h3>
    <p className="mt-1 text-sm text-ink-700">A result counts only for the version and target it actually checked.</p>
    <dl className="mt-3 divide-y divide-paper-line">
      {rows.map(row=><div key={row.id} className="py-3">
        <dt className="text-sm font-semibold">{row.name}</dt>
        <dd className="mt-1 text-sm">
          <ResultChip status={row.status}/> {row.revision && <span className="text-xs text-ink-700">{row.revision}</span>}
          <p className="mt-1 text-ink-700">{row.detail}</p>
        </dd>
      </div>)}
    </dl>
  </section>;
}

export default function Mission() {
  const raw = useSyncExternalStore(subscribe,snapshot,()=>null);
  const state = readSaved(raw);
  const [choice,setChoice] = useState("");
  const [clear,setClear] = useState(false);
  const focus = useRef(null);
  const {selected,stage,history} = state;
  const phase = phases.findIndex(([id])=>id===stage);
  const time = plan(selected);
  const last = stage==="debrief" ? history.at(-1) : null;
  const run = last ? conclude(last.selected,last.choice) : null;
  const past = history.length>1 ? history.at(-2) : null;
  const prior = run && past ? conclude(past.selected,past.choice) : null;
  const changes = prior ? compare(run,prior) : [];
  const rows = evidenceFor(phase>=2?selected:[]);
  function transition(update) {
    save({...state,...update});
    requestAnimationFrame(()=>focus.current?.focus());
  }
  function toggle(id) {
    const next = selected.includes(id)?selected.filter(item=>item!==id):[...selected,id];
    try { plan(next); save({...state,selected:next}); } catch {}
  }

  return <div className="space-y-5">
    <ol aria-label="Mission progress" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {phases.map(([id,name],index)=><li key={id} aria-current={id===stage?"step":undefined} className={`rounded-lg border p-3 text-sm ${id===stage?"border-ink-900 bg-ink-900 text-white":"border-paper-line bg-white text-ink-900"}`}>
        <span className="block text-xs opacity-90">0{index+1} {index<phase?"· Complete":id===stage?"· Current":""}</span>
        <span className="font-semibold">{name}</span>
      </li>)}
    </ol>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-5">
        {stage==="brief" && <section className={board} aria-labelledby="mission-step">
          <p className={label}>Case 01 · Change review</p>
          <h2 id="mission-step" ref={focus} tabIndex={-1} className="mt-2 font-serif text-3xl font-semibold">The confirmation is green. What about the charge?</h2>
          <p className="mt-3 max-w-prose">Checkout <strong>28</strong> changes how the app retries when a response is lost. The customer should get the original order back, with no duplicate order or charge.</p>
          <p className="mt-3 max-w-prose">You have <strong>20 simulated minutes and two test slots</strong> before the release review. Look at what the team has already checked, choose where to spend your time, then recommend what to do.</p>
          <details className="mt-4 rounded-lg bg-paper-dim p-4" open>
            <summary className="min-h-11 cursor-pointer font-semibold">The practice release policy</summary>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              <li><strong>Hold:</strong> keep the previous release serving traffic while you collect evidence or fix a problem.</li>
              <li><strong>Desktop pilot:</strong> require a candidate retry pass and rehearsed controls to cap exposure, exclude Android, and stop the pilot.</li>
              <li><strong>All customers:</strong> also require passing Android resume and concurrency checks. A skipped or older result does not count.</li>
            </ul>
          </details>
          <button type="button" className={button+" mt-5"} onClick={()=>transition({stage:"plan"})}>Start the mission</button>
        </section>}
        {stage==="plan" && <section className={board} aria-labelledby="mission-step">
          <p className={label}>Spend your test budget</p>
          <h2 id="mission-step" ref={focus} tabIndex={-1} className="mt-2 font-serif text-3xl font-semibold">Choose up to two checks</h2>
          <p className="mt-2 max-w-prose">The minutes are a budget, not a timer. Pick the checks whose answers would change your release decision.</p>
          <div className="mt-4 rounded-lg bg-paper-dim p-4" aria-live="polite">
            <p className="font-semibold">{time.remaining} minutes left · {mission.maxChecks-selected.length} check slots left</p>
            <meter className="mt-2 block h-4 w-full" aria-label="Minutes spent" min={0} max={mission.minutes} value={time.used}/>
          </div>
          <fieldset className="mt-4 space-y-2">
            <legend className="sr-only">Checks to run</legend>
            {checks.map(check=>{
              const chosen=selected.includes(check.id);
              const disabled = !chosen && (selected.length>=mission.maxChecks || check.minutes>time.remaining);
              return <label key={check.id} className={`flex min-w-0 items-start gap-3 rounded-lg border p-3 ${chosen?"border-ink-900 bg-paper-dim":"border-paper-line"} ${disabled?"bg-slate-50":"cursor-pointer"}`}>
                <input className="mt-1 size-4 shrink-0" type="checkbox" checked={chosen} disabled={disabled} onChange={()=>toggle(check.id)}/>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{check.name} · {check.minutes} min</span>
                  <span className="block text-sm text-ink-700">{check.question}</span>
                  {disabled && <span className="block text-xs text-ink-700">Doesn’t fit the remaining budget.</span>}
                </span>
              </label>;
            })}
          </fieldset>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={button} type="button" onClick={()=>{setChoice("");transition({stage:"decision"});}}>{selected.length?"Run selected checks":"Proceed without new checks"}</button>
            <button className={secondary} type="button" onClick={()=>transition({stage:"brief"})}>Review the brief</button>
          </div>
        </section>}
        {stage==="decision" && <section className={board} aria-labelledby="mission-step">
          <p className={label}>Commit to a decision</p>
          <h2 id="mission-step" ref={focus} tabIndex={-1} className="mt-2 font-serif text-3xl font-semibold">What would you do with this build?</h2>
          <p className="mt-2 max-w-prose">Read the updated evidence board. Then decide how much traffic, if any, you’re willing to put on the candidate.</p>
          <ul aria-label="Your selected results" className="mt-4 space-y-2 rounded-lg bg-paper-dim p-4 text-sm">
            {selected.length?rows.filter(row=>row.ran).map(row=><li key={row.id}><strong>{row.name}:</strong> {statusNames[row.status]}. {row.detail}</li>):<li>No new checks were run. Use the starting evidence only.</li>}
          </ul>
          <details className="mt-3 rounded-lg border border-paper-line p-3 text-sm">
            <summary className="cursor-pointer font-semibold">Review the decision rules</summary>
            <p className="mt-2">Desktop pilot: candidate retry and rehearsed isolation and stop controls must pass. All customers: Android resume and concurrency must also pass. You can always hold the candidate.</p>
          </details>
          <form className="mt-4" onSubmit={event=>{
            event.preventDefault();
            const outcome=conclude(selected,choice);
            transition({stage:"debrief",history:[...history,{selected:outcome.selected,choice:outcome.choice}].slice(-3)});
          }}>
            <fieldset className="space-y-2">
              <legend className="font-semibold">Your release recommendation</legend>
              {actions.map(action=><label key={action.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${choice===action.id?"border-ink-900 bg-paper-dim":"border-paper-line"}`}>
                <input className="mt-1 size-4 shrink-0" type="radio" required name="release-choice" checked={choice===action.id} onChange={()=>setChoice(action.id)}/>
                <span><span className="block font-semibold">{action.name}</span><span className="block text-sm text-ink-700">{action.detail}</span></span>
              </label>)}
            </fieldset>
            <button className={button+" mt-4"} type="submit">Record decision and debrief</button>
          </form>
        </section>}
        {run && <section className={board} aria-labelledby="mission-step">
          <p className={label}>Decision debrief</p>
          <h2 id="mission-step" ref={focus} tabIndex={-1} className="mt-2 font-serif text-3xl font-semibold">{run.supported?"Supported by this evidence":"Not supported by this evidence"}</h2>
          <p className="mt-2"><strong>Your decision:</strong> {namedAction(run.choice)}. {run.message}</p>
          <p className="mt-3 rounded-lg bg-paper-dim p-4"><strong>Next action:</strong> {run.next}</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <article className="rounded-lg border border-paper-line p-4"><h3 className="font-semibold">Desktop pilot</h3><p className="mt-1 text-sm">{run.pilotGaps.length?"Still needs an applicable pass for: "+run.pilotGaps.map(id=>checks.find(c=>c.id===id).name).join("; ")+".":"Named pilot requirements met. Keep Android out."}</p></article>
            <article className="rounded-lg border border-paper-line p-4"><h3 className="font-semibold">Broad rollout</h3><p className="mt-1 text-sm">{run.wideGaps.length?"Still needs an applicable pass for: "+run.wideGaps.map(id=>checks.find(c=>c.id===id).name).join("; ")+".":"Named broad-rollout requirements met."}</p></article>
          </div>
          {prior && <section className="mt-5 rounded-lg bg-paper-dim p-4" aria-labelledby="replay-comparison">
            <h3 id="replay-comparison" className="font-serif text-xl font-semibold">Compare with your last run</h3>
            <p className="mt-2 text-sm"><strong>Previous:</strong> {namedAction(prior.choice)}, {prior.used} min. <strong>This run:</strong> {namedAction(run.choice)}, {run.used} min.</p>
            {changes.length?<ul className="mt-2 list-disc space-y-2 pl-5 text-sm">{changes.map(change=><li key={change.id}><strong>{change.name}:</strong> {change.before} → {change.after}. {change.detail}</li>)}</ul>:<p className="mt-2 text-sm">No evidence changed. You can still compare how your judgment changed.</p>}
          </section>}
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={button} type="button" onClick={()=>transition({stage:"plan",selected:[]})}>Replay with different checks</button>
            <a className={secondary} href={fileUrl(brief(run,prior))} download="twenty-minute-release-decision.md">Download decision brief</a>
          </div>
          <p className="mt-3 text-sm text-ink-700">The next run keeps this one for comparison. The case facts won’t change.</p>
          <details className="mt-4 rounded-lg border border-paper-line p-3 text-sm">
            <summary className="cursor-pointer font-semibold">Review this run in Release Evidence Diff</summary>
            <p className="mt-2">Download this run’s fictional evidence and import it into Release Evidence Diff. Compare all the checks on the broad-review checklist, including the desktop confirmation.</p>
            <div className="flex flex-wrap gap-x-4">
              <a className={link} download="twenty-minute-release-evidence.json" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(evidencePacket(run),null,2))}`}>Download evidence JSON</a>
              <a className={link} href="/tools/release-evidence-diff">Open Release Evidence Diff</a>
            </div>
          </details>
        </section>}
      </div>
      <Evidence rows={rows}/>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-8 border-t border-paper-line pt-2 text-sm">
      <p className="text-ink-700">Progress is saved in this browser when local storage is available. No account or upload.</p>
      {stage!=="brief" || history.length ? clear ? <div className="flex flex-wrap items-center gap-x-4">
        <span>Remove saved attempts?</span>
        <button className={link} type="button" onClick={()=>{setClear(false);setChoice("");transition(initial);}}>Yes, clear</button>
        <button className={link} type="button" onClick={()=>setClear(false)}>Cancel</button>
      </div>:<button className={link} type="button" onClick={()=>setClear(true)}>Clear mission history</button>:null}
    </div>
  </div>;
}
