import assert from 'node:assert/strict';
import test from 'node:test';
import {assess, readAssessment, questions, rubricVersion} from '../../src/app/tools/maturity-assessment/assessment.mjs';

test('zero means no practice, unknown means no claim', () => {
  const result = assess({'risk-depth':{level:0}});
  assert.equal(result.pillars[0].score, 0);
  assert.deepEqual(result.pillars[0], {name:'Risk-Based Validation Depth',score:0,known:1,total:2,points:0,available:6,notes:0});
  assert.equal(result.pillars[1].score, null);
  assert.equal(result.known, 1);
  assert.equal(result.unknowns.length, 7);
  assert.equal(result.gaps[0].priority, 6);
});

test('documented weights, coverage, and tie-breaking are deterministic', () => {
  const answers = {
    'risk-depth':{level:2,evidence:' sprint check '},
    'critical-behavior':{level:0},
    'production-learning':{level:0},
  };
  const result = assess(answers);
  assert.equal(result.pillars[0].score, 44); // (2×2 + 1×0) ÷ 9
  assert.equal(result.pillars[0].notes, 1);
  assert.deepEqual(result.gaps.map(q => [q.id, q.priority]), [
    ['critical-behavior', 3], ['production-learning', 3], ['risk-depth', 2],
  ]);
  const replay = assess(readAssessment(JSON.stringify({version:rubricVersion,answers})));
  assert.deepEqual(replay,result);
  assert.equal(result.gaps[0].actions.length,3);
  assert.ok(result.gaps[0].owner);
});

test('maximum maturity produces no improvement claim', () => {
  const answers = Object.fromEntries(questions.map(q => [q.id,{level:3}]));
  const result = assess(answers);
  assert.equal(result.gaps.length,0);
  assert.equal(result.unknowns.length,0);
  assert.deepEqual(result.pillars.map(p => p.score),[100,100,100,100]);
  assert.equal(result.pillars[0].notes,0);
});

test('bounded parser ignores unknown fields and rejects bad versions or data', () => {
  assert.deepEqual(readAssessment('{'),{});
  assert.deepEqual(readAssessment('{"version":999,"answers":{}}'),{});
  assert.deepEqual(readAssessment(JSON.stringify({version:rubricVersion,answers:{'risk-depth':{level:'3',evidence:3},invalid:{level:1}}})),
    {'risk-depth':{level:null,evidence:''}});
  assert.equal(readAssessment(JSON.stringify({version:rubricVersion,answers:{'risk-depth':{evidence:'a'.repeat(700)}}}))['risk-depth'].evidence.length,500);
  assert.deepEqual(readAssessment('a'.repeat(13000)),{});
});
