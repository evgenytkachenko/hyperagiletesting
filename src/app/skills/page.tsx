import { buildMetadata } from "@/lib/metadata";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import Catalog from "./catalog";

export const metadata = buildMetadata({
  title: "AI Agent Skills",
  description: "Explore free quality engineering agent skills for automation, retail, healthcare and AI evaluation.",
  path: "/skills",
});

const starters = [
  {
    title: "Figure out whether a retry hid a failure",
    description: "Compare the initial failures with what happened on retry. Keep enough evidence to tell a flaky test from a product defect.",
    practice: { label: "Try the Retry Evidence Analyzer", href: "/tools/retry-evidence" },
    skill: { label: "Open Flaky Test Investigator", href: "/skills/flaky-test-investigator" },
  },
  {
    title: "Check whether an AI prompt change helped",
    description: "Compare both versions on the same labeled cases. Inspect which grades improved, got worse, or still need review.",
    practice: { label: "Try the written calibration lab", href: "/courses#course-topic-03" },
    skill: { label: "Open Prompt Regression Analyzer", href: "/skills/prompt-regression-analyzer" },
  },
  {
    title: "Check what happens when a checkout retries",
    description: "Lose a payment acknowledgement in a fictional checkout, then check whether recovery creates a second purchase.",
    practice: { label: "Try the POS Recovery Lab", href: "/tools/pos-recovery" },
    skill: { label: "Open POS Transaction Recovery Tester", href: "/skills/pos-transaction-recovery-tester" },
  },
];

const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4";

export default function SkillsPage() {
  return <section className="mx-auto max-w-6xl px-5 py-12">
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "AI Agent Skills", path: "/skills" }])} />
    <h1 className="font-serif text-4xl font-semibold">AI Agent Skills</h1>
    <p className="mt-4 max-w-2xl text-lg">Reusable workflows for quality engineers. Try a practice example first, then open the matching skill when you want to use it on your own evidence.</p>
    <a className={link + " mt-2"} href="#browse-all-skills">Skip to the full skill catalog</a>
    <section className="mt-7" aria-labelledby="skills-start">
      <h2 id="skills-start" className="font-serif text-3xl font-semibold">Start with a job you need to do</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {starters.map(item => <article key={item.title} className="flex min-w-0 flex-col rounded-lg border border-paper-line bg-white p-5">
          <h3 className="font-serif text-xl font-semibold">{item.title}</h3>
          <p className="mt-2 grow text-ink-700">{item.description}</p>
          <div className="mt-2 flex flex-col items-start">
            <a className={link} href={item.practice.href}>{item.practice.label}</a>
            <a className={link} href={item.skill.href}>{item.skill.label}</a>
          </div>
        </article>)}
      </div>
    </section>
    <section className="mt-8" aria-labelledby="browse-all-skills">
      <h2 id="browse-all-skills" className="scroll-mt-24 font-serif text-3xl font-semibold">Browse all skills</h2>
      <p className="mt-2 max-w-3xl text-ink-700">Search the catalog and open published listings on Agensi. Availability reflects the catalog snapshot.</p>
      <Catalog />
    </section>
    <p className="mt-8">Use synthetic or sanitized evidence. Marketplace approval does not establish production readiness or live agent compatibility.</p>
  </section>;
}
