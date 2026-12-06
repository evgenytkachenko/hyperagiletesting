import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import { tools, type ToolId } from "./preview";
import s from "./preview.module.css";
export const metadata=buildMetadata({
 title:"Trust Engineering Tools",
 description:"Build AI eval packs, calibrate judges, compare regressions, and review Playwright and k6 release evidence in your browser.",
 path:"/tools",
});
const platform = [
 [
  "Release decision",
  "Review a release candidate",
  "/tools/release-workspace",
  "Change the policy, inspect the cases behind the result, and record a release recommendation."
 ],
 [
  "Course practice",
  "Run Trust Calendar",
  "/labs/trust-calendar#L01",
  "See how a scheduling app can offer valid times even when the supplied AI interpretation is wrong."
 ],
 [
  "Leadership simulation",
  "Compare two quality strategies",
  "/tools/qe-simulator",
  "Allocate limited capacity and see which strategy holds up as demand changes."
 ],
 [
  "Framework assessment",
  "Assess your quality practices",
  "/tools/maturity-assessment",
  "Check where you have evidence today and build a 30/60/90-day improvement plan."
 ]
] as const;
const workflow:ToolId[]=["pack","judge","regression","brief"];
const reference:ToolId[]=["rollout","scenario","workbench","toolkit"];
export default function ToolsPage(){
 return <section className={s.page}>
  <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"}])}/>
  <header className={s.hero}>
   <span className={s.mark}>Hyper-Agile Quality Engineering · Public beta</span>
   <h1>Trust Engineering Tools</h1>
   <p className={s.description}>Build better evals and see what changed before you ship. Bring your own sanitized results or start with the synthetic examples.</p>
   <a className={s.cta} href="/tools/release-workspace">Review a sample release</a>
   <p className={s.privacy}>Files stay in your browser. No model calls, accounts, or API keys.</p>
   <p><a href="/companion" className="underline underline-offset-4">Start with a change in the Book Companion →</a> <span aria-hidden="true"> · </span><a href="/companion/field-guide" className="underline underline-offset-4">Look up a term →</a></p>
  </header>
  <section className={s.group} aria-labelledby="engineering-lab">
   <h2 id="engineering-lab">Engineering Lab</h2>
   <div className={s.cards + " " + s.workflowCards}>
    {platform.map(([stage, title, path, description])=><article className={s.card} key={path}>
     <p className={s.stage}>{stage}</p><h3><a href={path}>{title}</a></h3><p>{description}</p>
    </article>)}
   </div>
   <p className={s.privacy}>Using the course? <a className="underline underline-offset-4" href="/tools/threshold-lab">Try the Lesson 5 review-queue exercise.</a> <a className="underline underline-offset-4" href="/companion/eval-slices#course-slices">Try the Lesson 6 traffic-mix exercise.</a> Developers can <a className="underline underline-offset-4" href="https://github.com/evgenytkachenko/hyperagiletesting">find the reference implementation in the site repository.</a></p>
  </section>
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
