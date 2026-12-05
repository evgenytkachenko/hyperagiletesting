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
  interacted=false;await page.goto(base+"/tools");const t=page.frameLocator("iframe");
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
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  await page.close();
  console.log(`Preview ${width}px: workbench timeout, review, replay, download and Toolkit keyboard checks passed; no interaction network.`);
 }
}finally{await browser.close()}
