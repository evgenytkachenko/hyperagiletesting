import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";

export const metadata = buildMetadata({
  title: "Hyper-Agile Testing Book Companion",
  description: "Build a validation plan, follow a fictional checkout release from requirements to rollout, and download three practical quality engineering templates.",
  path: "/companion",
});

const paths = [
  { number: "01", title: "Plan a change", href: "/companion/plan", action: "Open validation planner",
    description: "Pick a checkout update, an AI feature, a database migration, or a change of your own. Decide what to validate and download a plan your team can use.",
    chapter: "Chapters 3 and 8 · Risk and test expectations" },
  { number: "02", title: "Follow a release", href: "/companion/checkout", action: "Walk through checkout",
    description: "Follow one checkout change across requirements, CI, rollout, and production learning. See the evidence each team needs from the previous step.",
    chapter: "Chapters 2, 4, 5 and 11 · The quality loop, CI/CD, and signals" },
  { number: "03", title: "Make the rollout call", href: "/companion/challenge", action: "Try the decision challenge",
    description: "Start with a noisy canary. Decide whether to widen, hold, or roll back, then reveal the evidence that changes the call.",
    chapter: "Chapter 11 · Metrics, quality signals, and learning loops" },
  { number: "04", title: "Look up a term", href: "/companion/field-guide", action: "Open the field guide",
    description: "Search quality and AI eval terminology, then practice what those terms mean in four short decisions.",
    chapter: "Chapters 3, 7 and 11 · Risk, AI, and quality signals" },
] as const;

const templates = [
  { name: "Validation plan", file: "validation-plan.md", detail: "Turn product intent and risk into checks, evidence requirements, and owners before the work ships." },
  { name: "Release decision", file: "release-decision.md", detail: "Record what passed, what remains uncertain, and who accepts the risk or calls for a hold." },
  { name: "Production follow-up", file: "production-follow-up.md", detail: "Capture a production signal and turn it into a regression case or a change to the rollout policy." },
] as const;

const linkStyle = "font-semibold text-ink-900 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-600";

export default function CompanionPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Book Companion", path: "/companion" }])} />
      <section className="border-b border-charcoal-line bg-charcoal-950 text-paper" aria-labelledby="companion-heading">
        <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[1.45fr_1fr] lg:items-center">
          <div>
            <a href="/practice#use-it-with-your-team" className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-4">← Practice</a>
            <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing · Book Companion</p>
            <h1 id="companion-heading" className="mt-4 max-w-3xl text-pretty font-serif text-4xl font-semibold leading-tight sm:text-5xl">Bring a change. Leave with a validation plan.</h1>
            <p className="mt-5 max-w-xl text-pretty text-lg text-mist-300">
              Put the book&rsquo;s operating model to work. Plan your next change, follow a release from intent to production, or practice a decision with fictional evidence.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a href="/companion/plan" className="inline-flex min-h-11 items-center rounded-md bg-gold-400 px-4 py-2 font-semibold text-charcoal-950 hover:bg-gold-300">Build my validation plan</a>
              <a href="/companion/checkout" className="font-semibold text-paper underline decoration-gold-500 underline-offset-4 hover:text-gold-300">Start with the checkout example</a>
              <a href="/companion/showcase" className="font-semibold text-paper underline decoration-gold-500 underline-offset-4 hover:text-gold-300">Explore the Project Showcase</a>
            </div>
            <p className="mt-4 text-sm text-mist-300">Free to use. No account or API key. A book purchase isn&rsquo;t required.</p>
          </div>
          <aside className="rounded-lg border border-charcoal-line bg-charcoal-900 p-5 sm:p-7" aria-label="The Hyper-Agile workflow">
            <p className="mb-4 text-xs font-bold uppercase tracking-widest text-gold-400">The work, in order</p>
            <ol className="space-y-3 text-sm leading-relaxed text-mist-300">
              <li><strong className="text-paper">01 · Intent.</strong> What has to be true for the user?</li>
              <li><strong className="text-paper">02 · Evidence.</strong> What would convince your team?</li>
              <li><strong className="text-paper">03 · Decision.</strong> Widen, hold, or roll back?</li>
              <li><strong className="text-paper">04 · Learning.</strong> Which check should catch this earlier?</li>
            </ol>
          </aside>
        </Container>
      </section>

      <Section tone="paper" ariaLabelledby="pick-a-path">
        <h2 id="pick-a-path" className="font-serif text-3xl font-semibold">What are you working on?</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {paths.map((p) => (
            <article key={p.href} className="flex flex-col rounded-lg border border-paper-line bg-white p-5 sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-ink-500">{p.number}</p>
              <h3 className="mt-2 font-serif text-2xl font-semibold">{p.title}</h3>
              <p className="mb-4 mt-3 leading-relaxed text-ink-700">{p.description}</p>
              <p className="mt-auto text-sm leading-relaxed text-ink-700">{p.chapter}</p>
              <p className="mt-3"><a href={p.href} className={linkStyle}>{p.action} →</a></p>
            </article>
          ))}
        </div>
      </Section>

      <Section tone="dim" ariaLabelledby="templates">
        <h2 id="templates" className="scroll-mt-28 font-serif text-3xl font-semibold">Templates to take back to your team</h2>
        <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">Start with the blank Markdown files, copy them into your own notes or repository, and adapt them to your team&rsquo;s process.</p>
        <ul className="mt-5 divide-y divide-paper-line rounded-lg border border-paper-line bg-white">
          {templates.map((t) => (
            <li key={t.file} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-5">
              <div><h3 className="font-semibold">{t.name}</h3><p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-700">{t.detail}</p></div>
              <a href={"/companion-assets/" + t.file} download className={linkStyle + " shrink-0"}>Download {t.name.toLowerCase()} (.md)</a>
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-wrap gap-5">
          <a href="/book#inside-the-book" className={linkStyle}>See the book chapters</a>
          <a href="/companion/break-green-build" className={linkStyle}>Play Break the Green Build</a>
          <a href="/companion/ci-evidence-gate" className={linkStyle}>Try the CI evidence gate</a>
          <a href="/companion/rehearsal" className={linkStyle}>Run a team release rehearsal</a>
          <a href="/companion/eval-slices" className={linkStyle}>See what 90% accuracy hides</a>
          <a href="/tools" className={linkStyle}>Explore more Trust Tools</a>
          <a href="/labs" className={linkStyle}>Practice AI evaluation in the Labs</a>
        </div>
      </Section>
    </>
  );
}
