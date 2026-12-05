import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
const {chromium} = await import(pathToFileURL(process.env.COMPANION_PLAYWRIGHT).href);
const {default: runtime} = await import(pathToFileURL(process.env.COMPANION_CHROMIUM).href);
const origin = process.env.COMPANION_URL ?? "http://127.0.0.1:8797";
const browser = await chromium.launch({executablePath: await runtime.executablePath(), args: runtime.args, headless: true});
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({acceptDownloads: true, viewport: {width, height: 920}});
    const errors = [], external = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.route("**/*", r => {
      const url = r.request().url();
      if (url.startsWith(origin + "/") || url.startsWith("blob:")) return r.continue();
      external.push(url);
      return r.abort();
    });
    assert.equal((await page.goto(origin + "/companion/showcase/")).status(), 200);
    const main = page.getByRole("main");
    assert.equal(await main.getByRole("article").count(), 3);
    assert.equal(await main.getByRole("button", {name: "Check my decision"}).isDisabled(), true);
    await main.getByRole("link", {name: "Try the demo: Decide whether to widen a release"}).click();
    assert.equal(new URL(page.url()).hash, "#decision");
    const counts = await main.locator("dl").innerText();
    assert.match(counts, /0\.55%/);
    assert.match(counts, /3\.00%/);
    await main.getByRole("radio", {name: "Hold", exact: true}).check();
    await main.getByRole("button", {name: "Check my decision"}).press("Enter");
    await main.getByText("The policy makes a different call. Recommend rollback.").waitFor();
    await main.getByLabel("Which build supplied the Android reading?").selectOption("previous");
    assert.equal(await main.locator("dl").innerText(), counts);
    assert.equal(await main.getByRole("button", {name: "Check my decision"}).isDisabled(), true);
    assert.equal(await main.getByText("The policy makes a different call. Recommend rollback.").count(), 0);
    await main.getByRole("radio", {name: "Hold", exact: true}).check();
    await main.getByRole("button", {name: "Check my decision"}).press("Enter");
    await main.getByText("That’s the policy’s call. Hold.").waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.env.COMPANION_AXE) {
      await page.evaluate(readFileSync(process.env.COMPANION_AXE, "utf8"));
      const a = await page.evaluate(() => axe.run(document, {runOnly: {type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]}}));
      assert.deepEqual(a.violations.map(v => [v.id, v.nodes.map(n => n.target)]), []);
    }
    const [zip] = await Promise.all([page.waitForEvent("download"), main.getByRole("link", {name: "Download workshop ZIP"}).click()]);
    assert.equal(zip.suggestedFilename(), "checkout-v27-workshop.zip");
    assert.deepEqual(readFileSync(await zip.path()), readFileSync(new URL("../../public/companion-assets/checkout-v27-workshop.zip", import.meta.url)));
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    await page.close();
  }
  console.log("Verified both decisions and the exact ZIP on narrow and desktop Chromium.");
} finally {await browser.close();}
