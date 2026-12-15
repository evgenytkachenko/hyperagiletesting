import Link from "next/link";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import type {Metadata} from "next";
import course from "@/labs/course.json";
import s from "@/labs/labs.module.css";

export const metadata:Metadata={
  title:"Hyper-Agile Labs",
  description:"Hands-on quality engineering labs for checking releases, probing AI decisions, and improving test coverage without a model account.",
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
    <div className={s.hero}><div><p><a href="/practice#try-a-lab">← Practice</a></p><span className={s.kicker}>Practice quality engineering</span><h1>Hyper-Agile Labs</h1>
    <p>Choose a release challenge or inspect what an AI system actually understood. Run the checks, see what they miss, and improve them.</p>
    <a className={s.primary} href="/labs/vanishing-delivery">Open The Vanishing Delivery</a>
    <p><a href="/companion/break-green-build">Play Break the Green Build</a></p>
    <p><a href="/labs/trust-calendar#L01">Start with Trust Calendar instead</a></p>
    <p className={s.meta}>Runs in your browser. No account, model download, or API key.</p></div>
    <aside className={s.heroTrace}><span className={s.kicker}>What you will investigate</span><h2>A usable slot. An interpretation error.</h2>
    <div><span>Requested</span><strong>Finish by 15:00</strong></div><div><span>Model artifact</span><strong>Start at 15:00</strong></div>
    <div><span>Calendar rule</span><strong>Correct the deadline</strong></div><p>Check the original interpretation and the computed outcome separately.</p></aside></div>
    <h2>Failure Lab</h2>
    <div className={s.libraryGrid}><article className={s.card}><div><span className={s.kicker}>Operate, investigate, verify</span><h3>The Vanishing Delivery</h3><p>Operate a dispatch board and a driver’s handheld. Replay the sync, pin the evidence, and take home an executable regression test.</p></div><a href="/labs/vanishing-delivery">Open the dispatch desk</a></article></div>
    <h2 id="retail" className="scroll-mt-24">Retail QE labs</h2>
    <p>Inspect the records, predict what a check will find and decide which change to hold. Take your decision notes into a team review.</p>
    <div className={s.libraryGrid}>
      <article className={s.card}>
        <div><span className={s.kicker}>Terminal interruption</span><h3>One sale, two charges?</h3><p>Choose a crash checkpoint and compare blind replay with transaction-ID reconciliation.</p></div>
        <Link href="/tools/pos-recovery">Run the POS recovery simulation</Link>
      </article>
      <article className={s.card}>
        <div><span className={s.kicker}>Inventory replay</span><h3>Was stock counted twice?</h3>
          <p>A file and an API report eight jackets each. Compare the event IDs and check how many units the store can sell.</p></div>
        <Link href="/labs/retail/inventory">Investigate the restock</Link>
      </article>
      <article className={s.card}>
        <div><span className={s.kicker}>Subscription retry</span><h3>One renewal, two shipments?</h3>
          <p>A renewal times out. Match orders to payment and warehouse records to find what happened after the retry.</p></div>
        <Link href="/labs/retail/renewal">Trace the renewal</Link>
      </article>
    </div>
    <h2>Start the Trust Calendar labs</h2>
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
