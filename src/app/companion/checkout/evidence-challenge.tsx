"use client";

import { useRef, useState, type FormEvent } from "react";
import reports from "../../../../public/companion-assets/checkout-http/results.json";

const choices = [
  { id: "screen", label: "The confirmation screen", explanation: "Both builds show a confirmation after retry. That tells you the customer got a response, not whether there was a second charge." },
  { id: "reply", label: "The order ID in the retry response", explanation: "A different ID exposes the duplicate order in this example. The ID alone doesn't tell you how many charges the server recorded." },
  { id: "ledger", label: "The server’s charge ledger", explanation: "The ledger records the number of charges. Compare it with the order ID and order count to see exactly what the retry did." },
] as const;

const metrics = [
  { id: "retry-returns-first-order", label: "Order ID returned", expected: "Same ID as the first order" },
  { id: "orders-after-retry", label: "Orders recorded", expected: "One order" },
  { id: "simulated-charges-after-retry", label: "Fictional charges recorded", expected: "One charge" },
];

export function CheckoutEvidenceChallenge() {
  const [selection, setSelection] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const firstChoice = useRef<HTMLInputElement>(null);
  const chosen = choices.find(({id}) => id === answer);
  const comparison = reports.slice().sort((a, b) => Number(a.pass) - Number(b.pass));

  function reveal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAnswer(selection);
    requestAnimationFrame(() => result.current?.focus());
  }

  function reset() {
    setSelection(null);
    setAnswer(null);
    firstChoice.current?.focus();
  }

  return <div className="mt-6 max-w-4xl rounded-xl border border-paper-line bg-white p-4 sm:p-6">
    <form onSubmit={reveal}>
      <fieldset>
        <legend className="font-serif text-xl font-semibold">Where would you check for a duplicate charge?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {choices.map(({id, label}, index) => <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-paper-line p-3 text-sm font-medium has-[:checked]:border-ink-900 has-[:checked]:bg-paper-dim">
            <input ref={index === 0 ? firstChoice : undefined} type="radio" name="checkout-signal" value={id} required checked={selection === id} onChange={() => setSelection(id)} />
            {label}
          </label>)}
        </div>
      </fieldset>
      <button className="mt-4 min-h-11 rounded-md bg-ink-900 px-4 py-2 font-semibold text-white" type="submit">Check my choice</button>
    </form>
    {chosen && <div className="mt-5 border-t border-paper-line pt-5">
      <h3 ref={result} tabIndex={-1} className="font-serif text-xl font-semibold">What the two runs recorded</h3>
      <p className="mt-2 text-ink-700">{chosen.explanation}</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {metrics.map(metric => <div className="rounded-md bg-paper-dim p-3" key={metric.id}>
          <h4 className="font-semibold">{metric.label}</h4>
          <p className="mt-1 text-sm text-ink-700">Expected: {metric.expected}</p>
          <dl className="mt-2 space-y-1 text-sm">
            {comparison.map(report => {
              const check = report.checks.find(c => c.id === metric.id);
              return <div key={report.revision} className="flex flex-wrap items-baseline justify-between gap-x-2">
                <dt>{report.pass ? "Fixed build" : "Broken build"}</dt>
                <dd className="font-semibold tabular-nums">{String(check?.observed ?? "Not recorded")}</dd>
              </div>;
            })}
          </dl>
        </div>)}
      </div>
      <p className="mt-4 text-sm text-ink-700">The fixed build also accepted a separate checkout with a new key. That check makes sure the fix didn’t simply reject every new order.</p>
      <button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={reset}>Try a different answer</button>
    </div>}
  </div>;
}
