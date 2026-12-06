import assert from 'node:assert/strict';
import test from 'node:test';
import {buildPortfolio, DEFAULTS, markdown, OPTIONS} from '../../src/app/tools/automation-strategy/portfolio.mjs';

const lane = (p, id) => p.checks.find(check=>check.id===id).lane;
test('default booking separates state, compatibility, UI and exploration', () => {
  const p=buildPortfolio(DEFAULTS);
  assert.deepEqual(p.checks.map(x=>[x.id,x.lane]),[['unit','pr'],['contract','pr'],['integration','pr'],['ui','deferred'],['exploratory','exploratory']]);
  assert.match(p.checks.find(x=>x.id==='integration').example,/one reservation in persisted state/i);
  assert.match(p.decision,/outstanding evidence gaps/);
  assert.match(p.blindSpots.join(' '),/not release evidence yet/);
});
test('settings independently alter the applicable layer or placement', () => {
  assert.equal(lane(buildPortfolio({...DEFAULTS,topology:'local'}),'contract'),'deferred');
  assert.equal(lane(buildPortfolio({...DEFAULTS,risk:'reversible'}),'integration'),'integration');
  assert.equal(lane(buildPortfolio({...DEFAULTS,harness:'shared'}),'integration'),'deferred');
  assert.equal(lane(buildPortfolio({...DEFAULTS,browser:'stable'}),'ui'),'candidate');
});
test('an unreliable harness is never accepted as blocking evidence', () => {
  for (const risk of Object.keys(OPTIONS.risk)) {
    const p=buildPortfolio({...DEFAULTS,risk,harness:'shared'});
    assert.match(p.blindSpots.join(' '),/Missing isolated integration evidence/);
    assert.equal(lane(p,'integration'),'deferred');
  }
});
test('the three fictional workflows use distinct checks and output a reproducible report', () => {
  const rows=Object.keys(OPTIONS.workflow).map(workflow=>buildPortfolio({...DEFAULTS,workflow}));
  for(const id of ['unit','contract','integration','ui','exploratory']){
    assert.equal(new Set(rows.map(r=>r.checks.find(x=>x.id===id).example)).size,3);
  }
  for (const row of rows) {
    assert.equal(markdown(row),markdown(buildPortfolio(JSON.parse(JSON.stringify(row.settings)))));
    assert.match(markdown(row),/^# Automation strategy candidate/);
    assert.match(markdown(row),/Known blind spots/);
  }
});
test('rejects invalid, missing and inherited settings instead of silently upgrading confidence', () => {
  assert.throws(()=>buildPortfolio(null),TypeError);
  assert.throws(()=>buildPortfolio({}),RangeError);
  assert.throws(()=>buildPortfolio({...DEFAULTS,harness:'production'}),RangeError);
  assert.throws(()=>buildPortfolio({...DEFAULTS,browser:'__proto__'}),RangeError);
  assert.throws(()=>buildPortfolio(Object.create(DEFAULTS)),RangeError);
});
