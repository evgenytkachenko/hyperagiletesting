"use client";

import { useState } from "react";
import guide from "./guide.json";
import { matchingTerms } from "./search.mjs";

type Case = (typeof guide.cases)[number];
const link = "font-semibold text-ink-900 underline decoration-gold-600 decoration-2 underline-offset-4 hover:text-gold-600";
const tag = "text-xs font-semibold uppercase tracking-wider text-ink-700";

function QuickDecision({ card, onReadTerm }: { card: Case; onReadTerm: (id: string) => void }) {
  const [choice,setChoice] = useState<number | null>(null);
  const [answered,setAnswered] = useState(false);
  return (
    <article className="min-w-0 rounded-lg border border-paper-line bg-white p-5">
      <h3 className="font-serif text-xl font-semibold">{card.title}</h3>
      <p className="mt-2 leading-relaxed text-ink-700">{card.prompt}</p>
      <form className="mt-4" onSubmit={event => { event.preventDefault(); if(choice !== null) setAnswered(true); }}>
        <fieldset disabled={answered}>
          <legend className="sr-only">Your decision for {card.title}</legend>
          <div className="space-y-1">
            {card.options.map((option,i) => (
              <label key={option} className="flex min-h-11 items-center gap-3 rounded-md px-2 py-1.5 text-sm leading-relaxed has-checked:bg-paper-dim">
                <input type="radio" name={card.id} checked={choice===i} onChange={() => setChoice(i)} className="size-4 shrink-0 accent-ink-900" />
                <span>{option}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {!answered ? (
          <button type="submit" disabled={choice===null} className="mt-3 min-h-11 rounded-md bg-charcoal-950 px-4 py-2 text-sm font-semibold text-paper disabled:bg-paper-dim disabled:text-ink-700">Check my decision</button>
        ) : (
          <button type="button" onClick={() => { setChoice(null); setAnswered(false); }} className="mt-3 min-h-11 rounded-md border border-ink-500 px-4 py-2 text-sm font-semibold">Try again</button>
        )}
      </form>
      <div className="mt-2" role="status" aria-live="polite">
        {answered && <>
          <p className="font-semibold">{choice===card.answer ? "That’s right." : "Not quite."}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">{card.why}</p>
          <a className={link+" mt-2 inline-block text-sm"} href={"#"+card.term} onClick={event => { event.preventDefault(); onReadTerm(card.term); }}>Read the relevant term</a>
        </>}
      </div>
    </article>
  );
}

export function FieldGuide() {
  const [query,setQuery] = useState("");
  const [group,setGroup] = useState("");
  const results=matchingTerms(guide.terms,query,group);
  function revealTerm(id: string) {
    setGroup(""); setQuery("");
    window.requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      window.history.replaceState(window.history.state, "", "#"+id);
      target.scrollIntoView(); target.focus({preventScroll:true});
    });
  }
  return (
    <>
      <section id="find" aria-labelledby="find-heading" className="scroll-mt-28">
        <h2 id="find-heading" className="font-serif text-3xl font-semibold">Find a term</h2>
        <div className="mt-4 rounded-lg border border-paper-line bg-paper-dim p-4 sm:p-5">
          <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]">
            <label htmlFor="term-query" className="block text-sm font-semibold">
              Search the guide
              <input id="term-query" type="search" value={query} maxLength={120} autoComplete="off" placeholder="Try “p95”, “guardrail”, or “recall”"
                className="mt-2 block min-h-11 w-full rounded-md border border-ink-500 bg-white px-3 py-2" onChange={event=>setQuery(event.target.value)} />
            </label>
            <label htmlFor="term-group" className="block text-sm font-semibold">
              Topic
              <select id="term-group" value={group} className="mt-2 block min-h-11 w-full rounded-md border border-ink-500 bg-white px-3 py-2" onChange={event=>setGroup(event.target.value)}>
                <option value="">All topics</option>
                {guide.groups.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
            <button type="button" className="min-h-11 rounded-md border border-ink-500 px-4 py-2 text-sm font-semibold hover:bg-white" onClick={()=>{setGroup("");setQuery("");}}>Clear filters</button>
          </div>
          <p role="status" className="mt-3 text-sm text-ink-700">{results.length} of {guide.terms.length} terms</p>
        </div>
        {results.length===0 && <p className="mt-5 rounded-lg border border-paper-line p-4">No terms match that search. Try a shorter word or choose all topics.</p>}
      </section>
      {guide.groups.map(item=>{
        const terms=results.filter(result=>result.group===item.id);
        if(!terms.length)return null;
        return <section key={item.id} aria-labelledby={"group-"+item.id} className="mt-11">
          <h2 id={"group-"+item.id} className="font-serif text-3xl font-semibold">{item.name}</h2>
          <p className="mt-2 text-ink-700">{item.description}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {terms.map(term=><article key={term.id} id={term.id} tabIndex={-1} aria-labelledby={term.id+"-label"} className="min-w-0 scroll-mt-28 rounded-lg border border-paper-line bg-white p-5">
              <h3 id={term.id+"-label"} className="font-serif text-xl font-semibold">{term.term}</h3>
              <p className="mt-2 leading-relaxed">{term.definition}</p>
              <dl className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">
                <div><dt className={tag}>Example</dt><dd className="mt-0.5">{term.example}</dd></div>
                <div><dt className={tag}>Ask in a review</dt><dd className="mt-0.5">{term.ask}</dd></div>
                <div><dt className={tag}>Watch for</dt><dd className="mt-0.5">{term.avoid}</dd></div>
              </dl>
              <p className="mt-4"><a className={link+" text-sm"} href={term.href}>Practice {term.term.toLowerCase()} →</a></p>
            </article>)}
          </div>
        </section>;
      })}
      <section id="quick-decisions" aria-labelledby="quick-decisions-heading" className="my-10 scroll-mt-28 rounded-xl border border-paper-line bg-paper-dim p-4 sm:p-7">
        <p className={tag}>Four quick decisions</p>
        <h2 id="quick-decisions-heading" className="mt-2 font-serif text-3xl font-semibold">Try it before reading the answer</h2>
        <p className="mt-2 max-w-2xl leading-relaxed text-ink-700">These short examples use fictional evidence. Choose the conclusion you would put in a team review.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">{guide.cases.map(card=><QuickDecision key={card.id} card={card} onReadTerm={revealTerm} />)}</div>
      </section>
    </>
  );
}
