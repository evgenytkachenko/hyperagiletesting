"use client";

import {useState} from "react";
import {gate} from "../../../../workshops/ci-evidence-gate/gate.mjs";
import {candidate, now, options, policy} from "../../../../workshops/ci-evidence-gate/demo.mjs";

export function GateDemo() {
  const [id,setId] = useState(options[0].id);
  const [shown,setShown] = useState(false);
  const choice = options.find(x=>x.id===id) ?? options[0];
  const receipt = gate(policy,candidate,choice.rows,now);
  const detail: Record<string,string> = {
    HOLD:"Get a valid, current result for the retry check. Don’t widen on missing or mismatched evidence.",
    FAIL:"Investigate the confirmed retry failure in the current build. Don’t widen until it’s resolved.",
    PASS:"The required CI evidence meets this policy. This does not clear the live rollout by itself.",
  };
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)+"\n"],{type:"application/json"}));
    const a = document.createElement("a");
    a.href=url; a.download="ci-evidence-"+id+".json"; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),500);
  }
  return <div className="mt-6 grid gap-5 lg:grid-cols-2">
    <div className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
      <label htmlFor="fixture" className="block font-semibold">Pick a sample CI report</label>
      <select id="fixture" value={id} onChange={e=>{setId(e.target.value);setShown(false);}}
        className="mt-2 min-h-11 w-full rounded-md border border-ink-500 bg-white px-2 text-sm">
        {options.map(x=><option key={x.id} value={x.id}>{x.label}</option>)}
      </select>
      <p className="mt-4 text-sm leading-relaxed text-ink-700">
        Expected: commit <code>{candidate.revision.slice(0,8)}</code>, run and attempt <code>{candidate.run}</code>, {candidate.environment}.
        The two required checks must come from their designated jobs and be no more than {policy.maxMinutes} minutes old.
      </p>
      <ul className="mt-3 divide-y divide-paper-line">
        {choice.rows.map(e=><li key={e.id} className="py-3 text-sm">
          <p className="font-semibold">{e.id} · {e.status.toUpperCase()}</p>
          <p className="mt-1 text-ink-700">Commit <code>{e.revision.slice(0,8)}</code> · {e.producer} · run {e.run} · {e.environment}</p>
        </li>)}
      </ul>
      <button type="button" onClick={()=>setShown(true)} className="mt-3 min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper">Run the gate</button>
    </div>
    <div aria-live="polite" className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
      <h3 className="font-serif text-2xl font-semibold">Gate decision</h3>
      {!shown && <p className="mt-3 text-sm leading-relaxed text-ink-700">Before you run it, compare the two commit IDs. Does every green check count?</p>}
      {shown && <>
        <p className="mt-3 font-mono text-3xl font-bold">{receipt.state}</p>
        <ul className="mt-3 divide-y divide-paper-line">
          {receipt.checks.map((c: {id: string; message: string})=><li key={c.id} className="py-3 text-sm"><strong>{c.id}</strong><p className="text-ink-700">{c.message}.</p></li>)}
        </ul>
        <p className="mt-3 text-sm leading-relaxed text-ink-700">{detail[receipt.state]}</p>
        <button type="button" onClick={download} className="mt-3 min-h-11 font-semibold underline decoration-gold-600 underline-offset-4">Download JSON receipt</button>
      </>}
    </div>
  </div>;
}
