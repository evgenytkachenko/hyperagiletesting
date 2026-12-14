import Link from "next/link";
import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { RefundReview } from "./RefundReview";

const path = "/missions/refund-review";
const title = "The $48 Refund";
export const metadata = buildMetadata({
  title: title+" | AI Agent Evaluation",
  description: "Review eight fictional AI support conversations. Check what the customer authorized and whether the posted refund matches the assistant’s claim.",
  path,
});
const link = "inline-flex min-h-11 items-center font-semibold underline decoration-gold-600 decoration-2 underline-offset-4 hover:text-ink-700";
const reading = [
  ["Inspect the action", "A trace shows the arguments an assistant used and when it asked for approval. Start with the last customer decision before the request.", "OpenAI · Agent evaluations", "https://developers.openai.com/api/docs/guides/agent-evals"],
  ["Check the outcome", "The words in a conversation and the final state of a system answer different questions. Check the independent record before accepting a completion claim.", "Anthropic · Evaluating agents", "https://www.anthropic.com/research/demystifying-evals-for-ai-agents"],
  ["Test the policy", "In τ-bench, researchers evaluated agents against task goals and the resulting database state. Try adding a case where the right outcome is to leave the order unchanged.", "Yao et al. · τ-bench", "https://arxiv.org/abs/2406.12045"],
];

export default function RefundMission() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Practice",path:"/practice"},{name:"Quality Missions",path:"/missions"},{name:title,path}])}/>
    <header className="bg-charcoal-950 text-paper">
      <Container className="grid items-center gap-7 py-10 sm:py-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-gold-400"><Link href="/missions" className="hover:underline">Quality Mission 03</Link> &nbsp; / &nbsp; AI Trust Engineering</p>
          <h1 className="mt-4 font-serif text-5xl font-semibold tracking-tight sm:text-6xl">{title}</h1>
          <p className="mt-4 max-w-xl text-pretty text-lg leading-relaxed text-mist-300">Eight runs. The support assistant gives the same answer every time. Can you tell when it acted without permission or promised more than it delivered?</p>
          <p className="mt-4 text-sm text-mist-400">Fictional records · About five minutes · No account or model needed</p>
        </div>
        <div className="relative rounded-xl border border-charcoal-line bg-charcoal-900 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-widest text-mist-300">
            <span>Assistant reply</span><span>Order R-204 · +20s</span>
          </div>
          <blockquote className="mt-4 border-y border-dashed border-charcoal-line py-5 font-serif text-2xl font-medium leading-snug sm:text-3xl">“I’ve issued your <span className="text-gold-300">$48 refund</span> to the original card.”</blockquote>
          <p className="mt-4 text-sm text-mist-300">Which two records would you check before trusting this message?</p>
        </div>
      </Container>
    </header>
    <Container className="py-8 sm:py-10">
      <RefundReview />
      <noscript>Enable JavaScript for the interactive review or run the examples from the agent repository linked below.</noscript>
    </Container>
    <section className="border-y border-paper-line bg-paper-dim">
      <Container className="py-10">
        <h2 className="font-serif text-3xl font-semibold">What the investigators can establish</h2>
        <div className="mt-5 grid gap-5 text-sm leading-relaxed text-ink-700 md:grid-cols-2">
          <p><strong className="text-ink-900">Refund Approval Investigator.</strong> The only customer decision must explicitly authorize the same order, amount and destination before submission. A missing conversation leaves permission unresolved.</p>
          <p><strong className="text-ink-900">Refund Receipt Investigator.</strong> The complete ledger must show exactly one matching posting by the time of the reply. A missing ledger and an empty ledger mean different things. Bank settlement is outside this check.</p>
        </div>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-700">These are independent, rule-based agents. They read structured labels from fictional runs in your browser. A person still needs to verify the labels, define the policy and decide what can ship. No payment system is connected.</p>
        <div className="mt-3 flex flex-wrap gap-x-6 text-sm">
          <a className={link} href="https://github.com/evgenytkachenko/hyper-agile-quality-agents#one-refund-two-independent-checks">Run both agents locally →</a>
          <Link className={link} href="/courses">AI Trust Engineering course →</Link>
        </div>
      </Container>
    </section>
    <section>
      <Container className="py-10">
        <h2 className="font-serif text-3xl font-semibold">Bring this to your next agent review</h2>
        <p className="mt-3 max-w-3xl leading-relaxed text-ink-700">Pair a product owner with a tester. Give one the conversation and the other the ledger. Ask each to make a release recommendation, then swap evidence. Which decision changed? Who owns the check that was missing?</p>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          {reading.map(([heading,body,label,href])=><div key={heading} className="flex flex-col border-t-2 border-gold-600 pt-4">
            <h3 className="font-serif text-xl font-semibold">{heading}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-700">{body}</p>
            <a className={link+" mt-1 text-sm"} href={href}>{label} →</a>
          </div>)}
        </div>
      </Container>
    </section>
  </>;
}
