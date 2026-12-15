"use client";
import {useState} from "react";
import {defaults,fields,estimate} from "./model.mjs";
const box="rounded-lg border border-paper-line bg-white p-5";
const number=v=>v.toLocaleString("en-US",{maximumFractionDigits:2});
const dollars=v=>v.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
export default function Economics(){
 const [inputs,setInputs]=useState(defaults);
 let result=null,error="";
 try{result=estimate(inputs);}catch(e){error=e.message;}
 const scenarios=result?[["Lower run volume",estimate({...inputs,runsPerMonth:inputs.runsPerMonth*.5})],["Current assumptions",result],["Higher maintenance",estimate({...inputs,maintenanceHoursPerMonth:Math.min(100000,inputs.maintenanceHoursPerMonth*1.5)})]]:[];
 function exportResult(){const url=URL.createObjectURL(new Blob([JSON.stringify({schema:"automation-economics-v1",assumptions:inputs,result,scenarios},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="automation-economics.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <div className="mt-6 space-y-5"><p>Model incremental effort and costs when replacing repeatable manual regression work. These are illustrative inputs, not measured savings. Keep the scope and quality of the checks comparable across both approaches.</p>
 <fieldset className={box}><legend className="px-2 font-semibold">Change the assumptions</legend><div className="grid gap-4 sm:grid-cols-2">{fields.map(([key,label,min,max])=><label key={key} className="grid gap-1 text-sm font-semibold">{label}<input type="number" min={min} max={max} step="any" value={inputs[key]} className="min-h-11 rounded border border-ink-500 px-3 font-normal" onChange={e=>setInputs({...inputs,[key]:e.target.value===""?"":Number(e.target.value)})}/></label>)}</div><div className="mt-4 flex flex-wrap gap-3"><button type="button" className="min-h-11 rounded border px-4" onClick={()=>setInputs(defaults)}>Reset example</button>{result&&<button type="button" className="min-h-11 rounded bg-charcoal-950 px-4 text-paper" onClick={exportResult}>Export assumptions and estimates</button>}</div>{error&&<p role="alert" className="mt-3">{error}</p>}</fieldset>
 {result&&<><section className={box} aria-labelledby="economic-estimates"><h2 id="economic-estimates" className="font-serif text-2xl font-semibold">Estimated effort and value</h2><dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
 {[
 ["Baseline human effort / month",number(result.baselineHours)+" h"],
 ["Future human effort / month",number(result.futureHours)+" h"],
 ["Net human hours released / month",number(result.netHours)+" h"],
 ["Machine runtime / month (separate)",number(result.machineHours)+" h"],
 ["Estimated net value / month",dollars(result.monthlyValue)],
 ["Initial investment",dollars(result.upfront)],
 ["Simple payback",result.paybackMonths===null?"Not reached":number(result.paybackMonths)+" months"],
 ["Year-one net value",dollars(result.yearOneValue)],
 ["Year-one net human hours",number(result.yearOneNetHours)+" h"]
 ].map(([label,value])=><div key={label}><dt className="text-sm">{label}</dt><dd className="text-xl font-semibold tabular-nums">{value}</dd></div>)}</dl></section>
 <section className={box}><h2 className="font-serif text-2xl font-semibold">Sensitivity to assumptions</h2><div className="mt-3 grid gap-3 sm:grid-cols-3">{scenarios.map(([name,x])=><article key={name} className="rounded border border-paper-line p-4"><h3 className="font-semibold">{name}</h3><p className="mt-2">{dollars(x.yearOneValue)} year-one net value</p><p className="text-sm">{x.paybackMonths===null?"No positive monthly payback":number(x.paybackMonths)+" months to payback"}</p></article>)}</div></section></>}
 <p className="text-sm text-ink-700">Value = released human hours × loaded rate minus incremental tooling/compute. Payback assumes constant run volume and cost; it excludes ramp-up, discounting and risk reduction. Released capacity is not necessarily cash savings or headcount reduction. Machine runtime is not human effort. Verify actual maintenance, triage, coverage and false alarms in a pilot before using the estimate to justify an investment.</p></div>
}
