import Link from "next/link";
import { buildMetadata } from "@/lib/metadata";
import { PageHeader } from "@/components/PageHeader";
import { Section } from "@/components/Section";
import { CtaButton } from "@/components/CtaButton";
import { JsonLd } from "@/components/JsonLd";
import { ReferencePatternCard } from "@/components/ReferencePatternCard";
import { BrowserBugValidatorExample } from "@/components/BrowserBugValidatorExample";
import { pillarAccents } from "@/components/PillarGrid";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { pillars } from "@/lib/content";
import { architectureLayers, referencePatterns } from "@/lib/inPractice";

export const metadata = buildMetadata({
  title: "Hyper-Agile Quality Engineering in Practice",
  description:
    "Explore Hyper-Agile Quality Engineering reference patterns and an implemented browser-agent research project, with architecture, evaluations, recorded traces, and measured limits.",
  path: "/in-practice",
});

const linkClass =
  "font-semibold text-ink-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-600";

/** One sentence per pillar tying it to the patterns — the framework itself is explained on /framework. */
const pillarInPractice: Record<string, string> = {
  "Risk-Based Validation Depth":
    "Analysis, validation, and review depth follow each change's risk, exposure, potential impact, and uncertainty — not a score or change category alone.",
  "Continuous Quality Signals":
    "Intent, change context, coverage, check results, and production findings stay connected, and what is learned improves the next piece of work.",
  "Enabled Ownership":
    "Shared intent, evidence, and repository context reach the people doing the work; decision responsibilities are clear, and accepted risks have named owners.",
  "Informed Confidence":
    "Decisions rest on reviewable evidence and stated uncertainty. An AI analysis, an approved draft, or a passing check alone doesn't establish correctness or readiness.",
};

const publishedSkills = [
  {
    title: "Agent Tool Change Regression Builder",
    href: "https://www.agensi.io/skills/agent-tool-change-regression-builder",
    useWhen: "A tool upgrade changes schemas, side effects, approvals, or retry rules.",
    inputs: "Explicit old/new tool specifications and sanitized fixtures.",
    output: "A change ledger and proposed offline regression cases for a separately authorized sandbox.",
  },
  {
    title: "Change Impact Map",
    href: "https://www.agensi.io/skills/change-impact-map",
    useWhen: "A change needs a focused review of potential downstream exposure.",
    inputs: "Changed component IDs and a supplied dependency graph with evidence references.",
    output: "JSON and Markdown impact reports with evidence paths, coverage gaps, and traversal limits.",
  },
  {
    title: "Test Quarantine Recovery Ledger",
    href: "https://www.agensi.io/skills/test-quarantine-recovery-ledger",
    useWhen: "Retry greens or stale quarantines make test evidence hard to review.",
    inputs: "Normalized CI attempts, quarantine owners and expiry metadata, and an assessment date.",
    output: "JSON and Markdown ledgers preserving original failures, retry observations, and review actions.",
  },
];

const startingSteps = [
  "Select one recurring quality problem",
  "Review the current workflow and constraints",
  "Identify a suitable approach",
  "Define a bounded pilot or adoption plan",
];

function Chain({ steps, loop = false }: { steps: string[]; loop?: boolean }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-xs font-semibold uppercase tracking-wide">
      {steps.map((step, index) => (
        <li key={step} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden="true" className="text-ink-500">→</span>}
          <span className="rounded border border-paper-line bg-paper px-2.5 py-1 text-ink-900">{step}</span>
        </li>
      ))}
      {loop && (
        <li className="text-ink-500" aria-label="and back to the start">
          <span aria-hidden="true" className="text-base">↺</span>
        </li>
      )}
    </ol>
  );
}

const roleRows = [
  { work: "Interpretation", owner: "AI assists", chip: "border-blue-500/50 bg-blue-500/10 text-ink-900" },
  { work: "Defined operations", owner: "Code applies", chip: "border-charcoal-700 bg-charcoal-900 text-paper" },
  { work: "Consequential decisions", owner: "People decide", chip: "border-gold-600 bg-gold-500 text-charcoal-950" },
];

const patterns = [
  {
    title: "Risk Determines Depth",
    copy: "A low-risk configuration change and a cross-service migration should not receive identical analysis, validation, or review just because they ship in the same release.",
    visual: (
      <ul className="space-y-2.5 text-sm">
        {[
          { tier: "Low risk", depth: "Focused analysis", width: "w-1/3" },
          { tier: "Medium risk", depth: "Broader impact analysis", width: "w-2/3" },
          { tier: "High risk", depth: "Deeper code, dependency, and failure-path analysis", width: "w-full" },
        ].map((row) => (
          <li key={row.tier}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xs font-semibold uppercase tracking-wide text-ink-900">{row.tier}</span>
              <span className="text-right text-ink-700">{row.depth}</span>
            </div>
            <div aria-hidden="true" className="mt-1 h-1.5 rounded-full bg-paper-line">
              <div className={`h-1.5 rounded-full bg-gold-500 ${row.width}`} />
            </div>
          </li>
        ))}
      </ul>
    ),
  },
  {
    title: "AI Supports Interpretation — Code Applies Rules",
    copy: "AI assists analysis where interpretation is needed. Deterministic code performs defined operations such as sorting, filtering, score arithmetic, and formatting. People remain responsible for consequential decisions — a calculated score is not a risk judgment.",
    visual: (
      <dl className="space-y-2 text-sm">
        {roleRows.map((row) => (
          <div key={row.work} className="flex items-center gap-3">
            <dt className="w-44 shrink-0 text-ink-700">{row.work}</dt>
            <dd className="inline-flex items-center gap-2 font-semibold">
              <span aria-hidden="true" className="text-ink-900">→</span>
              <span className={`rounded border px-2.5 py-0.5 ${row.chip}`}>{row.owner}</span>
            </dd>
          </div>
        ))}
      </dl>
    ),
  },
  {
    title: "Draft First, Review Before Action",
    copy: "AI-generated analysis, automation, or release guidance starts as a draft. The stronger the decision it may influence, the stronger the review.",
    visual: <Chain steps={["Draft", "Review", "Decide", "Reuse"]} />,
  },
  {
    title: "Quality Context Should Accumulate",
    copy: "Each release, defect, test failure, and production lesson should improve the next decision instead of disappearing once the immediate problem is resolved.",
    visual: <Chain steps={["Change", "Signal", "Decision", "Learning"]} loop />,
  },
];

export default function InPracticePage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "In Practice", path: "/in-practice" },
      ])} />

      <PageHeader
        eyebrow="Hyper-Agile in practice"
        title="From Framework to Working Patterns"
        intro="Explore an implemented browser-agent research project, reference architectures, and published QE skills. These examples apply Hyper-Agile Quality Engineering™ principles while keeping evidence, uncertainty, and human ownership visible."
      >
        <a href="/practice#work-through-a-case" className="mt-3 inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-4">← Practice</a>
        <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist-400">
          The research implementation below uses fictional, controlled test
          applications and reports its measured limits. The separate reference
          architectures are hypothetical designs, not deployed systems. Adapt
          implementation choices to each organization&rsquo;s tools, risks, and
          constraints.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <a href="/companion/showcase" className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 hover:bg-gold-300">Explore the Project Showcase</a>
          <CtaButton href="#browser-bug-validator" variant="outline-on-charcoal">Explore the Implemented Example</CtaButton>
          <CtaButton href="#reference-architectures" variant="outline-on-charcoal">Explore the Patterns</CtaButton>
          <CtaButton href="#published-qe-skills" variant="outline-on-charcoal">
            Explore Published QE Skills
          </CtaButton>
        </div>
      </PageHeader>

      <BrowserBugValidatorExample />

      <Section tone="dim" id="reference-architectures" ariaLabelledby="architectures-heading">
        <h2 id="architectures-heading" className="font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
          Reference Architectures
        </h2>
        <p className="mt-5 max-w-3xl leading-relaxed text-ink-700">
          Three patterns for three different problems. Each keeps AI in a
          supporting role and leaves consequential decisions with people.
        </p>

        <div className="mt-10 rounded-lg border border-paper-line bg-white p-6 sm:p-8">
          <h3 className="font-serif text-xl font-semibold text-ink-900">Choose a Starting Point</h3>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {referencePatterns.map((pattern) => (
              <li key={pattern.slug} className="rounded-lg border border-paper-line bg-paper p-5">
                <a href={`#${pattern.slug}`} className={linkClass}>
                  {pattern.title}
                </a>
                <p className="mt-2 text-sm leading-relaxed text-ink-700">
                  <span className="font-semibold text-ink-900">Useful when: </span>
                  {pattern.useWhen}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-500">
            These are options for different problems, not maturity stages or
            a required sequence.
          </p>
        </div>

        <div className="mt-8 space-y-8">
          {referencePatterns.map((pattern, index) => (
            <ReferencePatternCard key={pattern.slug} pattern={pattern} index={index} />
          ))}
        </div>
      </Section>

      <Section
        tone="paper"
        id="published-qe-skills"
        ariaLabelledby="published-skills-heading"
        className="border-b border-paper-line"
      >
        <h2 id="published-skills-heading" className="font-serif text-3xl font-semibold text-ink-900 sm:text-4xl">
          Published QE Skills
        </h2>
        <p className="mt-5 max-w-3xl leading-relaxed text-ink-700">
          These published skills by Evgeny Tkachenko support smaller, bounded
          quality workflows. They are available on Agensi and can be used
          independently of the conceptual reference architectures above.
        </p>
        <ul className="mt-8 grid gap-6 lg:grid-cols-3">
          {publishedSkills.map((skill) => (
            <li key={skill.href} className="flex flex-col rounded-lg border border-paper-line bg-white p-6">
              <h3 className="font-serif text-xl font-semibold leading-snug text-ink-900">
                {skill.title}
              </h3>
              <dl className="mt-5 space-y-4 text-sm leading-relaxed text-ink-700">
                <div>
                  <dt className="font-semibold text-ink-900">Use when</dt>
                  <dd className="mt-1">{skill.useWhen}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-900">Inputs</dt>
                  <dd className="mt-1">{skill.inputs}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink-900">Output</dt>
                  <dd className="mt-1">{skill.output}</dd>
                </div>
              </dl>
              <div className="mt-auto pt-6">
                <a
                  href={skill.href}
                  className={`inline-flex min-h-11 items-center ${linkClass}`}
                  aria-label={`View skill on Agensi: ${skill.title}`}
                >
                  View skill on Agensi <span aria-hidden="true" className="ml-2">→</span>
                </a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-700">
          These skills run locally on supplied inputs. Their included examples
          use synthetic data; verification does not establish production
          readiness. Outputs support human review, not automatic release
          decisions.
        </p>
        <div className="mt-6">
          <CtaButton href="https://www.agensi.io/creators/evgeny-tkachenko" variant="outline" external>
            Browse All Published Skills
          </CtaButton>
        </div>
      </Section>

      <Section tone="paper" ariaLabelledby="start-heading">
        <h2 id="start-heading" className="font-serif text-3xl font-semibold text-ink-900">
          Start with One Quality Workflow
        </h2>
        <p className="mt-5 max-w-3xl leading-relaxed text-ink-700">
          Applying the framework can begin small. Pick one recurring
          problem — release scoping, automation drafting, or review
          consistency — and work through it before broadening adoption.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {startingSteps.map((step, index) => (
            <li key={step} className="rounded-lg border border-paper-line bg-white p-5">
              <span className="text-sm font-semibold text-ink-500">0{index + 1}</span>
              <p className="mt-2 font-medium leading-snug text-ink-900">{step}</p>
            </li>
          ))}
        </ol>
        <div className="mt-8 grid max-w-4xl gap-6 lg:grid-cols-2">
          <p className="leading-relaxed text-ink-700">
            Teams can define success measures before implementation and refine them
            as the work progresses. They might include preparation time, reviewer effort, the
            usefulness of recommendations, or how maintainable the
            automation remains.
          </p>
          <p className="leading-relaxed text-ink-700">
            Use what the team learns to refine the workflow, clarify ownership,
            and decide whether broader adoption is useful.
          </p>
        </div>
      </Section>

      <Section tone="dim" ariaLabelledby="primer-heading">
        <h2 id="primer-heading" className="font-serif text-3xl font-semibold text-ink-900">
          How the Pieces Fit Together
        </h2>
        <p className="mt-5 max-w-3xl leading-relaxed text-ink-700">
          Larger patterns separate three concerns, so no single part has more
          access or responsibility than its work needs.
        </p>
        <ol className="mt-8 grid gap-4 lg:grid-cols-3">
          {architectureLayers.map((layer) => (
            <li key={layer.name} className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-wide text-gold-700">{layer.name}</p>
              <p className="mt-2 font-serif text-lg font-semibold text-ink-900">
                &ldquo;{layer.question}&rdquo;
              </p>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{layer.description}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section tone="paper" ariaLabelledby="patterns-heading">
        <h2 id="patterns-heading" className="font-serif text-3xl font-semibold text-ink-900">
          Patterns in Practice
        </h2>
        <ul className="mt-8 grid gap-6 md:grid-cols-2">
          {patterns.map((pattern) => (
            <li key={pattern.title} className="rounded-lg border border-paper-line bg-white p-6">
              <h3 className="font-serif text-xl font-semibold text-ink-900">{pattern.title}</h3>
              <p className="mt-3 leading-relaxed text-ink-700">{pattern.copy}</p>
              <div className="mt-5">{pattern.visual}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="dim" ariaLabelledby="operating-model-heading">
        <h2 id="operating-model-heading" className="font-serif text-3xl font-semibold text-ink-900">
          Different Architectures. Same Operating Model.
        </h2>
        <p className="mt-5 max-w-3xl leading-relaxed text-ink-700">
          The patterns solve different problems with different tools, but
          they apply the same four pillars.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar, index) => (
            <li key={pillar.name} className="relative overflow-hidden rounded-lg border border-paper-line bg-white p-5">
              <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${pillarAccents[index]}`} />
              <h3 className="font-serif text-lg font-semibold text-ink-900">{pillar.name}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">{pillarInPractice[pillar.name]}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-3xl leading-relaxed text-ink-700">
          What a team learns from releases, failures, and production feeds
          the next cycle, as in the{" "}
          <Link href="/quality-loop" className={linkClass}>
            Hyper-Agile Quality Loop
          </Link>
          . Consequential release decisions are made collaboratively, with
          clear decision responsibilities; routine technical review stays
          with the engineers doing the work. Review-first AI, incremental
          adoption, and reusable quality context are supporting practices
          for applying the pillars, not additional pillars.
        </p>
        <div className="mt-8">
          <CtaButton href="/framework" variant="secondary">
            Explore the Hyper-Agile Framework
          </CtaButton>
        </div>
      </Section>

      <Section tone="charcoal" ariaLabelledby="visible-part-heading">
        <div className="max-w-3xl">
          <h2 id="visible-part-heading" className="font-serif text-3xl font-semibold sm:text-4xl">
            The Architecture Is the Visible Part
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-mist-300">
            Tools can accelerate analysis, automation, and feedback. The
            harder work is deciding what deserves deeper validation, which
            signals can be trusted, and who owns the decision.{" "}
            <em className="text-paper">Hyper-Agile Testing</em> develops the
            operating model behind those decisions.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <CtaButton href="/book">Explore the Book</CtaButton>
          </div>
        </div>
      </Section>
    </>
  );
}
