// Browser-safe comparison. Evidence is supplied by the caller, not independently authenticated.
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._:/@-]{0,127}$/;
export const MAX_BYTES = 262_144;
const validId = v => typeof v === 'string' && ID.test(v);
const statusSet = new Set(['passed', 'failed', 'skipped']);
const ensure = (condition, error) => { if (!condition) throw new Error(error); };
function checkList(value, name, limit, parse) {
  ensure(Array.isArray(value) && value.length <= limit, name + ' must be an array of at most ' + limit + ' entries.');
  const keys = new Set();
  return value.map((check, index) => {
    const item = parse(check, name + '[' + index + ']');
    ensure(!keys.has(item.id), 'Duplicate check ID in ' + name + ': ' + item.id + '.');
    keys.add(item.id);
    return item;
  });
}
function packetItem(check, name) {
  ensure(record(check) && validId(check.id) && validId(check.target), name + ' needs a valid id and target.');
  return {id: check.id, target: check.target};
}
function parseReport(r, name) {
  ensure(record(r) && validId(r.revision), name + ' needs a valid revision.');
  return {
    revision: r.revision,
    checks: checkList(r.checks, name + '.checks', 100, (check, path) => {
      const item = packetItem(check, path);
      ensure(validId(check.revision) && statusSet.has(check.status), path + ' needs a check revision and status: passed, failed or skipped.');
      return {...item, revision: check.revision, status: check.status};
    }),
  };
}
export function parsePacket(input) {
  ensure(record(input) && input.schema === 'haq-release-evidence-v1', 'Expected schema haq-release-evidence-v1.');
  const required = checkList(input.required, 'required', 100, packetItem);
  ensure(required.length > 0, 'List at least one required check.');
  const baseline = parseReport(input.baseline, 'baseline');
  const candidate = parseReport(input.candidate, 'candidate');
  ensure(baseline.revision !== candidate.revision, 'Baseline and candidate must have different revisions.');
  return {schema: input.schema, required, baseline, candidate};
}
export function readPacket(text) {
  ensure(typeof text === 'string' && new TextEncoder().encode(text).length <= MAX_BYTES, 'File exceeds the 256 KiB limit.');
  let value;
  try { value = JSON.parse(text); } catch { throw new Error('The file is not valid JSON.'); }
  return parsePacket(value);
}
function evaluate(expected, actual, revision) {
  if (!actual) return {state:'missing', evidence:null};
  if (actual.revision !== revision) return {state:'wrong-revision', evidence:actual};
  if (actual.target !== expected.target) return {state:'wrong-target', evidence:actual};
  return {state:actual.status, evidence:actual};
}
export function comparePacket(input) {
  const p = parsePacket(input);
  const baseline = new Map(p.baseline.checks.map(c => [c.id, c]));
  const candidate = new Map(p.candidate.checks.map(c => [c.id, c]));
  const required = new Set(p.required.map(c => c.id));
  const rows = p.required.map(c => ({
    ...c,
    baseline: evaluate(c, baseline.get(c.id), p.baseline.revision),
    candidate: evaluate(c, candidate.get(c.id), p.candidate.revision),
  }));
  const counts = {'passed':0, 'failed':0, 'skipped':0, 'missing':0, 'wrong-revision':0, 'wrong-target':0};
  for (const row of rows) counts[row.candidate.state]++;
  return {
    schema:'haq-release-evidence-diff-v1', baselineRevision:p.baseline.revision,
    candidateRevision:p.candidate.revision, counts,
    disposition:counts.failed ? 'failed-required-check' : counts.passed === rows.length ? 'required-checks-covered' : 'incomplete-evidence',
    rows,
    ignored: {
      baseline:p.baseline.checks.filter(c => !required.has(c.id)).map(c => c.id),
      candidate:p.candidate.checks.filter(c => !required.has(c.id)).map(c => c.id),
    },
  };
}
