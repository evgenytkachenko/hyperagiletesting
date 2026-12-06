import { L01 } from './content.mjs'
import { CLOCK, DATE, ZONE, VERSION, PRESET, execute, evaluate, verdict, fingerprint } from './engine.mjs'

export const CALENDAR_PACKET = 'haq.trust-calendar.replay'
export const CALENDAR_PACKET_VERSION = 1
export const CALENDAR_FIXTURE_VERSION = 'lesson-one@1'
export const calendarCaseIds = Object.freeze(L01.map(({ id }) => id))
export const maxReplayBytes = 128 * 1024

export function calendarDecision(stages) {
  const { shape, interpretation, slots } = stages
  if (slots === 'FAIL') return { status: 'hold', reason: 'The suggested times violate the request.' }
  if (shape !== 'PASS' || slots !== 'PASS') return { status: 'investigate', reason: 'A usable outcome has not been established.' }
  if (interpretation !== 'PASS') return { status: 'investigate', reason: 'The suggested times fit, but the supplied interpretation does not. Keep both checks.' }
  return { status: 'matches_request', reason: 'For this practice case, both the interpretation and the suggested times match the request.' }
}

export function replayCalendar(caseId, learner = {}) {
  const scenario = L01.find(s => s.id === caseId)
  if (!scenario) throw new Error('Choose a known Lesson 1 case.')
  const { finding = '', decision = '' } = learner
  if (![finding, decision].every(s => typeof s === 'string' && s.length <= 1800)) throw new Error('Notes must be text, up to 1,800 characters per field.')
  const observation = execute(scenario)
  const results = evaluate(scenario, observation)
  const stages = { shape: results[0].verdict, interpretation: results[1].verdict, slots: verdict(results.slice(2)) }
  const body = {
    schema: CALENDAR_PACKET,
    schemaVersion: CALENDAR_PACKET_VERSION,
    fixtureVersion: CALENDAR_FIXTURE_VERSION,
    engineVersion: VERSION,
    scenario: {
      id: caseId,
      family: scenario.family,
      competency: 'independent-interpretation-and-outcome',
      risk: 'read-only-practice',
      provenance: 'Authored synthetic scheduling interpretation, not a model run.',
      virtualClock: CLOCK,
      localDate: DATE,
      timeZone: ZONE,
      request: scenario.request,
      initialBusy: scenario.busy.map(x => [...x]),
      workday: [...scenario.work],
      sourceArtifact: scenario.rawText,
      applicationInput: { ...scenario.input },
      expected: { ...scenario.expected },
    },
    configuration: { variant: 'baseline', checks: PRESET.map(x => ({ ...x })) },
    evidence: {
      ids: observation.evidenceIds,
      raw: observation.raw,
      used: observation.applied,
      changes: observation.transformations,
      slots: observation.slots,
      calendarUnchanged: JSON.stringify(observation.before) === JSON.stringify(observation.after),
    },
    checks: results,
    stages,
    policy: calendarDecision(stages),
    learner: { finding, decision },
  }
  return { ...body, fingerprint: fingerprint(body) }
}

export function parseCalendarPacket(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > maxReplayBytes) {
    throw new Error('Choose a Trust Calendar replay under 128 KiB.')
  }
  let saved
  try { saved = JSON.parse(text) } catch { throw new Error('The replay file is not valid JSON.') }
  if (saved?.schema !== CALENDAR_PACKET || saved.schemaVersion !== CALENDAR_PACKET_VERSION ||
      saved.fixtureVersion !== CALENDAR_FIXTURE_VERSION || saved.engineVersion !== VERSION) {
    throw new Error('The replay file is not compatible with this exercise version.')
  }
  if (typeof saved.learner?.finding !== 'string' || typeof saved.learner?.decision !== 'string') {
    throw new Error('The replay file is missing its learner notes fields.')
  }
  // Only the whitelisted case ID and bounded free text are consumed; evidence and verdicts are recomputed.
  return replayCalendar(saved.scenario?.id, saved.learner)
}
