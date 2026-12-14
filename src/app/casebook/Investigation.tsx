"use client";

import { useState } from "react";
import type { Case, CaseId } from "./cases";
import { inspectCase } from "./incidents.mjs";

type Choice = "evidence-found" | "contradicted" | "incomplete";
type Row = {id:string; data:Record<string,string|number>};
type Finding = {status:string; title:string; detail:string; refs:string[]};
type Step = {step:string; detail?:string; id?:string; result?:string};
const answers: Record<Choice,string> = {
  "evidence-found":"Meets the rule", contradicted:"Breaks the rule", incomplete:"Need evidence"
};
const orders = {
  activation:["mismatch","fixed","partial","control"],
  refresh:["partial","control","mismatch","fixed"],
  backlog:["control","partial","fixed","mismatch"],
};
const titleStyle = "text-xs font-bold uppercase tracking-[0.12em]";
const fileLink = "inline-flex min-h-11 items-center text-sm font-semibold underline decoration-gold-600 decoration-2 underline-offset-4";
const repo = "https://github.com/evgenytkachenko/hyper-agile-quality-agents";

function observations(id:CaseId, records:Row[]):string[][] {
  const get = (name:string) => records.find(r=>r.id===name)?.data;
  if (id==="activation") {
    const counts=get("counts");
    return [
      ["Policy active", "+"+get("activation")?.activeAt+"s"],
      ["Pilot expands", "+"+get("plan")?.expand+"s"],
      ["Requests in window", counts ? Number(counts.requests).toLocaleString("en-US") : "No count"],
      ["Blank-field path", counts ? counts.hits+" hits · "+counts.errors+" errors" : "No count"],
    ];
  }
  if (id==="refresh") {
    return ["first","oversize","last"].map((ref,i)=>{
      const r=get(ref);
      return ["v"+(i+1)+" · "+(i===1?"65":"64")+" entries",r ?
        r.action+" · "+r.active+" active · "+r.restarts+(r.restarts===1?" restart":" restarts") : "Record missing"];
    });
  }
  return ["A","B","C"].map(job=>{
    const r=get("receipt-"+job);
    return ["Job "+job,r ? r.state+" at +"+(Number(r.at)-Number(get("plan")?.resume))+"s" : "Record missing"];
  });
}

function download(filename:string, body:string, type:string) {
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement("a");
  a.href=url;
  a.download=filename;
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function Investigation({item:c}:{item:Case}) {
  const [index,setIndex]=useState(0);
  const [choice,setChoice]=useState<Choice|null>(null);
  const variant=orders[c.id][index];
  const run=inspectCase(c.id,variant);
  const verdict=run.disposition as Choice;
  const rows=observations(c.id,run.packet.records);
  const command="node run.mjs "+c.id+" --sample "+variant;
  const attempt="ABCD"[index];
  const packet=JSON.stringify(run.packet,null,2)+"\n";
  const findings:Finding[]=run.findings;
  const trace:Step[]=run.trace;
  const name=c.id+"-"+attempt;
  function brief() {
    const content=[
      "# "+c.topic+" · Team review "+attempt,
      "Hyper-Agile Testing · https://hyperagiletesting.com/casebook#"+c.id,
      "## 2 minutes · Make a call",
      c.question,
      "Fictional regression test inspired by the public incident. All thresholds and records are for practice.",
      c.rule,
      rows.map(([k,v])=>"- "+k+" — "+v).join("\n"),
      "Decide independently. Does this meet the rule, break it or leave evidence missing? Which observation supports your answer?",
      "## 5 minutes · Compare reasoning",
      c.challenge,
      "## 3 minutes · Agree on a change",
      c.test, c.owner,
      "- Check to add\n- Owner\n- Evidence due at the next review\n- Condition for stopping expansion or reopening",
      "---", "## Facilitator notes · Reveal after discussion",
      run.title+" · "+answers[verdict],
      ...findings.map(f=>"**"+f.title+"** — "+f.detail+"\n\nRecords — "+f.refs.join(", ")),
      c.takeaway,
      "Reproduce with Node.js 22 or later in the [agent repository]("+repo+").",
      "`"+command+"`",
      "[Incident report]("+c.report+") · ["+c.reading+"]("+c.followUp+")",
    ];
    download(name+"-review.md",content.join("\n\n")+"\n","text/markdown;charset=utf-8");
  }
  return <section aria-labelledby={c.id+"-agent"} className="min-w-0 overflow-hidden rounded-xl border border-paper-line bg-white shadow-sm">
    <div className="bg-charcoal-900 px-5 py-5 text-paper sm:px-6">
      <p className={titleStyle+" text-gold-400"}>Fictional regression test</p>
      <h3 id={c.id+"-agent"} className="mt-2 font-serif text-2xl font-semibold">{run.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-mist-300">{c.rule}</p>
    </div>
    <div className="p-5 sm:p-6">
      <div role="group" aria-label={c.topic+" evidence samples"} className="flex flex-wrap items-center justify-between gap-2">
        <span className={titleStyle+" text-ink-700"}>Evidence</span>
        <div className="flex gap-1">
          {orders[c.id].map((sample,i)=><button key={sample} type="button" aria-label={c.topic+" sample "+"ABCD"[i]}
            aria-pressed={index===i} onClick={()=>{setIndex(i);setChoice(null);}}
            className={"min-h-11 min-w-11 cursor-pointer rounded-md border text-sm font-semibold "+(index===i?"border-charcoal-900 bg-charcoal-900 text-gold-300":"border-paper-line bg-white hover:bg-paper-dim")}>{"ABCD"[i]}</button>)}
        </div>
      </div>
      <dl aria-live="polite" className="mt-3 divide-y divide-paper-line border-y border-paper-line text-sm">
        {rows.map(([k,v])=><div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
          <dt className="text-ink-700">{k}</dt><dd className="font-medium tabular-nums">{v}</dd>
        </div>)}
      </dl>
      <fieldset className="mt-5">
        <legend className="font-semibold">What does sample {attempt} show?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(answers) as Choice[]).map(answer=><button type="button" key={answer} aria-pressed={choice===answer}
            className={"min-h-11 flex-auto cursor-pointer rounded-md border px-2.5 py-2 text-sm font-semibold "+(choice===answer?"border-charcoal-900 bg-gold-300":"border-paper-line hover:border-ink-700 hover:bg-paper")}
            onClick={()=>setChoice(answer)}>{answers[answer]}</button>)}
        </div>
      </fieldset>
      <div aria-live="polite" aria-atomic="true">
        {choice && <div className="mt-4 rounded-lg bg-paper-dim p-4">
          <p className={titleStyle+" text-ink-700"}>{choice===verdict?"You and the agent agree":"Compare your call with the agent"}</p>
          <p className="mt-1 font-serif text-2xl font-semibold">{answers[verdict]}</p>
          <ul className="mt-3 space-y-3 text-sm leading-relaxed">
            {findings.map(f=><li key={f.title}>
              <p className="font-semibold">{f.title} · {f.status==="gap"?"missing evidence":f.status}</p>
              <p>{f.detail}</p>
              <p className="mt-1 break-words font-mono text-xs text-ink-700">Records · {f.refs.join(", ")}</p>
            </li>)}
          </ul>
          <p className="mt-4 border-t border-ink-500/30 pt-3 text-sm font-medium leading-relaxed">{c.takeaway}</p>
          <button type="button" className="mt-1 min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4" onClick={()=>setChoice(null)}>Hide the result</button>
        </div>}
      </div>
      <details key={variant} className="mt-4 border-t border-paper-line text-sm">
        <summary className="cursor-pointer py-3 font-semibold">Inspect records and run locally</summary>
        <p className="leading-relaxed">From the <a className="underline" href={repo}>agent repository</a>, run with Node.js 22 or later.</p>
        <pre className="mt-2 overflow-x-auto rounded bg-charcoal-900 p-3 text-xs leading-relaxed text-paper"><code>{command}</code></pre>
        {choice && <ol className="mt-3 list-decimal space-y-1 pl-5 text-ink-700">
          {trace.map((step,i)=><li key={i}>{step.step==="read"?step.id+" · "+step.result:step.detail}</li>)}
        </ol>}
        <pre tabIndex={0} aria-label="Synthetic JSON evidence" className="mt-3 max-h-56 overflow-auto rounded bg-paper-dim p-3 text-xs leading-relaxed">{packet}</pre>
        <button type="button" className={fileLink+" cursor-pointer"} onClick={()=>download(name+".json",packet,"application/json")}>Download JSON ↓</button>
      </details>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-paper-line pt-2">
        <button type="button" className={fileLink+" cursor-pointer"} onClick={brief}>Download team review (.md) ↓</button>
        <a className={fileLink} href={repo+"/blob/main/incidents.mjs"}>View code ↗</a>
      </div>
    </div>
  </section>;
}
