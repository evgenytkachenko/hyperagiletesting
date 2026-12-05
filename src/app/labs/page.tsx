import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import type {Metadata} from "next";
import course from "@/labs/course.json";
import s from "@/labs/labs.module.css";

export const metadata:Metadata={
  title:"Hyper-Agile Labs",
  description:"An interactive AI trust engineering workbench. Inspect calendar decisions, run evals, and build evidence without a model account.",
  alternates:{canonical:"/labs"},
};
const included = course.filter(lesson => lesson.release === "included");
const startingPath = included.slice(0, 3);
const labCard = (lesson: (typeof included)[number]) => <article className={s.card} key={lesson.id}>
  <div><span className={s.kicker}>{lesson.id}</span><h3>{lesson.title}</h3><p>{lesson.exercise}</p></div>
  <a href={"/labs/trust-calendar#" + lesson.id}>Open {lesson.id}</a>
</article>;

export default function Labs(){
  return <section className={s.landing}>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Labs",path:"/labs"}])}/>
    <div className={s.hero}><div><span className={s.kicker}>Practice AI trust engineering</span><h1>Hyper-Agile Labs</h1>
    <p>The calendar found a valid time. Did the AI actually understand the request? Start with that question, then build checks that catch the difference.</p>
    <a className={s.primary} href="/labs/trust-calendar#L01">Start with Trust Calendar</a>
    <p className={s.meta}>Runs in your browser. No account, model download, or API key.</p></div>
    <aside className={s.heroTrace}><span className={s.kicker}>What you will investigate</span><h2>A usable slot. An interpretation error.</h2>
    <div><span>Requested</span><strong>Finish by 15:00</strong></div><div><span>Model artifact</span><strong>Start at 15:00</strong></div>
    <div><span>Calendar rule</span><strong>Correct the deadline</strong></div><p>Check the original interpretation and the computed outcome separately.</p></aside></div>
    <h2>Start here</h2>
    <p>Try these three short labs in order. You’ll inspect the evidence, compare repeated runs, and write a check of your own.</p>
    <div className={s.libraryGrid}>{startingPath.map(labCard)}</div>
    <h2>Bring your own evals</h2>
    <div className={s.libraryGrid}><article className={s.card}>
      <div><span className={s.kicker}>Public beta</span><h3>Trust Engineering Tools</h3><p>Build a labeled eval pack, calibrate a judge, or compare two runs case by case. Start with a synthetic example, then use your own sanitized results.</p></div>
      <a href="/tools">Open Trust Engineering Tools</a>
    </article></div>
    <h2>Keep practicing</h2>
    <div className={s.libraryGrid}>{included.slice(3).map(labCard)}</div>
    <p><a href="/courses">See the AI Trust Engineering course</a></p>
    <h2>From findings to a decision</h2>
    <div className={s.libraryGrid}>{[
      ["Risk-Based Validation Depth","Decide which incorrect interpretations, outcomes, or side effects need a stronger check."],
      ["Continuous Quality Signals","Keep evidence linked to requirements, results, and candidate regression cases."],
      ["Enabled Ownership","Record who owns the next decision and which evidence still needs review."],
      ["Informed Confidence","Use the check results and their limits to explain what you can rely on."],
    ].map(([name,description])=><article key={name} className={s.card}><h3>{name}</h3><p>{description}</p></article>)}</div>
    <p><a href="/framework">See the Hyper-Agile framework</a> · <a href="/quality-loop">Explore the Quality Loop</a></p>
  </section>;
}
