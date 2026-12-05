"use client";

import { useState } from "react";
import type { score } from "../../../../workshops/eval-slices/score.mjs";

type Row = {id: string; request: string; slice: string; expected: string; baseline: string; candidate: string};
const action = (key: string) => key === "clarify" ? "Ask for the time zone" : "Propose a time";
const metric = (x: number | null) => x === null ? "Not defined" : Math.round(x * 100) + "%";

export function SliceDemo({ report, examples }: { report: ReturnType<typeof score>; examples: Row[] }) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("missed");
  const {baseline, candidate, paired} = report;
  const rows = filter === "missed"
    ? examples.filter(c => c.slice === "ambiguity" && c.candidate !== c.expected)
    : examples.filter(c => c.slice === "standard" && c.candidate !== c.expected);
  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5">
        {([["Baseline", baseline], ["Candidate", candidate]] as const).map(([name, m]) => (
          <div key={name} className="rounded-lg border border-paper-line bg-white p-4 sm:p-6">
            <p className="font-semibold text-ink-700">{name}</p>
            <p className="mt-1 font-serif text-4xl font-semibold tabular-nums sm:text-5xl">{metric(m.total.correct / m.total.total)}</p>
            <p className="mt-1 text-sm text-ink-700">{m.total.correct} of {m.total.total} actions correct</p>
          </div>
        ))}
      </div>
      <p className="mt-5 text-lg font-semibold">Would you treat those two results as equivalent?</p>
      <button type="button" aria-expanded={open} aria-controls="scores-by-group" onClick={() => setOpen(!open)}
        className="mt-3 min-h-11 rounded-md bg-charcoal-900 px-4 py-2 font-semibold text-paper">{open ? "Hide the breakdown" : "Reveal what the average hides"}</button>
      <div id="scores-by-group" hidden={!open} className="mt-8 space-y-6">
        <div className="rounded-lg border border-paper-line bg-white px-4 py-5 sm:p-6">
          <h3 className="font-serif text-2xl font-semibold">Break down the same 100 cases</h3>
          <table className="mt-4 w-full text-left text-sm sm:text-base">
            <thead className="border-b border-paper-line"><tr><th scope="col" className="py-2 pr-2">Time zone</th><th scope="col" className="pr-2">Baseline</th><th scope="col">Candidate</th></tr></thead>
            <tbody className="divide-y divide-paper-line">
              {([["Explicit", baseline.standard, candidate.standard], ["Ambiguous", baseline.ambiguity, candidate.ambiguity]] as const).map(([name, a, b]) => (
                <tr key={name}><th scope="row" className="py-3 pr-2">{name}</th><td className="pr-2">{a.correct} / {a.total}</td><td>{b.correct} / {b.total}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 max-w-2xl leading-relaxed text-ink-700">The candidate fixed {paired.gains} ambiguous requests but introduced {paired.losses} unnecessary questions on clear requests. The overall score counts both mistakes the same way.</p>
        </div>
        <div className="rounded-lg border border-paper-line bg-white px-4 py-5 sm:p-6">
          <h3 className="font-serif text-2xl font-semibold">Look at the mistakes</h3>
          <label htmlFor="case-filter" className="mt-4 block text-sm font-semibold">Show candidate cases about</label>
          <select id="case-filter" value={filter} onChange={e => setFilter(e.target.value)}
            className="mt-2 min-h-11 w-full rounded-md border border-ink-500 bg-white px-2 text-sm sm:w-auto">
            <option value="missed">Missed clarifications</option><option value="extra">Unnecessary questions</option>
          </select>
          <ul className="mt-4 divide-y divide-paper-line">
            {rows.map(c => <li key={c.id} className="py-3">
              <p className="font-semibold">{c.request}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-700">{c.id} · Expected: {action(c.expected)}. Candidate: {action(c.candidate)}.</p>
            </li>)}
          </ul>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-paper-line bg-white p-5 sm:p-6">
            <h3 className="font-serif text-2xl font-semibold">Measure clarification</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-700">For these metrics, a case is positive if it requires clarification. These numbers describe the candidate.</p>
            <dl className="mt-3 space-y-3 text-sm">
              <div><dt className="font-semibold">Recall: {metric(candidate.recall)}</dt><dd className="text-ink-700">It caught {candidate.counts.tp} of {candidate.counts.tp + candidate.counts.fn} requests that needed a question.</dd></div>
              <div><dt className="font-semibold">Precision: {metric(candidate.precision)}</dt><dd className="text-ink-700">Of {candidate.counts.tp + candidate.counts.fp} times it asked, {candidate.counts.tp} questions were needed.</dd></div>
              <div><dt className="font-semibold">F1: {metric(candidate.f1)}</dt><dd className="text-ink-700">The harmonic mean of precision and recall.</dd></div>
            </dl>
          </div>
          <div className="rounded-lg border border-charcoal-line bg-charcoal-900 p-5 text-paper sm:p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Release rule for this exercise</p>
            <h3 className="mt-3 font-serif text-2xl font-semibold">Candidate: {candidate.gate}</h3>
            <p className="mt-3 leading-relaxed text-mist-300">The rule requires all {candidate.ambiguity.total} designated ambiguous cases to pass. The candidate missed {candidate.counts.fn}. It improved where it mattered, but an equal overall score doesn’t waive that requirement.</p>
            <p className="mt-3 text-sm text-mist-300">Next step: fix those two missed clarifications and rerun the full suite. Keep the unnecessary questions visible as regressions.</p>
          </div>
        </div>
      </div>
    </>
  );
}
