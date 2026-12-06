"use client";
import {useState} from "react";
import {buildPortfolio, DEFAULTS, FIELDS, LANES, markdown, OPTIONS} from "./portfolio.mjs";

const card='rounded-lg border border-paper-line bg-white p-5';
const action='inline-flex min-h-11 items-center rounded-md border border-ink-500 px-3 text-sm font-semibold hover:bg-paper-dim';
export default function Planner() {
  const [config,setConfig]=useState(DEFAULTS);
  const [status,setStatus]=useState('');
  const plan=buildPortfolio(config);
  const exportReport=()=>{
    const url=URL.createObjectURL(new Blob([markdown(plan)],{type:'text/markdown;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='automation-strategy.md';link.click();
    setTimeout(()=>URL.revokeObjectURL(url),0);setStatus('Markdown export created.');
  };
  return <div className="mt-4 flex min-w-0 flex-col gap-5">
    <p className="max-w-3xl text-ink-700">These are fictional workflows. The report proposes checks and records its assumptions. It does not run tests, estimate savings, or certify coverage.</p>
    <fieldset className={card}>
      <legend className="px-2 font-semibold">Set the constraints</legend>
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(OPTIONS).map(([key,options])=><label key={key} className="min-w-0 text-sm font-semibold">{FIELDS[key]}
          <select value={config[key]} onChange={e=>{setConfig({...config,[key]:e.target.value});setStatus('Portfolio updated.');}} className="mt-1 block min-h-11 w-full min-w-0 rounded-md border border-ink-500 bg-white px-2 text-sm">
            {Object.entries(options).map(([value,label])=><option value={value} key={value}>{label}</option>)}
          </select>
        </label>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={action} onClick={()=>{setConfig(DEFAULTS);setStatus('Default strategy restored.');}}>Reset</button>
        <button type="button" className={action} onClick={exportReport}>Export team report</button>
        <span role="status" className="text-sm">{status}</span>
      </div>
    </fieldset>
    <p className="max-w-3xl text-sm text-ink-700"><strong>Try this:</strong> Change the application boundary. A separate contract suite has a purpose when the two sides can change independently. Then change the integration environment and watch what happens to the merge checks.</p>
    <aside className="rounded-md border-l-4 border-gold-700 bg-paper-dim p-4">
      <h3 className="font-bold">Required outcome · {plan.workflow}</h3>
      <p className="mt-1">{plan.intent}</p>
    </aside>
    <ul aria-label="Suggested test portfolio" className="grid gap-3 lg:grid-cols-2">
      {plan.checks.map(c=><li className={card} key={c.id}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl font-semibold">{c.level}</h3>
          <span className="rounded bg-paper-dim px-2 py-1 text-xs font-bold text-ink-900">{LANES[c.lane]}</span>
        </div>
        <p className="mt-2">{c.example}</p>
        <p className="mt-2 text-sm text-ink-700">{c.reason}</p>
        <p className="mt-2 text-sm"><strong>Suggested owner:</strong> {c.owner}</p>
      </li>)}
    </ul>
    <div className="grid gap-3 lg:grid-cols-2">
      <section className={card} aria-labelledby="env-ci">
        <h3 id="env-ci" className="font-serif text-xl font-semibold">Environment and CI controls</h3>
        <ul className="ml-5 mt-2 list-disc space-y-2 text-sm">{plan.controls.map(x=><li key={x}>{x}</li>)}</ul>
      </section>
      <section className={card} aria-labelledby="evidence-gaps">
        <h3 id="evidence-gaps" className="font-serif text-xl font-semibold">Evidence and blind spots</h3>
        <p className="mt-2 text-sm"><strong>Save:</strong> {plan.evidence}</p>
        <ul className="ml-5 mt-2 list-disc space-y-2 text-sm">{plan.blindSpots.map(x=><li key={x}>{x}</li>)}</ul>
      </section>
    </div>
    <p className="rounded-md bg-paper-dim p-4 text-sm">{plan.decision}</p>
  </div>;
}
