export const mission = {
  id: 'twenty-minute-release-v1',
  caseName: 'The 20-Minute Release',
  candidate: 'checkout-28',
  baseline: 'checkout-27',
  minutes: 20,
  maxChecks: 2,
};

export const checks = [
  {id:'retry', name:'Rerun checkout after a lost reply', minutes:8, target:'Local HTTP service', initial:'stale', result:'passed',
    question:'Did the candidate return the same order without charging twice?',
    before:'The serial retry passed on checkout-27, not on this candidate.',
    after:'The candidate returned the original order ID. The ledger recorded one order and one fictional charge.'},
  {id:'android', name:'Try resuming on an Android device', minutes:12, target:'Android test device', initial:'skipped', result:'failed',
    question:'What happens when checkout resumes and the customer retries?',
    before:'The device run was skipped. There is no candidate result.',
    after:'The app regenerated the key on resume. The retry recorded a second fictional order. Keep Android off this build and fix the resume path.'},
  {id:'rollback', name:'Rehearse isolating and stopping a pilot', minutes:7, target:'Rollout rehearsal', initial:'missing', result:'passed',
    question:'Can you expose only desktop traffic and stop it quickly?',
    before:'The team has a plan, but hasn’t rehearsed the controls for this candidate.',
    after:'The rehearsal kept Android out, capped desktop exposure at 5%, and confirmed the stop switch and the owner on call.'},
  {id:'browser', name:'Repeat the browser confirmation test', minutes:4, target:'Desktop Chromium', initial:'passed', result:'passed',
    question:'Does the checkout screen still show a confirmation?',
    before:'The candidate already showed a confirmation. That check didn’t inspect the order or payment ledger.',
    after:'The confirmation appeared again. The rerun adds no evidence about duplicate orders or charges.'},
  {id:'concurrent', name:'Submit two requests at the same time', minutes:10, target:'Local HTTP service', initial:'missing', result:'passed',
    question:'Does the server create one order for two simultaneous requests with the same key?',
    before:'No concurrency result was collected for this candidate.',
    after:'In this rehearsal, both requests returned the same order ID. It doesn’t tell you whether Android reuses the key.'},
];
export const actions = [
  {id:'hold', name:'Hold the candidate', detail:'Keep traffic on the previous version. Say what you need before reconsidering.'},
  {id:'pilot', name:'Start a desktop-only pilot', detail:'Expose up to 5% of desktop traffic. Keep Android out and hand the stop switch to the on-call owner.'},
  {id:'widen', name:'Roll out to all customers', detail:'Include desktop and Android. Treat the candidate as ready for broad exposure.'},
];
export const statusNames = {stale:'Previous build only', skipped:'Skipped', missing:'Not checked', passed:'Candidate pass', failed:'Candidate fail'};

export function plan(ids) {
  if (!Array.isArray(ids) || ids.length > mission.maxChecks || new Set(ids).size !== ids.length ||
     ids.some(id => !checks.some(check => id === check.id))) throw new Error('Choose at most two distinct checks.');
  const used = ids.reduce((sum,id) => sum + checks.find(check => check.id === id).minutes, 0);
  if (used > mission.minutes) throw new Error('This plan exceeds the 20-minute budget.');
  return {used, remaining:mission.minutes-used};
}

export function evidenceFor(ids) {
  plan(ids);
  return checks.map(check => {
    const ran = ids.includes(check.id);
    return {
      id:check.id, name:check.name, target:check.target, ran,
      status:ran ? check.result : check.initial,
      revision:ran || check.initial === 'passed' ? mission.candidate : check.initial === 'stale' ? mission.baseline : null,
      detail:ran ? check.after : check.before,
    };
  });
}

const required = {pilot:['retry','rollback'], widen:['retry','rollback','android','concurrent']};
export function conclude(ids, choice) {
  const time = plan(ids);
  if (!actions.some(action=>action.id===choice)) throw new Error('Choose a release decision.');
  const evidence = evidenceFor(ids);
  const status = Object.fromEntries(evidence.map(row=>[row.id,row.status]));
  const unmet = mode => required[mode].filter(id=>status[id]!=='passed');
  const pilotGaps = unmet('pilot');
  const wideGaps = unmet('widen');
  const supported = choice === 'hold' || (choice === 'pilot' ? !pilotGaps.length : !wideGaps.length);
  const suggested = !pilotGaps.length ? 'pilot' : 'hold';
  const message = choice === 'hold'
    ? pilotGaps.length ? 'Holding keeps the risk out of production while you close the evidence gaps.' : 'Holding is defensible. You also collected enough evidence for the desktop-only practice pilot.'
    : choice === 'pilot'
      ? supported ? 'The evidence supports a capped desktop pilot under this exercise policy. Android remains out of scope.' : 'You proposed a pilot, but the practice policy requires a candidate retry pass and verified isolation and stop controls.'
      : 'The broad rollout is not supported. A green desktop confirmation cannot fill the gaps in Android, retry, concurrency, or rollout controls.';
  const next = status.android === 'failed'
    ? 'Fix key reuse when Android resumes. Rerun that path on the fixed revision and inspect the order ledger.'
    : status.retry !== 'passed'
      ? 'Get an applicable checkout retry result and inspect the order and charge ledger.'
      : status.rollback !== 'passed'
        ? 'Rehearse excluding Android, stopping a desktop pilot, and handing the stop switch to its owner.'
        : 'Run the Android resume check before including that traffic. Check concurrency and pilot controls before considering broad exposure.';
  return {choice, selected:[...ids], ...time, evidence, supported, suggested, pilotGaps, wideGaps, message, next};
}

export function compare(now, prior) {
  const previous = new Map(prior.evidence.map(row=>[row.id,row]));
  return now.evidence.filter(row=>row.status!==previous.get(row.id)?.status || row.ran!==previous.get(row.id)?.ran).map(row=>({
    id:row.id, name:row.name, before:statusNames[previous.get(row.id).status], after:statusNames[row.status],
    detail:row.status===previous.get(row.id).status ? 'Same status, but a different decision about whether to rerun.' : row.detail,
  }));
}

export function readSaved(raw) {
  const empty = {selected:[], stage:'brief', history:[]};
  try {
    const value = JSON.parse(raw ?? 'null');
    if (!value || value.mission !== mission.id || !['brief','plan','decision','debrief'].includes(value.stage)) return empty;
    plan(value.selected);
    const history = Array.isArray(value.history) ? value.history.slice(-3).flatMap(run=>{
      try { const {selected,choice} = conclude(run.selected,run.choice); return [{selected,choice}]; } catch { return []; }
    }) : [];
    if (value.stage==='debrief' && (!history.length || JSON.stringify(history.at(-1).selected)!==JSON.stringify(value.selected))) return empty;
    return {selected:value.selected, stage:value.stage, history};
  } catch {
    return empty;
  }
}

export function brief(run, prior) {
  return [
    '# The 20-Minute Release | Decision brief',
    'Fictional practice scenario. This is not a production release recommendation.',
    '',
    'Candidate: ' + mission.candidate,
    'Decision: ' + actions.find(action=>action.id===run.choice).name,
    'Evidence supports this decision under the exercise policy: ' + (run.supported?'yes':'no'),
    'Time used: ' + run.used + ' of ' + mission.minutes + ' minutes.',
    '',
    '## Evidence checked',
    ...run.evidence.map(row=>'- '+row.name+': '+statusNames[row.status]+(row.revision?' ('+row.revision+')':'')+'. '+row.detail),
    '',
    '## What remains open before broad exposure',
    ...run.wideGaps.map(id=>'- '+checks.find(check=>check.id===id).name),
    '',
    'Next action: ' + run.next,
    ...(prior?['','## Previous attempt','Decision: '+actions.find(action=>action.id===prior.choice).name,
      ...compare(run,prior).map(row=>'- '+row.name+': '+row.before+' → '+row.after),
    ]:[]),
    '',
  ].join('\n');
}

// Export the same fictional evidence in the portal's Release Evidence Diff format.
// The baseline contains only observations that were explicitly recorded there.
export function evidencePacket(run) {
  const toRecord = row => ({
    id:row.id, target:row.target.toLowerCase().replaceAll(' ','-'),
    revision:row.revision ?? mission.candidate, status:row.status==='stale'?'passed':row.status,
  });
  const android = run.evidence.find(row=>row.id==='android');
  const retry = run.evidence.find(row=>row.id==='retry');
  return {
    schema:'haq-release-evidence-v1',
    source:'fictional practice mission, not production evidence',
    required:run.evidence.map(row=>({id:row.id,target:toRecord(row).target})),
    baseline:{revision:mission.baseline,checks:[{...toRecord(retry),status:'passed',revision:mission.baseline}]},
    candidate:{
      revision:mission.candidate,
      checks:run.evidence.filter(row=>row.status!=='missing').map(row=>row===android && !row.ran
        ? {...toRecord(row),revision:mission.candidate,status:'skipped'}:toRecord(row)),
    },
  };
}
