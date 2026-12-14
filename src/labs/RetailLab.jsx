"use client";

import {useState, useRef} from "react";
import {inventory, renewal, rehearse, runs} from "./retail.mjs";

const states = {
  "contradicted": "Mismatch",
  "incomplete": "Need evidence",
  "evidence-found": "Matches",
};
const highlight = {
  "contradicted":"border-red-200 bg-red-50 text-red-950",
  "incomplete":"border-amber-300 bg-amber-50 text-amber-950",
  "evidence-found":"border-emerald-200 bg-emerald-50 text-emerald-950",
};
const panel="min-w-0 rounded-xl border border-paper-line bg-white p-5 shadow-sm sm:p-6";
const label="text-xs font-bold uppercase tracking-widest text-ink-700";
const title="font-serif text-2xl leading-tight font-semibold";
const btn="min-h-11 cursor-pointer rounded-lg border border-paper-line px-3 py-2 text-sm font-semibold hover:border-gold-600 aria-pressed:border-charcoal-950 aria-pressed:bg-charcoal-950 aria-pressed:text-paper";
const strong="min-h-11 cursor-pointer rounded-lg bg-charcoal-950 px-5 py-3 font-semibold text-paper hover:bg-charcoal-700 disabled:cursor-default disabled:bg-ink-500";
const link="font-semibold underline decoration-gold-600 decoration-2 underline-offset-4";

function interpret(stock,variant,units) {
  if(stock) return ({
    mismatch:{
      answer:"Both deliveries carry E-318. Add "+units+" once to the opening four. The final count is "+units+" too high. The records show the discrepancy, but they cannot identify the faulty component.",
      action:"Hold the new feed. Ask the integration QE to replay the two deliveries in reverse order and compare the ledger with the storefront. Keep the size guide review moving.",
      gate:"Reconsider a limited pilot when both replay orders produce "+(4+units)+" units and the team can stop on a discrepancy.",
      draft:"The API defect caused canceled orders.",
      correction:"The records show an incorrect quantity. They include neither a root cause nor any customer orders."
    },
    partial:{
      answer:"The count is provisional. Both messages describe one movement, but the storefront may still reconcile the second delivery.",
      action:"Ask the inventory lead for a settled count for DC-4 and this exact item. Leave the new feed off while the size guide team finishes its own checks.",
      gate:"Check for other movements and confirm a final count of "+(4+units)+" before reconsidering.",
      draft:"The store definitely oversold this item.",
      correction:"A temporary count cannot establish final availability or an actual sale."
    },
    fixed:{
      answer:"Both deliveries carry E-318. The settled stock rose by "+units+" only once. This run matches the expected inventory for this item and location.",
      action:"Give the specialist to the size guide team. Let the inventory lead own the checklist for a small pilot at DC-4.",
      gate:"Before any exposure, compare other item variants, reverse the delivery order and agree to stop on an unexplained balance difference.",
      draft:"All warehouses can safely use the new feed.",
      correction:"This run covers one location, one item and a single order of arrival."
    },
    control:{
      answer:"E-318 and E-319 are different events. Two increments could make "+(4+2*units)+" correct. This check requires a replay of one event, so it cannot certify the two-event case.",
      action:"Have the inventory lead confirm both movements with the supplier. Ask the integration specialist to build a separate two-event test.",
      gate:"Test both guarantees. Two genuine increments must count twice, and retransmitting one of them must add nothing.",
      draft:"Equal quantities prove that the second update is a duplicate.",
      correction:"Quantities alone cannot establish event identity. Inspect the supplier movement IDs."
    }
  })[variant];
  return ({
    mismatch:{
      answer:"Two distinct order IDs and two accepted shipment IDs appear for one renewal. Only one capture is recorded. A second shipment is a risk. A second charge is unproven.",
      action:"Pause the new retry path. Pair the specialist with the partner lead to reconcile O-71 and O-72 against the renewal key. The rewards team can continue independently.",
      gate:"Require one order, one capture and one matching shipment on a fresh run. Reconcile any effects already created before restarting.",
      draft:"The customer was charged twice.",
      correction:"P-56 is the only recorded capture. Shipment acceptances do not establish a second charge or physical delivery."
    },
    partial:{
      answer:"One order and one capture match. There is no warehouse export for this retry. Its absence proves neither zero shipments nor a successful handoff.",
      action:"Ask the partner lead for a closed export for this renewal. The internal QE owns matching it to O-71. Keep the retry change off while they investigate.",
      gate:"Agree on a checkpoint. Escalate a missed commitment only after verifying the delivery deadline and the source record.",
      draft:"The warehouse missed its service commitment.",
      correction:"The export is missing. No service deadline or record of a missed commitment is supplied."
    },
    fixed:{
      answer:"One capture and one accepted shipment match order O-71 after the retry. The single-shipment contract holds for this cycle.",
      action:"Move the specialist to rewards. Ask the subscription lead to plan a monitored pilot with the fulfillment partner.",
      gate:"Pause new retries on the first duplicate or unresolved effect. Reconcile existing orders separately.",
      draft:"Split shipments are covered by this test.",
      correction:"This contract assumes one shipment. A split order needs line-level reconciliation."
    },
    control:{
      answer:"Both acknowledgments carry W-21. The warehouse repeated a message about the same shipment. One distinct acceptance matches O-71.",
      action:"Ask the subscription lead to keep this repeated callback as a regression case. Let the specialist help rewards.",
      gate:"Before a pilot, also test a real second shipment with a distinct ID. Verify that monitoring catches it.",
      draft:"Two acknowledgment rows mean two shipments.",
      correction:"Count unique shipment IDs within the cycle. The two rows describe the same acceptance."
    }
  })[variant];
}

function download(filename,body) {
  const a=document.createElement("a");
  const url=URL.createObjectURL(new Blob([body],{type:"text/plain;charset=utf-8"}));
  a.href=url; a.download=filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

export default function RetailLab({scenario}) {
  const stock=scenario==="inventory";
  const [variant,setVariant]=useState("mismatch");
  const [units,setUnits]=useState(8);
  const [guess,setGuess]=useState("");
  const [revealed,setRevealed]=useState(false);
  const [team,setTeam]=useState("");
  const [plan,setPlan]=useState("");
  const [reviewed,setReviewed]=useState(false);
  const result=useRef(null), feedback=useRef(null);
  const {packet,disposition,findings,trace}=rehearse(scenario,variant,units);
  const records=Object.fromEntries(packet.records.map(r=>[r.id,r.data]));
  const root=records[packet.root];
  const receipt=records["web-stock"];
  const data=interpret(stock,variant,units);
  const agent=stock?inventory:renewal;
  const labels=stock?["Original run","Sync pending","After fix","Different events"]:["Original run","Missing export","After fix","Repeated callback"];
  const count=id=>records[id]?new Set(records[id].entries.map(e=>e.id)).size:"?";
  const metrics=stock?[[4,"Opening units"],["+"+units,"Per message"],[receipt.sellable,receipt.settled?"Settled units":"Provisional units"]]:
    [[count("orders"),"Orders"],[count("payments"),"Captures"],[records.partner?.entries.length??"?","Warehouse messages"]];
  const effects=id=>records[id]?.entries.map(e=>e.id+" / "+e.order).join(", ")??"No matching export";
  const rows=stock?[
    ["Supplier file",records["feed-1"].event+" · +"+units,"feed-1"],
    ["API delivery",records["feed-2"].event+" · +"+units,"feed-2"],
    ["Storefront",receipt.sellable+" · "+(receipt.settled?"settled":"pending"),"web-stock"]
  ]:[
    ["Requests","Timeout, then retry · K-904","requests"],
    ["Orders",records.orders.entries.map(e=>e.id).join(", "),"orders"],
    ["Capture / order",effects("payments"),"payments"],
    ["Shipment / order",effects("partner"),records.partner?"partner":"Missing"]
  ];
  const choices=["Hold the affected change","Pilot the affected change","Hold both changes","Roll out both changes"];
  const passed=disposition==="evidence-found";
  const teams=stock?["Inventory","Size guide"]:["Subscriptions","Rewards"];
  const staffing=team===(passed?"1":"0")?
    (passed?"The lead can manage the remaining pilot checks. The other team gets the specialist.":"Prioritize the unresolved integration risk and let the other lead continue routine checks."):
    (passed?"This check has passed. Consider returning the specialist to the other team unless a specific risk remains.":"If the specialist goes to the other team, name who will resolve the integration risk before review.");
  const reply=[
    passed?"A hold can be reasonable if monitoring or isolation is missing. Name what would let you proceed.":"A targeted hold protects the customer and leaves independent work moving.",
    passed?"A narrow pilot is defensible once monitoring and stop conditions are in place.":"A pilot would expose customers before the team resolves this finding.",
    "The two changes can ship separately. What evidence would justify delaying both?",
    "This run only covers one scenario. Review the other change separately and verify the rollout controls."
  ][Number(plan)];
  function reset(next,quantity){
    setVariant(next);setUnits(quantity);setGuess("");setRevealed(false);setTeam("");setPlan("");setReviewed(false);
  }
  function reveal(ref,update){
    update(true);
    requestAnimationFrame(()=>ref.current?.focus());
  }
  function save(){
    const notes=[agent.title+" · "+root.build,"Fictional exercise / "+labels[runs.indexOf(variant)],"",
      "My prediction",states[guess],"Finding",states[disposition],data.answer,"",
      "My staffing choice",teams[Number(team)],staffing,"","My release recommendation",choices[Number(plan)],reply,"","Team follow-up",data.action,data.gate,
      "","Sample draft for critique",data.draft,data.correction,"","Evidence",
      ...findings.map(f=>f.title+" / "+f.status+"\n"+f.detail+"\n"+f.refs.join(", ")), "","Input records",JSON.stringify(packet,null,2)];
    download(scenario+"-"+variant+"-review.txt",notes.join("\n"));
  }
  return <div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="Test run">
        {runs.map((run,i)=><button className={btn} key={run} aria-pressed={variant===run} onClick={()=>reset(run,units)}>{labels[i]}</button>)}
      </div>
      <button className={link+" min-h-11 cursor-pointer text-sm"} onClick={()=>reset("mismatch",8)}>Reset lab</button>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_1fr]">
      <section className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className={title}>Read the records</h2><span className="font-mono text-sm text-ink-700">{root.build}</span>
        </div>
        <p className="mt-2 text-ink-700">{stock?"Navy jacket · Size M · Distribution center DC-4":"Monthly coffee subscription · Cycle C-12"}</p>
        <dl className="my-5 grid grid-cols-3 gap-3 border-y border-paper-line py-4">
          {metrics.map(([value,name])=><div key={name} className="flex min-w-0 flex-col-reverse justify-end gap-1">
            <dt className="text-sm leading-snug text-ink-700">{name}</dt>
            <dd className="font-serif text-4xl font-semibold tabular-nums">{value}</dd>
          </div>)}
        </dl>
        {stock&&<label className="mb-3 block text-sm font-semibold">Units per supplier message · {units}
          <input className="mt-1 block min-h-8 w-full cursor-pointer accent-charcoal-900" type="range" min="1" max="50" value={units} onChange={e=>reset(variant,Number(e.target.value))}/>
        </label>}
        <ul className="divide-y divide-paper-line" aria-label="Recorded activity">
          {rows.map(([name,value,id])=><li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5" key={name}>
            <span className="font-semibold">{name}</span>
            <span className="text-sm text-ink-700">{value} <code className="ml-1 inline-block rounded bg-paper-dim px-1.5 py-0.5">{id}</code></span>
          </li>)}
        </ul>
        <details className="mt-3 text-sm" key={root.test}>
          <summary className="cursor-pointer py-2 font-semibold">Inspect the input records</summary>
          <pre className="max-h-64 overflow-auto rounded-lg bg-paper p-4 break-words whitespace-pre-wrap">{JSON.stringify(packet,null,2)}</pre>
        </details>
      </section>
      <section className={panel}>
        <h2 className={title}>Predict the finding</h2>
        <p className="mt-3 leading-relaxed text-ink-700">{stock?"The check expects one stock event delivered twice. The final balance should include the increment once.":"The retry should produce one order, one payment capture and one accepted shipment, all linked to the same renewal."}</p>
        <fieldset className="my-4 space-y-2">
          <legend className="mb-2 font-semibold">What do these records support?</legend>
          {Object.entries(states).map(([code,name])=><label key={code} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-paper-line px-4 py-2 has-checked:border-gold-600 has-checked:bg-amber-50">
            <input type="radio" name="finding" checked={guess===code} className="size-4 accent-charcoal-900"
              onChange={()=>{setGuess(code);setRevealed(false);setTeam("");setPlan("");setReviewed(false)}}/>{name}
          </label>)}
        </fieldset>
        <button className={strong+" w-full"} disabled={!guess} onClick={()=>reveal(result,setRevealed)}>Run the investigator</button>
        <p className="mt-3 text-sm leading-relaxed text-ink-700">The {agent.title} follows linked records and applies fixed rules. It cannot change orders, inventory or releases.</p>
      </section>
    </div>
    {revealed&&<section tabIndex={-1} ref={result} className={panel+" scroll-mt-28"}>
      <div className={"rounded-lg border p-4 "+highlight[disposition]}>
        <p className="text-sm font-semibold">{guess===disposition?"Your prediction matches the check.":"You predicted “"+states[guess]+"”. Compare the records below."}</p>
        <h2 className={title+" mt-1"}>{states[disposition]}</h2>
        <p className="mt-2 max-w-4xl">{data.answer}</p>
      </div>
      <details className="my-4">
        <summary className="cursor-pointer py-2 font-semibold">Show findings and read trace</summary>
        <ul className="divide-y divide-paper-line">{findings.map(f=><li key={f.title} className="py-3">
          <strong>{f.title} · {f.status}</strong><p className="my-1">{f.detail}</p>
          <code className="text-sm">{f.refs.join(" / ")}</code>
        </li>)}</ul>
        <ol className="mt-2 list-decimal space-y-1 rounded-lg bg-paper py-4 pr-4 pl-9 text-sm">{trace.map((r,i)=><li key={i}>{r.detail??(r.id+" · "+r.result)}</li>)}</ol>
      </details>
      <div className="border-t border-paper-line pt-5">
        <h2 className={title}>What can still ship?</h2>
        <p className="my-3 max-w-3xl">{stock?"Inventory and the size guide":"Subscriptions and the rewards page"} can ship separately. Both teams need the same integration specialist. You have one hour before review. Where would you put that person?</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-0 font-semibold">Specialist assignment
            <select className="mt-2 block min-h-12 w-full rounded-lg border border-ink-500 bg-white px-3 font-normal" value={team}
              onChange={e=>{setTeam(e.target.value);setReviewed(false)}}>
              <option value="">Choose a team</option>{teams.map((t,i)=><option key={t} value={i}>{t}</option>)}
            </select>
          </label>
          <label className="min-w-0 font-semibold">Your recommendation
            <select className="mt-2 block min-h-12 w-full max-w-full rounded-lg border border-ink-500 bg-white px-3 font-normal" value={plan}
              onChange={e=>{setPlan(e.target.value);setReviewed(false)}}>
              <option value="">Choose a release scope</option>{choices.map((c,i)=><option key={c} value={i}>{c}</option>)}
            </select>
          </label>
          <button disabled={!plan||!team} className={strong} onClick={()=>reveal(feedback,setReviewed)}>Review my call</button>
        </div>
      </div>
      {reviewed&&<div ref={feedback} tabIndex={-1} className="mt-5 scroll-mt-28 space-y-4 rounded-xl bg-paper p-5">
        <h3 className={title}>Team review</h3>
        <p>{staffing} {reply}</p><p><strong>One possible plan</strong></p><p>{data.action}</p><p>{data.gate}</p>
        <div className="border-l-4 border-gold-500 pl-4">
          <p className={label}>Check a sample AI summary</p>
          <p className="mt-1 font-serif text-xl">“{data.draft}”</p>
          <p className="mt-2 text-sm">This draft was written for the exercise. Which claim goes beyond the records?</p>
          <details className="mt-2"><summary className="cursor-pointer py-1 font-semibold">Compare with the evidence</summary><p>{data.correction}</p></details>
        </div>
        <button className={btn+" bg-white"} onClick={save}>Download decision notes</button>
      </div>}
    </section>}
    <div className="flex flex-wrap justify-between gap-4 border-t border-paper-line pt-5 text-sm">
      <a href={stock?"/labs/retail/renewal":"/labs/retail/inventory"} className={link}>{stock?"Try the subscription retry lab":"Try the inventory replay lab"}</a>
      <a className={link} href="https://github.com/evgenytkachenko/hyper-agile-quality-agents#retail-investigations">Run the investigators locally</a>
    </div>
    <noscript>Enable JavaScript to run the checks and compare decisions, or use the command-line agents linked above.</noscript>
  </div>;
}
