"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { fixture, projectRouting, summarizeRouting } from "./course-slices.mjs";

const { groups, total, passed, rate } = summarizeRouting(fixture.rows);
const pastShare = groups.exception.total / total;
const nextShare = 0.5;
const percentage = (n: number) => new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 1 }).format(n);
const captions = [
  ["Read the overall score", "Reveal group results"],
  ["Compare the two groups", "See the what-if question"],
  ["Make a prediction", "Reveal the projection"],
  ["Change the mix, not the evidence", "See what to investigate"],
  ["Decide where to look first", ""],
] as const;
const options = ["Go down", "Stay the same", "Go up"] as const;
const action = "min-h-11 rounded-md border border-ink-700 px-4 py-2 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";
const primary = action + " bg-charcoal-900 text-paper";
const line = "rounded-lg border border-paper-line bg-white p-4 sm:p-6";

function MixBar({ title, exceptionShare }: { title: string; exceptionShare: number }) {
  return <div>
    <p className="font-semibold">{title}</p>
    <div className="mt-2 flex h-3 rounded-full border border-paper-line" aria-hidden="true">
      <div className="rounded-l-full bg-charcoal-900" style={{ width: percentage(1 - exceptionShare) }} />
      <div className="rounded-r-full bg-gold-400" style={{ width: percentage(exceptionShare) }} />
    </div>
    <p className="mt-2 text-sm tabular-nums">{percentage(1 - exceptionShare)} routine · {percentage(exceptionShare)} exceptions</p>
  </div>;
}

export function CourseSlices() {
  const [stage, setStage] = useState(0);
  const [guess, setGuess] = useState<typeof options[number] | null>(null);
  const next = useRef<HTMLButtonElement>(null);
  const final = useRef<HTMLHeadingElement>(null);
  const max = captions.length - 1;
  const projected = stage >= 3 ? projectRouting(groups, nextShare) : null;

  function go(target: number) {
    const index = Math.max(0, Math.min(max, target));
    if (index === stage) return;
    setStage(index);
    requestAnimationFrame(() => index === max ? final.current?.focus() : next.current?.focus());
  }

  function keyboard(e: KeyboardEvent<HTMLElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
    if ((e.target as HTMLElement).closest("input, select, textarea, label, [contenteditable], [role=radiogroup]")) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      go(stage + (e.key === "ArrowRight" ? 1 : -1));
    }
  }

  return <div onKeyDown={keyboard} className="mt-6 space-y-5" aria-label="Email routing exercise">
    <p className="text-sm font-semibold text-ink-700">Step {stage + 1} of {max + 1} · {captions[stage][0]}</p>
    <div className="grid gap-3 sm:grid-cols-2">
      <div className={line}>
        <p className="text-sm font-semibold text-ink-700">Observed in the example</p>
        <p className="mt-1 font-serif text-4xl font-semibold tabular-nums">{percentage(rate!)}</p>
        <p className="text-sm text-ink-700">{passed} of {total} decisions matched their reference.</p>
      </div>
      <div className={line}>
        <MixBar title="Original inbox mix" exceptionShare={pastShare} />
      </div>
    </div>
    {stage >= 1 && <div className="grid gap-3 sm:grid-cols-2" aria-label="Group results">
      {(["routine", "exception"] as const).map(key => {
        const group = groups[key];
        return <div className={line} key={key}>
          <p className="font-semibold">{key === "routine" ? "Routine emails" : "Exceptions (need special handling)"}</p>
          <p className="mt-1 font-serif text-3xl font-semibold tabular-nums">{percentage(group.passed / group.total)} passed</p>
          <p className="text-sm text-ink-700">{group.passed} of {group.total} passed · {group.total - group.passed} failed</p>
        </div>;
      })}
    </div>}
    {stage === 1 && <p className="max-w-2xl text-ink-700">A <strong>slice</strong> is a group of cases with something in common. Both slices had five failures, but half the exceptions failed.</p>}
    {stage === 2 && <fieldset className={line}>
      <legend className="px-1 font-semibold">Suppose half of tomorrow’s emails are exceptions.</legend>
      <p>Keep both group pass rates unchanged. What happens to the overall pass rate?</p>
      <div role="radiogroup" aria-label="Predict the direction" className="mt-3 flex flex-wrap gap-2">
        {options.map(option => <label key={option} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-paper-line px-3 py-2 font-semibold focus-within:outline-2">
          <input name="course-mix-guess" type="radio" checked={guess === option} onChange={() => setGuess(option)} />{option}
        </label>)}
      </div>
    </fieldset>}
    {projected !== null && <div className={line} aria-label="Projection">
      <MixBar title="Hypothetical inbox mix" exceptionShare={nextShare} />
      <p className="mt-5 font-semibold">Projection with a 50/50 mix; group performance held constant.</p>
      <p className="mt-1 font-serif text-4xl font-semibold tabular-nums">{percentage(projected)} projected</p>
      <p className="mt-2 text-sm text-ink-700">½ × ({groups.routine.passed}/{groups.routine.total}) + ½ × ({groups.exception.passed}/{groups.exception.total})</p>
      <p className="mt-2 font-semibold">No new run. The group results above haven’t changed.</p>
      {guess && <p className="mt-2 text-sm text-ink-700">{guess === "Go down" ? "That’s right: " : "The rate actually goes down: "}exceptions now have more weight.</p>}
    </div>}
    {stage === max && <div className={line}>
      <h3 ref={final} tabIndex={-1} className="font-serif text-2xl font-semibold">Start with exceptions</h3>
      <p className="mt-2">Inspect the {groups.exception.total - groups.exception.passed} exceptions that failed. If the overall rate changes in a future run, check how common exceptions were and compare the pass rate within each group. Both can change.</p>
      <details className="mt-4">
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold underline decoration-gold-600 underline-offset-4">Inspect the failed exception decisions</summary>
        <ul className="space-y-1 text-sm">{fixture.rows.filter(r => r.group === "exception" && r.reference !== r.decision).map(r => <li key={r.id}>{r.id}: Expected human review; left in inbox.</li>)}</ul>
      </details>
    </div>}
    <div className="flex flex-wrap gap-2">
      {stage > 0 && <button type="button" className={action} onClick={() => go(stage - 1)}>Back</button>}
      {stage < max && <button type="button" ref={next} className={primary} onClick={() => go(stage + 1)}>{captions[stage][1]}</button>}
      {stage > 0 && <button type="button" className={action} onClick={() => { setGuess(null); go(0); }}>Reset</button>}
    </div>
    <p className="text-sm text-ink-700">Use the buttons, or focus a control and press ← / →. This example uses authored decisions, not live model results.</p>
  </div>;
}
