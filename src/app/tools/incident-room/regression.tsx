"use client";

import {useRef, useState} from "react";
import {policyLabels, policyReason, queue, releaseBrief, replayInbox, variants, workbenchRun} from "../../../../workshops/incident-room/inbox-regression.mjs";
import {gateFiles} from "../../../../workshops/inbox-release-gate/fixtures.mjs";
import s from "./room.module.css";

function save(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], {type}));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function InboxRegression() {
  const [variant, setVariant] = useState("incident");
  const [run, setRun] = useState<ReturnType<typeof replayInbox> | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const files = run ? gateFiles(run) : null;
  const label = variants.find(option => option.id === variant)?.label;
  const execute = () => {
    setRun(replayInbox(variant));
    requestAnimationFrame(() => heading.current?.focus());
  };

  return <section className={s.panel + " " + s.bridge} id="regression-replay" aria-labelledby="regression-title">
    <p className={s.step}>Follow-up lab / Urgent inbox</p>
    <h2 id="regression-title">Turn the incident into a regression test</h2>
    <p>The support assistant missed urgent account-recovery email. Before you put the routing change back into service, check that every urgent message reaches a person for review.</p>
    <p className={s.invariant}><strong>What you’ll replay</strong> The same 100 synthetic cases for both versions. Eight need urgent review. These are authored examples, not records from a real incident.</p>
    <fieldset className={s.actions}>
      <legend>Choose a candidate to compare</legend>
      {variants.map(option => <label key={option.id} className={s.option}>
        <input type="radio" name="candidate" value={option.id} checked={option.id === variant}
          onChange={() => {setVariant(option.id);setRun(null);}} />
        <span><strong>{option.label}</strong><small>{option.detail}</small></span>
      </label>)}
    </fieldset>
    <button type="button" className={s.primary} onClick={execute}>Run the paired regression check</button>
    {run && <div className={s.bridgeResult}>
      <p className={s.step}>{label} · practice release policy</p>
      <h3 tabIndex={-1} ref={heading}>{policyLabels[run.policy]}</h3>
      <p>{policyReason(run)}</p>
      <div className={s.snapshot}>
        <div><span>Previous version</span><strong>{run.baseline.passed}/{run.baseline.total}</strong><small>Correct destinations</small></div>
        <div><span>Candidate</span><strong>{run.candidate.passed}/{run.candidate.total}</strong><small>Verified correct{run.candidate.unresolved ? ` · ${run.candidate.unresolved} unverified` : ""}</small></div>
        <div><span>Urgent routes</span><strong>{run.urgent.passed}/{run.urgent.total}</strong><small>{run.urgent.failed} wrong · {run.urgent.unresolved} unverified</small></div>
      </div>
      <details className={s.routeTable} open>
        <summary>Inspect all eight urgent routes</summary>
        <table>
          <caption className="sr-only">Expected and observed destinations for urgent account-recovery email</caption>
          <thead><tr><th scope="col">Case</th><th scope="col">Expected</th><th scope="col">Candidate routed to</th><th scope="col">Check</th></tr></thead>
          <tbody>{run.comparison.filter(({candidate}) => candidate.critical).map(({candidate}) => <tr key={candidate.id}>
            <th scope="row">{candidate.id.replace("inbox.", "")}</th>
            <td>{queue[candidate.expected as keyof typeof queue]}</td>
            <td>{candidate.observed ? queue[candidate.observed as keyof typeof queue] : "No destination record"}</td>
            <td>{candidate.verdict === "PASS" ? "Pass" : candidate.verdict === "FAIL" ? "Fail" : "Unverified"}</td>
          </tr>)}</tbody>
        </table>
      </details>
      <p className={s.hint}>An urgent message in the ordinary inbox is a known failure. A missing destination record means we couldn’t verify where the message went. Either one keeps an urgent case from passing.</p>
      <h3>Take the evidence to release review</h3>
      <p>Download the two runs and import them into the <a href="/tools/eval-regression">Regression Workbench</a> as baseline and candidate. It pairs the same cases so you can inspect exactly what changed. The decision brief also records the urgent-case rule and what to verify next.</p>
      <div className={s.replay}>
        <button className={s.secondary} type="button" onClick={() => save("inbox-baseline.json",JSON.stringify(workbenchRun(run,"baseline"),null,2)+"\n","application/json")}>Download baseline JSON</button>
        <button className={s.secondary} type="button" onClick={() => save(`inbox-${run.variant}.json`,JSON.stringify(workbenchRun(run,"candidate"),null,2)+"\n","application/json")}>Download candidate JSON</button>
        <button className={s.primary} type="button" onClick={() => save(`inbox-${run.variant}-review.md`,releaseBrief(run),"text/markdown;charset=utf-8")}>Download release review</button>
      </div>
    </div>}
    <section className={s.bridgeResult} aria-labelledby="inbox-ci-title">
      <p className={s.step}>Take it to your team</p>
      <h3 id="inbox-ci-title">Make urgent routing a CI check</h3>
      <p>Keep the required destinations in a reviewed policy file. Export the destinations your test actually observed in a separate file. The check compares the two and stops on a wrong or missing urgent route.</p>
      <p>The starter kit includes all three synthetic candidates, a Node runner, tests, and a GitHub Actions example. It checks urgent routes only. A pass clears that one requirement for review.</p>
      <div className={s.replay}>
        <a className={s.secondary} href="/companion-assets/inbox-release-gate.zip" download>Download the CI starter kit</a>
        {files && <>
          <button className={s.secondary} type="button" onClick={() => save("inbox-policy.json",JSON.stringify(files.policy,null,2)+"\n","application/json")}>Download required routes</button>
          <button className={s.secondary} type="button" onClick={() => save(`inbox-${run?.variant}-observations.json`,JSON.stringify(files.evidence,null,2)+"\n","application/json")}>Download observed routes</button>
        </>}
      </div>
    </section>
  </section>;
}
