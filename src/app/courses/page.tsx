import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import type {Metadata} from "next";
import course from "@/labs/course.json";
import s from "@/labs/labs.module.css";

export const metadata:Metadata={
  title:"AI Trust Engineering Course",
  description:"A 38-lesson roadmap from AI evals to agent reliability, with Trust Calendar browser labs for the first fourteen lessons.",
  alternates:{canonical:"/courses"},
};
const packs=[
  ['Foundations of AI Evals',1,3],['Error Analysis and Evaluation Design',4,8],
  ['Statistics and Reliability',9,14],['Judges and Calibration',15,19],['Tools and Workflows',20,24],
  ['Agent and Tool Safety',25,30],['Monitoring and Release Policy',31,34],
  ['Quality for Agentic Delivery',35,37],['Capstone',38,38],
] as const;
export default function Courses(){return <section className={s.landing}>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Courses",path:"/courses"}])}/>
  <span className={s.kicker}>Course roadmap · 38 lessons</span><h1 className="mb-4 text-4xl font-semibold sm:text-6xl">Become an AI Trust Engineer</h1>
  <p>AI evaluations, statistics, agents, guardrails, and reliability. The first fourteen browser labs use supplied examples and executable checks. Later hands-on model or tool integrations belong in the separate local course project.</p>
  <a className={s.primary} href="/labs">Explore the Labs</a>
  <div className={s.libraryGrid}>{packs.map(([label,from,to])=><section key={label} className={s.card}><h2>{label}</h2><ol start={from}>
    {course.slice(from-1,to).map(x=><li key={x.id}>{x.release!=="planned"?<a href={"/labs/trust-calendar#"+x.id}>{x.title}</a>:<>{x.title} <span className={s.meta}>· Planned</span></>}</li>)}
  </ol></section>)}</div></section>;}
