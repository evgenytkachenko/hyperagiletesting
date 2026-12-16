import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const html = readFileSync(new URL("../../public/labs/retail/terminal.html", import.meta.url), "utf8");
const context = { module: { exports: null } };
runInNewContext(html.split("<script>")[1].split("const get =")[0], context);
const sim = context.module.exports;

for (const [scenario, verdict, sale, cents, receipts] of [
  ["normal", "PASS", "Completed", 4800, 1],
  ["recover", "PASS", "Completed", 4800, 1],
  ["retry", "FAIL", "Completed", 9600, 1],
  ["hold", "PASS", "Held for review", 4800, 0],
]) {
  test(`retail terminal: ${scenario}`, () => {
    const state = sim.run(scenario);
    assert.equal(sim.assess(state).result, verdict);
    assert.equal(state.sale, sale);
    assert.equal(state.captures.reduce((sum, p) => sum + p.cents, 0), cents);
    assert.equal(state.receipts, receipts);
  });
}

test("a lost confirmation leaves a capture the register does not see", () => {
  const state = sim.step(sim.initial("recover"));
  assert.equal(state.captures[0].reference, "PAY-001");
  assert.match(state.visiblePayment, /^Unknown/);
  assert.equal(sim.assess(state).result, "IN PROGRESS");
});

test("completing a sale without confirming payment fails", () => {
  const state = sim.run("hold");
  assert.equal(sim.assess({...state, sale:"Completed", receipts:1}).result, "FAIL");
});
