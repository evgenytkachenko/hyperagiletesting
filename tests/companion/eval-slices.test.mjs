import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
const path = p => fileURLToPath(new URL("../../" + p, import.meta.url));
test("offline eval release is fresh and the extracted score runs without dependencies", () => {
  execFileSync("python3", [path("scripts/package-eval-slices.py"), "--check"]);
  const dest = mkdtempSync(join(tmpdir(), "eval-slices-"));
  try {
    execFileSync("python3", ["-m", "zipfile", "-e", path("public/companion-assets/eval-slices-workshop.zip"), dest]);
    const cwd = join(dest, "eval-slices-workshop");
    const opts = {cwd, encoding: "utf8"};
    const report = JSON.parse(execFileSync(process.execPath, ["run.mjs"], opts));
    assert.deepEqual(report.candidate.total, {correct: 90, total: 100});
    assert.equal(report.candidate.gate, "HOLD");
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    assert.match(execFileSync(process.execPath, ["--test","score.test.mjs"], {...opts, env}), /(?:#|ℹ) pass 3/);
  } finally { rmSync(dest, {recursive: true, force: true}); }
});
