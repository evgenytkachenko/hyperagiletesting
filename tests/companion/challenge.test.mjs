import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildRounds, choices } from "../../src/app/companion/challenge/policy.mjs";

const recording = JSON.parse(readFileSync(new URL("../../tools-src/rollout/fixtures/not-enough-traffic.json", import.meta.url), "utf8"));

test("quiet canary distinguishes evidence required to widen from a failed required check", () => {
  const rounds = buildRounds(recording);
  assert.deepEqual(choices.map(({ code }) => code), ["ADVANCE", "HOLD", "ROLLBACK"]);
  assert.deepEqual(rounds.map(({ androidErrors, androidRequests, contractPasses, verdict }) => [androidErrors, androidRequests, contractPasses, verdict]), [
    [0, 31, true, "HOLD"], [31, 31, true, "HOLD"], [31, 31, false, "ROLLBACK"],
  ]);
  for (const { findingCodes, minimum, exposure, webErrors, webRequests } of rounds) {
    assert.ok(findingCodes.includes("small-candidate"));
    assert.deepEqual([minimum, exposure, webErrors, webRequests], [200, 5, 12, 4000]);
  }
  assert.ok(rounds[2].findingCodes.includes("failed-check"));
  assert.ok(rounds.slice(0, 2).every((round) => !round.findingCodes.includes("failed-check")));
});

test("counterfactual rounds never modify the original recording", () => {
  const before = structuredClone(recording);
  assert.deepEqual(buildRounds(recording), buildRounds(recording));
  assert.deepEqual(recording, before);
});
