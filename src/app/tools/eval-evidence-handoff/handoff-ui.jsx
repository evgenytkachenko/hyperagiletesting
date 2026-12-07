"use client";
import {useState} from 'react';
import {useLocalFileImport} from '@/hooks/use-local-file-import';
import {maxReplayBytes} from '../../../labs/calendar-replay.mjs';
import {artifactLabels, buildHandoff, calendarCaseIds, caseLabels, handoffBrief, parseCalendarPacket, policyLabels} from './handoff.mjs';
import styles from './handoff.module.css';

const labels = {shape:'Readable interpretation',interpretation:'Request understood',slots:'Proposed slots fit'};
const fields = {not_before:'Earliest start',finish_by:'Latest finish',after_last:'After last meeting',duration:'Duration'};
const explain = value => value === null ? 'not set' : typeof value === 'boolean' ? value ? 'yes' : 'no' : String(value);

function save(name,text,type) {
  const url=URL.createObjectURL(new Blob([text],{type}));
  const a=document.createElement('a');
  a.href=url;
  a.download=name;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export default function Handoff() {
  const [id,setId]=useState('by-45');
  const [policy,setPolicy]=useState('endToEnd');
  const [blocked,setBlocked]=useState('none');
  const [drafts,setDrafts]=useState({});
  const [notice,setNotice]=useState('');
  const {load,cancel,reading}=useLocalFileImport();
  function keepCurrentDraft() {cancel();setNotice('');}
  const {owner='',note=''}=drafts[id]??{};
  const report = buildHandoff(id,{policy,blocked,owner,note});

  function updateDraft(patch) {
    keepCurrentDraft();
    setDrafts(previous=>({...previous,[id]:{...previous[id],...patch}}));
  }

  async function importReplay(event) {
    const input=event.currentTarget;
    const file=input.files?.[0];
    input.value='';
    if (!file) return;
    setNotice('');
    await load(file,{
      maxBytes:maxReplayBytes,
      tooLarge:'Choose a Trust Calendar replay no larger than 128 KiB.',
      parse:parseCalendarPacket,
      onSuccess:packet=>{
        setId(packet.scenario.id);
        setBlocked('none');
        setNotice('Replay matched a bundled fixture. Checks recalculated locally; saved verdicts and notes were not copied.');
      },
      onError:setNotice,
    });
  }

  return <div className={styles.workspace}>
    <section className={styles.panel}>
      <h2>1. Choose evidence</h2>
      <div className={styles.form}>
        <label>Practice request<select value={id} onChange={e=>{keepCurrentDraft();setId(e.target.value);}}>{calendarCaseIds.map(x=><option key={x} value={x}>{caseLabels[x]}</option>)}</select></label>
        <label>Or open a Trust Calendar replay (.json)<input type="file" accept=".json,application/json" onChange={importReplay}/></label>
        <label>Available artifacts<select value={blocked} onChange={e=>{keepCurrentDraft();setBlocked(e.target.value);}}>{Object.entries(artifactLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      </div>
      <p role="status">{reading ? 'Reading the replay on this device…' : notice}</p>
      <p><strong>Request:</strong> {report.request}</p>
      <p className={styles.secondary}>Compare the candidate with a separate known-good interpretation of this same request. Withholding an artifact changes what can be established, not what ran.</p>
      <div className={styles.tableWrap}>
        <table>
          <caption className="sr-only">Candidate and reference evidence checks</caption>
          <thead><tr><th scope="col">Check</th><th scope="col">Candidate</th><th scope="col">Known-good</th></tr></thead>
          <tbody>{Object.keys(labels).map(key=><tr key={key}><th scope="row">{labels[key]}</th><td><span data-verdict={report.candidate[key]}>{report.candidate[key] === 'INCONCLUSIVE' ? 'Not verified' : report.candidate[key]}</span></td><td>{report.reference.stages[key]}</td></tr>)}</tbody>
        </table>
      </div>
      <p className={styles.evidence}><strong>What the app used:</strong> {report.evidence.changes === null ? 'Cannot compare app inputs with the withheld interpretation.' :
        !report.evidence.changes.length ? 'It used the supplied scheduling fields without changing them.' :
        report.evidence.changes.map(change=>`${fields[change.field] || change.field}: ${explain(change.from)} → ${explain(change.to)}`).join('; ') + '.'}</p>
      <p className={styles.secondary}>The final-slot check is independent of what the interpretation said. A PASS means the proposed slots meet this fixture’s requirements, not that the model got the request right.</p>
    </section>

    <section className={styles.panel}>
      <h2>2. Set the practice policy</h2>
      <label>What should the reviewer require?<select value={policy} onChange={e=>{keepCurrentDraft();setPolicy(e.target.value);}}>{Object.entries(policyLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <div className={styles.position} aria-live="polite">
        <h3>{report.position.label}</h3>
        <p>{report.position.reason}</p>
      </div>
      <h3>Unresolved risks</h3>
      <ul>{report.risks.map(r=><li key={r}>{r}</li>)}</ul>
      <p><strong>Next evidence:</strong> {report.next}</p>
    </section>

    <section className={styles.panel}>
      <h2>3. Hand off the decision</h2>
      <div className={styles.form}>
        <label>Proposed owner (optional)<input type="text" value={owner} maxLength={100} onChange={e=>updateDraft({owner:e.target.value})} placeholder="e.g. Scheduling team"/></label>
        <label>Reviewer note (optional)<textarea value={note} maxLength={1200} rows={2} onChange={e=>updateDraft({note:e.target.value})} placeholder="What context should the next reviewer know?"/></label>
      </div>
      <p className={styles.secondary}>Each request keeps its own draft while this page is open. Only use fictional or sanitized notes. Downloads stay on this device.</p>
      <div className={styles.buttons}>
        <button type="button" onClick={()=>save('practice-release-handoff.md',handoffBrief(report),'text/markdown')}>Download decision brief</button>
        <button type="button" onClick={()=>save('practice-release-handoff.json',JSON.stringify(report,null,2),'application/json')}>Download evidence JSON</button>
      </div>
    </section>
  </div>;
}
