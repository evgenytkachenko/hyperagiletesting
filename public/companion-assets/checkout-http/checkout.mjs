import { createServer } from 'node:http';
import { once } from 'node:events';
import { pathToFileURL } from 'node:url';

const revisionFor = { broken: 'checkout-v27-broken', fixed: 'checkout-v27-fixed' };
const browser = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Checkout v27 local demo</title>
<main><h1>Checkout v27 local demo</h1><p>All orders and charges are fictional.</p>
<button id="buy">Place order</button> <button id="retry" disabled>Retry same checkout</button>
<p id="result" role="status">Ready.</p>
<script>
const buy = document.querySelector('#buy'), retry = document.querySelector('#retry'), result = document.querySelector('#result');
async function place(drop) {
  buy.disabled = true; retry.disabled = true;
  try {
    const response = await fetch('/checkout', { method:'POST', headers:{'X-Checkout-Key':'demo-customer:checkout-1', ...(drop ? {'X-Lose-Reply':'yes'} : {})} });
    if (!response.ok) throw new Error(response.status);
    const order = await response.json();
    result.textContent = 'Order ' + order.orderId;
  } catch {
    result.textContent = 'No reply. The order may have completed. Retry the same checkout.';
  } finally { retry.disabled = false; }
}
buy.onclick = () => place(true);
retry.onclick = () => place(false);
</script></main></html>`;

export async function startCheckout(mode) {
  if (!Object.hasOwn(revisionFor, mode)) throw new Error('Use broken or fixed.');
  const orders = [], byKey = new Map(), chargeIds = [];
  const server = createServer((req, res) => {
    const reply = (status, body, type = 'application/json') => {
      res.writeHead(status, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    if (req.method === 'GET' && req.url === '/') return reply(200, browser, 'text/html; charset=utf-8');
    if (req.method === 'GET' && req.url === '/ledger') return reply(200, { orders, chargeIds });
    if (req.method !== 'POST' || req.url !== '/checkout') return reply(404, { error:'Not found' });
    const key = req.headers['x-checkout-key'];
    if (typeof key !== 'string' || !/^[a-z0-9:-]{1,80}$/i.test(key)) return reply(400, { error:'A checkout key is required' });
    let order = mode === 'fixed' ? byKey.get(key) : undefined;
    if (!order) {
      order = { orderId: 'order-' + (orders.length + 1), key };
      orders.push(order);
      chargeIds.push('sim-charge-' + orders.length);
      if (mode === 'fixed') byKey.set(key, order);
    }
    if (req.headers['x-lose-reply'] === 'yes') {
      // The client may see headers. It must never receive a usable confirmation.
      const body = JSON.stringify(order);
      res.writeHead(200, { 'content-type': 'application/json', 'content-length': Buffer.byteLength(body), connection: 'close' });
      res.write(body.slice(0, 1), () => req.socket.destroy());
      return;
    }
    reply(200, order);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  return { origin: 'http://127.0.0.1:' + port, close: () => new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve())) };
}

export async function runCheckout(mode) {
  const app = await startCheckout(mode);
  const opts = (key, drop = false) => ({ method: 'POST', signal: AbortSignal.timeout(3000), headers: { 'X-Checkout-Key': key, ...(drop ? { 'X-Lose-Reply':'yes' } : {}) } });
  const checks = [];
  const measure = (id, expected, observed) => checks.push({ id, expected, observed, pass: expected === observed });
  const get = async path => {
    const reply = await fetch(app.origin + path, { signal: AbortSignal.timeout(3000) });
    if (!reply.ok) throw new Error('Unexpected HTTP status: ' + reply.status);
    return reply.json();
  };
  try {
    const key = 'demo-customer:same-checkout';
    let disconnected = false;
    try {
      const initial = await fetch(app.origin + '/checkout', opts(key, true));
      await initial.json();
    }
    catch (err) {
      if (!['UND_ERR_SOCKET', 'ECONNRESET', 'UND_ERR_RES_CONTENT_LENGTH_MISMATCH'].includes(err.cause?.code)) throw err;
      disconnected = true;
    }
    const afterDrop = await get('/ledger');
    measure('client-received-no-confirmation', true, disconnected);
    measure('first-order-committed-before-retry', 1, afterDrop.orders.length);
    const retry = await fetch(app.origin + '/checkout', opts(key));
    if (!retry.ok) throw new Error('Checkout retry failed: ' + retry.status);
    const reply = await retry.json();
    const afterRetry = await get('/ledger');
    measure('retry-returns-first-order', afterDrop.orders[0]?.orderId ?? 'missing-first-order', reply.orderId ?? 'missing-retry-order');
    measure('orders-after-retry', 1, afterRetry.orders.length);
    measure('simulated-charges-after-retry', 1, afterRetry.chargeIds.length);
    const other = await fetch(app.origin + '/checkout', opts('demo-customer:new-checkout'));
    if (!other.ok) throw new Error('Independent checkout failed: ' + other.status);
    const otherOrder = await other.json();
    const afterOther = await get('/ledger');
    measure('new-key-can-place-separate-order', true, otherOrder.orderId !== reply.orderId && afterOther.orders.length === afterRetry.orders.length + 1);
    return {
      schema: 'haq-checkout-http-v1',
      revision: revisionFor[mode],
      execution: 'real-http-loopback',
      data: 'synthetic',
      checks,
      pass: checks.every(check => check.pass),
    };
  } finally { await app.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [mode, extra] = process.argv.slice(2);
    if (extra || !['broken', 'fixed', 'demo', 'serve-broken', 'serve-fixed'].includes(mode)) {
      console.error('Usage: node checkout.mjs broken|fixed|demo|serve-broken|serve-fixed');
      process.exitCode = 2;
    } else if (mode.startsWith('serve-')) {
      const app = await startCheckout(mode.slice(6));
      console.log('Open ' + app.origin + ' in your browser. Ctrl+C stops the local demo.');
    } else if (mode === 'demo') {
      const reports = [await runCheckout('broken'), await runCheckout('fixed')];
      console.log(JSON.stringify(reports, null, 2));
      if (reports[0].pass || !reports[1].pass) process.exitCode = 1;
    } else {
      const report = await runCheckout(mode);
      console.log(JSON.stringify(report, null, 2));
      if (!report.pass) process.exitCode = 1;
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}

