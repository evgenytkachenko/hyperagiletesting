export const VERSION = '1.0.0';
export const WORKFLOWS = Object.freeze({
  booking: Object.freeze({
    title: 'Appointment booking',
    intent: 'A request reserves one available time, even if it is submitted twice.',
    unit: 'Reject a slot ending after closing; allow one ending exactly at closing.',
    contract: 'Agree on the conflict response and retry key between the booking consumer and provider.',
    integration: 'Use disposable storage: resend one request twice and verify one reservation in persisted state.',
    ui: 'Reserve an available slot, reload the page, and verify the booked time is still shown.',
    exploration: 'Try two browser sessions reserving the same slot. Inspect what each visitor sees and what was saved.',
    evidence: 'Reservation identifier and persisted count, with synthetic party details only.',
    boundary: 'Confirm booking timezone and accessibility on supported devices; the basic browser check does not cover them.',
  }),
  notifications: Object.freeze({
    title: 'Appointment reminders',
    intent: 'A scheduled reminder is queued once and a cancelled appointment is not sent.',
    unit: 'Use a fixed clock to check the cutoff immediately before and after the send window.',
    contract: 'Agree on event version, cancellation marker and unique reminder identifier.',
    integration: 'Use a local queue and fixture clock: cancel after enqueue and verify no send was recorded.',
    ui: 'Set a reminder and confirm the displayed schedule remains consistent after reload.',
    exploration: 'Try changing the appointment close to the send cutoff, including around a daylight-saving change.',
    evidence: 'Correlation identifier, virtual clock, queue record and fake sender receipt.',
    boundary: 'A fake sender cannot prove real inbox placement, provider throttling or delivery latency.',
  }),
  imports: Object.freeze({
    title: 'Inventory import',
    intent: 'Valid rows update inventory and rejected rows remain visible without silent changes.',
    unit: 'Check empty, malformed and duplicate item identifiers against the row validation rules.',
    contract: 'Agree on accepted row fields, duplicate behavior and report schema with each consumer.',
    integration: 'Load a mixed file into disposable storage and reconcile accepted, rejected and unchanged items.',
    ui: 'Upload a sample file and check the visible summary and error report against persisted state.',
    exploration: 'Open a large import and reload while processing. Verify the team can recover and explain any partial changes.',
    evidence: 'Versioned sample file, reconciliation counts and identifiers from the disposable store.',
    boundary: 'A small fixture does not establish realistic maximum load or international file-format coverage.',
  }),
});
export const FIELDS = Object.freeze({
  workflow: 'Workflow',
  risk: 'Cost of a wrong outcome',
  topology: 'Application boundary',
  harness: 'Integration test environment',
  browser: 'Browser smoke stability',
});
export const OPTIONS = Object.freeze({
  workflow: Object.freeze(Object.fromEntries(Object.entries(WORKFLOWS).map(([key,w])=>[key,w.title]))),
  risk: Object.freeze({ reversible: 'Easy to detect and undo', costly:'Costly, hard to recover or harms the user' }),
  topology: Object.freeze({ local:'One application; no independently deployed provider', service:'Consumer and provider are released separately' }),
  harness: Object.freeze({ isolated:'Disposable data and dependencies are available', shared:'Only a shared or unreliable environment is available' }),
  browser: Object.freeze({ stable:'A focused smoke check is stable', unstable:'Flaky, unavailable or not established' }),
});
export const DEFAULTS = Object.freeze({workflow:'booking',risk:'costly',topology:'service',harness:'isolated',browser:'unstable'});
export const LANES = Object.freeze({
  pr:'Before merge',
  integration:'Scheduled integration',
  candidate:'Release candidate',
  exploratory:'Focused human review',
  deferred:'Not in the gate',
});

export function buildPortfolio(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Choose a strategy configuration.');
  const settings = Object.fromEntries(Object.entries(OPTIONS).map(([key, choices])=>{
    if (!Object.hasOwn(input,key) || typeof input[key] !== 'string' || !Object.hasOwn(choices,input[key])) throw new RangeError('Unknown choice for ' + FIELDS[key] + '.');
    return [key,input[key]];
  }));
  const w=WORKFLOWS[settings.workflow];
  const separate=settings.topology==='service', isolated=settings.harness==='isolated', stable=settings.browser==='stable', costly=settings.risk==='costly';
  const checks = [
    {id:'unit', level:'Unit', lane:'pr', example:w.unit, owner:'Feature team', reason:'The rule has a precise expected result and needs no browser, service or database.'},
    {id:'contract', level:'Contract', lane:separate?'pr':'deferred', example:separate?w.contract:'Prefer the integration check while this has no independently deployed consumer/provider boundary.', owner:'Consumer and provider owners', reason:separate?'Check compatibility close to both builds; a browser failure is a late and indirect way to find a schema or behavior mismatch.':'A separate consumer-provider contract suite adds little for this topology. Keep explicit assertions on important interfaces.'},
    {id:'integration', level:'Integration', lane:isolated?(costly?'pr':'integration'):'deferred', example:w.integration, owner:'Feature and platform teams', reason:isolated?(costly?'Run this before merge because the costly outcome depends on state across components.':'Use the scheduled lane unless feedback is late or defects become harder to contain.'):'Shared state can make failures hard to interpret. Treat the missing reliable integration run as an evidence gap, not a pass.'},
    {id:'ui', level:'Browser / UI', lane:stable?'candidate':'deferred', example:w.ui, owner:'Feature and QE teams', reason:stable?'Use one browser journey to verify the wiring and the user-visible result; leave edge-case permutations to lower levels.':'Do not trust an unstable automated gate. Repair this smoke check and verify the essential journey on the candidate in the meantime.'},
    {id:'exploratory', level:'Exploratory', lane:'exploratory', example:w.exploration, owner:'Feature and QE teams', reason:'Use a short charter for behavior that is hard to model in fixed assertions. Capture evidence and turn repeatable discoveries into lower-level checks.'},
  ];
  const blindSpots=[w.boundary];
  if (!isolated) blindSpots.push('Missing isolated integration evidence. Provision disposable state or document equivalent, repeatable evidence before trusting the portfolio.');
  if (!stable) blindSpots.push('Browser automation is not release evidence yet. Run and record the essential candidate journey manually, then diagnose reliable ownership and selectors.');
  if (separate) blindSpots.push('A contract pass establishes compatibility for covered interactions, not that production networking, credentials or routing are configured correctly.');
  const controls=[
    'Before merge: use fixed inputs, versioned dependencies and failure output tied to the change. Do not call real external services.',
    isolated?'Integration: pin service and storage versions, use unique test identifiers and recreate state between runs. Save the fixture plus expected and actual state.':'Integration: use an isolated namespace or disposable environment with reset and ownership before adding this to a blocking lane.',
    stable?'Browser: use a representative candidate and stable locators; capture screenshots or traces only with approved synthetic data.':'Browser: preserve first-failure artifacts and diagnose flakiness; rerun only for diagnosis, not to erase a failure.',
    'Exploration: agree on a charter, record what was tried and link any evidence gap to a named owner.',
  ];
  return {kind:'automation-strategy-candidate',version:VERSION,settings,workflow:w.title,intent:w.intent,evidence:w.evidence,checks,blindSpots,controls,
    decision: costly && (!isolated||!stable)
      ? 'Proposed portfolio only. Close or explicitly adjudicate outstanding evidence gaps before using it to support release decisions.'
      : 'Proposed portfolio only. Confirm owners, budgets and evidence requirements with the team; no tests have been executed.'};
}

export function markdown(plan) {
  return [
    '# Automation strategy candidate', '', '**Workflow:** '+plan.workflow, '**Required outcome:** '+plan.intent, '', plan.decision,'',
    '## Assumptions', ...Object.entries(plan.settings).map(([key,value])=>'- '+FIELDS[key]+': '+OPTIONS[key][value]),'',
    '## Test portfolio', ...plan.checks.flatMap(c=>['### '+c.level+' · '+LANES[c.lane],c.example,c.reason,'Suggested owner: '+c.owner,'']),
    '## Environment and CI controls', ...plan.controls.map(x=>'- '+x),'','## Evidence to capture',plan.evidence,'',
    '## Known blind spots', ...plan.blindSpots.map(x=>'- '+x),'','Rule set: '+plan.version,'',
  ].join('\n');
}
