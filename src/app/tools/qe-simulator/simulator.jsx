"use client";
import { useState } from "react";
import { compare, committed, INITIATIVES, ORG, PRESETS, PROFILES } from "./model.mjs";

const button = 'inline-flex min-h-11 items-center rounded-md border border-ink-500 px-3 text-sm font-semibold hover:bg-paper-dim disabled:opacity-45';
const card = 'rounded-lg border border-paper-line bg-white p-4 sm:p-6';
const td = 'border-t border-paper-line px-3 py-3 text-right tabular-nums';

function Allocations({ which, plan, setPlan }) {
  const timeLeft = ORG.capacity - committed(plan);
  return <fieldset className={card}>
    <legend className="px-2 text-lg font-bold">Strategy {which.toUpperCase()}</legend>
    <p className="mb-4 text-sm text-ink-700"><strong>{timeLeft} of {ORG.capacity} days</strong> uncommitted each month. Review and delivery draw from these days.</p>
    <label className="mb-4 block text-sm font-semibold">
      Load starting strategy
      <select defaultValue="" onChange={e=>{if(e.target.value) setPlan({...PRESETS[e.target.value]}); e.target.value='';}} className="mt-1 block min-h-11 w-full rounded-md border border-ink-500 px-2">
        <option value="">Choose a preset</option>
        <option value="baseline">No investment</option>
        <option value="nearTerm">Protect this month</option>
        <option value="build">Improve long-term capacity</option>
      </select>
    </label>
    {INITIATIVES.map(({id,name,detail})=>{
      const amount=plan[id];
      return <div key={id} className="grid grid-cols-[1fr_auto] items-center gap-3 border-t border-paper-line py-3">
        <div><p className="font-semibold">{name}</p><p className="text-xs leading-relaxed text-ink-700">{detail}</p></div>
        <div className="flex items-center gap-2">
          <button type="button" className={button} aria-label={`Remove a day from ${name}, strategy ${which}`} disabled={amount===0} onClick={()=>setPlan({...plan,[id]:amount-1})}>−</button>
          <output className="min-w-5 text-center text-sm tabular-nums" aria-label={`${name} days, strategy ${which}`}>{amount}</output>
          <button type="button" className={button} aria-label={`Add a day to ${name}, strategy ${which}`} disabled={timeLeft===0} onClick={()=>setPlan({...plan,[id]:amount+1})}>+</button>
        </div>
      </div>;
    })}
  </fieldset>;
}
function Trend({ strategies }) {
  return <div className={card}>
    <h3 className="font-serif text-xl font-semibold">Unfinished work at the end of each month</h3>
    <p className="mt-1 text-sm text-ink-700">Both strategies start with {ORG.startingBacklog} open work items.</p>
    <div className="mt-4 grid gap-4 sm:grid-cols-4">
      {strategies.a.months.map((a,i)=>{
        const b=strategies.b.months[i];
        const max=Math.max(1,...Object.values(strategies).flatMap(s=>s.months.map(m=>m.backlog)));
        return <div key={a.month} className="border-t border-paper-line pt-3">
          <p className="mb-2 text-sm font-semibold">Month {a.month}</p>
          {[a,b].map((m,j)=><div key={j} className="mb-2 flex items-center gap-2 text-sm tabular-nums">
            <span className="font-bold">{j?'B':'A'}</span>
            <span className="block min-h-3 flex-1 rounded-sm bg-paper-dim" aria-hidden="true"><span className={`block h-3 rounded-sm ${j?'bg-violet-600':'bg-gold-700'}`} style={{width:`${m.backlog/max*100}%`}}/></span>
            <span>{m.backlog}</span>
          </div>)}
        </div>;
      })}
    </div>
  </div>;
}
export default function Simulator() {
  const [a,setA]=useState(PRESETS.nearTerm);
  const [b,setB]=useState(PRESETS.build);
  const [profile,setProfile]=useState('steady');
  const [month,setMonth]=useState(1);
  const [note,setNote]=useState('');
  const report=compare(a,b,profile);
  const sa=report.strategies.a, sb=report.strategies.b;
  const reset=()=>{setA(PRESETS.nearTerm);setB(PRESETS.build);setProfile('steady');setMonth(1);setNote('Default strategies restored.');};
  const download=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));
    const element=document.createElement('a');
    element.href=url;element.download='qe-strategy-comparison.json';element.click();
    setTimeout(()=>URL.revokeObjectURL(url),0);
    setNote('Comparison exported as JSON.');
  };
  const rows=[
    ['Starting backlog','startBacklog'],['Incoming work','demand'],['Days invested','investment'],
    ['Days saved through enablement','enablementDays'],['Days saved through maintenance','maintenanceDays'],
    ['Days reclaimed through delivery improvements','deliveryDays'],['Review days needed','reviewNeeded'],['Days spent on review','review'],['Review days short','reviewShortfall'],
    ['Rework items prevented','prevention'],['Rework items added','rework'],
    ['Delivery slots available','available'],['Work items completed','completed'],['End backlog','backlog'],
  ];
  return <div className="mt-4 grid gap-5">
    <p className="max-w-2xl text-ink-700">The team has {ORG.capacity} staff-days per month. Choose how many days to invest. Uncommitted days go to manual review first, then delivery. If review doesn’t fit, the model shows the shortfall. Allocations repeat every month, so you can see the effect of sticking with each strategy.</p>
    <div className="grid gap-4 md:grid-cols-2">
      <Allocations which="a" plan={a} setPlan={setA}/>
      <Allocations which="b" plan={b} setPlan={setB}/>
    </div>
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm font-semibold">Demand assumption
        <select className="mt-1 block min-h-11 max-w-full rounded-md border border-ink-500 bg-white px-2" value={profile} onChange={e=>setProfile(e.target.value)}>
          {Object.entries(PROFILES).map(([key,name])=><option value={key} key={key}>{name}</option>)}
        </select>
      </label>
      <button type="button" className={button} onClick={reset}>Reset comparison</button>
      <button type="button" className={button} onClick={download}>Export JSON</button>
      <span role="status" className="text-sm">{note}</span>
    </div>
    <Trend strategies={report.strategies}/>
    <p className="max-w-2xl text-sm leading-relaxed text-ink-700"><strong>Try this:</strong> Switch to the demand spike. Can either strategy stay within capacity and keep the backlog from growing? Look for review days that don’t fit before comparing how much work got done.</p>
    <div className={card}>
      <h3 className="font-serif text-xl font-semibold">Four-month result <span className="text-sm font-sans font-normal text-ink-700">(simulated)</span></h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Work items completed','totalCompleted'],['Rework items added','totalRework'],['Work items still open','endBacklog'],['Review days short','totalReviewShortfall']].map(([label,id])=><div key={id} className="rounded-md bg-paper-dim p-3">
          <p className="text-sm">{label}</p><p className="mt-1 text-lg font-bold tabular-nums">A: {sa[id]} · B: {sb[id]}</p>
        </div>)}
      </div>
    </div>
    <div className={card}>
      <h3 className="font-serif text-xl font-semibold">Where the numbers come from</h3>
      <label className="mt-3 block text-sm font-semibold">Inspect a month
        <select className="ml-2 min-h-11 rounded-md border border-ink-500 px-2" value={month} onChange={e=>setMonth(Number(e.target.value))}>
          {sa.months.map(m=><option value={m.month} key={m.month}>Month {m.month}</option>)}
        </select>
      </label>
      <table className="mt-3 w-full text-sm">
        <caption className="sr-only">Accounting for each strategy, month {month}</caption>
        <thead><tr><th scope="col" className="px-3 py-2 text-left">Modeled input or result</th><th scope="col" className="px-3 py-2 text-right">A</th><th scope="col" className="px-3 py-2 text-right">B</th></tr></thead>
        <tbody>{rows.map(([name,id])=><tr key={id}><th scope="row" className={`${td} text-left font-medium`}>{name}</th><td className={td}>{sa.months[month-1][id]}</td><td className={td}>{sb.months[month-1][id]}</td></tr>)}</tbody>
      </table>
      <details className="mt-4 border-t border-paper-line pt-3">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">Show formulas and assumptions</summary>
        <ul className="ml-5 list-disc space-y-2 text-sm leading-relaxed text-ink-700">
          <li>Enablement starts in month 3. Days saved = half a day per day funded in each month at least two months earlier, rounded down, capped at 6.</li>
          <li>Maintenance and delivery benefits start in month 2. Each returns half a day per day funded in an earlier month, rounded down. Caps: maintenance 6 days, delivery 5 days.</li>
          <li>Manual review starts at 10 days per month. Subtract enablement and maintenance savings; keep the review requirement at 2 days or more. If available capacity is lower, report the difference as a review shortfall.</li>
          <li>Risk validation prevents one rework item per day funded this month, capped at 5. Rework added = 6 minus the items prevented.</li>
          <li>Delivery slots = 24 days minus investment and review, plus days reclaimed by delivery improvements, with a minimum of zero. One slot completes one item. Work completed can’t exceed the items waiting.</li>
          <li>End backlog = start backlog + incoming work + rework added − completed. Unfinished work carries forward. The exercise doesn’t distinguish feature, defect and maintenance item sizes.</li>
        </ul>
      </details>
    </div>
  </div>;
}
