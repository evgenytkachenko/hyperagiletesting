import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { playwrightFixture, k6Fixture } from "../src/app/companion/checkout/evidence.mjs";

const script = fileURLToPath(new URL("./package-checkout-workshop.py", import.meta.url));
execFileSync("python3", [script, ...process.argv.slice(2)], {
  input: JSON.stringify({playwright: playwrightFixture, k6: k6Fixture}),
});
