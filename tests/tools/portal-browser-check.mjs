import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const E=require('../../tools-src/regression/engine.js');
const R=require('../../tools-src/brief/engine.js');
const base=process.env.TOOL_PREVIEW_URL??'http://127.0.0.1:8796';
const playwright=await import(process.env.TOOL_PLAYWRIGHT??'playwright-core');
const engine=process.env.TOOL_BROWSER??'chromium';
assert.ok(['chromium','webkit'].includes(engine));
const browserType=playwright[engine];
const packBin=engine==='chromium'&&process.env.TOOL_CHROMIUM?(await import(process.env.TOOL_CHROMIUM)).default:null;
const browser=await browserType.launch(packBin?{executablePath:await packBin.executablePath(),args:packBin.args,headless:true}:{executablePath:engine==='chromium'?process.env.CHROMIUM_PATH:process.env.WEBKIT_PATH,headless:true});
const accept=(name,data,type='application/json')=>({name,mimeType:type,buffer:Buffer.from(typeof data==='string'?data:JSON.stringify(data))});
async function download(page,button){
 const waiting=page.waitForEvent('download');
 await button.click();
 return readFile(await (await waiting).path(),'utf-8');
}
const tools=['Eval Pack Builder','Judge Calibration Lab','AI Eval Regression Workbench','Release Confidence Brief'];
const axe=process.env.TOOL_AXE?await readFile(process.env.TOOL_AXE,'utf-8'):null;
try{
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:950},acceptDownloads:true});
  const errors=[],outbound=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(!r.url().startsWith(base+'/')&&!r.url().startsWith('blob:'))outbound.push(r.url());});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  await page.goto(base+'/tools');
  for(const name of tools)assert.equal(await page.getByRole('link',{name,exact:true}).count(),1);
  assert.ok(await page.locator('body').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'Tool index overflow');
  if(process.env.TOOL_SHOTS){
   await mkdir(process.env.TOOL_SHOTS,{recursive:true});
   await page.screenshot({path:`${process.env.TOOL_SHOTS}/trust-tools-${width}.png`,fullPage:true});
  }
  await page.getByRole('link',{name:/Try the 90%/}).click();
  assert.equal(new URL(page.url()).pathname,'/tools/eval-regression');
  const frame=()=>page.frameLocator('iframe');
  const checked=new Map();
  async function checkFrame(name){
   const f=frame();
   await f.getByRole('heading',{name,level:1}).waitFor();
   assert.equal(await page.locator('iframe').getAttribute('sandbox'),'allow-scripts allow-downloads');
   assert.ok(await f.locator('body').evaluate(e=>e.scrollWidth<=e.clientWidth+1),name+' overflow');
   if(process.env.TOOL_SHOTS)await page.screenshot({path:`${process.env.TOOL_SHOTS}/${name.toLowerCase().replace(/[^a-z]+/g,'-')}-${width}.png`});

   if(axe){
    const v=await f.locator('body').evaluate(async (_body,source)=>{
     (0,eval)(source);
     const result=await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});
     return result.violations.map(({id,nodes})=>({id,targets:nodes.map(n=>n.target)}));
    },axe);
    assert.deepEqual(v,[],name+' axe findings');
   }
   checked.set(name,true);
  }
  const go=async route=>{await page.goto(base+'/tools/'+route);return frame();};
  let f=frame();
  await f.locator('#reg-demo').focus();
  await f.locator('#reg-demo').press('Enter');
  assert.match(await f.locator('#reg-headline').innerText(),/90(?:\.0)?%[\s\S]+90(?:\.0)?%/);
  await f.getByRole('button',{name:'Inspect evidence for calendar.deadline'}).click();
  assert.match(await f.locator('#reg-evidence').innerText(),/14:15–15:00[\s\S]+14:16–15:01/);
  const md=await download(page,f.locator('#reg-export'));
  assert.match(md,/Regressed: `calendar.deadline`/);
  assert.doesNotMatch(md,/14:16/);
  await f.locator('#reg-coverage-demo').press('Enter');
  assert.match(await f.locator('#reg-headline').innerText(),/90(?:\.0)?%[\s\S]+100(?:\.0)?%/);
  assert.match(await f.locator('#reg-coverage').innerText(),/7 of 10 distinct cases/);
  assert.match(await f.locator('#reg-coverage-warnings').innerText(),/Baseline failure missing from candidate/);
  const [a,b]=E.createExamples();
  b.cases[0].trace='<img src=https://example.invalid/oops>';
  await f.locator('#reg-base-file').setInputFiles(accept('baseline.json',a));
  await f.locator('#reg-candidate-file').setInputFiles(accept('candidate.csv',E.asCsv(b),'text/csv'));
  await f.locator('#reg-compare').click();
  await f.getByRole('button',{name:'Inspect evidence for calendar.deadline'}).click();
  assert.match(await f.locator('#reg-evidence').innerText(),/<img src=/);
  assert.equal(await f.locator('#reg-evidence img').count(),0);
  await checkFrame(tools[2]);
  b.cases.push(b.cases[0]);
  await f.locator('#reg-candidate').fill(E.asJson(b));
  await f.locator('#reg-compare').click();
  assert.match(await f.locator('#reg-input-status').innerText(),/Duplicate case ID/);
  assert.equal(await f.locator('#reg-results').isHidden(),true);

  f=await go('eval-pack-builder');
  assert.match(await f.locator('#pack-score').innerText(),/FAIL/);
  const weakRun=JSON.parse(await download(page,f.locator('#run-export')));
  assert.equal(weakRun.cases.find(x=>x.id==='calendar.late-isolated').verdict,'FAIL');
  assert.match(await f.getByRole('row',{name:/Late on a clear calendar/}).innerText(),/FAIL/);
  await f.getByRole('button',{name:'Enable all checks'}).focus();
  await f.getByRole('button',{name:'Enable all checks'}).press('Enter');
  assert.match(await f.locator('#pack-score').innerText(),/PASS/);
  const strongRun=JSON.parse(await download(page,f.locator('#run-export')));
  assert.equal(E.compare(strongRun,weakRun).counts.regression,1);
  const exportedPack=await download(page,f.locator('#pack-export'));
  const decisions=await download(page,f.locator('#decisions-export'));
  await f.getByLabel('Reopen an eval pack').setInputFiles(accept('pack.json',exportedPack));
  await f.getByText(/Labeled cases regenerated/).waitFor();
  await f.getByLabel('Compare external guard decisions').setInputFiles(accept('decisions.json',decisions));
  await f.getByText(/External decisions compared/).waitFor();
  assert.match(await f.locator('#pack-score').innerText(),/PASS · external/);
  await f.getByLabel('Requirement type').selectOption('grounded');
  assert.match(await f.locator('#pack-score').innerText(),/FAIL/);
  await f.getByRole('button',{name:'Enable all checks'}).click();
  assert.match(await f.locator('#pack-score').innerText(),/PASS/);
  await checkFrame(tools[0]);
  f=await go('eval-regression');
  await f.getByRole('button',{name:'Load deadline guard demo'}).focus();
  await f.getByRole('button',{name:'Load deadline guard demo'}).press('Enter');
  assert.match(await f.locator('#reg-callout').innerText(),/1 regression, 0 improvements/);
  const demo=JSON.parse(await download(page,f.locator('#reg-export-json')));
  assert.deepEqual(demo,E.compare(strongRun,weakRun));
  await f.getByRole('button',{name:'Inspect evidence for calendar.late-isolated'}).click();
  assert.match(await f.locator('#reg-evidence').innerText(),/Guard reported reject[\s\S]+Guard reported accept/);

  f=await go('judge-calibration');
  assert.equal(await f.locator('#judge-holdout').isHidden(),true);
  const sample=await download(page,f.locator('#download-sample'));
  await f.getByLabel('Import a saved judge dataset (JSON)').setInputFiles(accept('judge.json',sample));
  assert.match(await f.locator('#judge-calibration').innerText(),/2 false approvals · 2 false rejections/);
  await f.locator('#judge-threshold').fill('0.9');
  assert.match(await f.locator('#judge-calibration').innerText(),/0 false approvals · 3 false rejections/);
  await f.locator('#judge-lock').focus();
  await f.locator('#judge-lock').press('Enter');
  const held=await f.locator('#judge-holdout').innerText();
  await f.locator('#judge-threshold').fill('0.75');
  assert.equal(await f.locator('#judge-holdout').innerText(),held);
  assert.match(await f.locator('#judge-lock-status').innerText(),/locked threshold 0.90/);
  const judge=JSON.parse(await download(page,f.locator('#judge-export')));
  assert.equal(judge.schemaVersion,'haq-judge-report-v1');
  await checkFrame(tools[1]);

  f=await go('release-confidence');
  await f.locator('#load-brief-demo').focus();
  await f.locator('#load-brief-demo').press('Enter');
  assert.match(await f.locator('#brief-summary').innerText(),/Synthetic example.*Failures observed/);
  assert.match(await f.locator('#brief-output').innerText(),/1 flaky\/retry-dependent/);
  assert.match(await f.locator('#brief-output').innerText(),/1 breached of 3 reported/);
  const brief=await download(page,f.locator('#export-brief'));
  assert.match(brief,/Reported threshold breaches: 1 of 3/);
  await f.locator('#reset-brief').click();
  const sampleBrief=R.sample();
  for(const id of ['currentPlaywright','baselinePlaywright','currentK6','baselineK6']){
   await f.locator('#'+id).setInputFiles(accept(id+'.json',sampleBrief[id]));
   await f.getByText(id+'.json',{exact:false}).first().waitFor();
  }
  await f.locator('#build-brief').click();
  assert.match(await f.locator('#brief-output').innerText(),/Performance deltas withheld/);
  await f.locator('#currentContext').fill(sampleBrief.context);
  await f.locator('#baselineContext').fill(sampleBrief.context);
  await f.locator('#functional-confirmed').check();
  await f.locator('#build-brief').click();
  assert.match(await f.getByRole('row',{name:/p95/i}).innerText(),/200 ms[\s\S]+280 ms[\s\S]+\+80 ms/);
  assert.match(await f.locator('#brief-output').innerText(),/1 new failures from clean passes/);
  await checkFrame(tools[3]);

  assert.equal(checked.size,4);
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  console.log(`Portal ${engine} ${width}px verified: navigation, all four import/analysis/export paths, malformed input and no outbound requests.`);
  await page.close();
 }
}finally{await browser.close();}
