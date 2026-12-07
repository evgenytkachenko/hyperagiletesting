"use client";

import {useState} from "react";
import goals from "./path-finder.json";
import s from "./path-finder.module.css";

const kinds = [
 ["practice", "Practice with an example"],
 ["apply", "Bring it to my team"],
] as const;
type Kind = (typeof kinds)[number][0];

export function PathFinder(){
 const [goalId,setGoalId] = useState(goals[0].id);
 const [kind,setKind] = useState<Kind>("practice");
 const goal=goals.find(item=>item.id===goalId)??goals[0];
 const plan=goal.plans[kind];
 function download() {
  const url = URL.createObjectURL(new Blob([
   `# Hyper-Agile Testing · ${goal.label}\n\n`+
   `Start: [${plan.start.name}](https://hyperagiletesting.com${plan.start.href})\n\n`+
   `${plan.why}\n\n`+
   `Keep: ${plan.evidence}\n\n`+
   `Next: [${plan.next.name}](https://hyperagiletesting.com${plan.next.href})\n\n`+
   `## Record your result\n- What did you expect?\n- What evidence did you find?\n- What will you do next?\n`
  ],{type:"text/markdown;charset=utf-8"}));
  const anchor=document.createElement("a");
  anchor.href=url;anchor.download=`hyper-agile-${goal.id}-${kind}.md`;anchor.click();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <section className={s.shell} id="start-finder" aria-labelledby="finder-title">
  <header><p className={s.kicker}>Start here</p><h2 id="finder-title">Find your next quality exercise</h2><p>Pick the job you’re trying to do. Get one exercise to start with and something useful to take away.</p></header>
  <div className={s.layout}>
   <div className={s.controls}>
    <fieldset><legend>What are you working on?</legend><div className={s.choices}>
     {goals.map(g=><label key={g.id}><input type="radio" name="portal-goal" checked={goal.id===g.id} onChange={()=>setGoalId(g.id)}/><span>{g.label}</span></label>)}
    </div></fieldset>
    <fieldset><legend>How do you want to use it?</legend><div className={s.choices}>
     {kinds.map(([id,label])=><label key={id}><input type="radio" name="portal-use" checked={kind===id} onChange={()=>setKind(id)}/><span>{label}</span></label>)}
    </div></fieldset>
   </div>
   <article className={s.result} aria-labelledby="exercise-title">
    <p role="status" className="sr-only">Suggested exercise: {plan.start.name}</p>
    <p className={s.kicker}>Your starting point</p><h3 id="exercise-title">{plan.start.name}</h3><p>{plan.why}</p>
    <p className={s.keep}><strong>What to keep:</strong> {plan.evidence}</p>
    <a className={s.primary} href={plan.start.href}>Open the exercise <span className="sr-only">: {plan.start.name}</span> →</a>
    <p className={s.next}><strong>Next:</strong> <a href={plan.next.href}>{plan.next.name}</a></p>
    <button type="button" className={s.save} onClick={download}>Download the plan</button>
   </article>
  </div>
 </section>;
}
