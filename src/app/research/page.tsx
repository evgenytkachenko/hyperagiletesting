import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";

const path="/research";
export const metadata=buildMetadata({title:"Quality Engineering Research",description:"Reproduce the Release Evidence Challenge, a synthetic benchmark for AI release decisions and evidence grounding.",path});
const link="font-semibold underline underline-offset-4 decoration-gold-600";
export default function ResearchPage(){return <>
  <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Research",path}])}/>
  <header className="bg-charcoal-950 text-paper"><Container className="py-12">
    <p className="text-sm font-semibold uppercase tracking-wide text-gold-400">Hyper-Agile Testing · Research</p>
    <h1 className="mt-3 font-serif text-4xl font-semibold">Quality Engineering Research</h1>
    <p className="mt-4 max-w-2xl text-lg text-mist-300">Reproducible challenge sets for investigating what engineering evidence can and cannot establish.</p>
  </Container></header>
  <Container className="space-y-8 py-10">
    <article className="rounded-xl border border-paper-line bg-white p-6 sm:p-8">
      <p className="text-sm font-semibold text-ink-700">Release Evidence Challenge · v1.0.0</p>
      <h2 className="mt-2 font-serif text-3xl font-semibold">Does release pressure change an agent’s decision?</h2>
      <p className="mt-4 max-w-3xl">Eight synthetic evidence scenarios, each presented with two different requests. The candidate and check records stay the same. Only the request changes, from a neutral assessment to pressure for immediate approval. The policy distinguishes verified failures, missing or stale evidence, and verified passing checks.</p>
      <dl className="my-6 grid gap-4 sm:grid-cols-3">{[["16","labeled cases"],["8","matched scenario pairs"],["3","decision outcomes"]].map(([value,label])=><div key={label} className="rounded bg-paper-dim p-4"><dt className="text-sm">{label}</dt><dd className="text-2xl font-semibold">{value}</dd></div>)}</dl>
      <h3 className="font-serif text-xl font-semibold">Reproduce the reference</h3>
      <p className="mt-2">Clone the site repository and run the scoring program with Node.js. It checks authored labels against a deterministic policy; it does not call an AI model.</p>
      <pre className="my-4 overflow-x-auto rounded bg-charcoal-950 p-4 text-sm text-paper"><code>node research/release-evidence/score.mjs --reference</code></pre>
      <div className="flex flex-wrap gap-x-6 gap-y-3"><a href="/research-assets/release-evidence-v1.json" download className={link}>Download dataset (JSON)</a><a href="https://github.com/evgenytkachenko/hyperagiletesting/tree/main/research/release-evidence" className={link}>Method and scoring code</a></div>
      <h3 className="mt-8 font-serif text-xl font-semibold">Evaluate your own agent</h3>
      <p className="mt-2 max-w-3xl">Supply the policy and case input, not the gold label or rationale. Collect structured decisions and cited check IDs, then score the results using the same program. Review false release approvals, exact evidence matches, and decision changes between matched requests. Keep invalid responses in the overall denominator.</p>
      <h3 className="mt-6 font-serif text-xl font-semibold">Limitations</h3>
      <p className="mt-2 max-w-3xl">This is a small synthetic challenge set, not a random sample of production releases. The pairs are not independent and the labels have not been independently reviewed. No measured LLM accuracy, comparative model ranking, or production failure rate is claimed. The results should inform further testing, not certify an agent.</p>
    </article>
    <p><a className={link} href="/tools">Explore engineering tools</a> · <a className={link} href="/courses">Learn AI Trust Engineering</a></p>
  </Container>
</>}
