import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium} = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const packaged = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8875';
const browser = await chromium.launch(packaged ? {args:packaged.args,executablePath:await packaged.executablePath()} : {});
try {
  for (const width of [390,1280]) {
    const context = await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
    const page = await context.newPage();
    const external = [];
    await page.route('**/*', route => {
      const url = route.request().url();
      if (url.startsWith(base + '/')) return route.continue();
      external.push(url);
      return route.abort();
    });
    await page.goto(base + '/tools/eval-evidence-handoff#cost-per-task');
    const section = page.locator('#cost-per-task');
    await section.getByRole('heading',{name:'Which AI setup costs less per correct task?'}).waitFor();
    const score = section.getByRole('heading',{name:'B costs less per verified task'});
    const gate = section.getByRole('heading',{name:'Only B meets the deadline rule'});
    assert.equal(await score.count(),0);
    assert.equal(await gate.count(),0);
    const radio = section.getByRole('radio',{name:'Setup A'});
    await radio.press('Space');
    await section.getByRole('button',{name:'Reveal cost per task'}).press('Enter');
    await score.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === 'B costs less per verified task');
    assert.equal(await section.getByText('13.33¢',{exact:true}).isVisible(),true);
    assert.equal(await section.getByText('11.11¢',{exact:true}).isVisible(),true);
    assert.equal(await section.getByText('7.37¢',{exact:true}).count(),0);
    await section.getByRole('button',{name:'Check the deadline rule'}).press('Enter');
    await gate.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === 'Only B meets the deadline rule');
    assert.equal(await section.getByText('8 / 10, below minimum').isVisible(),true);
    assert.equal(await section.getByText('9 / 10, meets minimum').isVisible(),true);
    assert.equal(await section.getByText('7.37¢',{exact:true}).isVisible(),true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      section.getByRole('link',{name:'Download results and task records'}).click(),
    ]);
    const data = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.equal(data.minimumDeadlineTasks,9);
    assert.deepEqual(data.configurations.map(c=>[c.taskResults.length,c.gate]), [[100,'misses'],[100,'meets'],[100,'misses']]);
    if (process.env.LAB_AXE) {
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,'utf8')});
      assert.deepEqual(await section.evaluate(async node => (await window.axe.run(node)).violations.map(v=>v.id)),[]);
    }
    await section.getByRole('button',{name:'Start over'}).press('Enter');
    assert.equal(await score.count(),0);
    await page.waitForFunction(() => document.activeElement?.matches('input[name="cost-prediction"][value="A"]'));
    assert.equal(await radio.isChecked(),false);
    assert.deepEqual(external,[]);
    await context.close();
  }
  console.log('Keyboard focus, staged reveal, reset and JSON verified at both widths. ' + (process.env.LAB_AXE ? 'Scoped axe checks passed.' : 'Axe not run.'));
} finally {
  await browser.close();
}
