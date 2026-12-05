"use client";

import {useState} from "react";
import {checks,runSuite} from "../../../../workshops/break-green-build/challenge.mjs";

const action = "min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper hover:bg-charcoal-700 disabled:opacity-55";
export function ChallengePanel() {
  const [selected,setSelected]=useState<string[]>(["smoke"]);
  const [report,setReport]=useState<ReturnType<typeof runSuite>|null>(null);
  const toggle = (id: string) => {
    setSelected(ids=>ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]);
    setReport(null);
  };
  const name = (id: string) => checks.find(x=>x.id===id)?.name ?? id;
  const save = () => {
    if (!report) return;
    const href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a");
    a.href=href; a.download="break-the-green-build-pickup.json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(href),500);
  };
  return <>
    <div className="mt-5 rounded-lg border border-paper-line bg-white p-5 sm:p-7">
      <fieldset>
        <legend className="font-serif text-xl font-semibold">Choose the checks you’d run</legend>
        <p className="mt-2 text-sm leading-relaxed text-ink-700">Start with the existing smoke test. Run it, then change your selection and see what the next check buys you.</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {checks.map(c=><label className="flex min-h-11 gap-3 rounded-md border border-paper-line p-3 text-sm leading-relaxed" key={c.id}>
            <input type="checkbox" className="mt-1 h-4 w-4 shrink-0 accent-gold-600" checked={selected.includes(c.id)} onChange={()=>toggle(c.id)}/>
            <span><strong>{c.name}</strong><span className="mt-1 block text-ink-700">{c.detail}</span></span>
          </label>)}
        </div>
      </fieldset>
      <button type="button" className={action+" mt-5"} disabled={!selected.length} onClick={()=>setReport(runSuite(selected))}>Run selected checks</button>
    </div>
    <div aria-live="polite" aria-atomic="true">
      {report && <div className="mt-6 rounded-lg border border-charcoal-line bg-charcoal-900 p-5 text-paper sm:p-7">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Results · Pickup edition</p>
        <h3 className="mt-2 font-serif text-3xl font-semibold">{report.caught} of {report.outcomes.length} faults caught</h3>
        <p className="mt-2 text-sm leading-relaxed text-mist-300">Healthy build: {report.control.filter(x=>x.passes).length} of {report.control.length} selected checks passed.
          {report.caught===0?" Your checks stayed green even when the system was broken.":report.caught===report.outcomes.length?" Your checks caught all three deliberate faults in this exercise.":" Add a check for one missed fault and compare what changes."}</p>
      </div>}
    </div>
    {report && <>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        {report.outcomes.map(m=><article key={m.id} className="rounded-lg border border-paper-line bg-white p-5">
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-ink-700">{m.caught?"Caught":"Missed"}</p>
          <h4 className="mt-2 font-serif text-xl font-semibold">{m.title}</h4>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">{m.effect}</p>
          <p className="mt-2 text-sm leading-relaxed text-ink-700"><strong>{m.caught?"What to preserve":"What to try next"}:</strong> {m.next}</p>
          <details className="mt-3">
            <summary className="cursor-pointer py-2 text-sm font-semibold underline underline-offset-4">Inspect observed evidence</summary>
            {m.results.map(r=><div key={r.id} className="mt-2 border-t border-paper-line pt-2 text-sm">
              <p><strong>{name(r.id)} · {r.passes?"PASS":"FAIL"}</strong></p>
              <p className="mt-1 text-ink-700">Expected: {r.expected}</p>
              <p className="text-ink-700">Observed: {r.observed}</p>
              <ol className="mt-1 list-decimal space-y-1 pl-5 text-ink-700">{r.trace.map((line: string,i: number)=><li key={i}>{line}</li>)}</ol>
            </div>)}
          </details>
        </article>)}
      </div>
      <button type="button" className="mt-4 min-h-11 font-semibold underline decoration-gold-600 decoration-2 underline-offset-4" onClick={save}>Download results JSON</button>
    </>}
  </>;
}
