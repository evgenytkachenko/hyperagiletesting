import { Container } from "@/components/Container";
import { Section } from "@/components/Section";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import Planner from "./planner.jsx";

const path = "/tools/automation-strategy";
export const metadata = buildMetadata({
  title: "Automation Strategy Planner",
  description: "Design a practical mix of unit, contract, integration, browser and exploratory tests, with CI placement and open evidence gaps.",
  path,
});
export default function AutomationStrategyPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:"Automation Strategy Planner",path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="automation-title">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Engineering Lab · Automation design</p>
        <h1 id="automation-title" className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">Automation Strategy Planner</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">Decide where each check belongs and which checks should block a merge. Change one assumption and see what you’d move in the pipeline, what you’d leave out, and what you still need to verify.</p>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="portfolio-options">
      <h2 id="portfolio-options" className="font-serif text-3xl font-semibold">Build a test portfolio</h2>
      <Planner/>
      <p className="mt-6">Once the test portfolio is clear, <a href="/tools/automation-economics" className="font-semibold underline">estimate the effort and economics of automation</a>.</p>
    </Section>
    <Section tone="dim" size="compact" ariaLabelledby="regression-rehearsal">
      <p className="text-xs font-bold uppercase tracking-widest text-ink-700">Team exercise · 15 minutes</p>
      <h2 id="regression-rehearsal" className="mt-3 scroll-mt-24 font-serif text-3xl font-semibold">Shorten regression without going blind</h2>
      <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">
        In a fictional checkout team, every pull request runs a 42-minute browser suite. The team wants useful feedback in 12 minutes. A recent change sent the wrong tax amount to the order service. The browser suite caught it, but only near the end.
      </p>
      <div className="mt-5 max-w-3xl rounded-lg border border-paper-line bg-white p-5 sm:p-6">
        <h3 className="font-serif text-xl font-semibold">Plan the first change</h3>
        <ol className="mt-3 list-decimal space-y-2 pl-6 leading-relaxed text-ink-700">
          <li>Choose where you’d check the tax calculation and what reaches the order service.</li>
          <li>Pick one browser journey to keep on every pull request and say what it can catch.</li>
          <li>Decide how you’ll know the shorter run still catches the failures you care about.</li>
        </ol>
        <details className="mt-5 border-t border-paper-line pt-4">
          <summary className="cursor-pointer py-2 font-semibold">Compare with a worked plan</summary>
          <p className="mt-2 leading-relaxed text-ink-700">
            Test tax rounding close to the calculation. Add an integration check that verifies the amount stored with the order. Keep one browser checkout from cart to confirmation so you still catch a broken handoff between the page and the order service. Move broader browser coverage to a scheduled run. Run both suites in parallel on a sample of changes. Compare time to the first useful failure and reproduce the tax defect to verify the shorter suite catches it before you retire the old merge check.
          </p>
        </details>
      </div>
      <p className="mt-4"><a href="/downloads/regression-planning-worksheet.md" download className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Download the regression planning worksheet (.md)</a></p>
    </Section>
  </>;
}
