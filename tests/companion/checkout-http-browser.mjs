import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startCheckout } from '../../public/companion-assets/checkout-http/checkout.mjs';

const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const packaged = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8872';
const browser = await chromium.launch(packaged ? { args: packaged.args, executablePath: await packaged.executablePath() } : {});
try {
  for (const width of [390, 1280]) {
    const context = await browser.newContext({viewport:{width,height:850}, acceptDownloads:true});
    const page = await context.newPage();
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    await page.goto(base + '/companion/checkout#run-checkout');
    const scope = page.locator('#run-checkout');
    const broken = scope.getByRole('heading', { name:'Broken build · 3/6 checks passed' });
    assert.equal(await broken.isVisible(), false);
    await scope.locator('summary').press('Enter');
    await broken.waitFor();
    await scope.getByRole('heading', {name:'Fixed build · 6/6 checks passed'}).waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const [download] = await Promise.all([page.waitForEvent('download'), scope.getByRole('link', {name:'Download recorded JSON'}).click()]);
    assert.equal(JSON.parse(await readFile(await download.path(),'utf8'))[0].pass, false);
    if (process.env.LAB_AXE) {
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,'utf8')});
      const violations = await scope.evaluate(async node => (await window.axe.run(node, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(x=>x.id));
      assert.deepEqual(violations, []);
    }
    assert.equal((await page.request.get(base + '/tools/')).status(), 200);
    await context.close();
  }
  for (const [mode, id, count] of [['broken','order-2',2], ['fixed','order-1',1]]) {
    const app = await startCheckout(mode);
    const page = await browser.newPage();
    try {
      await page.route('**/*', route => route.request().url().startsWith(app.origin + '/') ? route.continue() : route.abort());
      await page.goto(app.origin);
      await page.getByRole('button', {name:'Place order'}).click();
      await page.getByRole('status').filter({hasText:'No reply'}).waitFor();
      await page.getByRole('button', {name:'Retry same checkout'}).click();
      await page.getByRole('status').filter({hasText:'Order ' + id}).waitFor();
      const ledger = await (await page.request.get(app.origin + '/ledger')).json();
      assert.equal(ledger.orders.length, count);
      assert.equal(ledger.chargeIds.length, count);
    } finally { await page.close(); await app.close(); }
  }
  console.log('Checkout: keyboard reveal, mobile and desktop, download, accessible section, route alias, and both local browser flows verified.');
} finally { await browser.close(); }
