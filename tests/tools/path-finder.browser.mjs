import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const {chromium}=await import(process.env.LAB_PLAYWRIGHT??"playwright-core");
const packaged=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null;
const base=process.env.LAB_URL??"http://127.0.0.1:8872";
const browser=await chromium.launch(packaged?{args:packaged.args,executablePath:await packaged.executablePath()}:{});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:850},acceptDownloads:true});
  const page=await context.newPage();
  const requests=[],errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
  await page.goto(base+"/",{waitUntil:"networkidle"});
  await page.getByRole("link",{name:"Find the right exercise"}).click();
  await page.getByRole("heading",{name:"Find your next quality exercise"}).waitFor();
  assert.equal(new URL(page.url()).hash,"#start-finder");
  await page.waitForLoadState("networkidle");
  page.on("request",req=>requests.push(req.url()));
  await context.setOffline(true);
  const region=page.getByRole("region",{name:"Find your next quality exercise"});
  const ai=region.getByRole("radio",{name:"Evaluate an AI feature"});
  await ai.focus();
  await page.keyboard.press("Space");
  await region.getByRole("heading",{name:"Run the first Trust Calendar lab"}).waitFor();
  await region.getByRole("radio",{name:"Bring it to my team"}).focus();
  await page.keyboard.press("Space");
  await region.getByRole("heading",{name:"Facilitate the Team AI Eval Workshop"}).waitFor();
  const open=region.getByRole("link",{name:/Open the exercise/});
  assert.equal(await open.getAttribute("href"),"/tools/eval-workshop");
  const [file]=await Promise.all([page.waitForEvent("download"),region.getByRole("button",{name:"Download the plan"}).click()]);
  assert.equal(file.suggestedFilename(),"hyper-agile-ai-eval-apply.md");
  const md=await readFile(await file.path(),"utf8");
  assert.match(md,/https:\/\/hyperagiletesting\.com\/tools\/eval-workshop/);
  assert.match(md,/One assessment case with an expected outcome/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  await context.close();
 }
 console.log("Path finder: mobile and desktop keyboard selection, offline save and correct destinations passed.");
} finally {await browser.close();}
