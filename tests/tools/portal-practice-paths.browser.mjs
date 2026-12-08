// Run against a local static export, or set LAB_URL to a deployed portal.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const {chromium} = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const packaged = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8875';
const browser = await chromium.launch(packaged ? {args:packaged.args, executablePath:await packaged.executablePath()} : {});
const journeys = [
  {link:'Find the assumption behind a green test',slug:'green-test-trap',title:'Green Test Trap'},
  {link:'Compare evidence across builds',slug:'release-evidence-diff',title:'Release Evidence Diff'},
];
try {
  for (const width of [390,1280]) {
    const page = await browser.newPage({viewport:{width,height:850}});
    await page.route('**/*', route => route.request().url().startsWith(base + '/') ? route.continue() : route.abort());
    for (const {link,slug,title} of journeys) {
      const response = await page.goto(base + '/tools/');
      assert.equal(response?.status(),200);
      const direct = page.getByRole('link',{name:link,exact:true});
      assert.equal(await direct.getAttribute('href'),'/tools/' + slug);
      await direct.press('Enter');
      await page.getByRole('heading',{level:1,name:title,exact:false}).waitFor();
      assert.equal(new URL(page.url()).pathname,'/tools/' + slug);
      const alias = await page.goto(base + '/tools/' + slug + '/');
      assert.equal(alias?.status(),200);
      await page.getByRole('heading',{level:1,name:title,exact:false}).waitFor();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      if (process.env.LAB_AXE) {
        await page.addScriptTag({content:await readFile(process.env.LAB_AXE,'utf8')});
        const violations = await page.locator('main').evaluate(async node => (await window.axe.run(node, {
          runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},
        })).violations.map(({id})=>id));
        assert.deepEqual(violations,[], title + ' initial page');
      }
    }
    await page.goto(base + '/companion/checkout#run-checkout');
    await page.getByRole('link',{name:'Try this receipt against a different build'}).press('Enter');
    await page.getByRole('heading',{level:1,name:'Release Evidence Diff',exact:false}).waitFor();
    await page.goto(base + '/tools/test-design-lab');
    await page.getByRole('link',{name:'Try a test that passes for the wrong reason'}).press('Enter');
    await page.getByRole('heading',{level:1,name:'Green Test Trap',exact:false}).waitFor();
    await page.close();
  }
  console.log('Tools hub, direct URLs, slash aliases, companion links, and mobile/desktop layout passed.' + (process.env.LAB_AXE ? ' Scoped axe checks passed.' : ' Axe not run.'));
} finally {
  await browser.close();
}
