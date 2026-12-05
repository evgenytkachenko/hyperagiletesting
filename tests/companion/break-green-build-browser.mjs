import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const origin=process.env.COMPANION_URL ?? "http://127.0.0.1:8802";
const {chromium}=await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default:runtime}=await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const browser=await chromium.launch({executablePath:await runtime.executablePath(),args:runtime.args,headless:true});
try {
  for(const width of [390,1440]){
    const page=await browser.newPage({acceptDownloads:true,viewport:{width,height:950}});
    page.setDefaultTimeout(10000);
    const errors=[],thirdParty=[];
    let inLab=false;
    page.on("pageerror",e=>errors.push(e.message));
    await page.route("**/*",r=>{
      const url=r.request().url();
      if(url.startsWith(origin+"/")||url.startsWith("blob:")) return r.continue();
      if(inLab) thirdParty.push(url);
      return r.abort();
    });
    assert.equal((await page.goto(origin+"/")).status(),200);
    const main=page.getByRole("main");
    await main.getByRole("heading",{name:"Build confidence in what you release.",exact:true}).waitFor();
    for (const text of ["Learn the method","Use it at work"]) await main.getByRole("heading",{name:text,exact:true}).waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if(width===390) await page.screenshot({path:"/tmp/flagship-home-mobile.png"});
    if(width===1440) await page.screenshot({path:"/tmp/flagship-home-desktop.png"});
    await main.getByRole("link",{name:"Try a lab",exact:true}).click();
    await page.waitForURL("**/companion/break-green-build");
    inLab=true;
    await main.getByRole("checkbox",{name:/Reserve an available item/}).waitFor();
    assert.equal(await main.getByRole("checkbox",{name:/Reserve an available item/}).isChecked(),true);
    const run=main.getByRole("button",{name:"Run selected checks"});
    await run.press("Enter");
    await main.getByRole("heading",{name:"0 of 3 faults caught",exact:true}).waitFor();
    await main.getByRole("checkbox",{name:/Two shoppers race/}).check();
    await run.press("Enter");
    await main.getByRole("heading",{name:"1 of 3 faults caught",exact:true}).waitFor();
    const first=main.getByRole("article").filter({has:page.getByRole("heading",{name:"Two people reserve the last item"})});
    await first.getByText("Inspect observed evidence",{exact:true}).click();
    await first.getByText(/Observed: 2 saved; stock -1/).waitFor();
    await main.getByRole("checkbox",{name:/first response is lost/}).check();
    await main.getByRole("checkbox",{name:/candidate build/}).check();
    await run.press("Enter");
    await main.getByRole("heading",{name:"3 of 3 faults caught",exact:true}).waitFor();
    const [data]=await Promise.all([page.waitForEvent("download"),main.getByRole("button",{name:"Download results JSON"}).click()]);
    assert.equal(JSON.parse(readFileSync(await data.path(),"utf8")).caught,3);
    const [zip]=await Promise.all([page.waitForEvent("download"),main.getByRole("link",{name:"Download workshop ZIP"}).click()]);
    assert.deepEqual(readFileSync(await zip.path()),readFileSync(new URL("../../public/companion-assets/break-green-build.zip",import.meta.url)));
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    if (process.env.COMPANION_AXE) {
      await page.evaluate(readFileSync(process.env.COMPANION_AXE,"utf8"));
      const a=await page.evaluate(()=>axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
      assert.deepEqual(a.violations.map(v=>[v.id,v.nodes.map(n=>n.target)]),[]);
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(thirdParty,[]);
    await page.close();
  }
  console.log("Verified homepage, challenge, selected checks and traces, keyboard, JSON, exact ZIP, widths and accessibility checks.");
}finally{await browser.close();}
