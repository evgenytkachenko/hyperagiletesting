import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {chromium}=await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default:runtime}=await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin = process.env.COMPANION_URL ?? "http://127.0.0.1:8799";
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try {
 for(const [variant,wanted,width] of [["late","HOLD",390],["duplicate","ROLLBACK",390],["clear","WIDEN",1440]]) {
  const page=await browser.newPage({acceptDownloads:true,viewport:{width,height:900}});
  page.setDefaultTimeout(10000);
  const errors=[], external=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",r=>{
    if(r.request().url().startsWith(origin+"/")||r.request().url().startsWith("blob:")) return r.continue();
    external.push(r.request().url());return r.abort();
  });
  assert.equal((await page.goto(origin+"/companion/showcase")).status(),200);
  await page.getByRole("link",{name:"Try the team release rehearsal"}).click();
  await page.waitForURL("**/companion/rehearsal");
  const main=page.getByRole("main");
  const reveal=main.getByRole("button",{name:"Reveal feedback"});
  const next=main.getByRole("button",{name:"Next stage"});
  assert.ok(await reveal.isDisabled());
  await main.getByLabel("Rollout packet").selectOption(variant);
  await main.getByRole("checkbox",{name:/reserve the final unit/}).check();
  await main.getByRole("checkbox",{name:/response is lost/}).check();
  assert.ok(await main.getByRole("checkbox",{name:/latency/}).isDisabled());
  await reveal.press("Enter");
  await main.getByText("You covered both failure modes.").waitFor();
  await next.press("Enter");
  await page.waitForFunction(()=>document.activeElement?.id === "run-title");
  await main.getByRole("radio",{name:"Hold and run the missing lost-response check"}).check();
  await reveal.press("Enter");
  await next.press("Enter");
  await main.getByRole("radio",{name:"Widen to the next stage"}).check();
  await reveal.press("Enter");
  await main.getByText("Team: WIDEN. Policy: "+wanted+".").waitFor();
  await next.press("Enter");
  await main.getByRole("radio",{name:/named regression check/}).check();
  await main.getByLabel("Decision owner (optional)").fill("Mobile lead");
  await reveal.press("Enter");
  const [record]=await Promise.all([page.waitForEvent("download"),main.getByRole("button",{name:"Download team decision"}).click()]);
  assert.match(readFileSync(await record.path(),"utf8"),new RegExp("Team decision: WIDEN; example policy recommendation: "+wanted));
  assert.match(readFileSync(await record.path(),"utf8"),/Owner: Mobile lead/);
  const [zip]=await Promise.all([page.waitForEvent("download"),main.getByRole("link",{name:"Download facilitator packet"}).click()]);
  assert.deepEqual(readFileSync(await zip.path()),readFileSync(new URL("../../public/companion-assets/team-rehearsal.zip",import.meta.url)));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  if(process.env.COMPANION_AXE){
   await page.evaluate(readFileSync(process.env.COMPANION_AXE,"utf8"));
   const a=await page.evaluate(()=>axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
   assert.deepEqual(a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
  }
  await main.getByRole("button",{name:"Start a new rehearsal"}).click();
  assert.ok(await reveal.isDisabled());
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log("All three outcomes, keyboard transitions, export, reset, width and accessibility checks verified.");
} finally {await browser.close();}
