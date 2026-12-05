import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createRequire } from "node:module";
import { k6Fixture, playwrightFixture } from "../../src/app/companion/checkout/evidence.mjs";
import { replay } from "../../tools-src/rollout/engine.mjs";

const require = createRequire(import.meta.url);
const ReleaseBrief = require("../../tools-src/brief/engine.js");

test("authored downloads run through the actual Release Confidence Brief engine", () => {
  const currentPlaywright = ReleaseBrief.playwright(JSON.stringify(playwrightFixture));
  const currentK6 = ReleaseBrief.k6(JSON.stringify(k6Fixture));
  const report = ReleaseBrief.report({ currentPlaywright, currentK6 });

  assert.equal(currentPlaywright.totals.pass, 3);
  assert.equal(currentPlaywright.totals.skipped, 1);
  assert.match(currentPlaywright.tests.find((entry) => entry.status === "skipped").label, /Android resumes/);
  assert.equal(currentPlaywright.consistent, true);
  assert.equal(currentK6.thresholds.length, 3);
  assert.deepEqual(report.violations, []);
  assert.equal(report.headline, "Evidence needs review");
  assert.ok(report.missing.some((entry) => entry.includes("No baseline k6")));
  assert.ok(report.missing.some((entry) => entry.includes("skipped Playwright")));
});

test("the walkthrough's decision and case totals match the actual Rollout Lab", () => {
  const fixture = JSON.parse(readFileSync(new URL("../../tools-src/rollout/fixtures/hidden-cohort.json", import.meta.url), "utf8"));
  const result = replay(fixture);
  assert.equal(fixture.release.id, "checkout-v27");
  assert.deepEqual(result.reports.map((entry) => [entry.exposure, entry.decision]), [[5, "ADVANCE"], [25, "ROLLBACK"]]);
  const checkpoint = fixture.checkpoints[1];
  const android = checkpoint.signals.find(({segment}) => segment === "android");
  assert.deepEqual(android.candidate, { requests: 400, errors: 12 });
  assert.deepEqual(android.control, { requests: 400, errors: 1 });
  const aggregateError = checkpoint.signals.reduce((sum, signal) => sum + signal.candidate.errors, 0);
  const aggregateRequests = checkpoint.signals.reduce((sum, signal) => sum + signal.candidate.requests, 0);
  assert.equal((100 * aggregateError / aggregateRequests).toFixed(2), "0.55");
  assert.equal(fixture.policy.lanes.elevated.maxErrorBps, 100);
  assert.equal(fixture.policy.lanes.elevated.maxIncreaseBps, 50);
});
