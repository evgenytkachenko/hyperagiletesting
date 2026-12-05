import assert from "node:assert/strict";
import {readFile,mkdir} from "node:fs/promises";
const base=process.env.TOOL_PREVIEW_URL??"http://127.0.0.1:8796";
const {chromium}=await import(process.env.TOOL_PLAYWRIGHT??"playwright-core");
const pack=process.env.TOOL_CHROMIUM? (await import(process.env.TOOL_CHROMIUM)).default : null;
const browser=await chromium.launch(pack ? {executablePath:await pack.executablePath(),args:pack.args,headless:true} : {executablePath:process.env.CHROMIUM_PATH,headless:true});
try{
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[],outbound=[];let interacted=false;
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>{
   const url=route.request().url();
   if(!url.startsWith(base+"/")){
    if(interacted)outbound.push(url);
    return route.abort();
   }
   return route.continue();
  });
  await page.goto(base+"/tools/workbench");
  const w=page.frameLocator("iframe");
  const val=sel=>w.locator(sel).innerText();
  assert.match(await val("#summary"),/applied[\s\S]+PASS/);
  interacted=true;
  await w.getByLabel("Scenario",{exact:true}).selectOption("timeout");
  assert.match(await val("#summary"),/inconclusive[\s\S]+PASS/);
  await w.getByLabel("Implementation",{exact:true}).selectOption("missing-evidence");
  assert.match(await val("#summary"),/inconclusive[\s\S]+INCONCLUSIVE/);
  assert.match(await val("#assertions"),/Missing trace: tool_call, tool_result/);
  await w.getByRole("button",{name:"Run mutation matrix"}).click();
  assert.match(await val("#mutationSummary"),/9\/9/);
  const download=page.waitForEvent("download");
  await w.getByRole("button",{name:"Export evidence"}).click();
  const file=await download;
  const exported=JSON.parse(await readFile(await file.path(),"utf8"));
  assert.equal(exported.evaluation.verdict,"INCONCLUSIVE");
  exported.evaluation.verdict="PASS";
  await w.getByRole("button",{name:"Reset",exact:true}).click();
  await w.getByLabel("Reopen a saved evidence report").setInputFiles({name:"replay.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(exported))});
  await w.getByText("Recomputed from",{exact:false}).waitFor();
  assert.match(await val("#summary"),/inconclusive[\s\S]+INCONCLUSIVE/);
  await w.getByLabel("Reopen a saved evidence report").setInputFiles({name:"bad.json",mimeType:"application/json",buffer:Buffer.from("{}")});
  await w.getByText("Unsupported replay or fixture version.",{exact:false}).waitFor();
  assert.match(await val("#summary"),/inconclusive[\s\S]+INCONCLUSIVE/);
  assert.ok(await w.locator("body").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  if(process.env.TOOL_SHOTS){await mkdir(process.env.TOOL_SHOTS,{recursive:true});await page.screenshot({path:`${process.env.TOOL_SHOTS}/workbench-${width}.png`});}
  interacted=false;await page.goto(base+"/tools/toolkit");const t=page.frameLocator("iframe");
  await t.locator("#heading").waitFor();
  assert.equal(await t.getByRole("navigation",{name:"Toolkit utilities"}).getByRole("button").count(),6);
  interacted=true;
  const buttons=t.getByRole("navigation",{name:"Toolkit utilities"}).getByRole("button");
  for(let i=0;i<6;i++){
    await buttons.nth(i).focus();
    await buttons.nth(i).press("Enter");
    assert.notEqual((await t.locator("#heading").innerText()).trim(),"");
    assert.ok((await t.locator("#metrics").innerText()).length>0);
    assert.equal((await t.locator("#error").innerText()).trim(),"");
  }
  assert.ok(await t.locator("body").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  if(process.env.TOOL_SHOTS)await page.screenshot({path:`${process.env.TOOL_SHOTS}/toolkit-${width}.png`});
  interacted=false;await page.goto(base+"/tools/scenario-studio");const a=page.frameLocator("iframe");
  const late=a.getByRole("row",{name:/Ends one minute after the deadline/});
  const alt=a.getByRole("row",{name:/Another valid slot/});
  assert.match(await late.innerText(),/15:01[\s\S]+ESCAPED/);
  interacted=true;
  await a.getByRole("button",{name:"Select all checks"}).click();
  assert.match(await alt.innerText(),/15:00[\s\S]+CONTROL PASSED/);
  assert.match(await late.innerText(),/15:01[\s\S]+CAUGHT/);
  await a.getByLabel("Scenario title").fill("Half-hour exercise");
  await a.getByLabel("Duration (min)").fill("30");
  await a.getByLabel("Latest finish").fill("14:30");
  assert.equal(await a.getByRole("button",{name:"Export scenario and results"}).isDisabled(),true);
  await a.getByRole("button",{name:"Run the suite"}).click();
  assert.match(await late.innerText(),/14:31[\s\S]+CAUGHT/);
  const saved=page.waitForEvent("download");
  await a.getByRole("button",{name:"Export scenario and results"}).click();
  const scenario=JSON.parse(await readFile(await (await saved).path(),"utf8"));
  assert.equal(scenario.scenario.duration,30);
  scenario.observed.caught=0;
  await a.getByRole("button",{name:"Reset example"}).click();
  await a.getByLabel("Reopen a scenario JSON").setInputFiles({name:"scenario.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(scenario))});
  await a.getByText("Recomputed from the imported scenario",{exact:false}).waitFor();
  assert.match(await late.innerText(),/14:31[\s\S]+CAUGHT/);
  const reveal=a.getByText("Can a perfect mutation score hide a missing check?",{exact:true});
  await reveal.focus();
  await reveal.press("Enter");
  const contrast=a.getByRole("table",{name:"Same checks, different calendars"});
  const lateRow=contrast.getByRole("row",{name:/Late slot/});
  assert.match(await lateRow.innerText(),/Escaped[\s\S]+Caught[\s\S]+Avoid every busy block/);
  assert.match(await contrast.getByRole("row",{name:/Defects caught/}).innerText(),/5\/6[\s\S]+6\/6/);
  await a.getByRole("checkbox",{name:"Add the deadline check to both calendars"}).focus();
  await a.getByRole("checkbox",{name:"Add the deadline check to both calendars"}).press("Space");
  assert.match(await lateRow.innerText(),/Caught[\s\S]+Finish at or before the deadline[\s\S]+Caught/);
  assert.equal(await contrast.getByRole("row",{name:/Valid slot/}).getByText("Accepted",{exact:true}).count(),2);
  assert.match(await late.innerText(),/14:31[\s\S]+CAUGHT/);
  assert.ok(await a.locator("body").evaluate(e=>e.scrollWidth<=e.clientWidth+1));
  if(process.env.TOOL_SHOTS)await page.screenshot({path:`${process.env.TOOL_SHOTS}/scenario-${width}.png`});
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  await page.close();
  console.log(`Preview ${width}px: workbench timeout, review, replay, download and Toolkit keyboard and Scenario Studio author/replay checks passed; no interaction network.`);
 }
}finally{await browser.close()}
