import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import type {Metadata} from "next";
import course from "@/labs/course.json";
import s from "@/labs/labs.module.css";

export const metadata:Metadata={
  title:"AI Trust Engineering Course",
  description:"Start with three short interactive AI eval exercises, then practice statistics and reliability in fourteen free Trust Calendar browser labs.",
  alternates:{canonical:"/courses"},
};
const released = course.filter(lesson => lesson.release === "included");
const sections = [
  ["Start here", released.slice(0, 3)],
  ["Error analysis and eval design", released.slice(3, 8)],
  ["Statistics and reliability", released.slice(8)],
] as const;

export default function Courses(){return <section className={s.landing}>
  <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Courses",path:"/courses"}])}/>
  <span className={s.kicker}>Free browser labs · {released.length} available</span>
  <h1 className="mb-4 text-4xl font-semibold sm:text-6xl">Become an AI Trust Engineer</h1>
  <p>Learn to check what an AI understood, what the app actually did, and what the evidence supports. Start with three short exercises and keep going at your own pace. No account or model download required for the browser labs.</p>
  <a className={s.primary} href="/labs/trust-calendar#L01">Start the first lab</a>
  <p><a href="/companion/field-guide">Look up eval and reliability terms in the Field Guide →</a></p>
  <div className={s.libraryGrid}>{sections.map(([label,lessons])=><section key={label} className={s.card}><h2>{label}</h2><ol>
    {lessons.map(lesson=><li key={lesson.id}><a href={"/labs/trust-calendar#"+lesson.id}>{lesson.title}</a></li>)}
  </ol></section>)}</div>
  <h2>What’s next</h2>
  <p>Future material will cover AI judges, agent workflows, guardrails, and monitoring. The browser labs above are ready to use now.</p>
  <p><a href="/labs">Explore the Labs</a></p>
</section>;}
