"use client";

import { useState } from "react";

type Counts = { errors: number; requests: number };
type Result = { decision: string; findings: {code: string; message: string; subject: string; owner: string}[] };
type Data = {
  release: {commit: string};
  checkpoint: number;
  groupTotals: Counts;
  android: { candidate: Counts; control: Counts; commit: string };
  previousCommit: string;
  policy: {minCandidate: number; minControl: number; maxErrorBps: number; maxIncreaseBps: number};
  decisions: {bound: Result[]; previous: Result[]};
};

const pct = ({errors, requests}: Counts) => (100 * errors / requests).toFixed(2) + "%";
const count = ({errors, requests}: Counts) => errors.toLocaleString("en-US") + " / " + requests.toLocaleString("en-US");
const labels = { ADVANCE: "Widen", HOLD: "Hold", ROLLBACK: "Recommend rollback" };
type Choice = keyof typeof labels;
const facts = (decision: string) => decision === "ROLLBACK"
  ? "Android exceeds both the error ceiling and the allowed increase over control. The overall average hid the problem."
  : "The Android counts are real within this fictional scenario, but they belong to another build. Stop widening and get readings for the current build before deciding.";

export function EvidenceReveal({ data }: { data: Data }) {
  const [variant, setVariant] = useState<"bound" | "previous">("bound");
  const [guess, setGuess] = useState<Choice | "">("");
  const [revealed, show] = useState(false);
  const [testedFirst, markFirst] = useState(false);
  const result = data.decisions[variant][1];
  const actualCommit = variant === "bound" ? data.android.commit : data.previousCommit;
  return (
    <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
        <h3 className="font-serif text-xl font-semibold">At {data.checkpoint}% exposure</h3>
        <dl className="mt-4 divide-y divide-paper-line">
          {([["All candidate traffic", data.groupTotals], ["Android candidate", data.android.candidate], ["Android control", data.android.control]] as const).map(([label, values]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-3">
              <dt className="text-sm text-ink-700">{label}<span className="mt-1 block">{count(values)} errors / requests</span></dt>
              <dd className="font-mono text-xl font-semibold tabular-nums text-ink-900">{pct(values)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm leading-relaxed text-ink-700">
          The policy checks each required group separately: at least {data.policy.minCandidate} candidate and {data.policy.minControl} control requests, at most {data.policy.maxErrorBps / 100}% errors, and no more than {data.policy.maxIncreaseBps / 100} percentage points above control.
        </p>
      </div>
      <div className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
        <label className="block font-semibold text-ink-900" htmlFor="signal-origin">Which build supplied the Android reading?</label>
        <select id="signal-origin" className="mt-2 min-h-11 w-full rounded-md border border-ink-500 bg-white px-2 text-sm text-ink-900" value={variant}
          onChange={e => {setVariant(e.target.value === "previous" ? "previous" : "bound"); setGuess(""); show(false);}}>
          <option value="bound">The build we’re rolling out</option>
          <option value="previous">A previous build</option>
        </select>
        <p className="mt-3 text-sm text-ink-700">Candidate: <code>{data.release.commit.slice(0, 8)}</code> · Android reading: <code>{actualCommit.slice(0, 8)}</code></p>
        <form className="mt-5" onSubmit={e => {e.preventDefault(); if (guess) {show(true); if (variant === "bound") markFirst(true);}}}>
          <fieldset>
            <legend className="font-semibold text-ink-900">What would you recommend?</legend>
            <div className="mt-2 flex flex-wrap gap-x-4">
              {(Object.entries(labels) as [Choice, string][]).map(([key, label]) => (
                <label key={key} className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <input type="radio" name="decision" value={key} checked={guess === key}
                    onChange={() => {setGuess(key); show(false);}} className="accent-gold-600" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" disabled={!guess} className="mt-3 min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper disabled:opacity-55">Check my decision</button>
        </form>
        <div aria-live="polite" aria-atomic="true">
          {revealed && <div className="mt-4 rounded-md border border-paper-line bg-paper-dim p-4 text-sm leading-relaxed text-ink-900">
            <p><strong>{guess === result.decision ? "That’s the policy’s call." : "The policy makes a different call."} {(labels as Record<string, string>)[result.decision]}.</strong></p>
            <p className="mt-1">{facts(result.decision)}</p>
            {variant === "bound" && <p className="mt-2">Now switch to <strong>A previous build</strong>. The numbers won’t move. Will your decision?</p>}
            {variant === "previous" && testedFirst && <p className="mt-2">Same traffic counts, different recommendation. This is why your release evidence needs to identify the build it measured.</p>}
          </div>}
        </div>
      </div>
    </div>
  );
}
