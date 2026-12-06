import assert from 'node:assert/strict';
import test from 'node:test';
import {buildHandoff,calendarCaseIds,evaluatePosition,handoffBrief,parseCalendarPacket} from '../../src/app/tools/eval-evidence-handoff/handoff.mjs';
import {replayCalendar} from '../../src/labs/calendar-replay.mjs';

test('same-req reference validates each fixture independently of application correction', ()=>{
  for (const id of calendarCaseIds) {
    const report = buildHandoff(id);
    assert.deepEqual(report.reference.stages,{shape:'PASS',interpretation:'PASS',slots:'PASS'});
    assert.deepEqual(report.reference.changes,[]);
    assert.deepEqual(report.reference.slots,report.evidence.slots);
    assert.equal(report.replay.fingerprint,replayCalendar(id).fingerprint);
  }
});
test('a green schedule can hold under end-to-end policy but disclose risk for outcome-only policy', ()=>{
  const a=buildHandoff('by-45');
  const b=buildHandoff('by-45',{policy:'outcome'});
  assert.equal(a.candidate.interpretation,'FAIL');
  assert.equal(a.candidate.slots,'PASS');
  assert.equal(a.position.id,'hold');
  assert.equal(b.position.id,'outcome-only');
  assert.ok(b.risks.some(r=>r.includes('application corrections')));
  assert.equal(buildHandoff('after-last-45').position.id,'case-supported');
});
test('missing output is review regardless of policy and omitted from exported evidence',()=>{
  for (const policy of ['endToEnd','outcome']) {
    const r=buildHandoff('by-45',{blocked:'slots',policy});
    assert.equal(r.position.id,'review');
    assert.equal(r.evidence.slots,null);
    assert.equal(r.evidence.ids.slots,null);
    assert.match(handoffBrief(r),/Final slots: withheld/);
  }
  const r=buildHandoff('after-last-45',{blocked:'raw'});
  assert.equal(r.candidate.interpretation,'INCONCLUSIVE');
  assert.equal(r.evidence.raw,null);
  assert.equal(r.evidence.changes,null);
  assert.equal(r.position.id,'review');
});
test('candidate failure dominates known good hidden or visible', ()=>{
  for(const policy of ['endToEnd','outcome']) {
    assert.equal(evaluatePosition({shape:'PASS',interpretation:'PASS',slots:'FAIL'},policy).id,'hold');
  }
});
test('imported case identity is replayed; spoofed results do not contribute', ()=>{
  const packet=replayCalendar('by-45',{finding:'Discard me',decision:'Approve!'});
  packet.stages.interpretation='PASS';
  packet.evidence.slots=[];
  const restored=parseCalendarPacket(JSON.stringify(packet));
  assert.equal(restored.stages.interpretation,'FAIL');
  assert.ok(restored.evidence.slots.length);
  assert.equal(buildHandoff(restored.scenario.id).note,'');
  assert.throws(()=>parseCalendarPacket('{"schema":"bad"}'),/not compatible/);
  assert.throws(()=>buildHandoff('by-45',{owner:'x'.repeat(101)}),/100 characters/);
});
