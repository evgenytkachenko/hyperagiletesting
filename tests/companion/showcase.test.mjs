import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {mkdtempSync, rmSync, readFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {playwrightFixture, k6Fixture} from "../../src/app/companion/checkout/evidence.mjs";

const path = relative => fileURLToPath(new URL("../../" + relative, import.meta.url));
test("published checkout workshop is fresh and works out of the ZIP", () => {
  execFileSync(process.execPath, [path("scripts/build-checkout-workshop.mjs"), "--check"]);
  const temp = mkdtempSync(join(tmpdir(), "checkout-workshop-"));
  try {
    execFileSync("python3", ["-m", "zipfile", "-e", path("public/companion-assets/checkout-v27-workshop.zip"), temp]);
    const cwd = join(temp, "checkout-v27-workshop");
    for (const [key, fixture] of [["playwright", playwrightFixture], ["k6", k6Fixture]]) {
      assert.deepEqual(JSON.parse(readFileSync(join(cwd, "evidence", "checkout-v27-authored-" + key + ".json"), "utf8")), fixture);
    }
    const result = execFileSync(process.execPath, ["workshops/checkout-v27/replay.mjs"], {cwd, encoding: "utf8"});
    assert.match(result, /25%: ROLLBACK/);
    assert.match(result, /25%: HOLD/);
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const output = execFileSync(process.execPath, ["--test", "workshops/checkout-v27/case.test.mjs"], {cwd, env, encoding: "utf8"});
    assert.match(output, /(?:#|ℹ) pass 2/);
  } finally { rmSync(temp, {recursive: true, force: true}); }
});
