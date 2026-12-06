import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import cases from "../../../../workshops/eval-slices/cases.json";
import { score } from "../../../../workshops/eval-slices/score.mjs";
import { SliceDemo } from "./slice-demo";
import { CourseSlices } from "./course-slices";

const path = "/companion/eval-slices";
export const metadata = buildMetadata({
  title: "Same Accuracy, Different Failures | AI Evaluation Lab",
  description: "Compare two calendar assistants on the same synthetic cases, inspect the costly misses, and learn why aggregate accuracy and a release decision answer different questions.",
  path,
});
const link = "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4";

export default function EvalSlicesPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Book Companion",path:"/companion"},{name:"Same Accuracy, Different Failures",path}])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="eval-title">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">AI Trust Engineering · Evaluation Lab</p>
        <h1 id="eval-title" className="mt-4 text-pretty font-serif text-4xl font-semibold sm:text-5xl">Same accuracy. Different failures.</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mist-300">Two versions of a calendar assistant score 90%. One goes ahead and proposes a time every time the zone is ambiguous. Look at where they fail before you decide what to do.</p>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist-300">Two short exercises with authored examples, not real model runs. The calendar workshop never schedules anything.</p>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="course-slices">
      <h2 id="course-slices" className="font-serif text-3xl font-semibold">Find the failures an average hides</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Course Lesson 6. An assistant routes 100 example emails. A decision passes when it matches the reference. See what happens to the overall rate if the inbox changes, even when the assistant doesn’t.</p>
      <CourseSlices />
    </Section>
    <Section tone="paper" ariaLabelledby="compare-variants">
      <h2 id="compare-variants" className="font-serif text-3xl font-semibold">Compare the two versions</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">The assistant can propose a time when the zone is explicit. If multiple time zones could fit, it must ask which one the user means. There’s no default zone. The eval grades that decision, not whether the proposed slot is free.</p>
      <SliceDemo report={score(cases)} examples={cases.filter(c => c.candidate !== c.expected)} />
      <noscript><p className="mt-4">Enable JavaScript to reveal the breakdown, or download the workshop and score it offline.</p></noscript>
    </Section>
    <Section tone="dim" ariaLabelledby="take-the-case">
      <h2 id="take-the-case" className="font-serif text-3xl font-semibold">Run it yourself</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Download the labeled dataset, scoring code, tests, and a short presenter guide. The workshop runs in Node.js without an AI account or API key. The dataset uses repeated templates for teaching; its scores are not estimates of production reliability.</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <a className={link} href="/companion-assets/eval-slices-workshop.zip" download>Download workshop ZIP</a>
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/tree/main/workshops/eval-slices">View source on GitHub</a>
        <a className={link} href="/companion/showcase">Back to the Project Showcase</a>
      </div>
    </Section>
  </>;
}
