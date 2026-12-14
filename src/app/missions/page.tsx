import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";

const path = "/missions";
const title = "Quality Missions";
export const metadata = buildMetadata({title,path,description:"Play through realistic quality engineering decisions. Choose what to verify with limited time, see how evidence changes, and take a debrief to your team."});
const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

export default function MissionsPage() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:title,path}])}/>
    <header className="overflow-hidden bg-charcoal-950 text-paper">
      <Container className="grid gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center">
        <div>
          <a href="/practice#work-through-a-case" className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-gold-300 underline underline-offset-4">← Practice</a>
          <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Hyper-Agile Testing / Playable case studies</p>
          <h1 className="mt-4 font-serif text-5xl font-semibold sm:text-6xl">Quality Missions</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-mist-300">Step into a release review. Choose what to verify, see what the evidence actually says, and make a decision you can explain.</p>
          <a href="/missions/twenty-minute-release" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-gold-400 px-5 py-2 font-semibold text-charcoal-950 hover:bg-gold-300">Play The 20-Minute Release →</a>
          <p className="mt-2 text-sm text-mist-300">About 5 minutes solo · No account · Replay anytime</p>
          <a href="/missions/same-count-wrong-data" className="mt-2 inline-flex min-h-11 items-center font-semibold text-gold-300 underline underline-offset-4">Play Same Count, Wrong Data</a>
        </div>
        <div className="rounded-2xl border border-charcoal-line bg-charcoal-900 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-line pb-4">
            <p className="font-serif text-2xl font-semibold">Release desk</p>
            <p className="text-sm font-semibold text-gold-300">Candidate: checkout-28</p>
          </div>
          <dl className="mt-3 divide-y divide-charcoal-line text-sm">
            <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Desktop confirmation</dt><dd className="font-semibold text-paper">Candidate pass</dd></div>
            <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Duplicate order check</dt><dd className="font-semibold text-gold-300">Previous build only</dd></div>
            <div className="flex flex-wrap justify-between gap-2 py-3"><dt>Android resume</dt><dd className="font-semibold text-mist-300">Skipped</dd></div>
          </dl>
          <p className="border-t border-charcoal-line pt-4 text-sm text-mist-300">One green check answered the wrong question. Another never ran on this build. What will you verify first?</p>
        </div>
      </Container>
    </header>
    <Container className="space-y-10 py-10 sm:py-14">
      <section aria-labelledby="how-to-play">
        <h2 id="how-to-play" className="font-serif text-3xl font-semibold">From first instinct to a decision you can explain</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3">
          {[
            ["Choose what to verify","Spend a fixed test budget. The checks you skip stay visible as gaps."],
            ["Make a release call","Hold, recommend a capped desktop pilot, or propose a broad rollout. See what your evidence supports."],
            ["Replay and compare","Keep the same scenario, change your choices, and compare what you learned."],
          ].map(([name,body],i)=><li key={name} className="rounded-xl border border-paper-line bg-white p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-700">0{i+1}</p><h3 className="mt-2 font-serif text-xl font-semibold">{name}</h3><p className="mt-2 text-sm text-ink-700">{body}</p>
          </li>)}
        </ol>
      </section>
      <aside className="rounded-xl border border-paper-line bg-paper-dim p-5"><p className="font-semibold">Want to produce the evidence yourself?</p><a className={link} href="/labs/vanishing-delivery">Operate the dispatch app in the Failure Lab →</a></aside>
      <section aria-labelledby="migration-mission" className="rounded-xl border border-paper-line bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-700">Mission 02 / Data migration</p>
        <h2 id="migration-mission" className="mt-2 font-serif text-2xl font-semibold">Same Count, Wrong Data</h2>
        <p className="mt-2 max-w-prose">Both systems say 100. Decide which checks would tell you whether the same customer pickups made it across.</p>
        <a className={link} href="/missions/same-count-wrong-data">Play the migration mission</a>
      </section>
      <section aria-labelledby="refund-mission" className="rounded-xl border border-charcoal-line bg-charcoal-900 p-5 text-paper sm:p-7">
        <p className="text-xs font-semibold uppercase tracking-wide text-gold-400">Mission 03 / AI Trust Engineering</p>
        <h2 id="refund-mission" className="mt-2 font-serif text-3xl font-semibold">The $48 Refund</h2>
        <p className="mt-3 max-w-prose leading-relaxed text-mist-300">The assistant says it issued a refund. Check what the customer approved, then compare the promise with the provider ledger. Make two calls on each of eight fictional runs.</p>
        <a className={link+" mt-2 text-gold-300"} href="/missions/refund-review">Review the refund →</a>
      </section>
      <section className="grid gap-4 sm:grid-cols-2" aria-labelledby="practice-debrief">
        <article className="rounded-xl border border-paper-line bg-paper-dim p-5">
          <h2 id="practice-debrief" className="font-serif text-2xl font-semibold">Run it with a team</h2>
          <p className="mt-2 max-w-prose">Give two groups the same case. Ask them to compare why they spent the budget differently. Use the debrief to decide what to change in your own release review.</p>
          <a className={link} download href="/missions/team-debrief.md">Download the 15-minute facilitator guide</a>
        </article>
        <article className="rounded-xl border border-paper-line bg-paper-dim p-5">
          <h2 className="font-serif text-2xl font-semibold">Go deeper on the checks</h2>
          <p className="mt-2 max-w-prose">The mission is fictional. The book companion lets you rerun a local checkout test, and the Evidence Diff shows why a pass on an older build doesn’t carry over.</p>
          <div className="flex flex-wrap gap-x-4">
            <a className={link} href="/companion/checkout#run-checkout">Run the checkout retry test</a>
            <a className={link} href="/tools/release-evidence-diff">Try Release Evidence Diff</a>
          </div>
        </article>
      </section>
    </Container>
  </>;
}
