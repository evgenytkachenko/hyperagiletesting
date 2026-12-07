import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import sources from "@/signals/sources.json";
import snapshot from "@/signals/snapshot.json";
import {ReleaseGrid} from "./release-grid";
import s from "./signals.module.css";

const description="Official releases for browser testing, accessibility, performance, and AI evals, with a practical check before you upgrade.";
const base=buildMetadata({title:"Quality Signals",description,path:"/signals"});
export const metadata={...base,alternates:{...base.alternates,types:{"application/rss+xml":[{url:"/signals.xml",title:"Quality Signals"}]}}};
const checked = new Intl.DateTimeFormat("en-US", {dateStyle:"long",timeZone:"UTC"}).format(new Date(snapshot.checkedAt));
const technicalReading=[
 {topic:"AI evaluation",title:"Demystifying evals for AI agents",url:"https://www.anthropic.com/research/demystifying-evals-for-ai-agents",check:"Run one required case repeatedly. Report the chance of finding one usable result separately from how consistently the task succeeds.",try:"Run the team AI eval workshop",href:"/tools/eval-workshop"},
 {topic:"Release readiness",title:"Google SRE: Canarying releases",url:"https://sre.google/workbook/canarying-releases/",check:"Write your stop condition before rollout. Then show the team what signal would pause the release and who owns the decision.",try:"Rehearse a release decision",href:"/companion/rehearsal"}
] as const;

export default function SignalsPage(){
 return <div className={s.page}>
   <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Quality Signals",path:"/signals"}])}/>
   <header className={s.hero}>
    <p className={s.kicker}>Hyper-Agile Testing · Field desk</p>
    <h1>Quality Signals</h1>
    <p>Keep up with the tools you test with. Know what to verify before an upgrade lands in your pipeline.</p>
    <div className={s.heroLinks}><a href="#releases">See tool releases ↓</a><a href="/signals.xml">Subscribe via RSS ↗</a></div>
    <p className={s.stamp}>Release sources last checked <time dateTime={snapshot.checkedAt}>{checked} UTC</time>. The release list refreshes twice weekly.</p>
   </header>
   <ReleaseGrid sources={sources} entries={snapshot.entries}/>
   <section className={s.section} aria-labelledby="checks-title">
    <div className={s.sectionHead}><div><p className={s.kicker}>Make it actionable</p><h2 id="checks-title">What to verify before you upgrade</h2><p>Use the same baseline, change one dependency, and keep the evidence that tells you whether the upgrade is safe to take.</p></div></div>
    <ul className={s.checks}>{sources.map(source=><li key={source.repo} id={source.repo.toLowerCase().replace("/", "-")} className={s.checkCard}>
     <p className={s.kicker}>{source.topic}</p><h3>{source.name}</h3><p>{source.check}</p><p><a href={source.tool}>{source.toolName} →</a></p>
    </li>)}</ul>
    <aside className={s.callout}><strong>Bring one change to your next review.</strong> Name the check you ran, what changed against the baseline, and what would make you roll back. <a href="/tools/release-workspace">Practice in the Release Review Workspace →</a> <a className={s.download} href="/quality-upgrade-review.md" download>Download the upgrade review worksheet</a></aside>
   </section>
   <section className={s.section} aria-labelledby="reading-title">
    <div className={s.sectionHead}><div><p className={s.kicker}>Reference reading</p><h2 id="reading-title">Two practices to try</h2><p>Selected references and an exercise to put each one to work.</p></div></div>
    <div className={s.checks}>{technicalReading.map(item=><article key={item.url} className={s.checkCard}><p className={s.kicker}>{item.topic}</p><h3><a href={item.url}>{item.title}</a></h3><p>{item.check}</p><a href={item.href}>{item.try} →</a></article>)}</div>
   </section>
 </div>;
}
