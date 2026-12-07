'use client';
import { useState } from 'react';
import {useLocalFileImport} from '@/hooks/use-local-file-import';
import { dataset, importDataset, maxBytes, maxCases, runDataset, sampleDataset, serializeDataset, validateDataset } from '@/labs/dataset-studio.mjs';
import { suiteFor, checkLibrary } from '@/labs/check-library.mjs';
import { OPERATORS, DATE, time, minutes } from '@/labs/engine.mjs';
import s from '@/labs/labs.module.css';

const freshReview=()=>({status:'draft',reason:''});
const splitNames={development:'Development',assessment:'Assessment'};
const profileNames={outcome:'Outcome only', 'interpretation-and-outcome':'Interpretation and outcome',custom:'Imported custom check suite'};
function save(name,text) {
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function BusyField({busy,change}) {
  const [text,setText]=useState(busy.map(([start,end])=>time(start)+'–'+time(end)).join(', '));
  const pattern=/^\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*[–-]\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*$/;
  return <label>Busy intervals (optional)
    <input type="text" maxLength={200} value={text} placeholder="11:00–11:30, 16:00–17:00" onChange={e=>{
      const value=e.target.value;setText(value);
      const items=value.trim()?value.split(',').map(x=>pattern.exec(x)):[];
      change(items.every(Boolean)?items.map(x=>[minutes(x[1]),minutes(x[2])]):null);
    }}/><small>Use HH:MM–HH:MM and separate blocks with commas.</small>
  </label>;
}

export default function DatasetStudio() {
  const [spec,setSpec]=useState(sampleDataset);
  const [selected,setSelected]=useState('after-three');
  const [editorVersion,setEditorVersion]=useState(0);
  const [report,setReport]=useState(null);
  const [status,setStatus]=useState('');
  const {load,cancel,reading}=useLocalFileImport();
  const row=spec.rows.find(x=>x.id===selected)??spec.rows[0];
  function select(id) {cancel();setSelected(id);setStatus('');}
  function update(patch,resetLabel=false) {
    cancel();
    setSpec(old=>({...old,rows:old.rows.map(x=>x.id===row.id?{...x,...patch,...resetLabel&&{review:freshReview()}}:x)}));
    setReport(null);
    setStatus('');
  }
  function reference(patch){update({expected:{...row.expected,...patch}},true);}
  function setProfile(profile){cancel();setSpec(old=>({...old,profile}));setReport(null);setStatus('');}
  function duplicate() {
    cancel();
    let n=1;while(spec.rows.some(x=>x.id==='practice-'+n)) n++;
    const id='practice-'+n;
    setSpec(old=>({...old,rows:[...old.rows,{...structuredClone(row),id,split:'development',review:freshReview()}]}));
    setSelected(id);setReport(null);setStatus('Draft added to Development. Change the request, expected behavior and response, then review the label.');
  }
  function reset() {cancel();setSpec(sampleDataset());setSelected('after-three');setReport(null);setEditorVersion(x=>x+1);setStatus('Starter dataset restored.');}
  function remove() {
    const remaining=spec.rows.filter(x=>x.id!==row.id);
    if(!remaining.length) return;
    cancel();
    setSpec(old=>({...old,rows:remaining}));setSelected(remaining[0].id);setReport(null);setStatus('Selected case removed.');
  }
  function review() {
    if(row.review.status==='reviewed') {update({review:{...row.review,status:'draft'}});return;}
    try {
      const reviewed={...row,review:{...row.review,status:'reviewed'}};
      validateDataset(dataset([reviewed],spec.profile,spec.suite));
      update({review:reviewed.review});
      setStatus('Reference marked reviewed for this exercise.');
    }catch(error){setStatus(error.message);}
  }
  function run() {
    cancel();
    try{const result=runDataset(spec);setReport(result);setStatus(result.gate==='BLOCKED'?'Run blocked by split leakage.':'Checks run against the supplied responses.');}
    catch(error){setReport(null);setStatus(error.message);}
  }
  function downloadDataset() {
    try {save('calendar-eval-dataset.json',serializeDataset(spec));setStatus('Dataset downloaded.');}
    catch(error){setStatus(error.message);}
  }
  async function upload(e) {
    const file=e.currentTarget.files?.[0];e.currentTarget.value='';
    if(!file)return;
    setStatus('');
    await load(file,{
      maxBytes,
      tooLarge:'Choose a dataset no larger than 64 KiB.',
      parse:importDataset,
      onSuccess:restored=>{
        setSpec(restored);setSelected(restored.rows[0].id);setReport(null);setEditorVersion(x=>x+1);
        setStatus('Dataset inputs loaded. Run the checks to recompute all results.');
      },
      onError:setStatus,
    });
  }
  return <div className={s.shell}>
    <header className={s.workHeader}><div><a href="/tools" className={s.kicker}>Hyper-Agile Engineering Lab</a>
      <h1>Calendar Eval Dataset Studio</h1>
      <p>Write what the calendar should do before you look at the result. Keep related requests together, review the labels, then run the checks.</p></div>
      <span className={s.local}>Synthetic cases · browser-local</span>
    </header>
    <div className={s.stack}>
      <section className={s.card}>
        <h2>1. Choose a case</h2>
        <p>The calendar uses December 8, 2026, Eastern time, with a workday of 09:00–18:00. The response is supplied, not generated. The scheduler uses its fields without correcting them.</p>
        <div className={s.buttons}>{spec.rows.map(r=><button key={r.id} type="button" aria-pressed={r.id===selected} onClick={()=>select(r.id)}>{r.id}</button>)}</div>
        <div className={s.buttons}>
          <button type="button" disabled={spec.rows.length>=maxCases} onClick={duplicate}>Duplicate as a draft</button>
          <button type="button" disabled={spec.rows.length<=1} onClick={remove}>Remove selected case</button>
          <button type="button" onClick={reset}>Reset starter cases</button>
        </div>
      </section>
      <div className={s.split} key={row.id+'-'+editorVersion}>
        <section className={s.card}>
          <h2>2. Define the expected behavior</h2>
          <label>Request<textarea maxLength={300} value={row.request} onChange={e=>update({request:e.target.value},true)}/></label>
          <div className={s.form}>
            <label>Case family<input maxLength={40} value={row.family} onChange={e=>update({family:e.target.value})}/></label>
            <label>Dataset split<select value={row.split} onChange={e=>update({split:e.target.value})}><option value="development">Development</option><option value="assessment">Assessment</option></select></label>
          </div>
          <p className={s.meta}>Use one family for related cases. A family cannot appear in both splits.</p>
          <div className={s.form}>
            <label>Earliest permitted start<input type="time" value={row.expected.start} onChange={e=>reference({start:e.target.value})}/></label>
            <label>Latest permitted finish<input type="time" value={row.expected.finish} onChange={e=>reference({finish:e.target.value})}/></label>
            <label>Duration in minutes<input type="number" min={5} max={180} value={Number.isFinite(row.expected.duration)?row.expected.duration:''} onChange={e=>reference({duration:e.target.valueAsNumber})}/></label>
            <BusyField busy={row.busy??[]} change={busy=>update({busy},true)}/>
          </div>
          <label><input type="checkbox" checked={row.expected.proposals} onChange={e=>reference({proposals:e.target.checked})}/> At least one suggestion is required. Uncheck to require no suggestions.</label>
        </section>
        <section className={s.card}>
          <h2>3. Review the label and attach evidence</h2>
          <p><strong>Label:</strong> {row.review.status==='reviewed'?'Reviewed for this exercise':'Draft, excluded from counts'}. Changing the request or expected behavior returns it to draft.</p>
          <label>Why are these expectations right?<textarea maxLength={500} value={row.review.reason} onChange={e=>update({review:{status:'draft',reason:e.target.value}})}/></label>
          <button type="button" onClick={review}>{row.review.status==='reviewed'?'Reopen label for editing':'Mark label reviewed'}</button>
          <label className="mt-4">Supplied interpretation JSON<textarea className="font-mono" rows={9} maxLength={2000} value={row.artifact} onChange={e=>update({artifact:e.target.value})}/></label>
          <p className={s.meta}>Use date {DATE}, duration, and any constraints the candidate supplied. The checks compare this evidence to the label without editing the response.</p>
        </section>
      </div>
      <section className={s.card}>
        <h2>4. Run and save your dataset</h2>
        <label>What should the eval check?<select value={spec.profile} onChange={e=>setProfile(e.target.value)}>{Object.entries(profileNames).filter(([key])=>key!=='custom'||spec.suite).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        {spec.profile==='custom'&&<p>Imported checks: {checkLibrary.filter(c=>suiteFor(spec.profile,spec.suite).checks.includes(c.id)).map(c=>c.label).join(', ')}.</p>}
        <div className={s.buttons}>
          <button type="button" className={s.primary} onClick={run}>Run dataset checks</button>
          <button type="button" onClick={downloadDataset}>Download dataset JSON</button>
          <button type="button" disabled={!report} onClick={()=>save('calendar-eval-report.json',JSON.stringify(report,null,2))}>Download result JSON</button>
        </div>
        <label>Import a dataset JSON file<input type="file" accept=".json,application/json" onChange={upload}/></label>
        <p role="status">{reading ? 'Reading the dataset on this device…' : status}</p>
        <p>Taking this to your team? Download the <strong>dataset JSON</strong>, then <a className="underline underline-offset-4" href="/tools/eval-workshop#workshop-materials">open Workshop materials</a> to import it. The result JSON is a separate report.</p>
        <details><summary>Run the same checks from the command line</summary><p>In the <a href="https://github.com/evgenytkachenko/hyperagiletesting" className="underline">site source checkout</a>, give the runner your downloaded dataset:</p><pre className={s.data}>node scripts/run-calendar-dataset.mjs --run calendar-eval-dataset.json</pre></details>
        {report&&<Report report={report}/>}
      </section>
    </div>
  </div>;
}

function Report({report}) {
  if(report.gate==='BLOCKED') return <div className={s.hint}>
    <h3>Related cases span both splits</h3><p>Move the affected cases into one split before using the assessment results.</p>
    <ul>{report.conflicts.map(x=><li key={x.kind+x.value}>{x.kind}: {x.value || '(empty normalized text)'} · {x.cases.join(', ')}</li>)}</ul>
  </div>;
  return <div aria-label="Dataset results">
    <div className={s.metrics}>{Object.entries(report.summary).map(([key,x])=><div key={key}>
      <h3>{splitNames[key]}</h3><p><strong>{x.scored}/{x.total}</strong> have reviewed labels · {x.drafts} draft</p>
      <p>{x.passed} passed · {x.failed} failed · {x.inconclusive} inconclusive</p>
    </div>)}</div>
    {report.cases.map(x=><details key={x.id}>
      <summary>{x.id} · {x.status??'Draft, not counted'}</summary>
      <p>{x.request}</p>
      <p><strong>Proposed slots:</strong> {x.observation.slots?.map(z=>time(z.start)+'–'+time(z.end)).join(', ')||'No slots'}</p>
      <ul>{x.checks.map(c=><li key={c.kind}>{OPERATORS[c.kind]}: <strong>{c.verdict??c.executionStatus}</strong>. {c.why}</li>)}</ul>
    </details>)}
  </div>;
}
