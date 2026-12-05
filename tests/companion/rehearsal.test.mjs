import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
const path = p => fileURLToPath(new URL("../../" + p, import.meta.url));
test("the exact facilitator ZIP contains a working standalone exercise", () => {
  execFileSync("python3", [path("scripts/package-team-rehearsal.py"), "--check"]);
  const dest = mkdtempSync(join(tmpdir(), "team-rehearsal-"));
  try {
    execFileSync("python3", ["-m", "zipfile", "-e", path("public/companion-assets/team-rehearsal.zip"), dest]);
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const output = execFileSync(process.execPath, ["--test","scenario.test.mjs"], {cwd:join(dest,"team-rehearsal-workshop"),env,encoding:"utf8"});
    assert.match(output, /(?:#|ℹ) pass 3/);
  } finally { rmSync(dest, {recursive: true, force: true}); }
});
