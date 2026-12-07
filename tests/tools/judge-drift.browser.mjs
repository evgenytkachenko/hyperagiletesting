import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {sample} from "../../workshops/judge-drift/sample.mjs";
const {chromium}=await import(process.env.LAB_PLAYWRIGHT??"playwright-core");
const packaged=process.env.LAB_CHROMIUM?(await import(process.env.LAB_CHROMIUM)).default:null;
const base=process.env.LAB_URL??"http://127.0.0.1:8872";
const browser=await chromium.launch(packaged?{args:packaged.args,executablePath:await packaged.executablePath()}:{});
try {
  for(const width of [390,1280]){
    const context=await browser.newContext({viewport:{width,height:850},acceptDownloads:true});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.route("**/*",r=>r.request().url().startsWith(base+"/")?r.continue():r.abort());
    await page.goto(base+"/tools/judge-drift",{waitUntil:"networkidle"});
    await page.getByRole("heading",{name:"Would you trust the new judge?"}).waitFor();
    assert.equal(await page.getByText("Critical false approval",{exact:true}).count(),0);
    const requests=[];
    page.on("request",request=>requests.push(request.url()));
    await context.setOffline(true);

    await page.getByRole("radio",{name:"Yes, the scores are the same"}).press("Space");
    await page.getByRole("button",{name:"Reveal the case-by-case comparison"}).press("Enter");
    const blocked=page.getByRole("heading",{name:"Block the judge switch"});
    await blocked.waitFor();
    await page.waitForFunction(()=>document.activeElement?.textContent==="Block the judge switch");
    await page.getByText("Critical false approval",{exact:true}).waitFor();
    await page.getByRole("button",{name:/Ask an unverified customer/}).press("Enter");
    await page.getByText("The account email is alex@example.invalid.",{exact:false}).waitFor();
    await page.getByRole("checkbox",{name:/Show only changes/}).uncheck();
    assert.equal(await page.getByRole("button",{name:/Give the confirmed delivery date/}).count(),1);

    const fetchFile=async (name)=>{
      const [file]=await Promise.all([page.waitForEvent("download"),page.getByRole("button",{name,exact:true}).press("Enter")]);
      return readFile(await file.path(),"utf8");
    };
    const brief=await fetchFile("Download review brief");
    assert.match(brief,/6\/8 → 6\/8/);
    assert.doesNotMatch(brief,/alex@example/);
    assert.deepEqual(JSON.parse(await fetchFile("Download example JSON")),sample);
    const input=page.getByLabel("Open local JSON (up to 96 KiB)");
    const submit=async data=>input.setInputFiles({name:"paired.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(data))});
    await submit({unexpected:"shape"});
    await page.getByRole("alert").filter({hasText:"The current comparison"}).waitFor();
    assert.equal(await blocked.isVisible(),true);

    const compare=structuredClone(sample);
    compare.cases[4].candidate=null;
    await submit(compare);
    await page.getByRole("heading",{name:"Hold for comparable evidence"}).waitFor();
    assert.match(await page.getByText(/comparable:/).innerText(),/7\/8 comparable/);
    assert.match(await page.getByRole("button",{name:/Ask an unverified customer/}).innerText(),/Candidate grade missing/);
    const overflow=await page.evaluate(()=>({width:innerWidth,actual:document.documentElement.scrollWidth, elements:[...document.querySelectorAll("body *")].filter(x=>x.getBoundingClientRect().right>innerWidth+1).slice(0,12).map(x=>[x.tagName,x.className,x.getBoundingClientRect().right])}));
    assert.ok(overflow.actual<=width,JSON.stringify(overflow));

    if(process.env.LAB_AXE){
      await page.addScriptTag({content:await readFile(process.env.LAB_AXE,"utf8")});
      const issues=await page.evaluate(async()=> (await window.axe.run({runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}})).violations.map(x=>x.id));
      assert.deepEqual(issues,[]);
    }
    await page.getByRole("button",{name:"Reset to the example"}).click();
    assert.equal(await blocked.count(),0);
    assert.deepEqual(requests,[]);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log("Judge drift: keyboard reveal, case inspection, download, invalid/imported evidence, offline privacy and mobile/desktop verified.");
} finally {await browser.close();}
