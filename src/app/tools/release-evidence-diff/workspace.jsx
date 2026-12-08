"use client";

import { useRef, useState } from "react";
import { comparePacket, MAX_BYTES, readPacket } from "../../../../public/release-evidence-diff/engine.mjs";
import example from "../../../../public/release-evidence-diff/example.json";

const states = {
  passed: ["Passed","border-emerald-700 bg-emerald-50 text-emerald-900"],
  failed: ["Failed","border-red-700 bg-red-50 text-red-900"],
  skipped: ["Skipped","border-amber-700 bg-amber-50 text-amber-950"],
  missing: ["Missing","border-slate-600 bg-slate-50 text-slate-900"],
  "wrong-target": ["Different target","border-amber-700 bg-amber-50 text-amber-950"],
  "wrong-revision": ["Earlier or different revision","border-amber-700 bg-amber-50 text-amber-950"],
};
const names = {
  "checkout.serial-retry":"Serial retry returns one order",
  "checkout.confirmation":"Browser shows the confirmation",
  "checkout.keyboard-flow":"Keyboard reveal and reset",
  "checkout.resume":"Retry after resuming on Android",
};
const nextStep = {
  passed:"This result covers the named check on the candidate.",
  failed:"Investigate the failure and rerun after the fix.",
  skipped:"Run the skipped check on the candidate.",
  missing:"Collect a result for this required check.",
  "wrong-target":"Rerun against the required target.",
  "wrong-revision":"Rerun against the candidate revision.",
};
const outcomes = {
  "required-checks-covered":["All named checks passed","Every required check has a passing result on the candidate revision and the specified target."],
  "failed-required-check":["A required check failed","At least one required check failed on the candidate and specified target. Review that failure before relying on this evidence."],
  "incomplete-evidence":["Candidate evidence is incomplete","Some required checks still need an applicable result. A pass on a previous build does not carry forward."],
};
const primary = "inline-flex min-h-11 items-center rounded-md bg-ink-900 px-4 py-2 font-semibold text-white hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2";
const secondary = "inline-flex min-h-11 items-center rounded-md border border-paper-line bg-white px-4 py-2 font-semibold text-ink-900 hover:bg-paper-dim focus-visible:outline-2 focus-visible:outline-offset-2";
const link = "inline-flex min-h-11 items-center font-semibold underline underline-offset-4";
const mono = "break-all font-mono text-xs";
const slug = "/release-evidence-diff/";

function Evidence({ entry }) {
  const [label, color] = states[entry.state];
  return <div>
    <span className={`inline-block rounded-full border px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>
    {entry.evidence && (entry.state === "wrong-revision" || entry.state === "wrong-target") && <p className="mt-2 break-words text-xs text-ink-700">
      {entry.state === "wrong-revision" ? <>Reported {entry.evidence.status} at <code className={mono}>{entry.evidence.revision}</code>.</> :
      entry.state === "wrong-target" ? <>Reported {entry.evidence.status} on <code className={mono}>{entry.evidence.target}</code>.</> : null}
    </p>}
  </div>;
}

export default function DiffWorkspace() {
  const [result, setResult] = useState(null);
  const [source, setSource] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const heading = useRef(null);
  const loadSequence = useRef(0);
  function display(input, label) {
    setResult(comparePacket(input));
    setSource(label);
    setError("");
    requestAnimationFrame(() => heading.current?.focus());
  }
  function loadExample() {
    ++loadSequence.current;
    setBusy(false);
    display(example, "Checkout worked example");
  }
  async function upload(event) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const sequence = ++loadSequence.current;
    setResult(null);
    setError("");
    setBusy(true);
    try {
      if (file.size > MAX_BYTES) throw new Error("File exceeds the 256 KiB limit.");
      const packet = readPacket(await file.text());
      if (sequence === loadSequence.current) display(packet, "Your local comparison");
    } catch (issue) {
      if (sequence === loadSequence.current) setError(issue instanceof Error ? issue.message : "Could not read the file.");
    } finally {
      if (sequence === loadSequence.current) setBusy(false);
    }
  }
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(result, null, 2) + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "release-evidence-diff.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  }
  const demo = source === "Checkout worked example";
  return <div className="space-y-8">
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="min-w-0 rounded-xl border border-paper-line bg-paper-dim p-5 sm:p-6" aria-labelledby="try-checkout-title">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-700">Worked example</p>
        <h2 id="try-checkout-title" className="mt-2 font-serif text-2xl font-semibold">Does yesterday’s pass count?</h2>
        <p className="mt-3 max-w-prose text-ink-700">A checkout retry check passed on the last build. The next build has its own confirmation result. Predict which results count towards the candidate before opening the comparison.</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          <button className={primary} type="button" onClick={loadExample}>Compare checkout reports</button>
          <a className={link} download href={slug + "example.json"}>Download example JSON</a>
        </div>
        <p className="mt-3 text-sm text-ink-700">One historical HTTP replay, plus a hypothetical candidate. The browser and Android entries are not site test claims.</p>
      </section>
      <section className="min-w-0 rounded-xl border border-paper-line bg-white p-5 sm:p-6" aria-labelledby="bring-reports-title">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-700">Use it with your team</p>
        <h2 id="bring-reports-title" className="mt-2 font-serif text-2xl font-semibold">Bring a comparison file</h2>
        <p className="mt-3 max-w-prose text-ink-700">Name your required checks and targets, then include a baseline and candidate report in the same JSON file. The revision on each result must match the run it claims to cover.</p>
        <label className="mt-4 block font-semibold" htmlFor="release-evidence-file">Import comparison file</label>
        <input className="mt-2 block min-h-11 w-full max-w-full rounded-md border border-paper-line bg-white p-2 text-sm" id="release-evidence-file" type="file" accept=".json,application/json" onChange={upload} aria-describedby="release-evidence-file-help"/>
        <p id="release-evidence-file-help" className="mt-2 text-sm text-ink-700">JSON, up to 256 KiB. Nothing is uploaded.</p>
        {busy && <p role="status" className="mt-2 text-sm">Reading comparison file…</p>}
        {error && <p role="alert" className="mt-2 rounded border border-red-700 bg-red-50 p-3 text-red-900">{error}</p>}
        <a className={link + " mt-1"} download href={slug + "FORMAT.md"}>Download the format guide</a>
      </section>
    </div>
    {result && <section className="min-w-0 rounded-xl border border-paper-line bg-white p-5 sm:p-6" aria-labelledby="evidence-result-heading">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-700">{source}</p>
      <h2 tabIndex={-1} ref={heading} id="evidence-result-heading" className="mt-2 font-serif text-3xl font-semibold">{outcomes[result.disposition][0]}</h2>
      <p className="mt-3 max-w-prose text-ink-700">{outcomes[result.disposition][1]} This is not release approval.</p>
      <div className="mt-4 flex flex-wrap gap-3 text-sm">
        <span className="rounded-full bg-paper-dim px-3 py-1"><strong>{result.counts.passed}/{result.rows.length}</strong> candidate checks passed</span>
        <span className="rounded-full bg-paper-dim px-3 py-1"><strong>{result.counts.failed}</strong> recorded failures</span>
        <span className="rounded-full bg-paper-dim px-3 py-1"><strong>{result.rows.length - result.counts.passed - result.counts.failed}</strong> need evidence</span>
      </div>
      <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="font-semibold">Baseline revision</dt><dd><code className={mono}>{result.baselineRevision}</code></dd></div>
        <div><dt className="font-semibold">Candidate revision</dt><dd><code className={mono}>{result.candidateRevision}</code></dd></div>
      </dl>
      <ul className="mt-5 space-y-3">
        {result.rows.map(row => <li key={row.id} className="rounded-lg border border-paper-line bg-paper-dim p-4">
          <h3 className="break-all font-semibold">{demo ? names[row.id] : row.id}</h3>
          <p className="mt-1 text-xs text-ink-700">Required target: <code className={mono}>{row.target}</code></p>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div className="min-w-0"><dt className="mb-1 text-sm font-semibold">Baseline</dt><dd><Evidence entry={row.baseline}/></dd></div>
            <div className="min-w-0"><dt className="mb-1 text-sm font-semibold">Candidate</dt><dd><Evidence entry={row.candidate}/></dd></div>
          </dl>
          <p className="mt-3 text-sm text-ink-700">{nextStep[row.candidate.state]}</p>
        </li>)}
      </ul>
      {(result.ignored.baseline.length > 0 || result.ignored.candidate.length > 0) && <p className="mt-4 text-sm text-ink-700">Ignored extra results outside your required list: {result.ignored.baseline.length} baseline, {result.ignored.candidate.length} candidate.</p>}
      {demo && <p className="mt-4 max-w-prose text-sm text-ink-700">The baseline HTTP result is from the <a className="font-semibold underline underline-offset-4" href="https://github.com/evgenytkachenko/hyperagiletesting/actions/runs/47910453992/attempts/2">published Checkout v27 CI run</a>. It covers a serial retry on a local HTTP service, not a real payment, browser, accessibility or Android check. Every candidate result shown here is fictional for practice.</p>}
      <button className={secondary + " mt-4"} type="button" onClick={download}>Download comparison report</button>
    </section>}
    <section className="rounded-xl border border-paper-line bg-paper-dim p-5" aria-labelledby="evidence-ci-title">
      <h2 id="evidence-ci-title" className="font-serif text-2xl font-semibold">Run the same comparison in CI</h2>
      <p className="mt-2 max-w-prose text-ink-700">Download both files into the same directory. The command exits nonzero if a named check is failed or missing applicable evidence. It checks your supplied records; it does not authenticate them.</p>
      <p className="mt-3 break-all rounded bg-white p-3"><code>node compare.mjs comparison.json</code></p>
      <div className="mt-2 flex flex-wrap gap-x-5">
        <a className={link} download href={slug + "compare.mjs"}>Download CLI</a>
        <a className={link} download href={slug + "engine.mjs"}>Download comparison engine</a>
      </div>
    </section>
  </div>;
}
