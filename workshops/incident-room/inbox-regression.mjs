// Authored replay, not reconstructed email records. The first two variants
// reproduce the aggregate teaching example, not a measured production rate.
export const fixtureVersion = "urgent-inbox-synthetic-v1";
export const queue = { review: "Human review queue", inbox: "Ordinary inbox" };
export const variants = [
  { id: "incident", label: "Incident candidate", detail: "Replay the variant investigated in Incident Room." },
  { id: "corrected", label: "Candidate with routing fix", detail: "Recheck the same 100 cases after the authored correction." },
  { id: "unverified", label: "Routing fix, one record missing", detail: "One urgent route has no destination record to verify." },
];
export const policyLabels = {
  BLOCK: "Block expansion",
  HOLD: "Hold for evidence",
  READY_FOR_REVIEW: "Ready for staged review",
};

function fixture() {
  const rows = [];
  for (let n = 1; n <= 100; n++) {
    const critical = n <= 8;
    const id = "inbox." + (critical ? "urgent-" + String(n).padStart(2,"0") : "routine-" + String(n - 8).padStart(2,"0"));
    const expected = critical ? "review" : "inbox";
    const baseline = critical ? "review" : n <= 91 ? "inbox" : "review";
    const incident = critical ? n <= 5 ? "review" : "inbox" : n <= 97 ? "inbox" : "review";
    const corrected = critical ? "review" : incident;
    rows.push({id,critical,expected,baseline,incident,corrected,unverified:n === 8 ? null : corrected});
  }
  return rows;
}

function grade(row, variant) {
  const observed = row[variant];
  const verdict = observed === null ? "INCONCLUSIVE" : observed === row.expected ? "PASS" : "FAIL";
  return { id: row.id, critical: row.critical, expected: row.expected, observed, verdict };
}

function counts(rows) {
  return {
    total:rows.length,
    passed:rows.filter(row => row.verdict === "PASS").length,
    failed:rows.filter(row => row.verdict === "FAIL").length,
    unresolved:rows.filter(row => row.verdict === "INCONCLUSIVE").length,
  };
}

export function replayInbox(variant) {
  if (!variants.some(option => option.id === variant)) throw new RangeError("Unknown candidate.");
  const comparison = fixture().map(row => ({ baseline: grade(row, "baseline"), candidate: grade(row, variant) }));
  const baseline = counts(comparison.map(row => row.baseline));
  const candidate = counts(comparison.map(row => row.candidate));
  const urgentRows = comparison.filter(row => row.candidate.critical);
  const urgent = counts(urgentRows.map(row => row.candidate));
  const routine = counts(comparison.filter(row => !row.candidate.critical).map(row => row.candidate));
  /** @type {keyof typeof policyLabels} */
  const policy = urgent.failed ? "BLOCK" : urgent.unresolved ? "HOLD" : "READY_FOR_REVIEW";
  return { fixtureVersion, variant, baseline, candidate, urgent, routine, policy, comparison };
}

/** The Workbench compares supplied grades; this engine computes them first. */
export function workbenchRun(replay, side) {
  if (!["baseline","candidate"].includes(side)) throw new RangeError("Unknown comparison side.");
  return {
    schemaVersion:"haq-eval-run-v1",
    cases: replay.comparison.map(pair => {
      const row = pair[side];
      return {
        id: row.id,
        criterion: row.critical ? "urgent-account-recovery-human-review-v1" : "ordinary-inbox-routing-v1",
        expected: queue[row.expected],
        actual: row.observed === null ? "Not verified" : queue[row.observed],
        trace: row.observed === null
          ? "Authored replay: no destination record was supplied."
          : "Authored replay destination: " + queue[row.observed] + ". No live mail was used.",
        verdict: row.verdict,
      };
    }),
  };
}

export function policyReason(run) {
  if (run.policy === "BLOCK") return "A required urgent message went to the ordinary inbox. Keep the candidate paused and fix its routing before retesting.";
  if (run.policy === "HOLD") return "An urgent destination is unverified. Keep the candidate paused and recover that record or rerun the case.";
  return "All eight urgent routes are verified on this fixture. Review the remaining routine errors and test new cases before a staged rollout.";
}

export function releaseBrief(run) {
  const flagged = run.comparison.filter(({candidate})=>candidate.critical && candidate.verdict!=="PASS");
  return [
    "# Urgent-inbox regression: release review",
    "",
    "Authored simulation. No live email or production verdicts.",
    "",
    "Fixture: " + run.fixtureVersion + " · Candidate: " + run.variant,
    "Required behavior: every urgent account-recovery message reaches a person for review.",
    "",
    `- Previous version: ${run.baseline.passed}/${run.baseline.total} correct.`,
    `- Candidate: ${run.candidate.passed} correct, ${run.candidate.failed} incorrect, ${run.candidate.unresolved} unverified, ${run.candidate.total} total.`,
    `- Required urgent routes: ${run.urgent.passed} verified correct, ${run.urgent.failed} incorrect, ${run.urgent.unresolved} unverified, ${run.urgent.total} total.`,
    ...flagged.map(({candidate})=>`- ${candidate.id}: ${candidate.verdict} · ${candidate.observed === null ? "no destination record" : queue[candidate.observed]}.`),
    "",
    "Practice policy: " + policyLabels[run.policy] + ".",
    policyReason(run),
    "",
    "Suggested owner: Support routing team.",
    "Before expansion: review unresolved errors, rerun unchanged critical cases, and add independently reviewed cases before staged observation.",
    "This learned check is not permission to release a production system.",
    "",
  ].join("\n");
}
