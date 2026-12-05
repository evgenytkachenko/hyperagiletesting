import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default:runtime}=await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin=process.env.COMPANION_URL??"http://127.0.0.1:8801";
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try {
 for(const width of [390,1440]) {
  const page=await browser.newPage({acceptDownloads:true,viewport:{width,height:900}});
  const errors=[],external=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>{
    if(r.request().url().startsWith(origin+"/")||r.request().url().startsWith("blob:")) return r.continue();
    external.push(r.request().url());return r.abort();
  });
  assert.equal((await page.goto(origin+"/companion/rehearsal")).status(),200);
  await page.getByRole("link",{name:"Try the runnable CI gate"}).click();
  await page.waitForURL("**/companion/ci-evidence-gate");
  const main=page.getByRole("main");
  for(const [id,state,code] of [["wrong-build","HOLD","revision"],["skipped","HOLD","skipped"],["failure","FAIL","fail"],["complete","PASS","pass"]]){
   await main.getByLabel("Pick a sample CI report").selectOption(id);
   await main.getByRole("button",{name:"Run the gate"}).press("Enter");
   await main.getByText(state,{exact:true}).waitFor();
   const [d]=await Promise.all([page.waitForEvent("download"),main.getByRole("button",{name:"Download JSON receipt"}).click()]);
   const report=JSON.parse(readFileSync(await d.path(),"utf8"));
   assert.equal(report.state,state);
   assert.equal(report.checks[1].code,code);
  }
  const [zip]=await Promise.all([page.waitForEvent("download"),main.getByRole("link",{name:"Download CI starter kit"}).click()]);
  assert.deepEqual(readFileSync(await zip.path()),readFileSync(new URL("../../public/companion-assets/ci-evidence-gate.zip",import.meta.url)));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.COMPANION_AXE){
   await page.evaluate(readFileSync(process.env.COMPANION_AXE,"utf8"));
   const a=await page.evaluate(()=>axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
   assert.deepEqual(a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
  }
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  await page.close();
 }
 console.log("Four decisions, JSON receipts, exact ZIP, keyboard operation, narrow layout, and axe checked.");
} finally {await browser.close();}
