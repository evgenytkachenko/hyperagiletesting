"use client";

import {useEffect, useRef, useState} from "react";
import {evaluate} from "../../../../public/green-test-trap/return-check.mjs";

const action = "min-h-11 rounded-md bg-ink-900 px-4 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2";
const frame = "rounded-xl border border-paper-line p-4 sm:p-6";
const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
const eligibility = value => value ? "Eligible" : "Ineligible";

export default function Trap() {
  const [choice, setChoice] = useState("");
  const [stage, setStage] = useState(0);
  const [fixed, setFixed] = useState(false);
  const firstChoice = useRef(null);
  const result = useRef(null);
  const target = useRef(null);
  const rows = evaluate(fixed);

  useEffect(() => {
    if (target.current === "prompt" && stage === 0) {
      firstChoice.current?.focus();
      target.current = null;
    } else if (target.current === "result" && stage > 0) {
      result.current?.focus();
      target.current = null;
    }
  }, [stage, fixed]);

  function advance(next) {
    target.current = next === 0 ? "prompt" : "result";
    setStage(next);
  }

  return <div className="space-y-6">
    <section aria-labelledby="return-promise" className={frame + " bg-paper-dim"}>
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">01 · The customer promise</p>
      <h2 id="return-promise" className="mt-2 font-serif text-2xl font-semibold">Returns are allowed through 30 days after delivery.</h2>
      <p className="mt-2 text-ink-700">The delivery day starts the clock. Day 30 after delivery still counts.</p>
      <ol aria-label="Order timeline" className="mt-5 grid gap-3 sm:grid-cols-3">
        {[["Day 0","Order placed"],["Day 5","Item delivered"],["Day 33","Return requested"]].map(([day,label]) => <li key={day} className="rounded-lg border border-paper-line bg-white p-4">
          <span className="block font-serif text-xl font-semibold">{day}</span><span className="mt-1 block text-sm">{label}</span>
        </li>)}
      </ol>
      {stage === 0 && <form className="mt-5" onSubmit={event => {event.preventDefault(); advance(1);}}>
        <fieldset>
          <legend className="font-semibold">Should this customer be allowed to return the item?</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {["Eligible","Ineligible"].map((label,i) => <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-paper-line bg-white px-4" key={label}>
              <input ref={i === 0 ? firstChoice : null} type="radio" name="prediction" value={label} required checked={choice === label} onChange={() => setChoice(label)}/> {label}
            </label>)}
          </div>
        </fieldset>
        <button className={action + " mt-4"} type="submit">Check my prediction</button>
      </form>}
    </section>
    {stage >= 1 && <section className={frame} aria-labelledby="green-reveal">
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">02 · One wrong assumption, twice</p>
      <h2 id="green-reveal" ref={stage === 1 ? result : null} tabIndex={-1} className="mt-2 font-serif text-2xl font-semibold">The customer is eligible. The generated check still says pass.</h2>
      <p className="mt-2 max-w-3xl">{choice === "Eligible" ? "You got it. " : ""}Day 33 is only 28 days after delivery. The broken service counts from the order date, and the illustrative generated test expects exactly that. Both say ineligible.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[["Independent expectation","Eligible"],["Generated test expected","Ineligible"],["Broken service returned","Ineligible"]].map(([label,value]) => <div key={label} className="rounded-md bg-paper-dim p-4"><p className="text-sm">{label}</p><p className="font-semibold">{value}</p></div>)}
      </div>
      {stage === 1 && <button className={action + " mt-4"} type="button" onClick={() => advance(2)}>Run the independent cases</button>}
    </section>}
    {stage === 2 && <section className={frame} aria-labelledby="boundary-results">
      <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">03 · Same cases, two targets</p>
      <h2 id="boundary-results" ref={result} tabIndex={-1} className="mt-2 font-serif text-2xl font-semibold">{fixed ? "Fixed service meets all three expectations." : "The broken service fails two policy checks."}</h2>
      <p className="mt-2 max-w-3xl">The UI fake was seeded with the independent expectations. The sample service calculates its answer. Both return a valid boolean, so checking the response shape alone would miss the difference.</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        {rows.map(row => <article key={row.id} className="rounded-lg border border-paper-line bg-paper-dim p-4">
          <h3 className="font-semibold">Requested on day {row.requested}</h3>
          <p className="text-sm">{row.requested - row.delivered} days after delivery</p>
          <dl className="mt-3 space-y-2 text-sm">
            <div><dt className="font-semibold">Expected by policy</dt><dd>{eligibility(row.expected)}</dd></div>
            <div><dt className="font-semibold">UI fake</dt><dd>{eligibility(row.fake)} · {row.fakePass ? "Pass" : "Fail"}</dd></div>
            <div><dt className="font-semibold">Sample service</dt><dd>{eligibility(row.service)} · {row.servicePass ? "Pass" : "Fail"}</dd></div>
          </dl>
        </article>)}
      </div>
      {fixed && <p className="mt-4 max-w-3xl">The old generated test now disagrees on two cases. Fix its expected results from the policy, rather than changing working code to make that test green.</p>}
      <div className="mt-4 flex flex-wrap gap-4">
        <button className={action} type="button" onClick={() => {
          target.current = "result";
          setFixed(!fixed);
        }}>{fixed ? "Run the broken version" : "Test the fix"}</button>
        <button className={link} type="button" onClick={() => {
          setFixed(false); setChoice(""); advance(0);
        }}>Start over</button>
      </div>
    </section>}
    <section className={frame + " bg-paper-dim"} aria-labelledby="reuse-test">
      <h2 id="reuse-test" className="font-serif text-2xl font-semibold">Run this with your team</h2>
      <p className="mt-2">Write expected behavior before looking at the implementation. Run the same cases against your fake and your service. If the service wasn’t checked, say so.</p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <a className={link} download href="/green-test-trap/return-check.mjs">Download the offline Node script</a>
        <a className={link} download href="/green-test-trap/README.md">Download the CI recipe</a>
      </div>
    </section>
  </div>;
}
