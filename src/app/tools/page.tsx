import type { Metadata } from "next";
import { tools, type ToolId } from "./preview";
import s from "./preview.module.css";
export const metadata:Metadata={title:"Hyper-Agile Trust Tools preview",robots:{index:false,follow:false}};
const workflow:ToolId[]=["pack","judge","regression","brief"];
const reference:ToolId[]=["scenario","workbench","toolkit"];
export default function ToolsPage(){
 return <section className={s.page}>
  <header className={s.hero}>
   <span className={s.mark}>Hyper-Agile Quality Engineering · Preview</span>
   <h1>Trust Engineering Tools</h1>
   <p className={s.description}>Build better evals and see what changed before you ship. Bring your own sanitized results or start with the synthetic examples.</p>
   <a className={s.cta} href={tools.regression.path}>Try the 90% vs. 90% regression demo</a>
   <p className={s.privacy}>Files stay in your browser. No model calls, accounts, or API keys.</p>
  </header>
  <section className={s.group} aria-labelledby="workflow">
   <h2 id="workflow">From requirement to release review</h2>
   <div className={s.cards + " " + s.workflowCards}>
   {workflow.map((id,i)=>{
    const tool=tools[id];
    return <article className={s.card} key={id}>
     <p className={s.stage}>0{i+1} / {tool.stage}</p>
     <h3><a href={tool.path}>{tool.name}</a></h3>
     <p>{tool.description}</p>
    </article>
   })}
   </div>
  </section>
  <section className={s.group} aria-labelledby="practice">
   <h2 id="practice">Practice and reference</h2>
   <div className={s.cards}>
   {reference.map(id=>{const tool=tools[id];return <article className={s.card} key={id}><p className={s.stage}>{tool.stage}</p><h3><a href={tool.path}>{tool.name}</a></h3><p>{tool.description}</p></article>})}
   </div>
  </section>
 </section>;
}
