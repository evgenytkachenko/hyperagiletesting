"use client";

import {useState} from "react";
import {cases,checks,requirements,quickSuite,evaluateSuite,checkBudget} from "./engine.mjs";

const panel="rounded-xl border border-paper-line bg-white p-5 sm:p-6";
const sectionTitle="font-serif text-2xl font-semibold";
const button="min-h-11 rounded-md border border-ink-500 px-4 py-2 text-sm font-semibold text-ink-900 hover:bg-paper focus-visible:outline-2 focus-visible:outline-offset-2";
const cash=n=>"$"+(n/100).toFixed(2);
const match=(a,b)=>a.caseId===b.caseId&&a.field===b.field;
const caseName=id=>cases.find(c=>c.id===id).name;
const fieldName=id=>checks.find(c=>c.id===id).name;

function CaseCheck({item}) {
  return <li className="leading-relaxed">
    <strong>{caseName(item.caseId)} · {fieldName(item.field)}:</strong>{" "}
    expected {cash(item.expected)}, got {cash(item.actual)}.
  </li>;
}
export default function Workspace() {
  const [selection,setSelection]=useState(quickSuite);
  const [receipt,setReceipt]=useState(null);
  const full=selection.length===checkBudget;
  const caseCount=new Set(selection.map(s=>s.caseId)).size;
  function change(next) {
    setSelection(next);
    setReceipt(null);
  }
  function toggle(caseId,field) {
    const key={caseId,field};
    if (selection.some(s=>match(s,key))) change(selection.filter(s=>!match(s,key)));
    else if(!full) change([...selection,key]);
  }
  function download() {
    if(!receipt) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)+"\n"],{type:"application/json"}));
    const a=document.createElement("a");
    a.href=url;
    a.download="shipping-test-design.json";
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="space-y-6">
    <section className={panel} aria-labelledby="design-rules">
      <h2 className={sectionTitle} id="design-rules">1. Read the shipping rules</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-700">Pick a delivery method and subtotal to get the base fee. Apply a surcharge only if this is delivery to a remote address. The shopper’s total fee is the sum of the two.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {requirements.map(r=><div key={r.id} className="rounded-md bg-paper p-3">
          <h3 className="font-semibold">{r.name}</h3><p className="mt-1 text-sm leading-relaxed text-ink-700">{r.rule}</p>
        </div>)}
      </div>
    </section>
    <section className={panel} aria-labelledby="design-suite">
      <h2 className={sectionTitle} id="design-suite">2. Build a suite in eight checks or fewer</h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-700">Each selected box costs one check. The starter suite checks totals only. Keep it as is for a quick first run, or choose cases and fields you think will find more mistakes. A single case can have more than one check.</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <span role="status" className="rounded-md bg-paper px-3 py-2 text-sm font-semibold">{selection.length}/{checkBudget} checks · {caseCount} cases{full?" · Budget reached; remove a check to add another.":""}</span>
        <button type="button" onClick={()=>change(quickSuite)} className={button}>Restore starter suite</button>
        <button type="button" onClick={()=>change([])} className={button}>Clear selection</button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map(c=><fieldset key={c.id} className="min-w-0 rounded-lg border border-paper-line px-3 pb-3">
          <legend className="px-1 font-semibold">{c.name}</legend>
          <p className="mt-1 text-sm text-ink-700 capitalize">{c.input.zone} · {cash(c.input.subtotal)} subtotal</p>
          <div className="mt-1 flex flex-wrap gap-x-3">
            {checks.map(k=>{
              const chosen=selection.some(s=>match(s,{caseId:c.id,field:k.id}));
              return <label key={k.id} className="flex min-h-11 items-center gap-2 text-sm text-ink-900 has-disabled:opacity-50">
                <input type="checkbox" aria-label={`${c.name}: ${k.name}`} checked={chosen} disabled={full&&!chosen}
                  onChange={()=>toggle(c.id,k.id)} className="size-4 accent-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2"/>
                {k.name} <span className="text-ink-700">{cash(c.expected[k.id])}</span>
              </label>;
            })}
          </div>
        </fieldset>)}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" onClick={()=>setReceipt(evaluateSuite(selection))} disabled={selection.length===0} className="min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper disabled:opacity-50">
          {receipt?"Run suite again":"Run suite"}
        </button>
        {selection.length===0&&<p className="text-sm text-ink-700">Select at least one check to run the suite.</p>}
      </div>
    </section>
    <section className={panel} aria-labelledby="design-results">
      <h2 className={sectionTitle} id="design-results">3. Find what your suite missed</h2>
      <div aria-live="polite">
        {!receipt?<p className="mt-2 text-sm text-ink-700">Which mistakes could still get through? Run your checks to see what survives.</p>:<>
          <p className="mt-3 text-lg font-bold">{receipt.detected} of {receipt.results.length-1} known faulty versions detected</p>
          <p className="mt-1 text-sm text-ink-700">Reference control: {receipt.results[0].status==="passed"?"all selected checks passed":"unexpected failure"}. A surviving fault is a gap in this suite, not proof that every other build is correct.</p>
        </>}
      </div>
      {receipt&&<>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {receipt.results.slice(1).map(r=><details key={r.id} className="rounded-md border border-paper-line p-3">
            <summary className="min-h-9 cursor-pointer rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2">
              {r.name} <span className={`ml-1 inline-block rounded px-2 py-1 text-xs ${r.failures.length?"bg-green-100 text-green-950":"bg-amber-100 text-amber-950"}`}>{r.failures.length?"Detected":"Survived"}</span>
            </summary>
            <p className="mt-1 text-sm leading-relaxed text-ink-700">{r.lesson}</p>
            {r.failures.length>0?<ul className="mt-2 space-y-1 text-sm">{r.failures.map(f=><CaseCheck key={f.caseId+f.field} item={f}/>)}</ul>:
              r.counterexample&&<><p className="mt-2 text-sm font-semibold">One check you could add:</p><ul className="mt-1 text-sm"><CaseCheck item={r.counterexample}/></ul></>}
          </details>)}
        </div>
        <h3 className="mt-5 font-semibold">Requirements exercised</h3>
        <p className="mt-1 text-sm leading-relaxed text-ink-700">These are rules the selected inputs reach. They don’t tell you whether you chose the right check, or covered every boundary and combination.</p>
        <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          {receipt.coverage.map(r=><li key={r.id} className="rounded-md bg-paper p-3">
            <strong>{r.name}: </strong>{r.caseIds.length?r.caseIds.map(caseName).join("; "):"No case reaches this rule."}
          </li>)}
        </ul>
        <button type="button" onClick={download} className={button+" mt-4"}>Download suite results (JSON)</button>
      </>}
    </section>
  </div>;
}
