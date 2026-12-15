import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

export const origin = "https://hyperagiletesting.com";
export const pages = [
  ["/skills", "AI Agent Skills"],
  ["/skills/pos-split-tender-return-checker", "POS Split-Tender Return Checker"],
  ["/projects", "Projects and source code"],
  ["/research", "Release Evidence Challenge"],
  ["/tools/pos-recovery", "POS Transaction Recovery Lab"],
  ["/tools/retry-evidence", "Retry Evidence Analyzer"],
  ["/tools/automation-economics", "Test Automation ROI Planner"],
  ["/tools/maturity-assessment", "Quality Engineering Maturity Assessment"],
  ["/academy", "Learn by producing evidence"],
  ["/newsletter", "Hyper-Agile Testing Digest"],
];
const tagAttributes = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));

export async function verifyLiveSite(fetcher = fetch) {
  async function read(path) {
    const url = origin + path;
    const response = await fetcher(url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    assert.equal(response.status, 200, `Unexpected HTTP status: ${url}`);
    assert.equal(new URL(response.url || url).origin, origin, `Unexpected redirect origin: ${url}`);
    return response.text();
  }
  const sitemap = await read("/sitemap.xml");
  for (const [path, marker] of pages) {
    assert.ok(sitemap.includes("<loc>" + origin + path + "</loc>"), `Missing sitemap route: ${path}`);
    const html = await read(path);
    const canonical = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => tagAttributes(m[0])).filter(a => a.rel === "canonical");
    assert.equal(canonical.length, 1, `Expected one canonical: ${path}`);
    assert.equal(canonical[0].href, origin + path, `Wrong canonical: ${path}`);
    assert.ok(html.includes(marker), `Missing expected content: ${path}`);
    assert.ok(![...html.matchAll(/<meta\b[^>]*>/gi)].map(m => tagAttributes(m[0])).some(a => /^(robots|googlebot|bingbot)$/i.test(a.name ?? "") && /\b(noindex|none)\b/i.test(a.content ?? "")), `Indexing blocked: ${path}`);
  }
  const feed = await read("/feed.xml");
  assert.match(feed, /<rss\b/);
  assert.ok(feed.includes("<title>Hyper-Agile Testing Digest</title>") && feed.includes("<item>"), "Digest feed missing expected content");
  const dataset = JSON.parse(await read("/research-assets/release-evidence-v1.json"));
  assert.ok(dataset && typeof dataset === "object" && Object.keys(dataset).length > 0, "Research dataset missing");
  return pages.length + 3;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // GitHub Pages/CDN propagation may lag the deployment API's success.
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const count = await verifyLiveSite();
      console.log(`Verified ${count} public site resources at ${origin}.`);
      break;
    } catch (error) {
      console.error(`Live verification attempt ${attempt}: ${error.message}`);
      if (attempt === 5) throw error;
      await delay(15000);
    }
  }
}
