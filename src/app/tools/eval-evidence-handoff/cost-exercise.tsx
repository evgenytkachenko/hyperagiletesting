"use client";

import { useRef, useState, type FormEvent } from "react";
import { costExercise } from "./cost-engine.mjs";

type Row = ReturnType<typeof costExercise>[number];
const labels: Record<string, string> = { A: "Low-cost call", B: "Steadier setup", C: "High overall score" };
const panel = "min-w-0 rounded-lg border border-paper-line bg-white p-4";
const button = "min-h-11 rounded-md bg-ink-900 px-4 py-2 font-semibold text-white hover:bg-ink-700 focus-visible:outline-2 focus-visible:outline-offset-2";
const small = "text-sm text-ink-700";
const money = (micros: number) => (micros / 1_000_000).toLocaleString("en-US", {style:"currency", currency:"USD"});
const cents = (value: number | null) => value === null ? "Not available" : value.toFixed(2) + "¢";
const criterion = "The model interpreted the request correctly and the app offered a valid free slot.";

function CostCard({ row, reveal, showGate }: { row: Row, reveal: boolean, showGate: boolean }) {
  return <article className={panel}>
    <h3 className="font-serif text-xl font-semibold">{row.id} · {labels[row.id]}</h3>
    <dl className="mt-3 space-y-2 text-sm">
      <div className="flex flex-wrap justify-between gap-x-2"><dt>Model spend</dt><dd className="font-semibold">{row.spendMicros === null ? "Not available" : money(row.spendMicros)}</dd></div>
      <div className="flex flex-wrap justify-between gap-x-2"><dt>Calls including retries</dt><dd className="font-semibold">{row.calls} ({row.retries} retries)</dd></div>
      <div className="flex flex-wrap justify-between gap-x-2"><dt>Cost per call</dt><dd className="font-semibold">{cents(row.centsPerCall)}</dd></div>
      {reveal && <>
        <div className="flex flex-wrap justify-between gap-x-2 border-t border-paper-line pt-2"><dt>Verified tasks</dt><dd className="font-semibold">{row.verified} / {row.tasks}</dd></div>
        <div className="rounded-md bg-paper-dim p-3"><dt>Cost per verified task</dt><dd className="font-serif text-2xl font-semibold">{cents(row.centsPerVerified)}</dd></div>
        {showGate && <div className="flex flex-wrap justify-between gap-x-2"><dt>Strict deadline tasks</dt><dd className="font-semibold">{row.boundaryVerified} / {row.boundaryTasks}, {row.gate === "meets" ? "meets minimum" : row.gate === "misses" ? "below minimum" : "not evaluated"}</dd></div>}
      </>}
    </dl>
  </article>;
}

export function CostExercise() {
  const [guess, setGuess] = useState("");
  const [step, setStep] = useState(0);
  const reveal = useRef<HTMLHeadingElement>(null);
  const gate = useRef<HTMLHeadingElement>(null);
  const firstChoice = useRef<HTMLInputElement>(null);
  const minimum = 9;
  const rows = costExercise(minimum);
  const report = { schema:"haq-verified-task-cost-v1", data:"authored synthetic", currency:"USD", spendScope:"model only, including failed calls and retries", criterion, minimumDeadlineTasks:minimum, configurations:rows };
  const download = `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(report,null,2))}`;

  function showCosts(event: FormEvent) {
    event.preventDefault();
    setStep(1);
    requestAnimationFrame(() => reveal.current?.focus());
  }

  return <section id="cost-per-task" aria-labelledby="cost-per-task-title" className="scroll-mt-24 rounded-xl border border-paper-line bg-paper-dim p-4 sm:p-7">
    <p className="text-sm font-semibold uppercase tracking-wide text-ink-700">Five-minute exercise · Fictional data</p>
    <h2 id="cost-per-task-title" className="mt-2 font-serif text-3xl font-semibold">Which AI setup costs less per correct task?</h2>
    <p className="mt-3 max-w-3xl leading-relaxed">Three setups handle the same 100 Trust Calendar requests. Count each original request once, even if it took a retry. {criterion} Only then does a request count as verified.</p>
    <p className="mt-2 max-w-3xl leading-relaxed"><strong>The rule for moving forward:</strong> at least 9 of the 10 requests with a strict finish deadline must pass. That’s a practice rule, not a production approval.</p>
    <div className={`mt-5 grid gap-3 ${step === 2 ? "lg:grid-cols-3" : "sm:grid-cols-2"}`}>
      {rows.slice(0, step === 2 ? 3 : 2).map(row => <CostCard key={row.id} row={row} reveal={step >= 1} showGate={step === 2}/>)}
    </div>
    {step === 0 && <form className="mt-5" onSubmit={showCosts}>
      <fieldset>
        <legend className="font-semibold">Which costs less per verified task, A or B?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {["A","B"].map((id,index) => <label key={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-paper-line bg-white px-4">
            <input ref={index === 0 ? firstChoice : undefined} type="radio" required name="cost-prediction" value={id} checked={guess === id} onChange={() => setGuess(id)}/> Setup {id}
          </label>)}
        </div>
      </fieldset>
      <button className={button + " mt-3"} type="submit">Reveal cost per task</button>
    </form>}
    {step >= 1 && <div className="mt-5">
      <h3 ref={reveal} tabIndex={-1} className="font-serif text-xl font-semibold">B costs less per verified task</h3>
      <p className="mt-2 max-w-3xl">{guess === "B" ? "You picked B. " : "A is cheaper per call. "}Divide all model spend by verified tasks: A spent $8 on 60 successes; B spent $10 on 90. Keep the spend on retries and failures in the total.</p>
      {step === 1 && <button type="button" className={button + " mt-4"} onClick={() => {
        setStep(2);
        requestAnimationFrame(() => gate.current?.focus());
      }}>Check the deadline rule</button>}
    </div>}
    {step === 2 && <div className="mt-5 border-t border-paper-line pt-5">
      <h3 ref={gate} tabIndex={-1} className="font-serif text-xl font-semibold">Only B meets the deadline rule</h3>
      <p className="mt-2 max-w-3xl">C has the lowest cost per verified task and the highest overall score. It passes only 8 of the 10 strict deadline cases. B passes 9, so it’s the only setup that moves to the next round of testing.</p>
      <div className="mt-3 flex flex-wrap gap-x-5">
        <a download="verified-task-cost-exercise.json" href={download} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Download results and task records</a>
        <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => {
          setGuess("");
          setStep(0);
          requestAnimationFrame(() => firstChoice.current?.focus());
        }}>Start over</button>
      </div>
    </div>}
    <p className={small + " mt-3"}>Model spend only. No live model calls, provider prices, reviewer time or infrastructure costs. See the <a className="underline underline-offset-4" href="https://www.finops.org/framework/capabilities/unit-economics/">FinOps Foundation’s guide to unit economics</a> for the underlying idea.</p>
  </section>;
}
