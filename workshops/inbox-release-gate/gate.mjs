// A narrow, deterministic gate: observations never supply the policy or grade.
export const policySchema = "haq-route-policy-v1";
export const evidenceSchema = "haq-route-evidence-v1";
export const token = (value) => typeof value === "string" && value.length <= 80 && /^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(value);
const shape = (value, keys) => value !== null && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));

export function checkRoutes(policy, evidence) {
  if (!shape(policy, ["schemaVersion","suite","routes"]) || policy.schemaVersion !== policySchema || !token(policy.suite)
    || !Array.isArray(policy.routes) || !policy.routes.length || policy.routes.length > 500) throw Error("Invalid routing policy.");
  const expected = new Map();
  for (const row of policy.routes) {
    if (!shape(row, ["id","destination"]) || !token(row.id) || !token(row.destination) || expected.has(row.id)) {
      throw Error("Invalid or duplicate required route in policy.");
    }
    expected.set(row.id, row.destination);
  }
  if (!shape(evidence, ["schemaVersion","suite","routes"]) || evidence.schemaVersion !== evidenceSchema
    || evidence.suite !== policy.suite || !Array.isArray(evidence.routes) || evidence.routes.length > 500) {
    throw Error("Invalid evidence or evidence from a different suite.");
  }
  const observed = new Map();
  for (const row of evidence.routes) {
    if (!shape(row, ["id","destination"]) || !expected.has(row.id) || !token(row.destination) || observed.has(row.id)) {
      throw Error("Invalid, unknown, or duplicate route in evidence.");
    }
    observed.set(row.id, row.destination);
  }
  const cases = Array.from(expected, ([id, destination]) => {
    const actual = observed.get(id) ?? null;
    return {id, expected:destination, observed:actual, verdict:actual === null ? "UNVERIFIED" : actual === destination ? "PASS" : "FAIL"};
  });
  const passed = cases.filter(row => row.verdict === "PASS").length;
  const failed = cases.filter(row => row.verdict === "FAIL").length;
  const unverified = cases.length - passed - failed;
  const decision = failed ? "BLOCK" : unverified ? "HOLD" : "READY_FOR_REVIEW";
  return {schemaVersion:"haq-route-report-v1", suite:policy.suite, decision, total:cases.length, passed, failed, unverified, cases};
}
