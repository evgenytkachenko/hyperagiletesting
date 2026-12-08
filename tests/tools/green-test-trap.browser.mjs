import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const {chromium} = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const packaged = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8875';
const browser = await chromium.launch(packaged ? {args:packaged.args, executablePath:await packaged.executablePath()} : {});
try {
  for (const width of [390,1280]) {
    const page = await browser.newPage({viewport:{width,height:850},acceptDownloads:true});
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    const response = await page.goto(base + '/tools/green-test-trap');
    assert.equal(response?.status(), 200);
    const radio = page.getByRole('radio',{name:'Eligible',exact:true});
    const broken = page.getByRole('heading',{name:'The broken service fails two policy checks.'});
    assert.equal(await broken.count(),0);
    await radio.press('Space');
    await page.getByRole('button',{name:'Check my prediction'}).press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'green-reveal');
    await page.getByRole('button',{name:'Run the independent cases'}).press('Enter');
    await broken.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'boundary-results');
    assert.equal(await page.getByText('Ineligible · Fail',{exact:true}).count(),2);
    await page.getByRole('button',{name:'Test the fix'}).press('Enter');
    await page.getByRole('heading',{name:'Fixed service meets all three expectations.'}).waitFor();
    assert.equal(await page.getByText('Ineligible · Fail',{exact:true}).count(),0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.LAB_AXE) {
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,'utf8')});
      const violations = await page.locator('main').evaluate(async node => (await window.axe.run(node, {
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
      })).violations.map(({id})=>id));
      assert.deepEqual(violations,[]);
    }
    const [download] = await Promise.all([page.waitForEvent('download'),page.getByRole('link',{name:'Download the offline Node script'}).click()]);
    assert.match(await readFile(await download.path(),'utf8'), /export function evaluate/);
    const copied = await page.context().request.get(base + '/green-test-trap/return-check.mjs');
    assert.equal(copied.status(),200);
    assert.equal(spawnSync(process.execPath,['--input-type=module'],{input:await copied.text()}).status,0);
    await page.getByRole('button',{name:'Start over'}).press('Enter');
    await page.waitForFunction(() => document.activeElement?.matches('input[name="prediction"][value="Eligible"]'));
    assert.equal(await radio.isChecked(),false);
    await page.close();
  }
  console.log('Prediction, keyboard focus, boundary contrast, fix, download and reset verified at both widths.');
} finally {
  await browser.close();
}
