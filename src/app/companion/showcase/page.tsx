import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { replay } from "../../../../tools-src/rollout/engine.mjs";
import recording from "../../../../tools-src/rollout/fixtures/hidden-cohort.json";
import { exerciseData } from "../../../../workshops/checkout-v27/case.mjs";
import { EvidenceReveal } from "./evidence-reveal";

const path = "/companion/showcase";
export const metadata = buildMetadata({
  title: "Hyper-Agile Quality Engineering Project Showcase",
  description: "Explore Eugene Tkachenko’s hands-on quality engineering portfolio: AI evals, release decisions, and an evidence-bound browser investigation prototype.",
  path,
});

const source = "https://github.com/evgenytkachenko/hyperagiletesting/tree/main";
const link = "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4";
const projects = [
  {
    id: "ai-evals", number: "01", title: "Evaluate an AI feature",
    question: "Can the calendar find a valid time when the model misreads the request?",
    made: "Trust Calendar separates what the model interpreted from what the scheduler actually proposed. The lab lets you test each layer and see which errors an outcome-only check would miss.",
    show: "Run the checks in Lesson 1. Point to the valid time slot, then open what the model understood and find the extra constraint.",
    limit: "The browser lab is a replay and simulation, not a live model call. Lesson 2 uses saved model outputs and identifies them as such.",
    demo: "/labs/trust-calendar#L01", code: source + "/src/labs",
  },
  {
    id: "release", number: "02", title: "Decide whether to widen a release",
    question: "Would you widen checkout if the overall error rate looked healthy but Android was struggling?",
    made: "Rollout Lab applies a policy to each traffic group and checks that the evidence belongs to the candidate build and rollout stage.",
    show: "Try the two-way comparison below, then open the checkout case to trace the decision back to a skipped Android check in CI.",
    limit: "The data is synthetic. A recommendation can stop the exercise; it cannot change a real deployment or tell you what caused the error.",
    demo: "#decision", code: source + "/tools-src/rollout",
  },
  {
    id: "investigation", number: "03", title: "Investigate a browser bug",
    question: "Can an agent substantiate a bug report without guessing what caused it?",
    made: "The Browser Bug Validator prototype investigates constrained browser tasks and records observations behind its verdict. The case study shows the architecture, a recorded example, and the limits measured in evaluation.",
    show: "Open the recorded example and follow the observations behind the verdict. Explain what would make a case inconclusive and what the agent is not authorized to do.",
    limit: "This is controlled research on fictional applications, not a dependable unattended bug verifier. The measured limitations are part of the case study.",
    demo: "/in-practice#browser-bug-validator", code: "https://github.com/evgenytkachenko/browser-bug-validator",
  },
] as const;

export default function ShowcasePage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name: "Home", path: "/"}, {name: "Book Companion", path: "/companion"}, {name: "Project Showcase", path}])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="showcase-title">
      <Container className="grid gap-8 py-12 sm:py-16 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Eugene Tkachenko · Project Showcase</p>
          <h1 id="showcase-title" className="mt-4 text-pretty font-serif text-4xl font-semibold leading-tight sm:text-5xl">How I build confidence in software that changes.</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-mist-300">Three working examples from Hyper-Agile Quality Engineering. Try them, look at the evidence, and see where I would still ask for a human decision.</p>
        </div>
        <aside className="rounded-lg border border-charcoal-line bg-charcoal-900 p-5 sm:p-6" aria-label="Jump to a project">
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Pick a problem</p>
          <ul className="mt-2">
            {projects.map(p => <li key={p.id}><a href={"#" + p.id} className="inline-flex min-h-11 items-center gap-3 text-paper underline decoration-gold-500 underline-offset-4"><span aria-hidden="true" className="font-mono text-gold-400">{p.number}</span>{p.title}</a></li>)}
          </ul>
          <p className="mt-3 text-sm text-mist-300">No login or API key. Use the examples as-is or take the workshop back to your team.</p>
        </aside>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="projects">
      <h2 id="projects" className="font-serif text-3xl font-semibold">Choose a project to explore</h2>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {projects.map(p => (
          <article key={p.id} id={p.id} className="flex scroll-mt-24 flex-col rounded-lg border border-paper-line bg-white p-5 sm:p-6">
            <p aria-hidden="true" className="font-mono text-sm font-semibold text-ink-700">{p.number}</p>
            <h3 className="mt-3 font-serif text-2xl font-semibold">{p.title}</h3>
            <p className="mt-3 font-semibold">{p.question}</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-700">{p.made}</p>
            <p className="mt-4 text-sm leading-relaxed text-ink-700"><strong>What to show:</strong> {p.show}</p>
            <p className="mb-4 mt-3 text-sm leading-relaxed text-ink-700"><strong>What this does not prove:</strong> {p.limit}</p>
            <div className="mt-auto flex flex-wrap gap-x-5">
              <a href={p.demo} className={link} aria-label={"Try the demo: " + p.title}>Try the demo →</a>
              {p.id === "ai-evals" && <a href="/companion/eval-slices" className={link}>Compare two 90% scores →</a>}
              <a href={p.code} className={link} aria-label={"View GitHub source: " + p.title}>GitHub source</a>
            </div>
          </article>
        ))}
      </div>
    </Section>
    <Section tone="dim" ariaLabelledby="decision">
      <h2 id="decision" className="scroll-mt-24 font-serif text-3xl font-semibold">Same numbers. Same decision?</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">You’re at the 25% checkpoint for a fictional checkout release. The overall error rate looks fine. Look at Android, choose a recommendation, then change which build supplied the Android reading. Nothing else changes.</p>
      <EvidenceReveal data={exerciseData(recording, replay)} />
      <noscript><p className="mt-4">Enable JavaScript for the interactive comparison, or download the workshop and run the same case offline.</p></noscript>
      <div className="mt-7 rounded-lg border border-paper-line bg-white p-5 sm:p-6">
        <h3 className="font-serif text-2xl font-semibold">Take the workshop with you</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-700">The ZIP includes the offline replay and its tests, fictional Playwright and k6 reports, facilitator notes, and three reusable templates. Runs on Node.js 20+ without installing dependencies. No production access.</p>
        <div className="mt-3 flex flex-wrap gap-x-6">
          <a href="/companion-assets/checkout-v27-workshop.zip" className={link} download>Download workshop ZIP</a>
          <a href={source + "/workshops/checkout-v27"} className={link}>Workshop on GitHub</a>
          <a href="/companion/break-green-build" className={link}>Play Break the Green Build</a>
          <a href="/companion/ci-evidence-gate" className={link}>Run a CI evidence gate</a>
          <a href="/companion/rehearsal" className={link}>Try the team release rehearsal</a>
          <a href="/companion/checkout#run-checkout" className={link}>Rerun the checkout retry test</a>
        </div>
      </div>
    </Section>
  </>;
}
