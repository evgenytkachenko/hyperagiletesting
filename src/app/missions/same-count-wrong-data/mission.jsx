"use client";

import {useRef,useState} from "react";
import {budget,maxChecks,checks,choices,minutes,validPlan,runChecks,review,summary} from "./mission-engine.mjs";

const panel="rounded-xl border border-paper-line bg-white p-4 sm:p-6";
const primary="inline-flex min-h-11 items-center justify-center rounded-lg bg-charcoal-950 px-4 py-2 font-semibold text-white hover:bg-charcoal-800 disabled:bg-paper-dim disabled:text-ink-700";
const secondary="inline-flex min-h-11 items-center justify-center rounded-lg border border-paper-line px-4 py-2 font-semibold hover:bg-paper-dim";
const link="inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

function CheckResult({rule,value}){
  if(rule.id==="counts") return <dl className="space-y-1">{value.groups.map(g=><div key={g.store} className="flex flex-wrap justify-between gap-2"><dt>{g.store==="NORTH"?"North":"Riverside"}</dt><dd>{g.source} source / {g.target} candidate</dd></div>)}</dl>;
  if(rule.id==="shape")return <p>{value.accepted} of {value.total} target rows have valid fields. A row can be valid and still be a duplicate.</p>;
  if(rule.id==="isolation")return <p>Rehearsed: North can switch on its own, Riverside stays on the old system, and North can roll back. This check did not compare pickup IDs.</p>;
  return <div className="space-y-2">
    <p>North has no missing or repeated IDs. Riverside does:</p>
    <ul className="list-disc space-y-1 pl-5">
      {value.missing.map(r=><li key={r.id}><code>{r.id}</code> is missing in the candidate.</li>)}
      {value.duplicates.map(r=><li key={r.id}><code>{r.id}</code> appears {r.count} times in the candidate.</li>)}
    </ul>
    <p className="text-ink-700">One loss and one extra row left the count unchanged.</p>
  </div>;
}

export default function Mission(){
  const [selected,setSelected]=useState([]);
  const [results,setResults]=useState(null);
  const [decision,setDecision]=useState(null);
  const [previous,setPrevious]=useState(null);
  const evidenceRef=useRef(null), reviewRef=useRef(null), chooseRef=useRef(null);
  const verdict=review(results,decision);
  const spent=minutes(selected);
  function focus(ref){requestAnimationFrame(()=>ref.current?.focus());}
  function toggle(id){
    setSelected(list=>{
      if(list.includes(id))return list.filter(x=>x!==id);
      const plan=[...list,id];
      return validPlan(plan)?plan:list;
    });
  }
  function run(){const data=runChecks(selected);if(data){setResults(data);focus(evidenceRef);}}
  function decide(id){setDecision(id);focus(reviewRef);}
  function replay(){
    setPrevious({selected,decision,supported:verdict.supported});
    setSelected([]);setResults(null);setDecision(null);focus(chooseRef);
  }
  function download(){
    const output=[
      "# Same Count, Wrong Data", "", "Fictional migration rehearsal. This is not deployment approval.", "",
      "Decision: "+choices.find(c=>c.id===decision).label, "Assessment: "+(verdict.supported?"Supported":"Not supported"), verdict.text, "",
      "## Checks", ...checks.map(c=>"- "+c.name+": "+(selected.includes(c.id)?"ran":"not checked")), "",
      ...(results.keys?["Missing: "+results.keys.missing.map(r=>r.id).join(", "),"Duplicate: "+results.keys.duplicates.map(r=>r.id+" ×"+r.count).join(", ")]:[]),
    ].join("\n");
    const url=URL.createObjectURL(new Blob([output],{type:"text/markdown;charset=utf-8"}));
    const anchor=document.createElement("a");anchor.href=url;anchor.download="same-count-wrong-data-debrief.md";anchor.click();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  return <div className="space-y-5">
    <section aria-label="Migration status" className="grid gap-3 sm:grid-cols-3">
      {[["Source rows",summary.source],["Candidate rows",summary.target],["Time available","15 minutes"]].map(([label,value])=><div key={label} className="rounded-xl border border-paper-line bg-paper-dim p-4"><p className="text-sm text-ink-700">{label}</p><p className="mt-1 font-serif text-3xl font-semibold">{value}</p></div>)}
    </section>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,.8fr)]">
      <section className={panel}>
        <h2 ref={chooseRef} tabIndex={-1} className="font-serif text-2xl font-semibold">1. Choose what to check</h2>
        <p className="mt-1 text-ink-700">Choose up to two checks. The minutes are a budget, not a timer.</p>
        <p className="mt-2 text-sm font-semibold" role="status">{selected.length} of {maxChecks} selected · {budget-spent} minutes left</p>
        <div className="mt-4 grid gap-2">
          {checks.map(rule=>{
            const active=selected.includes(rule.id);
            const unavailable=!!results||(!active&&!validPlan([...selected,rule.id]));
            return <button key={rule.id} type="button" aria-pressed={active} disabled={unavailable} onClick={()=>toggle(rule.id)} className={`min-h-16 rounded-lg border p-3 text-left ${active?"border-charcoal-950 bg-paper-dim":"border-paper-line hover:bg-paper-dim"} disabled:cursor-default`}>
              <span className="flex flex-wrap items-start justify-between gap-x-2"><strong>{rule.name}</strong><span className="text-sm">{rule.minutes} min {active?"· Selected":""}</span></span>
              <span className="mt-1 block text-sm text-ink-700">{rule.why}</span>
            </button>;
          })}
        </div>
        {!results&&<button type="button" className={`mt-4 ${primary}`} disabled={!validPlan(selected)} onClick={run}>Run selected checks</button>}
      </section>
      <section className={panel}>
        <h2 ref={evidenceRef} tabIndex={-1} className="font-serif text-2xl font-semibold">2. Read the evidence</h2>
        {!results?<p className="mt-2 text-ink-700">The two totals match. You don’t yet know whether the same pickups made it across.</p>:
          <div className="mt-3 space-y-3">
            {checks.map(rule=><div key={rule.id} className="rounded-lg border border-paper-line p-3 text-sm"><p className="mb-1 font-semibold">{rule.name}</p>{results[rule.id]?<CheckResult rule={rule} value={results[rule.id]}/>:<p className="text-ink-700">Not checked</p>}</div>)}
          </div>}
      </section>
    </div>
    <section className={panel}>
      <h2 className="font-serif text-2xl font-semibold">3. Make a cutover decision</h2>
      <p className="mt-1 text-ink-700">A North-only pilot requires clean North pickup IDs and a successful store-only rehearsal. Switching both stores requires both to reconcile.</p>
      <div className="mt-4 flex flex-wrap gap-2">{choices.map(c=><button key={c.id} type="button" className={secondary} aria-pressed={decision===c.id} disabled={!results||!!decision} onClick={()=>decide(c.id)}>{c.label}</button>)}</div>
      {!!verdict&&<div ref={reviewRef} tabIndex={-1} className="mt-4 rounded-lg border border-paper-line bg-paper-dim p-4">
        <h3 className="font-serif text-xl font-semibold">{verdict.supported?"Supported by this run":"Not supported by this run"}</h3>
        <p className="mt-2">{verdict.text}</p>
        {previous&&<p className="mt-3 border-t border-paper-line pt-3 text-sm"><strong>Previous run:</strong> {choices.find(c=>c.id===previous.decision).label} ({previous.supported?"supported":"not supported"}), after {previous.selected.map(id=>checks.find(c=>c.id===id).name.toLowerCase()).join(" and ")}.</p>}
        <div className="mt-3 flex flex-wrap gap-2"><button className={primary} onClick={replay}>Replay with different checks</button><button className={secondary} onClick={download}>Download decision</button></div>
      </div>}
    </section>
    <section className={panel} aria-labelledby="reconciliation-kit">
      <h2 id="reconciliation-kit" className="font-serif text-2xl font-semibold">Try the reconciliation locally</h2>
      <p className="mt-2 max-w-prose text-ink-700">Run the same fictional records in Node.js. The checker reports missing, repeated, unexpected, and changed pickup IDs. It doesn’t contact your systems.</p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        {[["Team guide","README.md"],["CLI","check.mjs"],["Checker module","reconcile.mjs"],["Source CSV","source.csv"],["Candidate CSV","candidate.csv"],["Clean control CSV","clean-control.csv"]].map(([label,file])=><a key={file} className={link} href={`/missions/reconcile/${file}`} download>{label}</a>)}
      </div>
    </section>
  </div>;
}
