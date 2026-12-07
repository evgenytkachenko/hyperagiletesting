import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { runCheckout, startCheckout } from '../../public/companion-assets/checkout-http/checkout.mjs';

const executable = fileURLToPath(new URL('../../public/companion-assets/checkout-http/checkout.mjs', import.meta.url));

test('published evidence matches fresh loopback HTTP runs', async () => {
  const recorded = JSON.parse(await readFile(new URL('../../public/companion-assets/checkout-http/results.json', import.meta.url), 'utf8'));
  const broken = await runCheckout('broken');
  const fixed = await runCheckout('fixed');
  assert.deepEqual([broken, fixed], recorded);
  assert.equal(broken.pass, false);
  assert.deepEqual(broken.checks.filter(({pass}) => !pass).map(({id})=>id), [
    'retry-returns-first-order', 'orders-after-retry', 'simulated-charges-after-retry',
  ]);
  assert.equal(fixed.pass, true);
  assert.equal(fixed.checks.length, 6);
});

test('checkout rejects a missing key without creating records; fresh runtime starts empty', async () => {
  const app = await startCheckout('fixed');
  try {
    assert.match(app.origin, /^http:\/\/127\.0\.0\.1:[0-9]+$/);
    const rejected = await fetch(app.origin + '/checkout', { method:'POST' });
    assert.equal(rejected.status, 400);
    await rejected.json();
    const ledger = await fetch(app.origin + '/ledger');
    assert.deepEqual(await ledger.json(), {orders:[], chargeIds:[]});
  } finally { await app.close(); }
});

test('CLI exposes failures and rejects invalid usage distinctly', () => {
  for (const [mode, code] of [['broken', 1], ['fixed', 0], ['demo', 0], ['invalid', 2]]) {
    const result = spawnSync(process.execPath, [executable, mode], {encoding:'utf8', timeout:9000});
    assert.equal(result.status, code, result.stderr);
    if (code !== 2) assert.doesNotThrow(() => JSON.parse(result.stdout));
  }
});
