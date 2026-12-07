import { checkLibrary, fullCheckIds, libraryVersion } from './check-library.mjs'
import { dataset, runDataset, validateDataset } from './dataset-studio.mjs'
import { projectPlan, starterChecks } from './guided-eval.mjs'

export const workshopVersion = 'haq.eval-workshop/v1'
export const agenda = [
  ['5 min', 'Agree on what matters', 'The facilitator reads the request. The evaluator names the checks already in place. Everyone predicts what those checks might miss.'],
  ['12 min', 'Run both sets of checks', 'The evaluator reveals the starter result, then adds the missing checks. The evidence reviewer compares the same case in both reports and points to the request, the response and the proposed slots.'],
  ['8 min', 'Make a team decision', 'The decision owner cites one case and one check, writes what the evidence supports, and names who will do what next.'],
  ['5 min', 'Share and debrief', 'Export the brief and record a remaining uncertainty. Ask what new evidence would change the team’s recommendation.'],
]
export const choices = [
  ['hold', 'Hold and investigate'],
  ['expand', 'Collect more evidence'],
  ['scoped', 'Proceed with a limited follow-up'],
]
export const defaultDataset = () => projectPlan(starterChecks, ['exact-deadline'])

export function compareWorkshop(input = defaultDataset()) {
  const { rows } = validateDataset(input)
  const plan = checks => validateDataset(dataset(rows, 'custom', {version: libraryVersion, checks}))
  const starter = plan(starterChecks)
  const strengthened = plan(fullCheckIds)
  return {
    starter, strengthened,
    before: runDataset(starter), after: runDataset(strengthened),
    added: checkLibrary.filter(x => !starter.suite.checks.includes(x.id)),
  }
}

export function availableEvidence(run) {
  return run.after.cases.filter(x => x.split === 'assessment' && x.admission === 'scored')
    .flatMap(row => row.checks.filter(x => x.verdict).map(check => ({row, check})))
}

export function formatValue(value) {
  return typeof value === 'string' ? value : JSON.stringify(value)
}

export function workshopBrief(run, form) {
  const recommendation = choices.find(([id]) => id === form.recommendation)?.[1]
  const evidence = availableEvidence(run).find(({row, check}) => row.id === form.caseId && check.kind === form.checkId)
  const clean = (value, max) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : ''
  const owner = clean(form.owner, 100)
  const reasoning = clean(form.reasoning, 600)
  const next = clean(form.next, 600)
  const uncertainty = clean(form.uncertainty, 600)
  if (!recommendation || !evidence || !owner || !reasoning || !next || !uncertainty) {
    throw Error('Choose a scored assessment case and check, then complete the decision, owner, follow-up and remaining uncertainty.')
  }
  const {row, check} = evidence
  const before = run.before.cases.find(x => x.id === row.id)
  const assessment = run.after.summary.assessment
  if (form.recommendation === 'scoped' && (assessment.failed || assessment.inconclusive || assessment.drafts)) {
    throw Error('The strengthened checks found unresolved assessment results. Record an investigation or more evidence before proceeding.')
  }
  const label = checkLibrary.find(x => x.id === check.kind)?.label ?? check.kind
  return [
    '# AI Eval Workshop · Team decision brief', '',
    'Workshop version: ' + workshopVersion,
    'Checks: ' + run.after.suite.version,
    'Dataset: ' + run.after.schema + '/v' + run.after.schemaVersion,
    'Recommendation: ' + recommendation,
    'Reason: ' + reasoning, '',
    '## Evidence from the same assessment case',
    'Case: ' + row.id,
    'Request: ' + clean(row.request, 300),
    'Starter case verdict: ' + before.status,
    'Strengthened case verdict: ' + row.status,
    'Check: ' + label + ' (' + check.kind + ') · ' + check.verdict,
    'Evidence reference: ' + check.evidenceId,
    'Expected: ' + formatValue(check.expected),
    'Observed: ' + formatValue(check.observed),
    'Finding: ' + check.why,
    'Strengthened assessment: ' + assessment.passed + '/' + assessment.scored + ' passed; ' + assessment.failed + ' failed; ' + assessment.inconclusive + ' inconclusive.', '',
    '## Follow-up',
    'Owner: ' + owner,
    'Next action: ' + next,
    'What we still do not know: ' + uncertainty, '',
    'Synthetic, reviewed examples only. This brief supports a workshop decision, not production approval.', '',
  ].join('\n')
}

export const facilitatorGuide = [
  '# AI Eval Workshop · Facilitator guide', '',
  '30 minutes · 2–5 people · one shared screen · no credentials or live AI', '',
  'Open https://hyperagiletesting.com/tools/eval-workshop and use the supplied synthetic dataset. A compatible synthetic Dataset Studio export also works; check its assessment labels first.', '',
  ...agenda.flatMap(([time, title, prompt]) => ['## ' + title + ' (' + time + ')', prompt, '']),
  '## Facilitator key (supplied dataset · keep hidden until reveal)',
  'On after-three, the starter checks pass. Read the original request and point to after_last: true in the recorded response. The user did not ask to wait until after the last meeting. The strengthened interpretation check fails that case even though it offered a valid slot.',
  'Use exact-deadline as a control: it passes both suites. Keep the new check, investigate the unsupported condition, and confirm the fix with new reviewed assessment cases.', '',
  '## Decision card',
  'Recommendation: ______    Assessment case: ______    Check and observed value: ______',
  'Why: ______    Owner and next action: ______    Remaining uncertainty: ______', '',
  'Do not treat this fixed practice set as production evidence.', '',
].join('\n')
