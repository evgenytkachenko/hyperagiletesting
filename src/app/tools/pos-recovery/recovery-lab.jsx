"use client";
import {useState} from "react";
import {checkpoints,simulate} from "./model.mjs";
import s from "../preview.module.css";

const labels={payment:"Payment capture",order:"Order commit",inventory:"Inventory decrement",receipt:"Receipt record"};
export default function RecoveryLab(){
 const [checkpoint,setCheckpoint]=useState("payment");
 const [policy,setPolicy]=useState("restart");
 const [result,setResult]=useState(null);
 function download(){
   if(!result)return;
   const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:"application/json"}));
   const a=document.createElement("a");a.href=url;a.download="pos-recovery-evidence.json";a.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <article className={s.page}>
  <header className={s.hero}><span className={s.mark}>Retail quality engineering · Synthetic lab</span><h1>POS Transaction Recovery Lab</h1><p className={s.description}>A checkout terminal loses its local acknowledgement after a sale effect occurs. Can recovery finish the sale without charging the customer or changing stock twice?</p><p className={s.privacy}>Browser-only simulation. No payment processor, terminal, customer data, or external calls.</p></header>
  <section className="mt-6 rounded-lg border border-paper-line bg-white p-5">
   <h2 className="font-serif text-2xl font-semibold">1. Choose the interruption</h2>
   <div className="mt-4 grid gap-4 sm:grid-cols-2">
    <label className="grid gap-2">Lose acknowledgement after<select className="rounded border p-2" value={checkpoint} onChange={e=>{setCheckpoint(e.target.value);setResult(null)}}>{checkpoints.map(c=><option key={c} value={c}>{labels[c]}</option>)}</select></label>
    <label className="grid gap-2">Recovery strategy<select className="rounded border p-2" value={policy} onChange={e=>{setPolicy(e.target.value);setResult(null)}}><option value="restart">Restart all effects blindly</option><option value="resume">Reconcile by stable transaction ID</option></select></label>
   </div>
   <p className="mt-4 text-ink-700">Predict which effects will happen twice before running the recovery.</p>
   <button className="mt-4 min-h-11 rounded bg-charcoal-950 px-5 font-semibold text-paper" onClick={()=>setResult(simulate({checkpoint,policy}))}>Run recovery</button>
  </section>
  {result&&<section className="mt-6 space-y-6" aria-label="Recovery results">
   <div role="status" className="rounded-lg border border-paper-line bg-white p-5"><h2 className="font-serif text-2xl font-semibold">2. Check the business invariants</h2><p className="mt-3 font-semibold">{result.pass?"PASS — each modeled effect occurred exactly once.":"FAIL — recovery repeated at least one effect."}</p>
   <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{result.checks.map(c=><div key={c.stage} className="rounded border border-paper-line p-3"><h3 className="font-semibold">{labels[c.stage]}</h3><p>Expected: {c.expected} · Observed: {c.observed}</p><p className="font-semibold">{c.pass?"Pass":"Fail"}</p></div>)}</div></div>
   <div className="rounded-lg border border-paper-line bg-white p-5"><h2 className="font-serif text-2xl font-semibold">3. Inspect the recovery evidence</h2><p className="my-3">Journal entries at interruption: {result.journalAtCrash.map(c=>labels[c]).join(", ")||"None"}. The interrupted effect is not acknowledged locally.</p><div className="overflow-x-auto"><table className="w-full text-left text-sm"><caption className="sr-only">Effect counts after each trace event</caption><thead><tr>{["Phase","Stage","Event","Payment","Order","Stock","Receipt"].map(h=><th key={h} scope="col" className="border-b p-2">{h}</th>)}</tr></thead><tbody>{result.trace.map((t,i)=><tr key={i} className="border-b"><td className="p-2">{t.phase}</td><td className="p-2">{labels[t.stage]}</td><td className="p-2">{t.outcome}</td>{checkpoints.map(c=><td key={c} className="p-2 tabular-nums">{t[c]}</td>)}</tr>)}</tbody></table></div><button onClick={download} className="mt-4 min-h-11 rounded border px-4 font-semibold">Export evidence JSON</button></div>
  </section>}
  <section className="mt-8 max-w-3xl"><h2 className="font-serif text-2xl font-semibold">Transfer the lesson to a real test</h2><p className="mt-3">Use a stable transaction identifier and reconcile authoritative payment, order, stock and receipt records. A missing local acknowledgement is not proof that a payment failed. This model assumes atomic effects, an observable authoritative record, and a single sale. Real systems must also test uncertain processor outcomes, partial commits, concurrency and device failure in an authorized lab.</p><p className="mt-4"><a className="underline font-semibold" href="/skills/pos-transaction-recovery-tester">Explore the POS Transaction Recovery Tester skill</a> · <a className="underline font-semibold" href="/tools">More tools</a></p></section>
 </article>
}
