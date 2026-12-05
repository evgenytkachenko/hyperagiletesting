import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {replay} from "../../tools-src/rollout/engine.mjs";
import {exerciseData, previousCommit} from "./case.mjs";

const recording = JSON.parse(readFileSync(new URL("../../tools-src/rollout/fixtures/hidden-cohort.json", import.meta.url), "utf8"));
test("change only Android signal revision; keep counts and original recording intact", () => {
  let calls = [];
  const original = structuredClone(recording);
  const data = exerciseData(recording, (pack, options) => {
    calls.push(structuredClone(pack));
    return replay(pack, options);
  });
  assert.deepEqual(data.groupTotals, {errors: 24, requests: 4400});
  assert.equal(calls[1].checkpoints[1].signals.find(s => s.segment === "android").commit, previousCommit);
  const android = calls[1].checkpoints[1].signals.find(s => s.segment === "android");
  android.commit = recording.release.commit;
  assert.deepEqual(calls[1], calls[0]);
  assert.deepEqual(recording, original);
});
test("the same counters justify rollback only with evidence for this candidate", () => {
  const {decisions} = exerciseData(recording, replay);
  assert.deepEqual(decisions.bound.map(r => r.decision), ["ADVANCE", "ROLLBACK"]);
  assert.deepEqual(decisions.previous.map(r => r.decision), ["ADVANCE", "HOLD"]);
  assert.deepEqual(decisions.bound[1].findings.map(f => f.code), ["absolute-error", "relative-error"]);
  assert.deepEqual(decisions.previous[1].findings.map(f => f.code), ["wrong-commit"]);
});
