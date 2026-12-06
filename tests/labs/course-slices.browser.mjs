// Run against a built static preview with optional LAB_PLAYWRIGHT and LAB_CHROMIUM packages.
import assert from 'node:assert/strict';
const { chromium } = await import(process.env.LAB_PLAYWRIGHT ?? 'playwright-core');
const packaged = process.env.LAB_CHROMIUM ? (await import(process.env.LAB_CHROMIUM)).default : null;
const browser = await chromium.launch({
  headless: true,
  args: packaged?.args ?? ['--no-sandbox'],
  ...(packaged && { executablePath: await packaged.executablePath() }),
});
const base = process.env.LAB_URL ?? 'http://127.0.0.1:8794';
try {
  for (const [width, height] of [[1280, 720], [375, 812]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const requests = [], errors = [];
    page.on('request', request => requests.push(request.url()));
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.goto(base + '/companion/eval-slices#course-slices', { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    const course = page.getByRole('region', { name: 'Find the failures an average hides' });
    const button = name => course.getByRole('button', { name, exact: true });
    const exact = text => course.getByText(text, { exact: true });
    await course.waitFor();
    assert.ok(await exact('90%').isVisible());
    assert.equal(await exact('72.2% projected').count(), 0);
    assert.equal(await exact('85 of 90 passed · 5 failed').count(), 0);

    await context.setOffline(true);
    const sinceLoad = requests.length;
    await button('Reveal group results').press('Enter');
    await exact('85 of 90 passed · 5 failed').waitFor();
    assert.ok(await exact('5 of 10 passed · 5 failed').isVisible());
    await button('See the what-if question').press('ArrowRight');
    const guess = course.getByRole('radio', { name: 'Go down', exact: true });
    await guess.waitFor();
    await guess.press('Space');
    assert.ok(await guess.isChecked());
    for (const unrevealed of [
      exact('Hypothetical inbox mix'),
      exact('72.2% projected'),
      exact('½ × (85/90) + ½ × (5/10)'),
      exact('No new run. The group results above haven’t changed.'),
    ]) assert.equal(await unrevealed.count(), 0);
    await button('Reveal the projection').press('ArrowRight');
    await exact('72.2% projected').waitFor();
    assert.ok(await exact('Projection with a 50/50 mix; group performance held constant.').isVisible());
    assert.ok(await exact('No new run. The group results above haven’t changed.').isVisible());
    assert.ok(await exact('90% routine · 10% exceptions').isVisible());
    assert.ok(await exact('50% routine · 50% exceptions').isVisible());
    assert.ok(await exact('85 of 90 passed · 5 failed').isVisible());
    assert.ok(await exact('5 of 10 passed · 5 failed').isVisible());
    assert.ok(await exact('90%').isVisible());
    await button('See what to investigate').press('Enter');
    await course.getByRole('heading', { name: 'Start with exceptions' }).waitFor();
    await exact('Inspect the failed exception decisions').press('Enter');
    assert.equal(await course.getByRole('listitem').count(), 5);
    assert.ok(await exact('E02: Expected human review; left in inbox.').isVisible());
    await button('Reset').press('Enter');
    await button('Reveal group results').waitFor();
    assert.equal(await exact('72.2% projected').count(), 0);
    assert.equal(await exact('85 of 90 passed · 5 failed').count(), 0);
    await button('Reveal group results').press('Enter');
    await button('See the what-if question').press('Enter');
    assert.equal(await guess.isChecked(), false);
    const overflow = await course.evaluate(el => el.scrollWidth > el.clientWidth + 1 ||
      document.documentElement.scrollWidth > window.innerWidth + 1);
    assert.equal(overflow, false);
    assert.deepEqual(requests.slice(sinceLoad), []);
    assert.deepEqual(requests.filter(url => !url.startsWith(base + '/')), []);
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`Lesson 6 static/offline reveal passed at ${width}×${height}`);
  }
} finally {
  await browser.close();
}
