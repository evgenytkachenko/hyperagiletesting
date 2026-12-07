"use client";

import {useRef, useState, type FormEvent} from "react";
import {incidents, inspectionBudget} from "../../../../workshops/incident-room/cases.mjs";
import {decisionMarkdown, inspect, reviewDecision} from "../../../../workshops/incident-room/engine.mjs";
import s from "./room.module.css";
import {InboxRegression} from "./regression";

type Review = ReturnType<typeof reviewDecision>;

function download(result: Review) {
  const href = URL.createObjectURL(new Blob([decisionMarkdown(result)], {type:"text/markdown;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = href;
  link.download = `incident-room-${result.incident.id}.md`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}

export function IncidentRoom() {
  const [incident, setIncident] = useState(incidents[0]);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [prior, setPrior] = useState<Review[]>([]);
  const [saved, setSaved] = useState(false);
  const brief = useRef<HTMLHeadingElement>(null);

  function reset(next = incident) {
    if (review) setPrior(earlier => [...earlier.filter(item => item.incident.id !== review.incident.id), review]);
    setIncident(next);
    setSelected([]);
    setAction("");
    setReview(null);
    setSaved(false);
    requestAnimationFrame(() => brief.current?.focus());
  }
  function commit(e: FormEvent) {
    e.preventDefault();
    if (review || !selected.length || !action) return;
    setReview(reviewDecision(incident.id, selected, action));
    requestAnimationFrame(() => document.getElementById("debrief-title")?.focus());
  }

  const previous = prior.find(item => item.incident.id === incident.id);

  return <div className={s.page}>
    <header className={s.hero}>
      <div className={s.mast}><span>Hyper-Agile Testing</span><a href="/tools">All tools</a></div>
      <p className={s.eyebrow}><i aria-hidden="true" /> Interactive tabletop</p>
      <h1>Incident Room</h1>
      <p>The dashboard looks healthy. The people using your product are telling you something else. Open up to three pieces of evidence and make the call.</p>
      <div className={s.tags}><span>Two scenarios</span><span>5 min solo / 15 min with a team</span><span>No account or live systems</span></div>
      <a href="#incident" className={s.primary}>Start the tabletop <span aria-hidden="true">↓</span></a>
    </header>
    <div className={s.workspace} id="incident">
      <aside className={s.sidebar} aria-label="Choose a scenario">
        <h2>Case files</h2>
        {incidents.map((item, index) => <button key={item.id} type="button" aria-pressed={item.id === incident.id}
          onClick={() => {if (item.id !== incident.id) reset(item);}} className={s.caseButton}>
          <span className={s.caseIndex}>0{index + 1} / {item.area}</span><strong>{item.title}</strong>
        </button>)}
        {prior.length > 0 && <p>Replay comparisons last until you close or reload the page.</p>}
        <p>These incidents are fictional. The evidence and outcomes are fixed so teammates can compare their decisions.</p>
        <details className={s.guide}><summary>Run it with your team</summary><ol>
          <li>Ask everyone what they’d investigate first.</li>
          <li>Spend four minutes choosing evidence together.</li>
          <li>Commit a response, then compare it with the debrief.</li>
          <li>Download the brief and write one recovery check for your own product.</li>
        </ol></details>
      </aside>
      <div className={s.main}>
        <section className={s.panel} aria-labelledby="brief-title">
          <p className={s.step}>01 / Read the alert</p>
          <h2 id="brief-title" ref={brief} tabIndex={-1}>{incident.title}</h2>
          <p>{incident.role} {incident.alert}</p>
          <div className={s.snapshot}>{incident.snapshot.map(stat => <div key={stat.label}>
            <span>{stat.label}</span><strong>{stat.value}</strong><small>{stat.note}</small>
          </div>)}</div>
          <p className={s.invariant}><strong>What must hold</strong> {incident.invariant}</p>
        </section>
        <section className={s.panel} aria-labelledby="inspect-title">
          <p className={s.step}>02 / Choose evidence</p>
          <h2 id="inspect-title">What would you check first?</h2>
          <p className={s.intro}>You have time to open up to three sources before responding. Choose the ones most likely to tell you whether the required behavior held.</p>
          <p aria-live="polite" className={s.budget}><span className={s.markers} aria-hidden="true">{Array.from({length: inspectionBudget}, (_, i) => <i key={i} data-spent={i < selected.length} />)}</span>
            {selected.length} of {inspectionBudget} sources opened{selected.length === inspectionBudget && ". Inspection limit reached."}
          </p>
          <div className={s.probes}>
            {incident.probes.map((probe, i) => {
              const seen = selected.includes(probe.id);
              const locked = !!review || selected.length === inspectionBudget;
              const label = seen ? "Opened" : locked ? "Not opened" : "Open evidence";
              return <article className={s.probe} data-open={seen} key={probe.id}>
                <h3><span>{String(i + 1).padStart(2, "0")}</span> {probe.label}</h3>
                <p>{probe.prompt}</p>
                {seen && <p className={s.observation} id={`source-${probe.id}`}>{probe.observation}</p>}
                <button className={s.secondary} type="button" aria-label={label + ": " + probe.label} aria-expanded={seen}
                  aria-controls={seen ? `source-${probe.id}` : undefined} aria-disabled={seen || locked}
                  onClick={() => {if (!seen && !locked) setSelected((current) => inspect(incident.id, current, probe.id));}}>
                  {label}
                </button>
              </article>;
            })}
          </div>
        </section>
        {!review && <form className={s.panel} onSubmit={commit}>
          <p className={s.step}>03 / Make the call</p>
          <fieldset className={s.actions}>
            <legend>What do you do now?</legend>
            {incident.actions.map((option) => <label key={option.id} className={s.option}>
              <input type="radio" name="response" value={option.id} checked={action === option.id} onChange={() => setAction(option.id)} />
              <span><strong>{option.label}</strong><small>{option.detail}</small></span>
            </label>)}
          </fieldset>
          <button className={s.primary} disabled={!selected.length || !action} type="submit">Commit and see debrief</button>
          {!selected.length && <p className={s.hint}>Open at least one source to commit a response.</p>}
        </form>}
        {review && <section className={s.panel + " " + s.debrief} aria-labelledby="debrief-title">
          <p className={s.step}>04 / Debrief</p>
          <h2 id="debrief-title" tabIndex={-1}>{review.assessment}</h2>
          <p><strong>Your call:</strong> {review.action.label}. {review.action.feedback}</p>
          <h3>What the evidence supports</h3>
          <div className={s.findings}>{incident.required.map(id => {
            const probe = incident.probes.find(item => item.id === id)!;
            const seen = selected.includes(id);
            return <article key={id}>
              <p className={s.step}>{seen ? "You opened this" : "Revealed in the debrief"}</p>
              <h4>{probe.label}</h4>
              {!seen && <p>{probe.observation}</p>}
              <p>{probe.meaning}</p>
            </article>;
          })}</div>
          {previous && <div className={s.compare}>
            <h3>Compare your attempts</h3>
            <div className={s.findings}>{[previous, review].map((result, index) => <article key={index}>
              <p className={s.step}>{index === 0 ? "Previous attempt" : "This attempt"}</p>
              <h4>{result.action.label}</h4>
              <p>{result.assessment}</p>
              <p>Opened: {result.selected.map(id => incident.probes.find(probe => probe.id === id)?.label).join(", ")}.</p>
            </article>)}</div>
          </div>}
          <h3>What to check before recovery</h3>
          <p>{incident.followup}</p>
          <p className={s.invariant}><strong>Still unknown</strong> {incident.limitation}</p>
          <div className={s.replay}>
            <button type="button" className={s.primary} onClick={() => {download(review); setSaved(true);}}>Download response brief</button>
            <button type="button" className={s.secondary} onClick={() => reset()}>Replay this case</button>
            <button type="button" className={s.secondary} onClick={() => reset(incidents.find(item => item.id !== incident.id)!)}>Try the other case</button>
          </div>
          {incident.id === "urgent-inbox" && <p className={s.hint}><a href="#regression-replay">Continue with the urgent-inbox regression check</a></p>}
          <p aria-live="polite" className={s.hint}>{saved ? "Brief prepared. Check your browser’s downloads." : "The brief includes the evidence you opened and what you’d verify next."}</p>
        </section>}
      </div>
    </div>
    <InboxRegression />
    <footer className={s.tail}>
      <h2>Turn the incident into a check</h2>
      <p>Take the failure you found and make it hard to miss in the next release.</p>
      <a href="/tools/test-design-lab">Design the next test</a>
      <a href="/tools/eval-monitoring">Investigate an eval signal</a>
    </footer>
  </div>;
}
