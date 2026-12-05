import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const {chromium} = await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default: runtime} = await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin = process.env.COMPANION_URL ?? "http://127.0.0.1:8798";
const browser = await chromium.launch({executablePath: await runtime.executablePath(), args: runtime.args, headless: true});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({acceptDownloads:true,viewport:{width,height:900}});
    const errors = [], external = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", r => {
      if (r.request().url().startsWith(origin+"/")) return r.continue();
      external.push(r.request().url());
      return r.abort();
    });
    assert.equal((await page.goto(origin + "/companion/showcase")).status(), 200);
    await page.getByRole("link", {name: "Compare two 90% scores"}).click();
    await page.waitForURL("**/companion/eval-slices");
    const main = page.getByRole("main");
    assert.equal(await main.getByText("90%", {exact: true}).count(), 2);
    assert.equal(await main.getByRole("table").count(), 0);
    await main.getByRole("button", {name: "Reveal what the average hides"}).press("Enter");
    await main.getByRole("row", {name: "Ambiguous 0 / 10 8 / 10"}).waitFor();
    await main.getByText("Candidate: HOLD", {exact: true}).waitFor();
    await main.getByText("Recall: 80%", {exact: true}).waitFor();
    await main.getByText("Precision: 50%", {exact: true}).waitFor();
    await main.getByText("F1: 62%", {exact: true}).waitFor();
    assert.equal(await main.getByText(/^A0[39] · Expected/).count(), 2);
    await main.getByLabel("Show candidate cases about").selectOption("extra");
    assert.equal(await main.getByText(/^S\d\d · Expected/).count(), 8);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.COMPANION_AXE) {
      await page.evaluate(readFileSync(process.env.COMPANION_AXE,"utf8"));
      const a = await page.evaluate(() => axe.run(document, {runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa"]}}));
      assert.deepEqual(a.violations.map(v => [v.id,v.nodes.map(n=>n.target)]),[]);
    }
    const [zip] = await Promise.all([page.waitForEvent("download"),main.getByRole("link",{name:"Download workshop ZIP"}).click()]);
    assert.equal(zip.suggestedFilename(),"eval-slices-workshop.zip");
    assert.deepEqual(readFileSync(await zip.path()),readFileSync(new URL("../../public/companion-assets/eval-slices-workshop.zip",import.meta.url)));
    assert.deepEqual(external, []);
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log("Verified the showcase link, keyboard reveal, metrics, case filtering, and exact download at 390 and 1440 px.");
} finally {await browser.close();}
