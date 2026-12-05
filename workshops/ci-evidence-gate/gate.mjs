// Compares evidence metadata with trusted CI inputs. It does not authenticate evidence.
const ID = /^[a-z][a-z0-9-]{0,63}$/;
const SHA = /^[0-9a-f]{40}$/;
const MAX_ROWS = 300;
const statuses = ["pass", "fail", "skipped"];
const match = (v, regex) => typeof v === "string" && regex.test(v);
const date = value => {
  if (!match(value, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/)) return NaN;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) && new Date(parsed).toISOString() === value.replace("Z", ".000Z") ? parsed : NaN;
};
const exact = (value, keys) => value !== null && typeof value === "object" && !Array.isArray(value) &&
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));

export function gate(policy, candidate, evidence, now) {
  if (!exact(policy, ["maxMinutes","checks"]) || !Number.isInteger(policy.maxMinutes) || policy.maxMinutes < 1 ||
      policy.maxMinutes > 1440 || !Array.isArray(policy.checks) || !policy.checks.length || policy.checks.length > 50 ||
      !policy.checks.every(c => exact(c, ["id","producer"]) && match(c.id,ID) && match(c.producer,ID)) ||
      new Set(policy.checks.map(c=>c.id)).size !== policy.checks.length)
    throw new TypeError("Invalid trusted policy");
  if (!exact(candidate, ["revision","run","environment"]) || !match(candidate.revision,SHA) ||
      !match(candidate.run,/^[a-z0-9-]{1,64}$/) || !match(candidate.environment,ID) || !Number.isFinite(date(now)))
    throw new TypeError("Invalid trusted revision, run, environment, or clock");
  if (!Array.isArray(evidence) || evidence.length > MAX_ROWS) throw new TypeError("Expected a bounded evidence list");
  if (!evidence.every(e => exact(e,["id","producer","revision","run","environment","completedAt","status"]) &&
      match(e.id,ID) && match(e.producer,ID) && match(e.revision,SHA) && match(e.run,/^[a-z0-9-]{1,64}$/) &&
      match(e.environment,ID) && Number.isFinite(date(e.completedAt)) && statuses.includes(e.status)))
    throw new TypeError("Invalid evidence record");
  const reasons = {
    missing:"No result supplied", duplicate:"More than one record matches this check ID",
    producer:"Result did not come from the expected producer", revision:"Result belongs to another revision",
    run:"Result belongs to another CI run or attempt", environment:"Result belongs to another environment",
    future:"Result is timestamped after the evaluation time", stale:"Result is older than policy allows",
    skipped:"Required check was skipped", fail:"Required check failed", pass:"Current evidence passed",
  };
  const parsed = date(now);
  const checks = policy.checks.map(expected => {
    const found = evidence.filter(e=>e.id===expected.id);
    const e = found[0];
    let code = "missing";
    if (found.length > 1) code = "duplicate";
    else if (e) {
      if (e.producer !== expected.producer) code = "producer";
      else if (e.revision !== candidate.revision) code = "revision";
      else if (e.run !== candidate.run) code = "run";
      else if (e.environment !== candidate.environment) code = "environment";
      else if (date(e.completedAt) > parsed) code = "future";
      else if (parsed-date(e.completedAt) > policy.maxMinutes*60_000) code = "stale";
      else code = e.status;
    }
    return {id:expected.id, code, message:reasons[code]};
  });
  const state = checks.some(c=>c.code==="fail") ? "FAIL" : checks.every(c=>c.code==="pass") ? "PASS" : "HOLD";
  return {state, candidate, evaluatedAt:now, checks, ignored: evidence.filter(e=>!policy.checks.some(c=>c.id===e.id)).length};
}
