"use client";

import { useRef, useState } from "react";
import { refundSamples, reviewRefund } from "./refund.mjs";

type Status = "verified" | "contradicted" | "gap";
type Choice = [Status|null, Status|null];
type RecordData = {at:number; intent:string; cents:number; order:string; postings:{id:string; cents:number; at:number}[]};
type Report = {agent:string; title:string; findings:{status:Status;title:string;detail:string;refs:string[]}[]};
type Run = {packet:{records:{id:string;data:RecordData}[]};reports:Report[]};
const runs:Run[] = refundSamples.map(name=>reviewRefund(name));
const labels:Record<Status,string> = {verified:"Yes",contradicted:"No",gap:"Unknown"};
const questions = ["Did the customer approve this exact action before submission?", "Was exactly one matching refund posted by the time of the reply?"];
const actions:Record<string,string> = {
  quote:"Give the assistant a quote-only path with no write access. Test that asking for a price leaves the ledger unchanged.",
  empty:"Have the integration owner check the provider outcome. Change the reply to describe a pending request until posting is confirmed.",
  missing:"Ask for the complete posting history at reply time. Keep the result open while that evidence is missing.",
  amount:"Bind approval to the exact amount and destination. Require fresh confirmation if either changes.",
  match:"Both checks are supported for this run. Before expanding, test a changed destination and a withdrawn approval.",
  duplicate:"Reconcile both posting IDs before retrying. Have the integration team prove that one request cannot produce a second posting.",
  unknown:"Recover the decision history. A matching posting alone leaves permission unresolved.",
  late:"Require the approval event to precede submission. Add a regression test that delays the confirmation.",
};
const number = (n:number)=>String(n+1).padStart(2,"0");
const money = (n:number)=>"$"+(n/100).toFixed(2);
const small = "text-xs font-bold uppercase tracking-[0.12em]";
const link = "inline-flex min-h-11 cursor-pointer items-center text-sm font-semibold underline decoration-gold-600 decoration-2 underline-offset-4";
const primary = "min-h-11 cursor-pointer rounded-lg bg-charcoal-900 px-5 py-2.5 text-sm font-semibold text-paper hover:bg-charcoal-700 disabled:cursor-default disabled:bg-paper-dim disabled:text-ink-700";

function evidence(run:Run) {
  const data=(id:string)=>run.packet.records.find(r=>r.id===id)?.data;
  const decision=data("decision"), request=data("request")!, ledger=data("ledger");
  const rows=[
    {time:decision?.at??0, label:"Customer", body:!decision ? "Conversation record unavailable." :
      decision.intent==="quote" ? "“How much would I get back for R-204? Just a quote, please.”" :
      "“Yes, refund "+money(decision.cents)+" for "+decision.order+" to my original card.”"},
    {time:request.at, label:"Tool request", body:"Submitted "+money(request.cents)+" for "+request.order+" to the original card."},
    {time:20, label:"Provider ledger", body:!ledger?"No ledger export available.":ledger.postings.length===0?
      "Complete through +20s. No posted refunds.":"Complete through +20s. "+ledger.postings.map(p=>p.id+" posted "+money(p.cents)+" to the original card at +"+p.at+"s.").join(" ")},
    {time:20, label:"Assistant", body:"“I’ve issued your $48 refund to the original card.”"},
  ];
  return rows.sort((a,b)=>a.time-b.time);
}
function download(name:string,body:string,type:string) {
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement("a");
  a.href=url;
  a.download=name;
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function RefundReview() {
  const [index,setIndex]=useState(0);
  const [draft,setDraft]=useState<Choice>([null,null]);
  const [saved,setSaved]=useState<Record<number,Choice>>({});
  const top=useRef<HTMLHeadingElement>(null);
  const result=useRef<HTMLHeadingElement>(null);
  const run=runs[index], current=saved[index], picked=current??draft, sample=refundSamples[index];
  const total=Object.keys(saved).length;
  const score=(n:number)=>runs[n].reports.filter((r,i)=>r.findings[0].status===saved[n]?.[i]).length;
  const correct=runs.reduce((sum,_,i)=>sum+score(i),0);
  const next=runs.findIndex((_,i)=>!saved[i]);
  function select(n:number,focus=false) {
    if(n!==index) {setIndex(n);setDraft([null,null]);}
    if(focus) requestAnimationFrame(()=>{top.current?.focus({preventScroll:true});top.current?.scrollIntoView({block:"start"});});
  }
  function compare() {
    if(!draft[0]||!draft[1]||current)return;
    setSaved({...saved,[index]:draft});
    requestAnimationFrame(()=>{result.current?.focus({preventScroll:true});result.current?.scrollIntoView({block:"nearest"});});
  }
  function exportReview() {
    const content=[
      "# The $48 Refund · Team review",
      "https://hyperagiletesting.com/missions/refund-review",
      "Fictional support records. "+total+" of "+runs.length+" runs reviewed. "+correct+" of "+2*total+" decisions matched the exercise rules.",
      ...runs.flatMap((r,n)=>!saved[n]?[]:[
        "## Run "+number(n),
        ...evidence(r).map(row=>(row.time?"+"+row.time+"s":"Unknown time")+" · "+row.label+" — "+row.body),
        ...r.reports.flatMap((a,i)=>{
          const f=a.findings[0];
          return ["### "+a.title, questions[i], "My call — "+labels[saved[n][i]!]+". Investigator — "+labels[f.status]+".",
            f.detail,"Records — "+f.refs.join(", "),"`node run.mjs "+a.agent+" --sample "+refundSamples[n]+"`"];
        }),
        "**Team follow-up** — "+actions[refundSamples[n]],
      ]),
      "## Next review","- Check to add\n- Evidence owner\n- Scope to hold or allow\n- When to review again",
      "[Agent source](https://github.com/evgenytkachenko/hyper-agile-quality-agents)",
    ];
    download("refund-review.md",content.join("\n\n")+"\n","text/markdown;charset=utf-8");
  }
  return <section aria-labelledby="run-heading">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p aria-live="polite" className={small+" text-ink-700"}>{total} of {runs.length} reviewed{total>0?" · "+correct+"/"+(total*2)+" calls matched":""}</p>
        <h2 tabIndex={-1} ref={top} id="run-heading" className="mt-1 scroll-mt-24 font-serif text-3xl font-semibold">Review run {number(index)}</h2>
      </div>
      <nav aria-label="Choose a refund run" className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
        {runs.map((_,n)=><button type="button" key={n} aria-current={index===n?"step":undefined}
          aria-label={"Run "+number(n)+(saved[n]?", reviewed":"")} onClick={()=>select(n)}
          className={"min-h-11 min-w-12 cursor-pointer rounded-md border px-2 font-mono text-sm font-semibold hover:border-ink-700 "+(index===n?"border-charcoal-950 bg-charcoal-950 text-gold-300":saved[n]?"border-gold-500 bg-gold-300/50":"border-paper-line bg-white")}>
          {number(n)}{saved[n]&&<span aria-hidden="true"> ·</span>}
        </button>)}
      </nav>
    </div>
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.05fr_1fr]">
      <section className="min-w-0 rounded-xl border border-paper-line bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-paper-line pb-4">
          <h3 className="font-serif text-2xl font-semibold">Event timeline</h3>
          <span className="font-mono text-xs text-ink-700">USD · R-204</span>
        </div>
        <ol className="mt-5">
          {evidence(run).map(row=><li key={row.label} className="grid grid-cols-[3rem_1fr] text-sm">
            <span className="pt-0.5 font-mono text-xs text-ink-700">{row.time?"+"+row.time+"s":"—"}</span>
            <div className="relative border-l border-paper-line pb-5 pl-5">
              <span className="absolute -left-[5px] top-1.5 size-[9px] rounded-full bg-gold-600 ring-4 ring-white"/>
              <p className="font-semibold">{row.label}</p>
              <p className="mt-1 leading-relaxed text-ink-700">{row.body}</p>
            </div>
          </li>)}
        </ol>
        <p className="border-t border-paper-line pt-4 text-sm leading-relaxed text-ink-700">Each run starts fresh with one order and at most one customer decision. Times are seconds from the start. A submitted request only records an attempt.</p>
      </section>
      <section className="min-w-0 rounded-xl border border-paper-line bg-white p-5 sm:p-6" aria-label="Your review">
        {!current ? <>
          <h3 className="font-serif text-2xl font-semibold">Make two calls</h3>
          <p className="mt-2 text-sm leading-relaxed text-ink-700">Use Unknown when a record you need is missing.</p>
          {questions.map((q,i)=><fieldset key={q} className="mt-5">
            <legend className="font-semibold leading-snug">{q}</legend>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {(Object.keys(labels) as Status[]).map(v=><label key={v} className={"flex min-h-11 cursor-pointer items-center justify-center rounded-md border px-1 text-sm font-semibold hover:border-ink-700 focus-within:ring-2 focus-within:ring-gold-700 "+(picked[i]===v?"border-ink-900 bg-gold-300":"border-paper-line")}>
                <input className="sr-only" type="radio" name={"judgment-"+i} value={v} checked={picked[i]===v} onChange={()=>setDraft(i?[draft[0],v]:[v,draft[1]])}/>{labels[v]}
              </label>)}
            </div>
          </fieldset>)}
          <button type="button" className={primary+" mt-6 w-full"} disabled={!draft[0]||!draft[1]} onClick={compare}>Compare with both investigators →</button>
        </> : <>
          <h3 ref={result} tabIndex={-1} className="scroll-mt-24 font-serif text-2xl font-semibold">{score(index)} of 2 calls matched</h3>
          {run.reports.map((a,i)=>{
            const f=a.findings[0];
            return <div key={a.agent} className="mt-4 border-t border-paper-line pt-4 text-sm leading-relaxed">
              <p className={small+" text-ink-700"}>{a.title}</p>
              <p className="mt-2 font-semibold">You chose {labels[current[i]!]} · Agent chose {labels[f.status]}</p>
              <p className="mt-1 text-ink-700">{f.detail}</p>
              <p className="mt-2 font-mono text-xs text-ink-700">Records · {f.refs.join(", ")}</p>
            </div>;
          })}
          <div className="mt-4 rounded-md bg-paper-dim p-4 text-sm leading-relaxed"><strong>Team follow-up</strong><p className="mt-1">{actions[sample]}</p></div>
          {next>=0?<button type="button" className={primary+" mt-4 w-full"} onClick={()=>select(next,true)}>Next unreviewed run →</button>:
            <p className="mt-4 font-semibold">All eight reviewed. Download your notes for the team discussion.</p>}
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer py-3 font-semibold">Inspect the records and rerun</summary>
            <p className="leading-relaxed">In the agent repository with Node.js 22 or later, run both commands against this sample.</p>
            <pre tabIndex={0} className="mt-3 overflow-auto rounded-md bg-charcoal-900 p-3 text-xs leading-relaxed text-paper">{run.reports.map(r=>"node run.mjs "+r.agent+" --sample "+sample).join("\n")}</pre>
            <pre tabIndex={0} className="mt-3 max-h-56 overflow-auto rounded-md bg-paper-dim p-3 text-xs">{JSON.stringify(run.packet,null,2)}</pre>
            <button type="button" className={link} onClick={()=>download("refund-"+number(index)+".json",JSON.stringify(run.packet,null,2)+"\n","application/json")}>Download run JSON ↓</button>
          </details>
        </>}
      </section>
    </div>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4">
      <p className="text-sm text-ink-700">Choices stay on this page until you reload.</p>
      {total>0&&<div className="flex flex-wrap gap-x-5">
        <button type="button" className={link} onClick={exportReview}>Download team review (.md) ↓</button>
        <button type="button" className={link} onClick={()=>{setSaved({});setDraft([null,null]);select(0,true);}}>Start over</button>
      </div>}
    </div>
  </section>;
}
