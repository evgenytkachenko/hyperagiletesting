/** Authored teaching fixture matching AI Trust Engineering Lesson 6. No live run. */
export const fixture = Object.freeze({
  id: 'module-2.email-routing-mix',
  version: 1,
  provenance: 'Authored synthetic illustration, AI Trust Engineering Lesson 6',
  rows: Object.freeze([
    ...Array.from({ length: 90 }, (_, i) => {
      const reference = 'inbox';
      return Object.freeze({ id: `R${String(i + 1).padStart(2, '0')}`, group: 'routine', reference,
        decision: [8, 24, 45, 66, 82].includes(i) ? 'review' : 'inbox' });
    }),
    ...Array.from({ length: 10 }, (_, i) => {
      const reference = 'review';
      return Object.freeze({ id: `E${String(i + 1).padStart(2, '0')}`, group: 'exception', reference,
        decision: i % 2 === 0 ? 'review' : 'inbox' });
    }),
  ]),
});

export function summarizeRouting(rows) {
  const groups = { routine: { passed: 0, total: 0 }, exception: { passed: 0, total: 0 } };
  for (const row of rows) {
    if (!Object.hasOwn(groups, row.group) || !['inbox', 'review'].includes(row.reference) ||
        !['inbox', 'review'].includes(row.decision)) throw new TypeError('Invalid routing evidence');
    const group = groups[row.group];
    group.total++;
    if (row.reference === row.decision) group.passed++;
  }
  const total = groups.routine.total + groups.exception.total;
  const passed = groups.routine.passed + groups.exception.passed;
  return { groups, total, passed, rate: total ? passed / total : null };
}

export function projectRouting(groups, exceptionShare) {
  if (!Number.isFinite(exceptionShare) || exceptionShare < 0 || exceptionShare > 1)
    throw new RangeError('Exception share must be between zero and one');
  if (!groups.routine.total || !groups.exception.total) return null;
  return (1 - exceptionShare) * (groups.routine.passed / groups.routine.total)
    + exceptionShare * (groups.exception.passed / groups.exception.total);
}
