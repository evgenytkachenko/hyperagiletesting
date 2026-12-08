// Fictional sample. Plain Node.js, no network, packages, model, or API key.

export const cases = Object.freeze([
  { id: 'gap', ordered: 0, delivered: 5, requested: 33, expected: true },
  { id: 'last-day', ordered: 0, delivered: 5, requested: 35, expected: true },
  { id: 'too-late', ordered: 0, delivered: 5, requested: 36, expected: false },
].map(row => Object.freeze(row)));

// Same response shape on every path. This fixture stands in for an independently seeded UI fake.
export const fakeReply = row => ({ eligible: row.expected });
export function sampleReply(row, fixed = false) {
  const elapsed = row.requested - (fixed ? row.delivered : row.ordered);
  return { eligible: elapsed >= 0 && elapsed <= 30 };
}

export function evaluate(fixed = false) {
  return cases.map(row => {
    // Exercise intentionally models the assumption that an implementation and its generated tests can share.
    const generatedExpected = row.requested - row.ordered <= 30;
    const fake = fakeReply(row);
    const service = sampleReply(row, fixed);
    return {
      ...row,
      generatedExpected,
      fake: fake.eligible,
      service: service.eligible,
      shapeValid: typeof fake.eligible === 'boolean' && typeof service.eligible === 'boolean',
      generatedPass: service.eligible === generatedExpected,
      fakePass: fake.eligible === row.expected,
      servicePass: service.eligible === row.expected,
    };
  });
}

if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('return-check.mjs') && import.meta.url.endsWith('/return-check.mjs')) {
  const mode = process.argv[2] ?? 'broken';
  if (!['broken', 'fixed', 'compare'].includes(mode) || process.argv.length > 3) {
    console.error('Usage: node return-check.mjs [broken|fixed|compare]');
    process.exitCode = 2;
  } else {
    const snapshots = mode === 'compare' ? ['broken', 'fixed'] : [mode];
    let expectedComparison = true;
    for (const version of snapshots) {
      const checks = evaluate(version === 'fixed');
      const passed = checks.every(row => row.shapeValid && row.servicePass);
      console.log(JSON.stringify({ version, source: 'deterministic-fictional-example', passed, checks }, null, 2));
      if (version === 'fixed' ? !passed : passed) expectedComparison = false;
      if (mode !== 'compare' && !passed) process.exitCode = 1;
    }
    if (mode === 'compare' && !expectedComparison) process.exitCode = 1;
  }
}
