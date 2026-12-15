import test from "node:test";
import assert from "node:assert/strict";
import { origin, pages, verifyLiveSite } from "../../scripts/check-live-brand.mjs";

function fakeFetch(overrides = {}) {
  return async url => {
    const path = new URL(url).pathname;
    const page = pages.find(([p]) => p === path);
    let body;
    if (path === "/sitemap.xml") body = pages.map(([p]) => "<loc>" + origin + p + "</loc>").join("");
    else if (path === "/feed.xml") body = '<rss version="2.0"><title>Hyper-Agile Testing Digest</title><item></item></rss>';
    else if (path === "/research-assets/release-evidence-v1.json") body = '{"cases":[{}]}';
    else if (page) body = '<link rel="canonical" href="' + origin + path + '"><h1>' + page[1] + '</h1>';
    else throw new Error("Unexpected path " + path);
    const override = overrides[path] ?? {};
    return { status: 200, url, text: async () => body, ...override };
  };
}
test("checks all required live resources", async () => assert.equal(await verifyLiveSite(fakeFetch()), pages.length + 3));
test("rejects an HTTP error", async () => assert.rejects(verifyLiveSite(fakeFetch({"/skills":{status:404}})), /HTTP status/));
test("rejects a fallback page returned as HTTP 200", async () => assert.rejects(verifyLiveSite(fakeFetch({"/academy":{text:async()=>'<link rel="canonical" href="'+origin+'/">Home'}})), /Wrong canonical/));
test("rejects blocked indexing", async () => assert.rejects(verifyLiveSite(fakeFetch({"/skills":{text:async()=>'<link rel="canonical" href="'+origin+'/skills"><meta name="robots" content="noindex">AI Agent Skills'}})), /Indexing blocked/));
test("rejects a missing feed item", async () => assert.rejects(verifyLiveSite(fakeFetch({"/feed.xml":{text:async()=>'<rss><title>Hyper-Agile Testing Digest</title></rss>'}})), /Digest feed/));
test("rejects invalid dataset JSON", async () => assert.rejects(verifyLiveSite(fakeFetch({"/research-assets/release-evidence-v1.json":{text:async()=>'<html>not found</html>'}})), SyntaxError));
