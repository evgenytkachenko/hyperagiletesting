"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  buildPlan,
  changeTypes,
  checkoutExample,
  renderMarkdown,
  riskQuestions,
  type ChangeType,
  type Plan,
  type PlannerInput,
} from "./planner.mjs";

const blank: PlannerInput = { type: "own", change: "", audience: "", reach: "", impact: "", recovery: "", owner: "" };
const fieldClass = "block w-full rounded-lg border border-ink-500 bg-white px-3 py-2.5 text-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700";
const primaryClass = "inline-flex min-h-11 items-center justify-center rounded-full bg-gold-500 px-5 py-2.5 font-semibold text-charcoal-950 hover:bg-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-900";
const secondaryClass = "inline-flex min-h-11 items-center justify-center rounded-full border border-ink-700 px-4 py-2.5 font-semibold text-ink-900 hover:bg-paper-dim focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700";
const linkClass = "font-semibold text-ink-900 underline decoration-gold-600 underline-offset-4";
const cardClass = "rounded-xl border border-paper-line bg-white p-5 sm:p-7";

const questions = [
  ["reach", "How far could this change reach?"],
  ["impact", "What happens if it fails?"],
  ["recovery", "How easily can you recover?"],
] as const;

function listenForExample(listener: () => void) {
  window.addEventListener("popstate", listener);
  return () => window.removeEventListener("popstate", listener);
}

function isCheckoutExample() {
  return new URLSearchParams(window.location.search).get("example") === "checkout";
}

function noExampleOnServer() {
  return false;
}

export function ValidationPlanner() {
  const example = useSyncExternalStore(listenForExample, isCheckoutExample, noExampleOnServer);
  const [draft, setDraft] = useState<PlannerInput | null>(null);
  const input = draft ?? (example ? checkoutExample : blank);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const errorBox = useRef<HTMLParagraphElement>(null);
  const changeBox = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (plan) resultHeading.current?.focus();
  }, [plan]);
  useEffect(() => {
    if (error) errorBox.current?.focus();
  }, [error]);

  function setInput(next: PlannerInput) {
    setDraft(next);
    setPlan(null);
    setError("");
  }

  function update<K extends keyof PlannerInput>(key: K, value: PlannerInput[K]) {
    setInput({ ...input, [key]: value });
  }

  function applyExample() {
    setInput({ ...checkoutExample });
    changeBox.current?.focus();
  }

  function create() {
    try {
      setError("");
      setPlan(buildPlan(input));
    } catch (err) {
      setError(err instanceof Error ? err.message : "The plan could not be built.");
    }
  }

  function download() {
    if (!plan) return;
    const plainText = renderMarkdown(plan);
    const url = URL.createObjectURL(new Blob([plainText], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "hyper-agile-validation-plan.md";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <section aria-labelledby="change-heading" className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="change-heading" className="font-serif text-2xl font-semibold text-ink-900">Describe your change</h2>
          <button type="button" className={secondaryClass} onClick={applyExample}>Load checkout example</button>
        </div>
        <p className="mt-3 text-sm text-ink-700">Use a short, sanitized description. The planner does not send or save your answers. Download the plan before leaving.</p>
        <noscript><p className="mt-3 text-sm text-ink-700">The planner runs locally in your browser and requires JavaScript.</p></noscript>

        <div className="mt-6 grid gap-5">
          <label className="block font-semibold">
            Type of change
            <select value={input.type} onChange={(e) => update("type", e.target.value as ChangeType)} className={`mt-1 ${fieldClass}`}>
              {Object.entries(changeTypes).map(([key, value]) => <option key={key} value={key}>{value.name}</option>)}
            </select>
          </label>
          <label className="block font-semibold">
            What is changing?
            <input ref={changeBox} className={`mt-1 ${fieldClass}`} maxLength={120} required
              autoComplete="off" value={input.change} placeholder="Example: prevent duplicate orders on payment retry"
              onChange={(e) => update("change", e.target.value)} />
          </label>
          <label className="block font-semibold">
            Who could be affected?
            <input className={`mt-1 ${fieldClass}`} maxLength={160} required
              autoComplete="off" value={input.audience} placeholder="Example: Web and Android customers"
              onChange={(e) => update("audience", e.target.value)} />
          </label>
          {questions.map(([key, label]) => (
            <fieldset key={key} className="min-w-0 rounded-lg border border-paper-line px-3 pb-2">
              <legend className="px-2 font-semibold">{label}</legend>
              {Object.entries(riskQuestions[key]).map(([value, text]) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3 px-1 py-2 text-sm sm:text-base">
                  <input type="radio" className="size-4 shrink-0 accent-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-700"
                    name={key} value={value} checked={input[key] === value}
                    onChange={() => setInput({ ...input, [key]: value })} />
                  <span>{text}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <label className="block font-semibold">
            Release decision owner <span className="font-normal text-ink-700">(optional)</span>
            <input className={`mt-1 ${fieldClass}`} maxLength={100}
              autoComplete="off" value={input.owner} placeholder="Use a role or team name"
              onChange={(e) => update("owner", e.target.value)} />
          </label>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className={primaryClass} onClick={create}>Build my validation plan</button>
          <button type="button" className={secondaryClass} onClick={() => { setInput(blank); changeBox.current?.focus(); }}>Clear answers</button>
        </div>
        {error && <p ref={errorBox} tabIndex={-1} role="alert" className="mt-4 rounded-lg border border-red-800 bg-red-50 p-3 font-semibold text-red-900">{error}</p>}
      </section>

      <section aria-labelledby="plan-heading" className={`${cardClass} min-w-0 break-words`}>
        <h2 ref={resultHeading} tabIndex={-1} id="plan-heading" className="font-serif text-2xl font-semibold text-ink-900">Your validation plan</h2>
        {!plan ? (
          <>
            <p className="mt-3 text-ink-700">Add your own change or load the example. Your plan will show how much validation to do, the evidence to gather, and when to stop.</p>
            <ol className="mt-5 grid gap-3 border-y border-paper-line py-5 text-sm text-ink-700">
              <li><strong>01</strong> · Decide validation depth</li>
              <li><strong>02</strong> · Connect checks to evidence</li>
              <li><strong>03</strong> · Assign the decision and agree when to pause</li>
            </ol>
          </>
        ) : (
          <div className="mt-4">
            <p className="text-lg font-semibold text-ink-900">{plan.change}</p>
            <p className="mt-2 rounded-lg border border-gold-600 bg-gold-300/15 p-3 font-semibold text-ink-900">{plan.depth}</p>
            <p className="mt-3 text-sm text-ink-700">{plan.why}</p>
            <dl className="mt-4 grid gap-3 border-b border-paper-line pb-5 text-sm">
              <div><dt className="font-semibold">Who is affected</dt><dd>{plan.audience}</dd></div>
              <div><dt className="font-semibold">Release decision owner</dt><dd>{plan.owner}</dd></div>
            </dl>
            {plan.gaps.length > 0 && (
              <div className="mt-5 rounded-lg border border-gold-600 p-3">
                <h3 className="font-semibold">Clarify before customer exposure</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{plan.gaps.map((gap) => <li key={gap}>{gap}</li>)}</ul>
              </div>
            )}
            <h3 className="mt-5 font-serif text-xl font-semibold">What to check and keep</h3>
            <ol className="mt-3 grid gap-3 text-sm">
              {plan.checks.map(({ title, evidence }) => (
                <li key={title} className="rounded-lg bg-paper-dim p-3">
                  <h4 className="font-semibold">{title}</h4>
                  <p className="mt-1 leading-relaxed text-ink-700">{evidence}</p>
                </li>
              ))}
            </ol>
            <h3 className="mt-5 font-serif text-xl font-semibold">Exposure and pause criteria</h3>
            <p className="mt-2 text-sm leading-relaxed">{plan.rollout}</p>
            <p className="mt-2 text-sm font-semibold leading-relaxed">{plan.pause}</p>
            <h3 className="mt-5 font-serif text-xl font-semibold">After release</h3>
            <p className="mt-2 text-sm leading-relaxed">{plan.observe} Agree thresholds, observation windows, and an escalation path before rollout.</p>
            <button type="button" onClick={download} className={`mt-6 ${primaryClass}`}>Download validation plan (.md)</button>
            <p className="mt-2 text-sm text-ink-700">This is a draft for your team to review, not a release approval.</p>
            <p className="mt-4 text-sm"><Link href={plan.tool.href} prefetch={false} className={linkClass}>{plan.tool.label}</Link></p>
            <p className="mt-3 text-sm"><Link href="/book#inside-the-book" prefetch={false} className={linkClass}>In the book: Chapters {plan.chapters}</Link></p>
          </div>
        )}
      </section>
    </div>
  );
}
