import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";

const path = p => fileURLToPath(new URL("../../" + p, import.meta.url));
test("check the public ZIP from clean extraction, including its shared gate", () => {
  execFileSync("python3", [path("scripts/package-break-green-build.py"), "--check"]);
  const dest = mkdtempSync(join(tmpdir(), "break-green-build-"));
  try {
    execFileSync("python3", ["-m", "zipfile", "-e", path("public/companion-assets/break-green-build.zip"), dest]);
    const cwd=join(dest,"break-green-build");
    const runner="workshops/break-green-build/run.mjs";
    const run = args => JSON.parse(execFileSync(process.execPath, [runner,...args], {cwd,encoding:"utf8"}));
    assert.equal(run([]).caught,0);
    assert.equal(run(["smoke","revision"]).caught,1);
    assert.equal(run(["--all"]).caught,3);
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const result=execFileSync(process.execPath, ["--test","workshops/break-green-build/challenge.test.mjs"], {cwd,env,encoding:"utf8"});
    assert.match(result, /(?:#|ℹ) pass 3/);
  } finally { rmSync(dest, {recursive: true, force: true}); }
});
