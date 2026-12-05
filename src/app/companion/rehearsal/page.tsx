import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { packet } from "../../../../workshops/team-rehearsal/scenario.mjs";
import { Rehearsal } from "./rehearsal";

const path = "/companion/rehearsal";
export const metadata = buildMetadata({
  title: "Team Release Rehearsal | Hyper-Agile Testing",
  description: "Run a 15-minute team rehearsal. Choose the checks, inspect incomplete CI evidence, make a canary call, and record your follow-up.",
  path,
});
const link = "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4";

export default function RehearsalPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Book Companion",path:"/companion"},{name:"Team Release Rehearsal",path}])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="rehearsal-title">
      <Container className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.45fr_1fr] lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing · Team Release Rehearsal</p>
          <h1 id="rehearsal-title" className="mt-4 text-pretty font-serif text-4xl font-semibold leading-tight sm:text-5xl">{packet.title}</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-mist-300">Two shoppers want the same item. A network interruption turns a routine reservation into a decision your team has to defend. Practice the whole release, not just the last green check.</p>
          <p className="mt-4 text-sm text-mist-300">15 minutes · Solo or three roles · Fictional data · No account</p>
        </div>
        <aside className="rounded-lg border border-charcoal-line bg-charcoal-900 p-5 sm:p-6" aria-label="Workshop roles">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Give each role a question</p>
          <dl className="mt-3 space-y-3 text-sm">{packet.cast.map(x=><div key={x.name}><dt className="font-semibold text-paper">{x.name}</dt><dd className="text-mist-300">{x.task}</dd></div>)}</dl>
        </aside>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="try-rehearsal">
      <h2 id="try-rehearsal" className="sr-only">Run the exercise</h2>
      <Rehearsal />
      <noscript><p className="mt-4">Enable JavaScript to play, or use the downloadable facilitator packet and worksheet.</p></noscript>
    </Section>
    <Section tone="dim" ariaLabelledby="facilitate">
      <h2 id="facilitate" className="font-serif text-3xl font-semibold">Facilitate it with your team</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Use the packet for a workshop or an interview. It includes timing, the scenario and variations, policy tests, and an editable decision worksheet. The browser does not send your notes anywhere.</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <a className={link} href="/companion-assets/team-rehearsal.zip" download>Download facilitator packet</a>
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/tree/main/workshops/team-rehearsal">Source on GitHub</a>
        <a className={link} href="/companion/ci-evidence-gate">Try the runnable CI gate</a>
        <a className={link} href="/companion/showcase">Back to the Project Showcase</a>
      </div>
    </Section>
  </>;
}
