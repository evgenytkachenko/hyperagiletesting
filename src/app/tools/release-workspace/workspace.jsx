"use client";

import {useState} from "react";
import {assessRelease,decisionReport,defaultPolicy,scenarios} from "./release-model.mjs";

const results = {
  eligible:{label:"Eligible for pilot review",detail:"The evidence clears this policy. A person still decides whether to start a pilot.",tone:"border-green-700 bg-green-50"},
  hold:{label:"Hold for evidence or review",detail:"This evidence does not clear the selected policy. Resolve the reasons below before widening a rollout.",tone:"border-amber-700 bg-amber-50"},
  blocked:{label:"Blocked by a critical failure",detail:"Changing optional limits cannot clear a confirmed critical failure.",tone:"border-red-700 bg-red-50"},
};
const inputClass="mt-2 min-h-11 w-full rounded-md border border-ink-500 bg-white px-3 py-2 text-ink-900";
const panel="rounded-xl border border-paper-line bg-white p-5 sm:p-6";
const secondary="min-h-11 rounded-md border border-ink-500 px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2";
const heading="font-serif text-2xl font-semibold";
const keys=["owner","rationale","followUp","monitoring","rollback"];
const fields={
  owner:["Decision owner","e.g., Pickup team lead"],
  rationale:["Reason for your recommendation","Name a result that influenced your decision."],
  followUp:["Next action or accepted risk","e.g., Ask CI to rerun the retry test for this revision."],
  monitoring:["What would you monitor?","e.g., Track duplicate reservation attempts."],
  rollback:["What would trigger a rollback?","e.g., Stop the pilot after one confirmed duplicate claim."],
};
const policies=[
  {key:"minCoverage",label:"Minimum evidence coverage (%)",min:0,max:100},
  {key:"maxFailures",label:"Noncritical failures allowed",min:0,max:4},
  {key:"maxMinutes",label:"Maximum evidence age (minutes)",min:1,max:1440},
];
const defaultFields=()=>({recommendation:"",...Object.fromEntries(keys.map(k=>[k,""]))});
const percent=value=>Number(value.toFixed(1))+"%";

export default function Workspace() {
  const [id,setId]=useState(scenarios[0].id);
  const [policy,setPolicy]=useState({...defaultPolicy});
  const [judgment,setJudgment]=useState(defaultFields);
  const [receipt,setReceipt]=useState(null);
  const scenario=scenarios.find(x=>x.id===id)??scenarios[0];
  const expected=assessRelease(id,defaultPolicy);
  const report=receipt?decisionReport(receipt,judgment):null;
  const result=receipt?results[receipt.result]:null;
  function pick(next) {setId(next);setReceipt(null);setJudgment(defaultFields());}
  function reset() {pick(scenarios[0].id);setPolicy({...defaultPolicy});}
  function download() {
    if(!report) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a");
    a.href=url;
    a.download=`release-decision-${id}.json`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="space-y-6">
    <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr]">
      <form className={panel} onSubmit={e=>{
        e.preventDefault();
        const numbers=Object.fromEntries(policies.map(({key})=>[key,Number(policy[key])]));
        setReceipt(assessRelease(id,numbers));
      }}>
        <h2 className={heading}>1. Set the decision rules</h2>
        <label className="mt-4 block text-sm font-semibold" htmlFor="release-candidate">Evidence scenario</label>
        <select id="release-candidate" className={inputClass} value={id} onChange={e=>pick(e.target.value)}>
          {scenarios.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}
        </select>
        <p className="mt-3 text-sm leading-relaxed text-ink-700">{scenario.brief}</p>
        <p className="mt-4 rounded-md bg-paper p-3 text-sm text-ink-700">Candidate <code className="font-semibold">{expected.candidate.revision.slice(0,8)}</code> · <span>{expected.candidate.run}</span> · {expected.candidate.environment} · Decision time {expected.evaluatedAt.slice(11,16)} UTC</p>
        <fieldset className="mt-5">
          <legend className="font-semibold">Release policy</legend>
          <p className="mt-2 text-sm text-ink-700">Critical checks must pass with current evidence. The limits below cannot override that rule.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {policies.map(({key,label,min,max})=><label key={key} className="block text-sm font-semibold">{label}
              <input type="number" required min={min} max={max} value={policy[key]} className={inputClass} onChange={e=>{
                setPolicy(current=>({...current,[key]:e.target.value}));setReceipt(null);
              }}/>
            </label>)}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="submit" className="min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper hover:bg-charcoal-800">{receipt?"Run policy again":"Run release policy"}</button>
          <button type="button" className={secondary} onClick={reset}>Reset exercise</button>
        </div>
      </form>
      <section className={panel} aria-labelledby="release-policy-outcome">
        <h2 className={heading} id="release-policy-outcome">2. Read the policy decision</h2>
        <div aria-live="polite" aria-atomic="true">
          {!receipt?<p className="mt-4 max-w-lg text-sm leading-relaxed text-ink-700">Inspect the cases below before running the policy. Which result would you trust least?</p>:<>
            <div className={`mt-4 rounded-lg border p-4 ${result.tone}`}>
              <h3 className="text-lg font-bold text-ink-900">{result.label}</h3>
              <p className="mt-2 text-sm text-ink-700">{result.detail}</p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-md bg-paper p-3"><dt className="text-sm">Evidence coverage</dt><dd className="text-lg font-bold">{receipt.counts.accepted}/{receipt.counts.total} · {percent(receipt.counts.coverage)}</dd></div>
              <div className="rounded-md bg-paper p-3"><dt className="text-sm">Requirements passed</dt><dd className="text-lg font-bold">{receipt.counts.passed}/{receipt.counts.total}</dd></div>
              <div className="rounded-md bg-paper p-3"><dt className="text-sm">Unknown outcomes</dt><dd className="text-lg font-bold">{receipt.counts.unknown}/{receipt.counts.total}</dd></div>
            </dl>
            <p className="mt-3 text-sm text-ink-700">Coverage counts requirements with valid current evidence. A confirmed failure counts as covered, not passed.</p>
            <ul className="mt-3 space-y-2 text-sm">
              {receipt.reasons.map(r=><li key={r.id}>
                {receipt.findings.some(f=>f.id===r.id)?<a className="font-semibold underline decoration-gold-600 underline-offset-4" href={`#evidence-${r.id}`}>{r.text}</a>:r.text}
              </li>)}
            </ul>
          </>}
        </div>
      </section>
    </div>
    <section className={panel} aria-labelledby="release-cases">
      <h2 className={heading} id="release-cases">Inspect the cases behind the decision</h2>
      <p className="mt-2 text-sm text-ink-700">Open a requirement to compare the expected behavior with the submitted result and its source.</p>
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {expected.findings.map((item,index)=>{
          const verified=receipt?.findings[index];
          const evidence=item.evidence?.result;
          return <details key={`${id}-${item.id}`} id={`evidence-${item.id}`} className="scroll-mt-24 rounded-md border border-paper-line p-3">
            <summary className="min-h-9 cursor-pointer rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
              {item.title}
              <span className="ml-2 inline-block rounded bg-paper px-2 py-1 text-xs font-bold capitalize">{item.risk} risk</span>
              <span className="ml-2 inline-block rounded bg-paper px-2 py-1 text-xs font-bold uppercase">{verified?.outcome??evidence?.status??"no result supplied"}</span>
            </summary>
            <dl className="mt-2 space-y-2 text-sm">
              <div><dt className="font-semibold">Expected behavior</dt><dd>{item.expectation}</dd></div>
              <div><dt className="font-semibold">Reported observation</dt><dd>{item.evidence?.summary??"No result was supplied for this requirement."}</dd></div>
              {evidence&&<div><dt className="font-semibold">Reported evidence source</dt>
                <dd><code>{evidence.revision.slice(0,8)}</code> · {evidence.run} · {evidence.producer} · {evidence.environment} · {evidence.completedAt.slice(11,16)} UTC</dd>
                <dd>Reported status: {evidence.status}</dd></div>}
              {verified&&<div><dt className="font-semibold">Policy verification</dt><dd>{verified.validation.message}</dd></div>}
            </dl>
          </details>;
        })}
      </div>
    </section>
    <section className={panel} aria-labelledby="release-disposition">
      <h2 id="release-disposition" className={heading}>3. Record your recommendation</h2>
      <p className="mt-2 text-sm text-ink-700">Your decision is separate from the policy result. A well-explained hold is a useful outcome.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Your recommendation
          <select className={inputClass} value={judgment.recommendation} onChange={e=>setJudgment(j=>({...j,recommendation:e.target.value}))}>
            <option value="">Choose a recommendation</option>
            <option value="hold">Hold the release</option>
            <option value="recheck">Gather evidence and recheck</option>
            <option value="limited-pilot">Recommend a limited pilot</option>
          </select>
        </label>
        {keys.map(key=><label key={key} className="block text-sm font-semibold">{fields[key][0]}
          <input className={inputClass} value={judgment[key]} maxLength={500} placeholder={fields[key][1]} onChange={e=>setJudgment(j=>({...j,[key]:e.target.value}))}/>
        </label>)}
      </div>
      {report?.learner.conflictsWithPolicy&&<p role="status" className="mt-3 rounded-md border border-amber-700 bg-amber-50 p-3 text-sm text-ink-900">Your recommendation conflicts with the policy result. This does not override the policy.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="button" disabled={!receipt} onClick={download} className={secondary+" disabled:opacity-50"}>Download decision report (JSON)</button>
        {!receipt&&<p className="text-sm text-ink-700">Run the release policy before downloading.</p>}
      </div>
    </section>
  </div>;
}
