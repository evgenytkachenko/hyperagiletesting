import { Section } from "@/components/Section";
import reports from "../../../../public/companion-assets/checkout-http/results.json";

import { CheckoutEvidenceChallenge } from "./evidence-challenge";

const labels: Record<string, string> = {
  "client-received-no-confirmation": "The client never received the first confirmation",
  "first-order-committed-before-retry": "Orders committed before the retry",
  "retry-returns-first-order": "Order ID returned on retry",
  "orders-after-retry": "Orders after the retry",
  "simulated-charges-after-retry": "Fictional charges after the retry",
  "new-key-can-place-separate-order": "A new checkout still creates its own order",
};
const base = "/companion-assets/checkout-http";
const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";

export function CheckoutHttpEvidence() {
  return <Section size="compact" id="run-checkout" ariaLabelledby="run-checkout-heading">
    <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">Runnable case · Actual local HTTP results</p>
    <h2 id="run-checkout-heading" className="mt-2 font-serif text-2xl font-semibold sm:text-3xl">The customer retries. How many orders did we create?</h2>
    <p className="mt-4 max-w-3xl leading-relaxed text-ink-700">
      Both versions return a confirmation on retry. Before you reveal the results, decide what you would inspect to know whether the customer was charged twice.
    </p>
    <CheckoutEvidenceChallenge />
    <details className="mt-5 rounded-lg border border-paper-line bg-white p-4 sm:p-6">
      <summary className="min-h-11 cursor-pointer py-2 font-semibold">Reveal the recorded HTTP test results</summary>
      <p className="mb-4 text-ink-700">The test checks the returned order ID and the server ledger. A successful response alone misses the duplicate.</p>
      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => <article key={report.revision} className="rounded-md border border-paper-line p-4">
          <h3 className="font-semibold">{report.pass ? "Fixed build" : "Broken build"} · {report.checks.filter(c => c.pass).length}/{report.checks.length} checks passed</h3>
          <ul className="mt-3 space-y-3 text-sm text-ink-700">
            {report.checks.map((check) => <li key={check.id}>
              <strong>{check.pass ? "Pass" : "Fail"}:</strong> {labels[check.id] ?? check.id}
              <span className="block">Expected: {String(check.expected)}. Observed: {String(check.observed)}.</span>
            </li>)}
          </ul>
        </article>)}
      </div>
    </details>
    <div className="mt-5 flex flex-wrap gap-x-6">
      <a className={link} href={base + "/checkout.mjs"} download>Download runnable Node demo</a>
      <a className={link} href={base + "/results.json"} download>Download recorded JSON</a>
      <a className={link} href={base + "/README.md"} download>Download run guide</a>
      <a className={link} href={base + "/team-recipe.md"} download>Download the team test recipe</a>
    </div>
    <p className="mt-2">With Node.js 20+, run <code>node checkout.mjs demo</code>.</p>
    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-700">This page displays recorded checks. Rerunning the download makes actual requests to a local service with fictional orders and charges. It does not test real payments, Android resume, or load. The rollout exercise below uses separate simulated evidence.</p>
    <aside className="mt-5 max-w-3xl rounded-md border-l-4 border-gold-600 bg-white px-4 py-3" aria-labelledby="checkout-receipt-title">
      <h3 id="checkout-receipt-title" className="font-semibold">Release receipt · Checkout v27</h3>
      <p className="mt-1 text-sm leading-relaxed text-ink-700">The Pages build reran the HTTP checks and matched the downloadable results. This verifies one retry in sequence against a local test service.</p>
      <div className="flex flex-wrap gap-x-5 text-sm">
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/actions/runs/47910453992/attempts/2">See the successful Pages run</a>
        <a className={link} href="https://github.com/evgenytkachenko/hyperagiletesting/blob/8de806219796bf4fe09c1869318185c085676282/tests/companion/checkout-http.test.mjs">Read the test at that commit</a>
      </div>
      <p className="mt-2 text-sm text-ink-700"><a className={link} href="/tools/release-evidence-diff">Try this receipt against a different build</a> in the Release Evidence Diff.</p>
    </aside>
  </Section>;
}
