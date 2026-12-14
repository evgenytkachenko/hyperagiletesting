import Link from "next/link";
import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { cases } from "./cases";
import { Investigation } from "./Investigation";

const path = "/casebook";
export const metadata = buildMetadata({
  title: "Incident Casebook | From Outages to Regression Tests",
  path,
  description: "Study three public incident reports, predict what the evidence supports and run quality agents that check canary coverage, configuration limits and queued work.",
});

const link = "inline-flex min-h-11 items-center font-semibold underline decoration-gold-600 decoration-2 underline-offset-4 hover:text-ink-700";
const label = "text-xs font-bold uppercase tracking-[0.14em]";

export default function Casebook() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Practice",path:"/practice"},{name:"Incident Casebook",path}])}/>
    <header id="index" className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="grid items-center gap-7 py-10 sm:py-14 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
        <div>
          <p className={label+" text-gold-400"}><Link href="/practice" className="hover:underline">Practice</Link> &nbsp; / &nbsp; Production incidents</p>
          <h1 className="mt-4 font-serif text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">Incident Casebook</h1>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-relaxed text-mist-300">What would you test after an outage? Read the original account, make a call on a fictional regression test, then compare your reasoning with a quality agent.</p>
        </div>
        <nav aria-label="Choose an incident" className="divide-y divide-charcoal-line border-y border-charcoal-line">
          {cases.map(c=><a key={c.id} href={"#"+c.id} className="group flex items-center gap-4 py-3 hover:text-gold-300">
            <span className="font-mono text-sm text-gold-400">{c.number}</span>
            <span className="flex-1"><span className="block font-semibold">{c.topic}</span><span className="text-sm text-mist-400">{c.org} · {c.date.slice(-4)}</span></span>
            <span aria-hidden="true" className="text-xl text-gold-400">↓</span>
          </a>)}
        </nav>
      </Container>
    </header>
    {cases.map((c,i)=><article key={c.id} id={c.id} aria-labelledby={c.id+"-title"} className={"border-b border-paper-line "+(i%2?"bg-paper-dim":"bg-paper")}>
      <Container className="grid items-start gap-7 py-10 sm:py-14 lg:grid-cols-[0.88fr_1.12fr] lg:gap-12">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-ink-900">{c.number}</span>
            <span className="h-0.5 w-8 bg-gold-600"/>
            <p className={label+" text-ink-700"}>{c.topic}</p>
          </div>
          <h2 id={c.id+"-title"} className="mt-4 text-pretty font-serif text-4xl font-semibold leading-[1.1] tracking-tight sm:text-[2.6rem]">{c.headline}</h2>
          <p className="mt-4 text-sm font-semibold text-ink-700">{c.org} &nbsp; · &nbsp; {c.date}</p>
          {c.evidence.map(p=><p key={p} className="mt-4 max-w-prose leading-[1.7] text-ink-700">{p}</p>)}
          <div className="mt-2 flex flex-wrap gap-x-5 text-sm">
            <a className={link} href={c.report}>Read the incident report →</a>
            <a className={link} href={c.followUp}>{c.reading} →</a>
          </div>
          <div className="mt-4 border-l-[3px] border-gold-600 pl-5">
            <p className={label+" text-ink-700"}>Ask your team</p>
            <p className="mt-2 text-pretty font-serif text-2xl font-medium leading-snug">{c.question}</p>
          </div>
          <details className="mt-5 border-y border-paper-line">
            <summary className="cursor-pointer py-3 text-sm font-semibold">How to design the regression test</summary>
            <div className="space-y-3 pb-5 text-sm leading-relaxed text-ink-700">
              <p>{c.test}</p><p>{c.owner}</p><p className="font-semibold text-ink-900">{c.challenge}</p>
            </div>
          </details>
        </div>
        <Investigation item={c}/>
      </Container>
    </article>)}
    <section className="bg-charcoal-950 text-paper">
      <Container className="grid gap-6 py-12 sm:grid-cols-2 sm:gap-12">
        <div>
          <h2 className="font-serif text-3xl font-semibold">Run a ten-minute review</h2>
          <p className="mt-3 leading-relaxed text-mist-300">Give everyone two minutes to decide independently. Spend five comparing which records changed the decision. Use the last three to name one check, its owner and the evidence you will ask for at the next release.</p>
        </div>
        <div>
          <h2 className="font-serif text-3xl font-semibold">About the agents</h2>
          <p className="mt-3 leading-relaxed text-mist-300">The reports describe real events. The exercises, thresholds and sample records are independent teaching examples. Each agent follows fixed rules in your browser. No model, upload or production access is required.</p>
          <div className="mt-3 flex flex-wrap gap-x-6 text-sm font-semibold text-gold-300">
            <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="https://github.com/evgenytkachenko/hyper-agile-quality-agents">Explore the agent kit on GitHub →</a>
            <a className="inline-flex min-h-11 items-center underline underline-offset-4" href="#index">Back to cases ↑</a>
          </div>
        </div>
      </Container>
    </section>
  </>;
}
