import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import Simulator from "./simulator.jsx";

const path = "/tools/qe-simulator";
export const metadata = buildMetadata({
  title: "Quality Engineering Transformation Simulator",
  description: "Compare two quality engineering investment strategies over four simulated months using visible assumptions and a fixed team budget.",
  path,
});

export default function QeSimulatorPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:"QE Transformation Simulator",path}])} />
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="qe-title">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Engineering Lab · Leadership practice</p>
        <h1 id="qe-title" className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">What would you fund first?</h1>
        <p className="mt-5 max-w-2xl text-lg leading-relaxed text-mist-300">Alder Quay needs to clear its backlog, but investing in better checks takes time away from delivery today. Give two strategies the same budget and compare what happens over four months.</p>
        <p className="mt-4 text-sm text-mist-300">Fictional team and assumptions. This simulation illustrates trade-offs, not industry benchmarks or a forecast for your team.</p>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="qe-compare">
      <h2 id="qe-compare" className="font-serif text-3xl font-semibold">Compare two strategies</h2>
      <Simulator/>
      <noscript><p>Enable JavaScript to edit the allocations and run the simulation on this device.</p></noscript>
    </Section>
  </>;
}
