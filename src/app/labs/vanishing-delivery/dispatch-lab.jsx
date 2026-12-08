"use client";

import {useState} from "react";
import {act, actions, builds, can, check, replay, report, schema, start, statuses, surfaces, testSource} from "../../../../public/labs/dispatch/engine.mjs";
import s from "./dispatch.module.css";

function saveFile(name, body, type) {
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement("a");
  a.href=url;
  a.download=name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const buildNames={candidate:"Candidate build",fixed:"Fixed build"};

export default function DispatchLab(){
  const [state,setState]=useState(()=>start());
  const [selected,setSelected]=useState(null);
  const [pin,setPin]=useState(null);
  const [surface,setSurface]=useState("board");
  const [expected,setExpected]=useState(statuses[1]);
  const [length,setLength]=useState(null);
  const [result,setResult]=useState(null);
  const [notice,setNotice]=useState("");
  const observed=state.trace.find(e=>e.id===selected)??state.trace.at(-1);
  const capped=state.steps.length>=64;
  const testLength=Math.min(length??state.steps.length,state.steps.length);
  const steps=state.steps.slice(0,testLength);
  const test={schema,surface,expected,steps};
  const resultChanged=result&&JSON.stringify(result.test)!==JSON.stringify(test);
  const say=(message)=>setNotice(message);
  function step(action){
    const next=act(state,action);
    setState(next);
    setSelected(null);
    say(actions[action]+". Board: "+next.board+". Handheld: "+next.handheld+".");
  }
  function load(next){
    setState(next);
    setSelected(null);
    setPin(null);
    say(buildNames[next.build]+(next.steps.length ? " replayed. Board: "+next.board+"." : " reset."));
  }
  function run(){
    const verdicts=builds.map(build=>check(test,build));
    setResult({test,verdicts});
    say(verdicts.map(v=>buildNames[v.build]+": "+(v.pass?"pass":"fail")).join(". "));
  }
  function button(action, style){
    return <button type="button" className={style} disabled={capped||!can(state,action)} onClick={()=>step(action)}>{actions[action]}</button>;
  }

  return <div className={s.lab}>
    <section aria-labelledby="operate-title" className={s.panel} id="operate">
      <div className={s.sectionHead}>
        <div><p className={s.eyebrow}>01 / Operate</p><h2 id="operate-title">Dispatch desk</h2></div>
        <div className={s.controls}>
          <label className={s.build}>App build <select value={state.build} onChange={e=>load(replay(state.steps,e.target.value))}>{builds.map(b=><option key={b} value={b}>{buildNames[b]}</option>)}</select></label>
          <button type="button" className={s.secondary} disabled={!state.steps.length} onClick={()=>{load(start(state.build));setLength(null);}}>Reset delivery</button>
        </div>
      </div>
      <p className={s.sub}>Parcel D-314 · West Market route · Simulated time: step {state.tick}</p>
      <div className={s.surfaces}>
        <article className={s.board}>
          <p className={s.eyebrow}>Dispatcher workspace</p><h3>Dispatch board</h3>
          <div className={s.parcel}><span>D-314</span><strong>{state.board}</strong></div>
          <p className={s.sub}>Last displayed revision: {state.boardRevision}</p>
          {button("refresh",s.secondary)}
        </article>
        <article className={s.handheld}>
          <p className={s.eyebrow}>Driver device</p><h3>Driver handheld</h3>
          <div className={s.parcel}><span>{state.online?"Online":"Offline"}</span><strong>{state.handheld}</strong></div>
          <p className={s.sub}>{state.pending?"Delivery waiting to sync.":"No changes waiting to sync."}</p>
          <div className={s.controls}>{state.online?button("offline",s.secondary):button("reconnect",s.primary)}{button("deliver",s.primary)}</div>
        </article>
      </div>
      <details className={s.hint}><summary>Need a route to try?</summary><p>On the candidate build, take the handheld offline and mark the parcel delivered. Reconnect, note the dispatch status, then wait for the next refresh. Try the same sequence on the fixed build, or reset and try it without going offline.</p></details>
      {capped&&<p>64 actions recorded. Reset to start another delivery.</p>}
    </section>

    <section className={s.panel} aria-labelledby="inspect-title">
      <div className={s.sectionHead}><div><p className={s.eyebrow}>02 / Inspect</p><h2 id="inspect-title">Event timeline</h2></div><span className={s.tag}>{state.trace.length} recorded events</span></div>
      <p className={s.sub}>Select an event to see what each view displayed at that moment. This doesn’t change the live desk above.</p>
      {!observed ? <p className={s.empty}>Your actions will appear here as you operate the dispatch desk.</p> : <div className={s.investigate}>
        <ol className={s.timeline} aria-label="Recorded events">
          {state.trace.map(e=><li key={e.id}><button type="button" aria-pressed={e.id===observed.id} className={s.trace} onClick={()=>setSelected(e.id)}>
            <span>{String(e.id).padStart(2,"0")} · STEP {e.step} · {e.from}</span><strong>{e.title}</strong>
          </button></li>)}
        </ol>
        <article className={s.snapshot}>
          <p className={s.eyebrow}>Event {observed.id} · {observed.from}</p>
          <h3>{observed.title}</h3><p>{observed.detail}</p>
          <dl><div><dt>Dispatch board</dt><dd>{observed.board}</dd></div><div><dt>Driver handheld</dt><dd>{observed.handheld}</dd></div><div><dt>Board revision</dt><dd>{observed.boardRevision}</dd></div></dl>
          <div className={s.controls}>
            <button type="button" className={s.secondary} disabled={pin===observed.id} onClick={()=>{setPin(observed.id);say("Pinned event "+observed.id+".");}}>{pin===observed.id?"Event pinned":"Pin as evidence"}</button>
            {pin!==null&&<button type="button" className={s.secondary} onClick={()=>saveFile("dispatch-investigation.md",report(state,pin,result?.test,result?.verdicts),"text/markdown;charset=utf-8")}>Export notes (event {pin})</button>}
          </div>
        </article>
      </div>}
    </section>

    <section className={s.panel} aria-labelledby="check-title">
      <div className={s.sectionHead}><div><p className={s.eyebrow}>03 / Verify</p><h2 id="check-title">Build a regression check</h2></div></div>
      <p className={s.sub}>Replay your actions on both builds, then check what one view shows. Choose the view and the point where its status matters.</p>
      <div className={s.form}>
        <label>After <select disabled={!state.steps.length} value={state.steps.length ? (length??"end") : "0"} onChange={e=>setLength(e.target.value==="end"?null:Number(e.target.value))}>
          {!state.steps.length?<option value="0">No actions recorded yet</option>:<>
            <option value="end">Last recorded action ({state.steps.length})</option>
            {state.steps.slice(0,-1).map((a,i)=><option value={i+1} key={i}>Step {i+1} · {actions[a]}</option>)}
          </>}
        </select></label>
        <label>View <select value={surface} onChange={e=>setSurface(e.target.value)}>{Object.entries(surfaces).map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
        <label>Expected status <select value={expected} onChange={e=>setExpected(e.target.value)}>{statuses.map(v=><option key={v}>{v}</option>)}</select></label>
      </div>
      <button type="button" className={s.primary} disabled={!testLength} onClick={run}>Run on both builds</button>
      {result&&<div className={s.results}>
        <p><strong>{resultChanged?"Previous run. Run again to check your current settings.":"What the check found"}</strong></p>
        <p className={s.sub}>{surfaces[result.test.surface]} should show {result.test.expected} after {result.test.steps.length} {result.test.steps.length===1?"step":"steps"}.</p>
        <div className={s.surfaces}>{result.verdicts.map(v=><div key={v.build} className={s.verdict}>
          <span>{buildNames[v.build]}</span><strong className={v.pass?s.pass:s.fail}>{v.pass?"PASS":"FAIL"}</strong><p>Observed: {v.actual}</p>
        </div>)}</div>
        <p>{!result.verdicts[0].pass&&result.verdicts[1].pass ? "This check catches the candidate’s regression and passes on the fixed build." :
          result.verdicts.every(v=>v.pass) ? "Both pass. This check does not distinguish the builds. Try checking a different view or step." :
          "This check does not verify the fix. Look at the observed status on the fixed build and revisit what you expected."}</p>
        <button type="button" className={s.secondary} onClick={()=>saveFile("dispatch-regression.test.mjs",testSource(result.test),"text/javascript;charset=utf-8")}>Download last run as Node test</button>
        <div className={s.downloads}>
          <a href="/labs/dispatch/engine.mjs" download>Download the test runner dependency</a>
          <a href="/labs/dispatch/README.md" download>Get run instructions and workshop guide</a>
        </div>
      </div>}
    </section>
    <p className={s.sr} role="status">{notice}</p>
  </div>;
}
