"use client";
import {useEffect, useState} from "react";
import {assess, questions, evidenceLimit, readAssessment, rubricVersion} from "./assessment.mjs";
import {parseReport, compareAssessments} from "./comparison.mjs";
import styles from "./assessment.module.css";
import shell from "../preview.module.css";

const storageKey = "hyper-agile:maturity-assessment";
const levels = ["0 · Not in place", "1 · Occasional", "2 · Routine", "3 · Reviewed and improved"];
const days = ["By day 30", "By day 60", "By day 90"];

function download(name, type, text) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Assessment() {
  const [answers, setAnswers] = useState({});
  const [ready, setReady] = useState(false);
  const [storage, setStorage] = useState(true);
  const [notice, setNotice] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [baseline, setBaseline] = useState(null);
  const [baselineNotice, setBaselineNotice] = useState("");
  const result = assess(answers);
  const comparison = baseline === null ? null : compareAssessments(baseline, answers);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setAnswers(readAssessment(window.localStorage.getItem(storageKey)));
      } catch {
        setStorage(false);
      }
      setReady(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  function apply(next, message) {
    setAnswers(next);
    setNotice(message);
    try {
      if (Object.keys(next).length) localStorage.setItem(storageKey, JSON.stringify({version:rubricVersion, answers:next}));
      else localStorage.removeItem(storageKey);
      setStorage(true);
    } catch {
      setStorage(false);
    }
  }

  function change(id, patch) {
    apply({...answers, [id]:{level:null, evidence:"", ...answers[id], ...patch}}, "");
  }

  async function importReport(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      if (file.size > 40_000) throw new Error();
      const next = parseReport(await file.text());
      apply(next, "Report loaded. The plan was recalculated from its answers.");
    } catch {
      setNotice("That file was not a supported assessment report. Your answers were kept.");
    }
  }

  async function importBaseline(event) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    try {
      if (file.size > 40_000) throw new Error("Report too large");
      setBaseline(parseReport(await file.text()));
      setBaselineNotice("Baseline loaded for comparison only. Your current answers were not changed.");
    } catch {
      setBaselineNotice("Unable to read that report. Any existing baseline and current answers were kept.");
    }
  }

  function saveReport() {
    download("hyper-agile-maturity-assessment.json", "application/json",
      JSON.stringify({version:rubricVersion, kind:"framework-self-assessment", answers, result, ...(comparison ? {comparison} : {})}, null, 2));
  }

  return <article className={shell.page + " " + styles.workspace}>
    <div className={shell.hero}>
      <span className={shell.mark}>Hyper-Agile Quality Engineering · Team exercise</span>
      <h1>Where should your team invest next?</h1>
      <p className={shell.description}>Assess one team using its recent work. Get a 30/60/90-day plan that shows which answers led to each action.</p>
      <p className={shell.privacy}>A framework-based self-assessment, not an industry benchmark, audit, or certification. Use short, sanitized references. Notes stay in this browser unless you export them.</p>
    </div>
    <div className={styles.controls}>
      <details>
        <summary>How scoring works</summary>
        <p>Each answer earns 0–3 points before weighting. Within each pillar, the main behavior has weight 2 and the supporting behavior has weight 1. The score is earned weighted points divided by possible weighted points for assessed answers. Unknowns are excluded and shown separately as coverage. Notes support the discussion; entering a note does not change a score or verify a claim.</p>
        <p>Improvement priority is weight × (3 − selected level), with ties kept in questionnaire order. Unknowns are a list to investigate, not assumed failures. The plan develops the highest known gap first; its owners are suggestions.</p>
      </details>
      {confirmReset ? <div className={styles.buttons}><span>Clear all saved ratings and notes?</span><button type="button" onClick={() => {apply({}, "Assessment reset."); setBaseline(null); setBaselineNotice(""); setConfirmReset(false);}}>Clear saved answers</button><button type="button" onClick={() => setConfirmReset(false)}>Keep answers</button></div> : <div className={styles.buttons}>
        <button type="button" disabled={!ready} onClick={saveReport}>Export JSON</button>
        <button type="button" onClick={() => window.print()}>Print report</button>
        <button type="button" disabled={!ready || !Object.keys(answers).length} onClick={() => setConfirmReset(true)}>Reset</button>
        <label className={styles.import}>Restore a report <input type="file" accept=".json,application/json" onChange={importReport} disabled={!ready}/></label>
      </div>}
      <div className={styles.buttons}>
        <label className={styles.import}>Compare with an earlier report <input type="file" accept=".json,application/json" onChange={importBaseline} disabled={!ready}/></label>
        {baseline !== null && <button type="button" onClick={()=>{setBaseline(null);setBaselineNotice("Baseline removed.");}}>Remove baseline</button>}
      </div>
      <p className={styles.muted} role="status">{baselineNotice || "Optional: load a previous report to compare progress without replacing your current answers."}</p>
      <a className={styles.jump} href="#maturity-report">Jump to your assessment</a>
      <p role="status">{notice || (storage ? (ready ? "Changes are saved in this browser." : "Loading saved answers…") : "Browser storage is unavailable. Export to keep your answers.")}</p>
    </div>
    <div className={styles.layout}>
      <section className={styles.form} aria-label="Assess team behaviors">
        {result.pillars.map((pillar, index) => <section key={pillar.name} className={styles.panel}>
          <h2>{pillar.name}</h2>
          {questions.filter(q => q.pillar === index).map(q => <fieldset className={styles.question} key={q.id} disabled={!ready}>
            <legend>{q.prompt}</legend>
            <p className={styles.muted}>Scoring weight: {q.weight}</p>
            <div className={styles.options}>
              <label><input type="radio" name={q.id} checked={answers[q.id]?.level == null} onChange={() => change(q.id, {level:null})}/>
                <span><strong>Unknown / not assessed</strong> · I don’t have enough information.</span></label>
              {q.anchors.map((anchor, i) => <label key={anchor}>
                <input type="radio" name={q.id} checked={answers[q.id]?.level === i} onChange={() => change(q.id, {level:i})}/>
                <span><strong>{levels[i]}</strong> · {anchor}</span>
              </label>)}
            </div>
            <label className={styles.note}>Evidence note (optional)
              <textarea maxLength={evidenceLimit} rows={2} value={answers[q.id]?.evidence ?? ""} placeholder={q.evidence} onChange={e => change(q.id, {evidence:e.target.value})}/>
            </label>
          </fieldset>)}
        </section>)}
      </section>
      <section aria-label="Assessment report" id="maturity-report" className={styles.report}>
        <div className={styles.panel}>
          <h2>Your assessment</h2>
          <p className={styles.muted}>{result.known} of {result.total} behaviors assessed. Low coverage means the score describes only the answers provided.</p>
          <dl className={styles.metrics}>
            {result.pillars.map(p => <div key={p.name}><dt>{p.name}</dt><dd><strong>{p.score === null ? "Not assessed" : p.score + "%"}</strong><span>{p.known}/{p.total} assessed{p.available ? " · " + p.points + "/" + p.available + " weighted points · " + p.notes + " with notes" : ""}</span></dd></div>)}
          </dl>
        </div>
        {comparison && <div className={styles.panel}>
          <h2>Progress since baseline</h2>
          <p className={styles.muted}>Only behaviors rated in both reports count. Compare the same team and scope. A change in self-reported maturity is not proof of improvement.</p>
          <p><strong>{comparison.comparable}/{comparison.total} comparable behaviors</strong></p>
          {comparison.deltaPoints === null ? <p>No matching ratings yet.</p> : <p>Weighted score change: <strong>{comparison.deltaPoints > 0 ? "+" : ""}{comparison.deltaPoints.toFixed(1)} percentage points</strong> · {comparison.improved} improved · {comparison.declined} declined · {comparison.unchanged} unchanged</p>}
          <ul className={styles.gaps}>{comparison.rows.map(q=><li key={q.id}>{q.prompt}<br/><span className={styles.muted}>{q.before ?? "Unknown"} → {q.after ?? "Unknown"}{q.delta === null ? " · Not comparable" : ""}</span></li>)}</ul>
          <p className={styles.muted}>The baseline is held only in this session. Export JSON to retain the comparison.</p>
        </div>}
        <div className={styles.panel}>
          <h2>30/60/90-day plan</h2>
          {result.gaps.length ? <>
            <p className={styles.muted}>Start with the highest known gap. Confirm the proposed owner and the evidence with the team.</p>
            <p><strong>{result.gaps[0].prompt}</strong></p>
            <p className={styles.muted}>You selected: {levels[result.gaps[0].level]}. Priority {result.gaps[0].priority} ({result.gaps[0].weight} × (3 − {result.gaps[0].level})).</p>
            <p className={styles.muted}>{result.gaps[0].note ? "Your note: " + result.gaps[0].note : "Evidence to check: " + result.gaps[0].evidence}</p>
            <ol className={styles.plan}>{result.gaps[0].actions.map((action, i) => <li key={action}><strong>{days[i]}</strong><p>{action}</p><p className={styles.muted}>Proposed owner: {result.gaps[0].owner}</p></li>)}</ol>
            {!!result.gaps.slice(1).length && <><h3>Other improvements, in priority order</h3><ol className={styles.gaps}>{result.gaps.slice(1).map(q => <li key={q.id}>{q.prompt} <span className={styles.muted}>· Priority {q.priority} · {levels[q.level]}</span></li>)}</ol></>}
          </> : <p>{result.known ? "No gaps were reported in assessed behaviors. Check the evidence and investigate any remaining unknowns." : "Assess a behavior to see a recommendation. Start with an area where the team has concrete evidence."}</p>}
        </div>
        {!!result.unknowns.length && <div className={styles.panel}>
          <h2>Evidence to gather</h2>
          <p className={styles.muted}>These questions could change your priorities once answered.</p>
          <ul className={styles.gaps}>{result.unknowns.map(q => <li key={q.id}><strong>{q.prompt}</strong><br/>{q.evidence}</li>)}</ul>
        </div>}
        <details className={styles.panel} open>
          <summary>Answer and evidence record</summary>
          <ul className={styles.gaps}>{result.rows.map(q => <li key={q.id}><strong>{q.prompt}</strong><br/>{q.level === null ? "Not assessed" : levels[q.level]}{q.note ? " · " + q.note : ""}</li>)}</ul>
        </details>
      </section>
    </div>
  </article>;
}
