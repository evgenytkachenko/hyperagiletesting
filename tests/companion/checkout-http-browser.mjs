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
    const outcome = scope.getByRole('heading', {name:'What the two runs recorded'});
    assert.equal(await outcome.isVisible(), false);
    const screen = scope.getByRole('radio', {name:'The confirmation screen'});
    await screen.press('Space');
    await scope.getByRole('button', {name:'Check my choice'}).press('Enter');
    await outcome.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === 'What the two runs recorded');
    assert.ok(await scope.getByText('Both builds show a confirmation after retry.', {exact:false}).isVisible());
    const charges = scope.getByRole('heading', {name:'Fictional charges recorded'}).locator('..');
    assert.deepEqual(await charges.locator('dd').allTextContents(), ['2','1']);
    await scope.getByRole('button', {name:'Try a different answer'}).press('Enter');
    assert.equal(await outcome.isVisible(), false);
    assert.equal(await screen.evaluate(node => document.activeElement === node), true);
    const reply = scope.getByRole('radio', {name:'The order ID in the retry response'});
    await reply.check();
    await scope.getByRole('button', {name:'Check my choice'}).click();
    assert.ok(await scope.getByText('A different ID exposes the duplicate order', {exact:false}).isVisible());
    await scope.getByRole('button', {name:'Try a different answer'}).click();
    await scope.getByRole('radio', {name:'The server’s charge ledger'}).check();
    await scope.getByRole('button', {name:'Check my choice'}).click();
    assert.ok(await scope.getByText('The ledger records the number of charges.', {exact:false}).isVisible());
    assert.match(await scope.getByRole('link', {name:'See the successful Pages run'}).getAttribute('href'), /47910453992\/attempts\/2$/);
    const [recipe] = await Promise.all([page.waitForEvent('download'), scope.getByRole('link', {name:'Download the team test recipe'}).click()]);
    assert.match(await readFile(await recipe.path(),'utf8'), /One charge for this attempt/);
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
  console.log('Checkout: all prediction choices, keyboard reveal and reset, mobile and desktop, downloads, route alias, and both local browser flows verified.' + (process.env.LAB_AXE ? ' Axe ran with no scoped violations.' : ' Axe skipped (LAB_AXE not set).'));
} finally { await browser.close(); }
