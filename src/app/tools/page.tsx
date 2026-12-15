import {PathFinder} from "./path-finder";
import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import { tools, type ToolId } from "./preview";
import s from "./preview.module.css";
export const metadata=buildMetadata({
 title:"Trust Engineering Tools",
 description:"Design tests, plan automation, build AI evals, and make release decisions with working browser tools from Hyper-Agile Testing.",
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
const paths = [
 {
  heading: "Design tests and automation",
  detail: "Turn a requirement into a small suite that catches real failures. Then decide which checks belong in each stage of CI.",
  links: [
   ["Reproduce a checkout retry failure","/companion/checkout#run-checkout"],
   ["Simulate a POS transaction interruption","/tools/pos-recovery"],
   ["Try the Test Design Lab","/tools/test-design-lab"],
   ["Find the assumption behind a green test","/tools/green-test-trap"],
   ["Plan a test automation strategy","/tools/automation-strategy"],
   ["Estimate automation payback and effort","/tools/automation-economics"],
   ["Analyze first failures and retry recovery","/tools/retry-evidence"],
   ["Track tool releases and upgrade checks","/signals"],
  ],
 },
 {
  heading: "Evaluate an AI system",
  detail: "Compare what the model understood with what the product did. Use both to explain what the evidence supports.",
  links: [
   ["Run a guided AI eval project","/tools/eval-project"],
   ["Reproduce the Release Evidence Challenge","/research"],
   ["Run the team AI eval workshop","/tools/eval-workshop"],
   ["Detect a change in an AI judge","/tools/judge-drift"],
   ["Explore the AI Trust Engineering course","/courses"],
   ["Build and review an eval dataset","/tools/calendar-datasets"],
   ["Investigate a dashboard drop","/tools/eval-monitoring"],
   ["Turn an eval into a decision brief","/tools/eval-evidence-handoff"],
   ["Compare AI spend per verified task","/tools/eval-evidence-handoff#cost-per-task"],
  ],
 },
 {
  heading: "Lead a quality program",
  detail: "Make an explicit release decision, then decide where your team should invest next.",
  links: [
   ["Play a release decision mission","/missions"],
   ["Run the Incident Room tabletop","/tools/incident-room"],
   ["Review a sample release","/tools/release-workspace"],
   ["Compare evidence across builds","/tools/release-evidence-diff"],
   ["Try the framework self-assessment","/tools/maturity-assessment"],
  ],
 },
] as const;
const workflow:ToolId[]=["pack","judge","regression","brief"];
const reference:ToolId[]=["rollout","scenario","workbench","toolkit"];
export default function ToolsPage(){
 return <section className={s.page}>
  <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Trust Engineering Tools",path:"/tools"}])}/>
  <header className={s.hero}>
   <p><a href="/practice#use-it-with-your-team" className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">← Practice</a></p>
   <span className={s.mark}>Hyper-Agile Quality Engineering · Public beta</span>
   <h1>Trust Engineering Tools</h1>
   <p className={s.description}>Design a test suite, evaluate an AI system, or decide what’s ready to release. Start with a worked example and take the approach back to your team.</p>
   <a className={s.cta} href="#start-finder">Find your starting point</a>
   <p className={s.privacy}>Files stay in your browser. No model calls, accounts, or API keys.</p>
   <p><a href="/companion" className="underline underline-offset-4">Start with a change in the Book Companion →</a> <span aria-hidden="true"> · </span><a href="/companion/field-guide" className="underline underline-offset-4">Look up a term →</a></p>
  </header>
  <p className="my-5"><a className="font-semibold underline" href="/skills">Explore reusable AI agent skills →</a></p>
  <PathFinder/>
  <section className={s.group} aria-labelledby="paths">
   <h2 id="paths" className="scroll-mt-24">Start with what you need to do</h2>
   <div className={s.cards}>{paths.map(({heading,detail,links})=><article className={s.card} key={heading}>
    <h3>{heading}</h3><p>{detail}</p>
    <ul className="mt-3 grid gap-1.5">{links.map(([name,href])=><li key={href}><a className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={href}>{name} <span aria-hidden="true">↗</span></a></li>)}</ul>
   </article>)}</div>
  </section>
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
