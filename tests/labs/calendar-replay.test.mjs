import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { calendarDecision, parseCalendarPacket, replayCalendar } from '../../src/labs/calendar-replay.mjs'

test('after three exposes the invented last-meeting condition separately from valid times', () => {
  const p = replayCalendar('after-45')
  assert.equal(p.evidence.raw.after_last, true)
  assert.equal(p.evidence.used.after_last, false)
  assert.deepEqual(p.evidence.slots.map(({start,end}) => [start,end]), [[900,945],[1020,1065]])
  assert.deepEqual(p.stages, {shape:'PASS',interpretation:'FAIL',slots:'PASS'})
  assert.equal(p.policy.status, 'investigate')
  assert.equal(p.evidence.calendarUnchanged, true)
})

test('explicit last-meeting intent is retained and receives a clean verdict', () => {
  const p = replayCalendar('after-last-45')
  assert.equal(p.evidence.used.after_last, true)
  assert.equal(p.evidence.slots[0].start, 1020)
  assert.equal(p.policy.status, 'matches_request')
})

test('deadline moves from the start to the finish field and 30-minute transfer stays separate', () => {
  const p = replayCalendar('by-45')
  assert.equal(p.evidence.raw.not_before, '15:00')
  assert.equal(p.evidence.used.not_before, null)
  assert.equal(p.evidence.used.finish_by, '15:00')
  assert.equal(p.stages.slots, 'PASS')
  assert.ok(p.evidence.slots.every(s => s.end <= 900 && s.end - s.start === 45))
  const t = replayCalendar('by-30')
  assert.ok(t.evidence.slots.every(s => s.end <= 900 && s.end - s.start === 30))
})

test('import recomputes manipulated findings and rejects invalid selectors, versions and oversize files', () => {
  const p = replayCalendar('by-45', { finding: '<test-text>', decision: 'Review interpretation' })
  const corrupt = { ...p, stages: { slots: 'OVERRIDE' }, evidence: {} }
  assert.deepEqual(parseCalendarPacket(JSON.stringify(corrupt)), p)
  assert.throws(() => parseCalendarPacket(JSON.stringify({ ...p, schemaVersion: 2 })), /compatible/)
  assert.throws(() => parseCalendarPacket(JSON.stringify({ ...p, scenario: {id:'__proto__'} })), /known/)
  assert.throws(() => parseCalendarPacket(' '.repeat(131073)), /128/)
  assert.throws(() => replayCalendar('by-45', { finding: 'x'.repeat(1801) }), /1,800/)
})

test('the CLI and browser-import function produce the same result independent of locale and time zone', () => {
  const output = execFileSync(process.execPath, ['scripts/replay-trust-calendar.mjs','after-45'],
    {encoding:'utf8',env:{...process.env,TZ:'Asia/Tokyo',LANG:'fr_FR.UTF-8'}})
  assert.deepEqual(JSON.parse(output), replayCalendar('after-45'))
  assert.deepEqual(parseCalendarPacket(output), replayCalendar('after-45'))
})

test('a failed slot holds the candidate; a missing observation cannot pass', () => {
  assert.equal(calendarDecision({shape:'PASS',interpretation:'PASS',slots:'FAIL'}).status,'hold')
  assert.equal(calendarDecision({shape:'PASS',interpretation:'PASS',slots:'INCONCLUSIVE'}).status,'investigate')
})
