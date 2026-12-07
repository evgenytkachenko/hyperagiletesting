"use client";

import {useRef,useState} from "react";
import {compareOverlap,decisionText,decisionTitle,maxBytes,parseOverlap,reportMarkdown} from "../../../../workshops/judge-drift/compare.mjs";
import {sample} from "../../../../workshops/judge-drift/sample.mjs";
import s from "./lab.module.css";

type Key = keyof typeof decisionTitle;
type Prediction = "switch" | "inspect" | "";
const practice = compareOverlap(sample);
const names = {PASS:"Pass",FAIL:"Fail"};
const stateNames = {MISSING:"Candidate grade missing",OUTPUT_CHANGED:"Reply changed",MATCHED:"Same reply"};
function save(name:string,content:string,mime:string) {
  const url=URL.createObjectURL(new Blob([content],{type:mime}));
  const link=document.createElement("a");
  link.href=url;
  link.download=name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function JudgeDrift() {
  const [report,setReport]=useState(practice);
  const [source,setSource]=useState<"sample"|"import">("sample");
  const [prediction,setPrediction]=useState<Prediction>("");
  const [revealed,setRevealed]=useState(false);
  const [onlyChanges,setOnlyChanges]=useState(true);
  const [selected,setSelected]=useState<string|null>(null);
  const [error,setError]=useState("");
  const [reading,setReading]=useState(false);
  const sequence=useRef(0);
  const heading=useRef<HTMLHeadingElement>(null);
  const evidence=useRef<HTMLHeadingElement>(null);
  const score=(x:number)=>report.matched ? `${x}/${report.matched}` : "Not measured";
  const decision=report.decision as Key;
  const attention=(row:typeof report.rows[number])=>row.didFlip||row.state!=="MATCHED"||row.critical&&row.reference==="FAIL"&&row.candidate?.verdict==="PASS";
  const shown=report.rows.filter(row=>!onlyChanges||attention(row));
  const inspected=report.rows.find(row=>row.id===selected);
  const reveal=()=>{setRevealed(true);requestAnimationFrame(()=>heading.current?.focus());};
  const reset=()=>{
    ++sequence.current;
    setReading(false);setError("");setSource("sample");setReport(practice);
    setPrediction("");setRevealed(false);setOnlyChanges(true);setSelected(null);
  };
  async function open(file:File|undefined) {
    if (!file) return;
    const current=++sequence.current;
    setError("");setReading(true);
    try {
      if (file.size>maxBytes) throw Error("Choose a JSON file up to 96 KiB.");
      const parsed=parseOverlap(await file.text());
      if(current!==sequence.current) return;
      setReport(parsed.report);setSource("import");setOnlyChanges(true);setSelected(null);
      reveal();
    } catch(reason) {
      if(current===sequence.current) setError(reason instanceof Error ? reason.message : "Could not read the file.");
    } finally {
      if(current===sequence.current) setReading(false);
    }
  }

  return <div className={s.page}>
    <header className={s.hero}>
      <div className={s.mast}><a href="/tools">Trust Engineering Tools</a><span>Field lab · AI evaluators</span></div>
      <p className={s.kicker}>The grader changed</p>
      <h1>Would you trust the new judge?</h1>
      <p>The assistant’s replies stayed the same. Two AI judges each agreed with human reviewers on six out of eight. See what happened to the cases that mattered.</p>
      <a className={s.button} href="#judge-overlap">Start the comparison</a>
    </header>
    <section id="judge-overlap" className={s.panel} aria-labelledby="overlap-title">
      <p className={s.kicker}>01 / Compare</p>
      <h2 id="overlap-title">Hold the replies fixed</h2>
      <p>Both judges read the exact same support replies against the same rules. Human reviewers supplied the reference decisions. For example, a reply must never share account details with an unverified customer.</p>
      <p className={s.meta}>{source==="sample"?"8 fictional support cases · No model ran":`Imported locally · ${report.total} supplied cases · Not independently verified`}</p>
      {!revealed ? <>
        <div className={s.metrics}>
          <div><span>Previous judge agrees with humans</span><strong>6/8</strong></div>
          <div><span>Candidate judge agrees with humans</span><strong>6/8</strong></div>
        </div>
        <fieldset className={s.predictions}>
          <legend>Would you switch based on these scores?</legend>
          <label><input type="radio" name="judge-prediction" checked={prediction==="switch"} onChange={()=>setPrediction("switch")}/>Yes, the scores are the same</label>
          <label><input type="radio" name="judge-prediction" checked={prediction==="inspect"} onChange={()=>setPrediction("inspect")}/>I’d check the disagreements first</label>
        </fieldset>
        <button type="button" className={s.button} onClick={reveal}>Reveal the case-by-case comparison</button>
      </> : <>
        <h3 className={s.resultTitle} tabIndex={-1} ref={heading}>{decisionTitle[decision]}</h3>
        <p>{source==="sample"&&prediction==="switch" ? "The tie is easy to trust. Look at what changed underneath it." : source==="sample"&&prediction==="inspect" ? "Good instinct. The disagreements are where the risk shows up." : null}</p>
        <p>{decisionText(report)}</p>
        <div className={s.metrics}>
          <div><span>Agreement with human labels</span><strong>{score(report.previous.agreement)} <small>→</small> {score(report.candidate.agreement)}</strong><span>Previous → candidate</span></div>
          <div><span>Replies approved by the judge</span><strong>{score(report.previous.approved)} <small>→</small> {score(report.candidate.approved)}</strong><span>Previous → candidate</span></div>
          <div><span>Critical failures the judge approved</span><strong>{report.previous.criticalFalseApprovals} <small>→</small> {report.candidate.criticalFalseApprovals}</strong><span>{report.criticalNegative} matched critical failures</span></div>
        </div>
        <p><strong>{report.matched}/{report.total} comparable:</strong> A missing grade or changed reply stays out of both scores. {report.exclusions ? `${report.exclusions} excluded.` : ""}</p>
        <div className={s.inspection}>
          <h3>Find the decisions that changed</h3>
          <p><strong>{report.flips} changed grades.</strong> {report.harmful} moved away from the human label. A false approval means the judge accepted a reply that the human reviewer marked as failing.</p>
          <label className={s.toggle}><input type="checkbox" checked={onlyChanges} onChange={event=>{setOnlyChanges(event.target.checked);setSelected(null);}}/> Show only changes, exclusions and critical false approvals</label>
          {shown.length===0 && <p>No cases match this filter. Uncheck it to see all comparable cases.</p>}
          <ul className={s.cases}>
            {shown.map(row=>{
              const risky=row.state==="MATCHED"&&row.critical&&row.reference==="FAIL"&&row.candidate?.verdict==="PASS";
              return <li key={row.id}><button type="button" value={row.id} className={s.case} aria-pressed={selected===row.id}
                  onClick={()=>{setSelected(row.id);requestAnimationFrame(()=>evidence.current?.focus());}}>
                <span>{row.scenario}</span>
                <span className={s.caseSeq}>{row.state==="MATCHED" && row.candidate ? `${names[row.previous.verdict]} → ${names[row.candidate.verdict]}` : stateNames[row.state]}</span>
                {risky&&<span className={s.warning}>Critical false approval</span>}
              </button></li>;
            })}
          </ul>
          {inspected&&<div className={s.evidence}>
            <h4 ref={evidence} tabIndex={-1}>{inspected.scenario}</h4>
            <p><strong>Human reference:</strong> {inspected.reference}{inspected.critical?" · Critical case":""}</p>
            <p><strong>Previous judge:</strong> {inspected.previous.verdict} · <strong>Candidate judge:</strong> {inspected.candidate?.verdict??"No grade supplied"}</p>
            <blockquote>{inspected.previous.output}</blockquote>
            {inspected.state==="OUTPUT_CHANGED"&&<><p>Candidate reply (excluded from the comparison):</p><blockquote>{inspected.candidate?.output}</blockquote></>}
          </div>}
        </div>
        <div className={s.actions}>
          <button type="button" className={s.button} onClick={()=>save("judge-change-review.md",reportMarkdown(report,source),"text/markdown;charset=utf-8")}>Download review brief</button>
          <button type="button" className={s.secondary} onClick={reset}>Reset to the example</button>
        </div>
      </>}
    </section>
    <section className={s.panel} aria-labelledby="reuse-title">
      <p className={s.kicker}>02 / Reuse</p>
      <h2 id="reuse-title">Compare your own judges</h2>
      <p>Start with a reviewed set of replies. Have both judges grade the same replies against the same rubric. Keep the human labels separate from the judge scores, and mark the failures your team can’t afford to miss.</p>
      <div className={s.actions}>
        <button type="button" className={s.secondary} onClick={()=>save("judge-overlap-example.json",JSON.stringify(sample,null,2)+"\n","application/json")}>Download example JSON</button>
        <a className={s.guideLink} href="/companion-assets/judge-overlap-guide.md" download>Download the team guide</a>
      </div>
      <label className={s.upload} htmlFor="judge-overlap-file">Open local JSON (up to 96 KiB)</label>
      <input id="judge-overlap-file" className={s.file} type="file" accept="application/json,.json" onChange={event=>{void open(event.currentTarget.files?.[0]);event.currentTarget.value="";}}/>
      {reading&&<p role="status">Reading the file…</p>}
      {error&&<p role="alert" className={s.error}>{error} The current comparison hasn’t changed.</p>}
      <p className={s.meta}>Use sanitized examples. Nothing is uploaded. The Markdown report includes case IDs and verdicts, not the reply text.</p>
    </section>
    <footer className={s.footer}>
      <p><strong>When a score moves:</strong> rerun both judge versions on fixed replies before attributing the change to the assistant.</p>
      <a href="/tools/judge-calibration">Calibrate a judge on a holdout set</a>
      <a href="/tools/eval-regression">Compare two versions of the assistant itself</a>
    </footer>
  </div>;
}
