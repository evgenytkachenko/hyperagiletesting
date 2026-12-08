import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {evaluate} from '../../public/green-test-trap/return-check.mjs';

test('a generated check can pass for the wrong reason', () => {
  const rows = evaluate();
  assert.deepEqual(rows.map(r => r.generatedPass), [true,true,true]);
  assert.deepEqual(rows.map(r => r.shapeValid), [true,true,true]);
  assert.deepEqual(rows.map(r => r.fakePass), [true,true,true]);
  assert.deepEqual(rows.map(r => r.servicePass), [false,false,true]);
});
test('same expectations accept the inclusive boundary and reject day 31 after delivery', () => {
  const rows = evaluate(true);
  assert.deepEqual(rows.map(r => [r.requested-r.delivered,r.expected,r.service]), [[28,true,true],[30,true,true],[31,false,false]]);
  assert.deepEqual(rows.map(r => r.generatedPass), [false,false,true]);
});
test('downloaded script exposes CI exit codes and structured evidence', () => {
  const script = fileURLToPath(new URL('../../public/green-test-trap/return-check.mjs', import.meta.url));
  const run = mode => spawnSync(process.execPath,[script,mode],{encoding:'utf8'});
  const broken = run('broken');
  assert.equal(broken.status,1);
  assert.equal(JSON.parse(broken.stdout).passed,false);
  const fixed = run('fixed');
  assert.equal(fixed.status,0);
  assert.equal(JSON.parse(fixed.stdout).passed,true);
  assert.equal(run('compare').status,0);
  assert.equal(run('unknown').status,2);
});
