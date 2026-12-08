import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {chromium} = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const chromiumPackage = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8883';
const browser = await chromium.launch(chromiumPackage ? {args:chromiumPackage.args,executablePath:await chromiumPackage.executablePath()} : {});
const fixture = JSON.parse(await readFile(new URL('../../public/release-evidence-diff/example.json',import.meta.url),'utf8'));
try {
  for (const width of [390,1280]) {
    const context = await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
    const page = await context.newPage();
    const external = [];
    await page.route('**/*', route => {
      if (route.request().url().startsWith(base + '/')) return route.continue();
      external.push(route.request().url());
      return route.abort();
    });
    await page.goto(base + '/tools/release-evidence-diff');
    assert.equal(await page.getByRole('heading',{name:'Candidate evidence is incomplete'}).count(),0);
    await page.getByRole('button',{name:'Compare checkout reports'}).press('Enter');
    const result = page.getByRole('region',{name:'Candidate evidence is incomplete'});
    await result.waitFor();
    await page.waitForFunction(() => document.activeElement?.id === 'evidence-result-heading');
    assert.equal(await result.getByText('Earlier or different revision').isVisible(),true);
    assert.equal(await result.getByText('Skipped',{exact:true}).isVisible(),true);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      result.getByRole('button',{name:'Download comparison report'}).click(),
    ]);
    const report = JSON.parse(await readFile(await download.path(),'utf8'));
    assert.equal(report.counts.passed,1);
    assert.equal(report.disposition,'incomplete-evidence');
    if (process.env.LAB_AXE) {
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,'utf8')});
      assert.deepEqual(await page.evaluate(async () => (await window.axe.run()).violations.map(v=>v.id)),[]);
    }
    const file = page.getByLabel('Import comparison file');
    const good = structuredClone(fixture);
    good.candidate.checks = good.required.map(({id,target})=>({id,target,revision:good.candidate.revision,status:'passed'}));
    await file.setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(good))});
    await page.getByRole('heading',{name:'All named checks passed'}).waitFor();
    const wrong = structuredClone(good);
    wrong.candidate.checks[0].target = 'not-the-expected-target';
    wrong.candidate.checks[1].status = 'failed';
    await file.setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(wrong))});
    const failed = page.getByRole('region',{name:'A required check failed'});
    await failed.waitFor();
    assert.equal(await failed.getByText('Different target',{exact:true}).isVisible(),true);
    await file.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('bad')});
    await page.getByRole('alert').getByText('The file is not valid JSON.').waitFor();
    assert.equal(await failed.count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    assert.deepEqual(external,[]);
    await context.close();
  }
  console.log('Release Evidence Diff: sample, focus, download, local imports and invalid-file reset passed at both widths. ' + (process.env.LAB_AXE ? 'Axe passed.' : 'Axe skipped.'));
} finally { await browser.close(); }
