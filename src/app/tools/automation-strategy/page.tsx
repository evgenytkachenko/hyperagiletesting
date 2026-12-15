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
  </>;
}
