import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default:runtime}=await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin=process.env.COMPANION_URL??'http://127.0.0.1:8797';
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try{
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:390,height:844},timezoneId:'America/New_York'});
 page.setDefaultTimeout(9000);
 const external=[],exceptions=[];
 page.on('pageerror',e=>exceptions.push(e.message));
 await page.route('**/*',r=>{if(r.request().url().startsWith(origin+'/')||r.request().url().startsWith('blob:'))return r.continue();external.push(r.request().url());return r.abort();});
 assert.equal((await page.goto(origin+'/companion')).status(),200);
 await page.getByRole('link',{name:'Open the field guide',exact:false}).click();
 const main=page.getByRole('main'),input=main.getByRole('searchbox',{name:'Search the guide'});
 await input.fill('p95');
 await main.getByRole('heading',{name:'p95 and p99',exact:true}).waitFor();
 assert.equal(await main.getByRole('heading',{name:'Product intent',exact:true}).count(),0);
 await main.getByRole('combobox',{name:'Topic'}).selectOption('rollout');
 await main.getByText(/No terms match/).waitFor();
 await main.getByRole('button',{name:'Clear filters'}).click();
 await main.getByText('28 of 28 terms',{exact:true}).waitFor();
 await main.getByRole('link',{name:'Practice four decisions'}).click();
 const prompt=main.getByRole('article').filter({has:page.getByRole('heading',{name:'Still below the threshold',exact:true})});
 await prompt.getByRole('radio',{name:'It got slower, but it did not breach the limit.'}).check();
 await prompt.getByRole('button',{name:'Check my decision'}).click();
 await prompt.getByText('That’s right.',{exact:true}).waitFor();
 await prompt.getByRole('link',{name:'Read the relevant term'}).click();
 await page.waitForURL(/#threshold-regression$/);
 assert.equal(new URL(page.url()).hash,'#threshold-regression');
 assert.equal(await page.locator(':focus').getAttribute('id'),'threshold-regression');
 await prompt.getByRole('button',{name:'Try again'}).click();
 assert.equal(await prompt.getByRole('button',{name:'Check my decision'}).isDisabled(),true);
 for(const [name,file] of [['Download Markdown','quality-field-guide.md'],['Download JSON','quality-field-guide.json']]){
   const [d]=await Promise.all([page.waitForEvent('download'),main.getByRole('link',{name,exact:true}).click()]);
   assert.equal(d.suggestedFilename(),file);
   assert.deepEqual(readFileSync(await d.path()),readFileSync(new URL('../../public/companion-assets/'+file,import.meta.url)));
 }
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 if(process.env.COMPANION_AXE){
   await page.evaluate(readFileSync(process.env.COMPANION_AXE,'utf8'));
   const a=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
   assert.deepEqual(a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
 }
 assert.equal((await page.goto(origin+'/companion/field-guide/')).status(),200);
 assert.deepEqual(external,[]);assert.deepEqual(exceptions,[]);
 console.log('Verified the field guide entry, search, filters, feedback, term anchors, both exact downloads, narrow layout, route alias, and no third-party requests.');
}finally{await browser.close()}
