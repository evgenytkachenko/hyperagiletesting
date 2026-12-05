import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { ChallengePanel } from "./challenge-panel";

const path="/companion/break-green-build";
export const metadata=buildMetadata({
  title:"Break the Green Build | Hyper-Agile Testing",
  description:"Pick checks, run them against three deliberately faulty pickup builds, and see which mistakes a green suite would miss.",
  path,
});
const link="inline-flex min-h-11 items-center font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4";

export default function BreakGreenBuild() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Book Companion",path:"/companion"},{name:"Break the Green Build",path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="break-title">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing · Challenge 01 · Pickup Reservations</p>
        <h1 id="break-title" className="mt-4 text-pretty font-serif text-4xl font-semibold sm:text-5xl">Break the Green Build</h1>
        <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-mist-300">The smoke test is green. Two shoppers want the last item, and one might retry after losing their connection. Would your checks catch an extra reservation before a customer turned up for pickup?</p>
        <p className="mt-4 text-sm text-mist-300">10 minutes · Runs in your browser · Fictional service and CI reports</p>
      </Container>
    </section>
    <Section tone="paper" ariaLabelledby="build-checks">
      <h2 id="build-checks" className="font-serif text-3xl font-semibold">A green test is a starting point</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Your checks run against a healthy build and three deliberately faulty versions of the same exercise. A fault is caught only if one of your selected checks fails on that version.</p>
      <ChallengePanel/>
      <noscript><p className="mt-4">Enable JavaScript to run the challenge, or download the workshop to run the same checks in Node.</p></noscript>
    </Section>
    <Section tone="dim" ariaLabelledby="challenge-kit">
      <h2 id="challenge-kit" className="font-serif text-3xl font-semibold">Run it as a team workshop</h2>
      <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Download the simulator, tests, CLI, and facilitator guide. No API key or dependencies. These are three known teaching faults, not a benchmark of production reliability.</p>
      <div className="mt-3 flex flex-wrap gap-x-6">
        <a className={link} href="/companion-assets/break-green-build.zip" download>Download workshop ZIP</a>
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/tree/main/workshops/break-green-build">Source on GitHub</a>
        <a className={link} href="/companion/rehearsal">Continue to the team release rehearsal</a>
      </div>
    </Section>
  </>;
}
