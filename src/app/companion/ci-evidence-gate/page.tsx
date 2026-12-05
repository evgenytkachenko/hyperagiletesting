import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { GateDemo } from "./gate-demo";

const path = "/companion/ci-evidence-gate";
export const metadata = buildMetadata({
  title: "CI Evidence Gate | Hyper-Agile Testing",
  description: "Run a sample release gate in your browser, see why green CI can still mean hold, and download the same logic for Node and GitHub Actions.",
  path,
});
const link = "inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4";
export default function CIEvidenceGate() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Book Companion",path:"/companion"},{name:"CI Evidence Gate",path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="ci-title">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing · CI Evidence Gate</p>
        <h1 id="ci-title" className="mt-4 text-pretty font-serif text-4xl font-semibold leading-tight sm:text-5xl">Both checks are green. For which build?</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mist-300">Before rolling out a pickup reservation change, you need to know that retries can’t claim a second item. The dashboard shows a passing retry check. Decide whether it belongs to the release in front of you.</p>
        <p className="mt-4 text-sm text-mist-300">Fictional evidence · No upload or account · Does not deploy anything</p>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="evidence-title">
      <h2 id="evidence-title" className="font-serif text-3xl font-semibold">Inspect the evidence</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Try the prior-build result first, then switch to the current build. A missing check and a confirmed failure both stop progression, but call for different actions.</p>
      <GateDemo/>
      <noscript><p className="mt-4">Enable JavaScript to run the sample, or use the offline kit below.</p></noscript>
    </Section>
    <Section tone="dim" ariaLabelledby="ci-download">
      <h2 id="ci-download" className="font-serif text-3xl font-semibold">Use the same gate from the terminal</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">The kit includes the Node CLI, sample cases, policy tests, and a GitHub Actions example that saves receipts without deploying. The gate compares metadata. Your pipeline still has to verify where that metadata came from.</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <a className={link} href="/companion-assets/ci-evidence-gate.zip" download>Download CI starter kit</a>
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/tree/main/workshops/ci-evidence-gate">Source on GitHub</a>
        <a className={link} href="/companion/rehearsal">Run the full team rehearsal</a>
      </div>
    </Section>
  </>;
}
