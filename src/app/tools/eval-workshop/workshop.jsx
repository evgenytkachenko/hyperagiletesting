'use client'
import { useRef, useState } from 'react'
import { checkLibrary } from '@/labs/check-library.mjs'
import { importDataset, maxBytes, serializeDataset } from '@/labs/dataset-studio.mjs'
import { time } from '@/labs/engine.mjs'
import { agenda, availableEvidence, choices, compareWorkshop, facilitatorGuide, formatValue, workshopBrief } from '@/labs/eval-workshop.mjs'
import s from '@/labs/labs.module.css'
import w from './workshop.module.css'

const empty = {recommendation:'', caseId:'', checkId:'', reasoning:'', owner:'', next:'', uncertainty:''}
const predictions = [['pass','What the starter checks cover is enough'], ['miss','A green result could miss an interpretation error'], ['unsure','Not sure yet']]
const checkName = id => checkLibrary.find(x => x.id === id)?.label ?? id

function download(name, content, type) {
  const url = URL.createObjectURL(new Blob([content], {type}))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
const markdown = (name, content) => download(name, content, 'text/markdown;charset=utf-8')

export default function Workshop() {
  const [run, setRun] = useState(compareWorkshop)
  const [imported, setImported] = useState(false)
  const [step, setStep] = useState(0)
  const [prediction, setPrediction] = useState('')
  const [caseId, setCaseId] = useState('after-three')
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [brief, setBrief] = useState('')
  const focus = useRef(null)
  const importSequence = useRef(0)
  const report = step === 2 ? run.after : run.before
  const assessment = report.summary?.assessment
  const assessmentRows = report.cases.filter(x => x.split === 'assessment')
  const found = assessmentRows.find(x => x.id === caseId) ?? assessmentRows[0]
  const previous = run.before.cases.find(x => x.id === found?.id)
  const evidence = step === 2 ? availableEvidence(run) : []
  const decisionCases = [...new Set(evidence.map(({row}) => row.id))]
  const decisionChecks = evidence.filter(({row}) => row.id === form.caseId)
  const defaultRequest = run.starter.rows.find(row => row.id === 'after-three')?.request
  const rowsById = new Map(run.starter.rows.map(row => [row.id, row]))
  const hiddenFailure = run.after.cases.some(row => row.split === 'assessment' && row.status === 'FAIL' && run.before.cases.find(previous => previous.id === row.id)?.status === 'PASS')
  function load(next, isImported) {
    setRun(next); setImported(isImported); setStep(0); setPrediction(''); setCaseId('')
    setForm(empty); setBrief(''); setError('')
  }
  async function importFile(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const sequence = ++importSequence.current
    try {
      if (file.size > maxBytes) throw Error('Choose a dataset no larger than 64 KiB.')
      const next = compareWorkshop(importDataset(await file.text()))
      if (sequence === importSequence.current) load(next, true)
    } catch (err) {
      if (sequence === importSequence.current) setError(err.message)
    }
  }
  function advance(to) {
    setStep(to); setBrief(''); setError('')
    requestAnimationFrame(() => focus.current?.focus())
  }
  function field(name, value) {
    setForm(current => ({...current, [name]:value, ...(name === 'caseId' && {checkId:''})}))
    setBrief(''); setError('')
  }
  function capture(event) {
    event.preventDefault()
    try {
      setBrief(workshopBrief(run, form)); setError('')
    } catch (err) { setBrief(''); setError(err.message) }
  }
  function print(what) {
    document.documentElement.dataset.workshopPrint = what
    window.print()
  }
  return <div className={s.shell}>
    <div className={w.screen}>
      <header className={s.workHeader}><div>
        <div className={s.kicker}>Team exercise · 30 minutes</div>
        <h1>Team AI Eval Workshop</h1>
        <p>Can a green eval miss a wrong interpretation? Try two sets of checks on the same calendar examples, then decide what your team should do next.</p>
        <p className={s.meta}>2–5 people · one shared screen · no account or live model calls</p>
      </div></header>
      <div className={w.layout}>
        <aside className={s.card} aria-labelledby="session-agenda">
          <h2 id="session-agenda">Facilitator agenda</h2>
          <ol className={w.agenda}>{agenda.map(([time, title, prompt]) => <li key={title}><strong>{title} · {time}</strong><br/>{prompt}</li>)}</ol>
          <div className={s.buttons}>
            <button onClick={() => markdown('ai-eval-facilitator-guide.md', facilitatorGuide)}>Download guide</button>
            <button onClick={() => print('guide')}>Print guide</button>
          </div>
        </aside>
        <div className={s.stack}>
          <section className={s.card} aria-labelledby="session-stage">
            <p className={s.kicker}>Step {step + 1} of 3</p>
            <h2 id="session-stage" ref={focus} tabIndex={-1}>{['Make a prediction','Read the starter result','Compare case evidence'][step]}</h2>
            {step === 0 && <>
              {!imported && <blockquote>{defaultRequest}</blockquote>}
              <p>The starter suite checks whether it can read the response, how many slots are offered, how long they last and whether they overlap a busy block.</p>
              <p>Ask everyone: if this suite passes, can you tell whether the model added a scheduling condition nobody asked for?</p>
              <div className={s.buttons} aria-label="Prediction">{predictions.map(([id, text]) => <button type="button" key={id} aria-pressed={prediction === id} onClick={() => setPrediction(id)}>{text}</button>)}</div>
              <button className={s.primary} type="button" disabled={!prediction} onClick={() => advance(1)}>Run starter checks</button>
            </>}
            {step > 0 && <>
              {report.gate === 'BLOCKED' ? <p role="status">Scoring blocked: the same family or equivalent request appears in both the development and assessment sets. Move related cases into one split in Dataset Studio. {report.conflicts.map(x => x.cases.join(', ')).join('; ')}</p> : <>
                <p className={s.hint}>
                  {assessment.scored} assessed · {assessment.passed} passed · {assessment.failed} failed · {assessment.inconclusive} inconclusive · {assessment.drafts} drafts excluded
                </p>
                {!assessment.scored && <p>No reviewed assessment cases. Review at least one assessment reference in Dataset Studio before making a workshop decision.</p>}
                {step === 1 && <p>These verdicts cover the starter rules only. Keep the requests and responses unchanged, then add checks for the requested date, time window and the model’s interpretation.</p>}
                {step === 2 && <>
                  <p>{hiddenFailure ? 'At least one green starter result became a failure after we added checks. The stored responses and proposed slots did not change.' : 'No scored assessment case switched directly from pass to fail. Compare what the checks cover before making a recommendation.'}</p>
                  <p><strong>Added checks:</strong> {run.added.map(x => x.label).join(', ')}.</p>
                </>}
                {step === 1 && assessmentRows.length > 0 && <ul>{assessmentRows.map(row => <li key={row.id}>{row.id} · <span className={s.badge} data-status={row.status}>{row.status ?? 'Draft'}</span></li>)}</ul>}
                {step === 2 && found && <>
                  <label>Review assessment case
                    <select value={found.id} onChange={event => setCaseId(event.target.value)}>
                      {assessmentRows.map(x => <option key={x.id}>{x.id}</option>)}
                    </select>
                  </label>
                  <blockquote>{found.request}</blockquote>
                  <p>Starter: <span className={s.badge} data-status={previous?.status}>{previous?.status ?? 'Draft'}</span> → Strengthened: <span className={s.badge} data-status={found.status}>{found.status ?? 'Draft'}</span></p>
                  <h3>Proposed slots, unchanged</h3>
                  <p>{found.observation.slots?.length ? found.observation.slots.map(x => time(x.start) + '–' + time(x.end)).join(', ') : 'No slots available in this response.'}</p>
                  <details><summary>Original response and reference</summary>
                    <p>{rowsById.get(found.id).review.reason || 'This reference has not been reviewed.'}</p>
                    <pre className={s.data}>{rowsById.get(found.id).artifact}</pre>
                  </details>
                  {found.status ? <details open><summary>What the checks found</summary>
                    <ul>{[...found.checks].sort((a,b) => Number(b.verdict === 'FAIL') - Number(a.verdict === 'FAIL')).map(check => <li key={check.kind}>
                      <strong>{checkName(check.kind)}</strong> · {check.verdict ?? 'Skipped'} · {check.why}
                      {check.verdict === 'FAIL' && <pre className={s.data}>{'Expected: ' + formatValue(check.expected) + '\nObserved: ' + formatValue(check.observed)}</pre>}
                    </li>)}</ul>
                  </details> : <p>Draft: the reference is not reviewed, so this case is excluded from the score and decision brief.</p>}
                </>}
              </>}
              <div className={s.buttons}>
                <button onClick={() => advance(step - 1)}>Back</button>
                {step === 1 && report.gate !== 'BLOCKED' && <button className={s.primary} onClick={() => advance(2)}>Run strengthened checks</button>}
              </div>
            </>}
          </section>
          {step === 2 && decisionCases.length > 0 && <section className={s.card}>
            <h2>Record the team decision</h2>
            <p>Pick a scored assessment case and a specific check. Say what the result supports, what you’ll do next, and what still needs evidence.</p>
            <form onSubmit={capture}>
              <label>Recommendation<select value={form.recommendation} onChange={e => field('recommendation',e.target.value)} required>
                <option value="">Choose a recommendation</option>{choices.map(([id,text]) => <option value={id} disabled={id === 'scoped' && Boolean(assessment.failed || assessment.inconclusive || assessment.drafts)} key={id}>{text}</option>)}
              </select></label>
              <div className={s.form}>
                <label>Assessment case<select value={form.caseId} onChange={e => field('caseId', e.target.value)} required>
                  <option value="">Choose a case</option>{decisionCases.map(id => <option key={id}>{id}</option>)}
                </select></label>
                <label>Check to cite<select value={form.checkId} onChange={e => field('checkId', e.target.value)} required>
                  <option value="">Choose a check</option>{decisionChecks.map(({check}) => <option key={check.kind} value={check.kind}>{checkName(check.kind)} · {check.verdict}</option>)}
                </select></label>
              </div>
              <label>Why this recommendation?<textarea maxLength={600} value={form.reasoning} onChange={e => field('reasoning', e.target.value)} required /></label>
              <label>Follow-up owner or role<input maxLength={100} value={form.owner} onChange={e => field('owner', e.target.value)} required /></label>
              <label>Next action<textarea maxLength={600} value={form.next} onChange={e => field('next', e.target.value)} required /></label>
              <label>What’s still uncertain?<textarea maxLength={600} value={form.uncertainty} onChange={e => field('uncertainty', e.target.value)} required /></label>
              <button className={s.primary}>Create decision brief</button>
            </form>
            {brief && <><pre className={s.data} aria-label="Decision brief">{brief}</pre><div className={s.buttons}>
              <button onClick={() => markdown('ai-eval-workshop-decision.md', brief)}>Download decision brief</button>
              <button onClick={() => print('brief')}>Print decision brief</button>
            </div></>}
          </section>}
          <section className={s.card}>
            <h2 id="workshop-materials" className="scroll-mt-24">Workshop materials</h2>
            <p>Use the supplied synthetic examples or bring a compatible synthetic JSON export from <a className={w.link} href="/tools/calendar-datasets">Dataset Studio</a> or the <a className={w.link} href="/tools/eval-project">guided eval project</a>. Imports replace this session. Files and decisions stay on this page until you export them. Refreshing resets the workshop.</p>
            <label>Import a synthetic dataset<input type="file" accept=".json,application/json" onChange={importFile}/></label>
            <div className={s.buttons}>
              {imported && <button onClick={() => { importSequence.current++; load(compareWorkshop(),false) }}>Restore supplied dataset</button>}
              {step > 0 && <button onClick={() => download('workshop-starter.json', serializeDataset(run.starter), 'application/json')}>Download starter dataset</button>}
              {step === 2 && <button onClick={() => download('workshop-strengthened.json', serializeDataset(run.strengthened), 'application/json')}>Download strengthened dataset</button>}
            </div>
            {error && <p role="alert">{error}</p>}
          </section>
        </div>
      </div>
    </div>
    <pre className={w.printGuide}>{facilitatorGuide}</pre>
    {brief && <pre className={w.printBrief}>{brief}</pre>}
  </div>
}
