import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const {chromium}=await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default: runtime}=await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin=process.env.COMPANION_URL ?? 'http://127.0.0.1:8796';
const mirror=process.env.COMPANION_REPLAY_DIR;
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
const context=await browser.newContext({acceptDownloads:true,viewport:{width:1280,height:960},timezoneId:'America/New_York'});
const page=await context.newPage();
page.setDefaultTimeout(10000);
const scriptErrors=[],outs=[];
page.on('pageerror',error=>scriptErrors.push(error.message));
await page.route('**/*', route=>{
  const u=new URL(route.request().url());
  if(u.origin==='null')return route.continue();
  if(u.origin!==origin){outs.push(u.origin);return route.abort();}
  if(mirror){
    try{
      const asset=readFileSync(mirror+u.pathname.replace(/\/$/,'/index')+(u.pathname==='/'||!u.pathname.split('/').at(-1).includes('.')?'.html':''));
      return route.fulfill({status:200,body:asset,contentType:u.pathname.endsWith('.js')?'application/javascript':u.pathname.endsWith('.css')?'text/css':u.pathname.endsWith('.md')?'text/markdown':'text/html'});
    }catch{return route.abort();}
  }
  return route.continue();
});
const main=page.getByRole('main');
async function open(path){
  const res=await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  assert.equal(res.status(),200,path);
}
async function download(target){
  const [d]=await Promise.all([page.waitForEvent('download'),target.click()]);
  return {name:d.suggestedFilename(),body:readFileSync(await d.path())};
}
try{
  await open('/');
  await page.evaluate(()=>window.__previousPageMarker=true);
  await page.getByRole('navigation',{name:'Primary'}).getByRole('link',{name:'Practice',exact:true}).click();
  await page.waitForURL(/\/practice\/?$/);
  assert.equal(await page.evaluate(()=>window.__previousPageMarker),undefined,'marketing page must use full navigation');
  await main.getByRole('heading',{name:'Practice',level:1}).waitFor();
  await main.getByRole('link',{name:'Open the Book Companion',exact:true}).click();
  await page.waitForURL(/\/companion\/?$/);
  await main.getByRole('heading',{name:'Bring a change. Leave with a validation plan.'}).waitFor();
  outs.length=0;
  for(const [name,pattern] of [
    ['validation plan',/Hold or pause conditions/],
    ['release decision',/Pass, fail, or unknown/],
    ['production follow-up',/What remains unknown or unverified/],
  ]){
    const d=await download(main.getByRole('link',{name:'Download '+name+' (.md)',exact:true}));
    assert.match(d.body.toString(),pattern);
  }
  await main.getByRole('link',{name:'Walk through checkout',exact:false}).click();
  await main.getByRole('heading',{name:'Follow one checkout change from intent to rollback',exact:true}).waitFor();
  const play=await download(main.getByRole('link',{name:'Download authored Playwright JSON'}));
  const k6=await download(main.getByRole('link',{name:'Download authored k6 JSON'}));
  await main.getByRole('link',{name:'Load checkout in the planner'}).click();
  await page.waitForURL('**/companion/plan?example=checkout');
  await page.waitForFunction(()=>document.querySelector('input[maxlength="120"]')?.value.startsWith('Checkout v27'));
  await main.getByRole('button',{name:'Build my validation plan'}).click();
  await main.getByText('Expanded validation',{exact:true}).waitFor();
  const plan=await download(main.getByRole('button',{name:'Download validation plan (.md)'}));
  assert.match(plan.body.toString(),/Checkout v27/);
  assert.match(plan.body.toString(),/Android/);
  await main.getByRole('button',{name:'Clear answers'}).click();
  await main.getByRole('button',{name:'Build my validation plan'}).click();
  await main.getByRole('alert').waitFor();
  await open('/tools/release-confidence');
  const brief=page.frameLocator('iframe[title="Release Confidence Brief interactive workspace"]');
  await brief.locator('#currentPlaywright').setInputFiles({name:play.name,mimeType:'application/json',buffer:play.body});
  await brief.getByText(play.name,{exact:false}).first().waitFor();
  await brief.locator('#currentK6').setInputFiles({name:k6.name,mimeType:'application/json',buffer:k6.body});
  await brief.getByText(k6.name,{exact:false}).first().waitFor();
  await brief.getByRole('button',{name:'Build release brief'}).click();
  const output=await brief.locator('#brief-output').innerText();
  assert.match(output,/1 skipped/);
  assert.match(output,/206 ms/);
  await open('/companion/challenge');
  for(const [choice,result] of [['Widen','Hold at 5%'],['Hold at 5%','Hold at 5%'],['Recommend rollback','Recommend rollback']]){
    const commit=main.getByRole('button',{name:'Commit my decision'});
    assert.equal(await commit.isDisabled(),true);
    await main.getByRole('radio',{name:choice,exact:true}).check();
    await commit.click();
    await main.getByRole('heading',{name:'Policy call: '+result,exact:true}).waitFor();
    const next=main.getByRole('button',{name:'See the next decision'});
    if(await next.count())await next.click();
  }
  await main.getByRole('button',{name:'Replay challenge'}).click();
  await main.getByRole('heading',{name:'A quiet first window'}).waitFor();
  await page.setViewportSize({width:390,height:640});
  await open('/book');
  await page.getByRole('button',{name:'Open menu'}).click();
  await page.getByRole('dialog',{name:'Site navigation'}).getByRole('link',{name:'Practice',exact:true}).click();
  await page.waitForURL(/\/practice\/?$/);
  await main.getByRole('navigation',{name:'Practice paths'}).getByRole('link',{name:/Use it with your team/}).click();
  await page.waitForURL(/\/practice\/?#use-it-with-your-team$/);
  await main.getByRole('link',{name:'Open the Book Companion',exact:true}).click();
  await page.waitForURL(/\/companion\/?$/);
  await main.getByRole('heading',{name:'Bring a change. Leave with a validation plan.'}).waitFor();
  // The book can load the existing ad tag; test subsequent companion pages separately.
  outs.length=0;
  for(const width of [390,1024]){
    await page.setViewportSize({width,height:860});
    for(const path of ['/practice/','/companion/','/companion/plan/','/companion/checkout/','/companion/challenge/']){
      await open(path);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),path+' at '+width);
      if(width===390&&process.env.COMPANION_AXE){
        await page.evaluate(readFileSync(process.env.COMPANION_AXE,'utf8'));
        const a=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
        assert.deepEqual(a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[],path);
      }
    }
  }
  assert.deepEqual(scriptErrors,[]);
  assert.deepEqual(outs,[],'No companion-origin journey requests to a third party');
  console.log('Verified companion entry, three downloads, checkout-to-planner handoff, Brief imports, three challenge decisions, one-document tracking boundary, mobile layout and route aliases.');
}finally{await browser.close()}
