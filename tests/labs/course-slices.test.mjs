import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture, summarizeRouting, projectRouting } from '../../src/app/companion/eval-slices/course-slices.mjs';

test('Lesson 6 observed result is computed from 100 unique authored cases', () => {
  assert.equal(new Set(fixture.rows.map(row => row.id)).size, 100);
  assert.deepEqual(summarizeRouting(fixture.rows), {
    groups: { routine: { passed: 85, total: 90 }, exception: { passed: 5, total: 10 } },
    total: 100, passed: 90, rate: 0.9,
  });
});

test('Changing the mix leaves both observed groups and the case evidence fixed', () => {
  const observed = summarizeRouting(fixture.rows);
  const before = JSON.stringify({ fixture, observed });
  assert.ok(Math.abs(projectRouting(observed.groups, 0.1) - 0.9) < 1e-12);
  assert.ok(Math.abs(projectRouting(observed.groups, 0.5) - 13 / 18) < 1e-12);
  assert.equal((projectRouting(observed.groups, 0.5) * 100).toFixed(1), '72.2');
  assert.equal(projectRouting(observed.groups, 0), 85 / 90);
  assert.equal(projectRouting(observed.groups, 1), 5 / 10);
  assert.equal(JSON.stringify({ fixture, observed }), before);
});

test('Empty slice cannot support a projection and invalid shares are rejected', () => {
  const { groups } = summarizeRouting(fixture.rows.filter(row => row.group === 'routine'));
  assert.equal(projectRouting(groups, 0.5), null);
  for (const invalid of [-1, 1.01, NaN, Infinity, '0.5']) {
    assert.throws(() => projectRouting(groups, invalid), RangeError);
  }
});

test('Changing a reference-labeled row changes the calculation', () => {
  const [row, ...rest] = fixture.rows;
  assert.equal(summarizeRouting([{ ...row, decision: 'review' }, ...rest]).passed, 89);
  assert.throws(() => summarizeRouting([{ ...row, decision: 'unknown' }]), TypeError);
});
