// A fictional paired evaluation: each configuration sees the same 100 tasks.
// Monetary inputs are integer microdollars. The ratios are rounded only for display.
const sizes = { standard: 90, boundary: 10 };
const configurations = [
  { id: 'A', calls: 120, spendMicros: 8_000_000, standard: 53, boundary: 7 },
  { id: 'B', calls: 100, spendMicros: 10_000_000, standard: 81, boundary: 9 },
  { id: 'C', calls: 100, spendMicros: 7_000_000, standard: 87, boundary: 8 },
];

function fixtureRow({ id, calls, spendMicros, standard, boundary }) {
  const tasks = Array.from({ length: sizes.standard + sizes.boundary }, (_, index) => {
    const isBoundary = index >= sizes.standard;
    const verified = isBoundary ? index - sizes.standard < boundary : index < standard;
    return {
      id: `T${String(index + 1).padStart(3, '0')}`,
      slice: isBoundary ? 'boundary' : 'standard',
      verified,
      calls: index < calls - sizes.standard - sizes.boundary ? 2 : 1,
    };
  });
  return { id, tasks, spendMicros };
}

export function summarize(tasks, spendMicros, minimum) {
  if (!Number.isInteger(minimum) || minimum < 1) throw new Error('Invalid gate threshold');
  if (spendMicros !== null && (!Number.isSafeInteger(spendMicros) || spendMicros < 0)) throw new Error('Invalid spend');
  let calls = 0, verified = 0, boundaryTasks = 0, boundaryVerified = 0;
  const ids = new Set();
  for (const task of tasks) {
    if (typeof task.id !== 'string' || !task.id || ids.has(task.id)) throw new Error('Expected unique original task IDs');
    if (!Number.isSafeInteger(task.calls) || task.calls < 1 || typeof task.verified !== 'boolean' ||
      !['standard', 'boundary'].includes(task.slice)) throw new Error('Invalid task record');
    ids.add(task.id);
    calls += task.calls;
    verified += Number(task.verified);
    if (task.slice === 'boundary') {
      boundaryTasks++;
      boundaryVerified += Number(task.verified);
    }
  }
  return {
    tasks: ids.size,
    calls,
    retries: calls - ids.size,
    spendMicros,
    verified,
    boundaryTasks,
    boundaryVerified,
    centsPerCall: spendMicros === null || !calls ? null : spendMicros / calls / 10_000,
    centsPerVerified: spendMicros === null || !verified ? null : spendMicros / verified / 10_000,
    gate: boundaryTasks < minimum ? 'not-evaluated' : boundaryVerified >= minimum ? 'meets' : 'misses',
  };
}

export function costExercise(minimum = 9) {
  return configurations.map(config => {
    const {id, tasks, spendMicros} = fixtureRow(config);
    return { id, taskResults: tasks, ...summarize(tasks, spendMicros, minimum) };
  });
}
