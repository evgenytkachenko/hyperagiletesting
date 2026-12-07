import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { replayInbox, workbenchRun } from "../../workshops/incident-room/inbox-regression.mjs";
const {chromium}=await import(process.env.LAB_PLAYWRIGHT??"playwright-core");
const packaged=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null;
const base=process.env.LAB_URL??"http://127.0.0.1:8872";
const browser=await chromium.launch(packaged?{args:packaged.args,executablePath:await packaged.executablePath()}:{});
try{
  for(const width of [390,1280]){
    const context=await browser.newContext({viewport:{width,height:850},acceptDownloads:true});
    const page=await context.newPage();
    const requests=[],errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
    await page.goto(base+"/tools/incident-room",{waitUntil:"networkidle"});
    const button=name=>page.getByRole("button",{name,exact:true});
    await page.getByRole("button",{name:/The better score missed the urgent emails/}).press("Enter");
    await button("Open evidence: Human-labeled urgent cases").press("Enter");
    await button("Open evidence: Actual queue destinations").press("Enter");
    await page.getByRole("radio",{name:/Pause candidate routing/}).press("Space");
    await button("Commit and see debrief").press("Enter");
    await page.getByRole("link",{name:"Continue with the urgent-inbox regression check"}).press("Enter");
    assert.equal(new URL(page.url()).hash,"#regression-replay");
    const lab=page.getByRole("region",{name:"Turn the incident into a regression test"});
    const run=()=>button("Run the paired regression check").press("Enter");
    const choose=name=>lab.getByRole("radio",{name}).press("Space");
    await page.waitForLoadState("networkidle");
    page.on("request",request=>requests.push(request.url()));
    await context.setOffline(true);
    assert.equal(await lab.getByRole("table").count(),0);
    await run();
    await lab.getByRole("heading",{name:"Block expansion"}).waitFor();
    const article=await lab.innerText();
    for(const str of ["91/100","94/100","5/8","3 wrong"])assert.ok(article.includes(str));
    const download=async name=>{
      const [item]=await Promise.all([page.waitForEvent("download"),button(name).press("Enter")]);
      return item.path();
    };
    const baselineFile=await download("Download baseline JSON");
    const candidateFile=await download("Download candidate JSON");
    const reference=replayInbox("incident");
    assert.deepEqual(JSON.parse(await readFile(baselineFile,"utf8")),workbenchRun(reference,"baseline"));
    assert.deepEqual(JSON.parse(await readFile(candidateFile,"utf8")),workbenchRun(reference,"candidate"));
    await choose(/Candidate with routing fix/);
    assert.equal(await lab.getByRole("table").count(),0);
    await run();
    await lab.getByRole("heading",{name:"Ready for staged review"}).waitFor();
    assert.ok((await lab.innerText()).includes("97/100"));
    await choose(/Routing fix, one record missing/);
    await run();
    await lab.getByRole("heading",{name:"Hold for evidence"}).waitFor();
    assert.match(await lab.getByRole("row",{name:/urgent-08/}).innerText(),/No destination record.*Unverified/s);
    const packet=await download("Download release review");
    assert.match(await readFile(packet,"utf8"),/inbox.urgent-08: INCONCLUSIVE/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    if(process.env.LAB_AXE){
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,"utf8")});
      const issues=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(x=>x.id));
      assert.deepEqual(issues,[]);
    }
    assert.deepEqual(requests,[]);
    await context.setOffline(false);
    await lab.getByRole("link",{name:"Regression Workbench"}).press("Enter");
    await page.waitForURL(base+"/tools/eval-regression");
    const frame=page.frameLocator("iframe");
    await frame.locator("#reg-base-file").setInputFiles(baselineFile);
    await frame.locator("#reg-candidate-file").setInputFiles(candidateFile);
    await frame.getByRole("button",{name:"Compare runs"}).click();
    await frame.getByRole("button",{name:"Inspect evidence for inbox.urgent-08"}).click();
    const evidence=await frame.locator("#reg-evidence").innerText();
    assert.match(evidence,/Human review queue/);
    assert.match(evidence,/Ordinary inbox/);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log("Incident-to-regression: three distinct outcomes, offline exports, and real Workbench import on phone and desktop.");
} finally {await browser.close();}
