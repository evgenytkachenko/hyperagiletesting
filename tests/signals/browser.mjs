import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
const addr=process.env.LAB_URL??"http://127.0.0.1:8872";
const {chromium}=await import(pathToFileURL(process.env.LAB_PLAYWRIGHT).href);
const binary=(await import(pathToFileURL(process.env.LAB_CHROMIUM).href)).default;
const browser=await chromium.launch({executablePath:await binary.executablePath(),args:binary.args});
try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:850}});
  const page=await context.newPage();
  const external=[];
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*", route=>{
   if(new URL(route.request().url()).origin!==addr){external.push(route.request().url());return route.abort();}
   return route.continue();
  });
  await page.goto(addr+"/signals",{waitUntil:"networkidle"});
  const report=page.getByRole("status");
  assert.equal(await report.textContent(),"12 releases");
  const select=page.getByRole("combobox",{name:"Filter by topic"});
  await select.focus();
  await page.keyboard.press("End");
  await page.getByRole("status").getByText("3 releases",{exact:true}).waitFor();
  assert.equal(await page.getByRole("heading",{name:/^Promptfoo/}).count(),4); // three releases and one check
  await page.getByRole("link",{name:"Upgrade check for Promptfoo"}).first().click();
  assert.equal(await page.evaluate(()=>location.hash),"#promptfoo-promptfoo");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  const rss=await page.request.get(addr+"/signals.xml");
  assert.ok(rss.ok());
  const xml=await rss.text();
  assert.equal([...xml.matchAll(/<item>/g)].length,12);
  const worksheet=await page.request.get(addr+"/quality-upgrade-review.md");
  assert.ok(worksheet.ok());
  assert.match(await worksheet.text(),/Negative control: a known bad case still fails/);
  const home=await page.request.get(addr+"/");
  assert.match(await home.text(),/href="\/signals"/);
  await context.setOffline(true);
  await select.selectOption("Accessibility");
  await page.getByRole("link",{name:/Official release notes for axe-core/}).first().waitFor();
  assert.deepEqual(external,[]);
  assert.deepEqual(errors,[]);
  if(width===1280&&process.env.SIGNAL_SCREENSHOT){await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:process.env.SIGNAL_SCREENSHOT,fullPage:false});}
  await context.close();
 }
 console.log("Quality Signals: desktop and mobile filter, local anchors, offline interaction, RSS and homepage links passed.");
} finally {await browser.close();}
