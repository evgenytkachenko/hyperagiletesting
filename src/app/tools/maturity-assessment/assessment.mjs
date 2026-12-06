export const rubricVersion = 1;
export const evidenceLimit = 500;
export const pillarNames = [
  'Risk-Based Validation Depth', 'Continuous Quality Signals', 'Enabled Ownership', 'Informed Confidence',
];

export const questions = [
  {
    id: 'risk-depth', pillar: 0, weight: 2, owner: 'Product and engineering leads',
    prompt: 'Do teams change the depth of validation based on the risk of a change?',
    anchors: ['Changes receive the same checks regardless of impact.', 'Some teams increase validation for risky changes, but the trigger is informal.', 'Risk criteria guide checks for consequential changes.', 'Teams routinely check whether those criteria catch the changes that matter.'],
    evidence: 'A recent change risk assessment and the checks it triggered.',
    actions: ['Agree on risk criteria for one upcoming change.', 'Use the criteria on the next high-risk change and record the coverage decision.', 'Review misses and update the criteria.'],
  },
  {
    id: 'critical-behavior', pillar: 0, weight: 1, owner: 'Test enablement lead',
    prompt: 'Do critical workflows have explicit checks for unacceptable behavior?',
    anchors: ['Critical workflows have no agreed checks for unacceptable outcomes.', 'Some checks exist, but teams rely on memory to find them.', 'Each critical workflow has maintained negative checks linked to its risks.', 'Teams regularly challenge those checks with known faults and valid alternatives.'],
    evidence: 'A negative check and the requirement or risk it protects.',
    actions: ['Pick one critical workflow and write a concrete unacceptable outcome.', 'Add repeatable negative checks and a valid control case.', 'Challenge the checks with known faults and record what escaped.'],
  },
  {
    id: 'actionable-ci', pillar: 1, weight: 2, owner: 'Delivery platform lead',
    prompt: 'Can a team act on quality signals before a change reaches customers?',
    anchors: ['Teams learn about failures late or from customers.', 'CI exposes some failures, but the affected change or owner is unclear.', 'CI links failures to the changed behavior and the person who can investigate.', 'Teams measure signal noise and delay and improve both regularly.'],
    evidence: 'A recent CI failure with change context and a clear owner.',
    actions: ['Trace one recent failure from signal to owner.', 'Add change context and ownership to the highest-value signal.', 'Measure how long it takes to notice and investigate failures; remove noisy checks.'],
  },
  {
    id: 'production-learning', pillar: 1, weight: 1, owner: 'Service reliability lead',
    prompt: 'Do production findings change what teams validate next time?',
    anchors: ['Production findings rarely reach the people defining checks.', 'Teams sometimes add checks after a serious incident.', 'Incident follow-up routinely links findings to new or revised checks.', 'Teams verify those checks and revisit recurring gaps.'],
    evidence: 'An incident follow-up linked to a new validation case.',
    actions: ['Find one incident that should inform validation.', 'Add a regression case linked to its finding.', 'Sample incident follow-ups and verify that checks were actually exercised.'],
  },
  {
    id: 'cross-discipline', pillar: 2, weight: 2, owner: 'Engineering manager',
    prompt: 'Do Product, Engineering and QE agree on quality expectations while the work can still change?',
    anchors: ['Quality expectations are handed to QE after implementation.', 'Teams discuss expectations early for some work, but responsibility varies.', 'The three disciplines agree on risk and validation ownership before consequential work.', 'Teams inspect where ownership failed and improve how early context is shared.'],
    evidence: 'A story or design review that identifies risk and validation owners.',
    actions: ['Identify who owns the quality decisions for one upcoming change.', 'Try a joint risk and acceptance review before implementation.', 'Compare how often gaps surface before and after implementation; refine the handoff.'],
  },
  {
    id: 'reuse-context', pillar: 2, weight: 1, owner: 'QE enablement lead',
    prompt: 'Can the next person reuse the team’s validation examples without asking their author?',
    anchors: ['Examples live in personal notes or chat.', 'Some examples are shared but are hard to find or stale.', 'Teams use a shared location with clear owners and enough context to reuse examples.', 'Teams actively retire stale examples and verify that reusable ones still work.'],
    evidence: 'A shared example showing its intent, owner and last verification.',
    actions: ['Choose one useful example currently available only by asking someone.', 'Publish it with context, expected behavior, and an owner.', 'Ask another team to reuse it and fix what prevented adoption.'],
  },
  {
    id: 'explicit-risk', pillar: 3, weight: 2, owner: 'Release decision owner',
    prompt: 'Do release decisions show what was checked, what is unknown and who accepts the remaining risk?',
    anchors: ['A green build or verbal approval is the only record.', 'Some releases list risks, but missing evidence or ownership can be unclear.', 'Consequential releases record evidence, uncertainty and the decision owner.', 'Teams compare recorded assumptions with post-release outcomes and improve the decision process.'],
    evidence: 'A release decision showing at least one known uncertainty and its owner.',
    actions: ['Separate checked behavior from unknowns in one release brief.', 'Add a named risk owner and explicit hold criteria to the release record.', 'Review whether accepted risks materialized and adjust the criteria.'],
  },
  {
    id: 'recovery', pillar: 3, weight: 1, owner: 'On-call lead',
    prompt: 'Do consequential releases have a usable plan for when the evidence changes?',
    anchors: ['There is no documented signal or action for a bad rollout.', 'A rollback procedure exists, but the team has not agreed when to use it.', 'The release documents rollback signals, actions and owners.', 'The team rehearses recovery and checks whether the signals arrive in time.'],
    evidence: 'A known rollback trigger and the person responsible for acting.',
    actions: ['Name a measurable rollback trigger and a decision owner.', 'Rehearse recovery in an isolated environment.', 'Refine the trigger and rehearse again using what the team learned.'],
  },
];

export function readAssessment(raw) {
  if (!raw || raw.length > 12_000) return {};
  try {
    const data = JSON.parse(raw);
    if (data?.version !== rubricVersion || !data.answers || typeof data.answers !== 'object' || Array.isArray(data.answers)) return {};
    return Object.fromEntries(questions.flatMap(q => {
      if (!Object.hasOwn(data.answers, q.id)) return [];
      const answer = data.answers[q.id];
      return answer && typeof answer === 'object'
        ? [[q.id, {level: q.anchors[answer.level] && Number.isInteger(answer.level) ? answer.level : null,
            evidence: typeof answer.evidence === 'string' ? answer.evidence.slice(0, evidenceLimit) : ''}]]
        : [];
    }));
  } catch {
    return {};
  }
}

export function assess(answers = {}) {
  const rows = questions.map(q => {
    const a = answers[q.id];
    const level = Number.isInteger(a?.level) && a.level >= 0 && a.level < q.anchors.length ? a.level : null;
    return {...q, level, note: typeof a?.evidence === 'string' ? a.evidence.slice(0, evidenceLimit).trim() : ''};
  });
  const pillars = pillarNames.map((name, index) => {
    const group = rows.filter(q => q.pillar === index);
    const known = group.filter(q => q.level !== null);
    const available = known.reduce((sum, q) => sum + q.weight * 3, 0);
    const points = known.reduce((sum, q) => sum + q.weight * q.level, 0);
    return {name, score: available ? Math.round(points / available * 100) : null, known: known.length,
      total: group.length, points, available, notes: known.filter(q => q.note).length};
  });
  const unknowns = rows.filter(q => q.level === null).sort((a, b) => b.weight - a.weight);
  const gaps = rows.filter(q => q.level !== null && q.level < 3)
    .map(q => ({...q, priority: q.weight * (3 - q.level)}))
    .sort((a, b) => b.priority - a.priority);
  return {pillars, unknowns, gaps, known: rows.length - unknowns.length, total: rows.length, rows};
}
