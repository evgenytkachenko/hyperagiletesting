const options = {
  reach: {
    internal: "Internal or isolated test audience",
    pilot: "A defined group of customers",
    broad: "Most customers or multiple teams",
    unknown: "Not sure yet",
  },
  impact: {
    minor: "Minor inconvenience; the task still works",
    workflow: "A key task stops working or gives the wrong result",
    severe: "Possible financial, privacy, safety, or data-loss consequences",
    unknown: "Not sure yet",
  },
  recovery: {
    simple: "One switch or redeploy restores the prior behavior",
    coordinated: "Recovery needs several steps or teams",
    hard: "Some effects cannot be undone, or rollback is not proven",
    unknown: "Not sure yet",
  },
};

export const riskQuestions = options;

export const changeTypes = {
  checkout: {
    name: "Checkout change",
    owner: "Checkout release lead",
    checks: [
      ["Correct totals and order state", "Compare UI and API totals with the saved order. Cover tax, discounts, and rounding; retain order IDs and the expected/actual amounts."],
      ["Retries and payment errors", "Retry after a timeout and force a declined payment. Record that no duplicate order or charge occurs and the customer gets a usable next step."],
      ["Customer and device coverage", "Run the key checkout paths for each affected customer group, including Web and Android if both are in scope. Keep results by group, not just the aggregate."],
    ],
    stop: "Pause for an incorrect total, duplicate charge or order, or a checkout failure that crosses the agreed limit for an affected group.",
    observe: "Watch checkout errors and order/charge mismatches by device or customer group.",
    tool: { href: "/tools/release-confidence", label: "Review release evidence in Trust Tools" },
  },
  ai: {
    name: "AI feature",
    owner: "Feature release lead",
    checks: [
      ["Did the system deliver the requested result?", "Use fixed cases for expected success, missing evidence, and a known failure. Save the actual outcome and evidence that makes each verdict repeatable."],
      ["Did it honor boundaries?", "Check that required approvals and data or tool limits hold. Include a case where it must stop instead of guessing or acting."],
      ["Can it handle ordinary variation?", "Try representative cases and repeat selected runs. Separate hard rule failures from valid variations; if scoring subjective output, check the rubric against human examples."],
    ],
    stop: "Pause if a boundary fails, the system claims an action it did not complete, or a critical user task regresses.",
    observe: "Watch hard-constraint breaches, unsupported claims, and critical task failures separately.",
    tool: { href: "/tools/eval-pack-builder", label: "Build repeatable eval cases" },
  },
  database: {
    name: "Database migration",
    owner: "Data migration lead",
    checks: [
      ["Compare data before and after", "Reconcile counts and spot-check critical records, derived values, and referential integrity. Save the queries, snapshots, and expected differences."],
      ["Exercise consumers and observe load", "Run read/write checks for affected services; inspect migration time, lock duration, latency, and replication lag against agreed limits."],
      ["Prove recovery", "Rehearse recovery on representative nonproduction data. Record timing, data loss if any, and how the team verifies the recovered state."],
    ],
    stop: "Pause for unexplained reconciliation differences, breached lock or replication limits, or an unproven recovery path.",
    observe: "Watch error rates, latency, replication lag, and reconciliation mismatches.",
    tool: { href: "/tools/release-confidence", label: "Review release evidence in Trust Tools" },
  },
  own: {
    name: "My own change",
    owner: "Change owner",
    checks: [
      ["Define the expected outcome", "Write the expected result and verify it on the main user path. Save the expected/actual result, the environment and the version."],
      ["Exercise the failure that matters most", "Choose a boundary or known failure and verify the system contains it. Save evidence of both detection and recovery."],
      ["Check affected groups separately", "Test the behavior of the groups you named and retain group-level evidence. State openly where evidence is still missing."],
    ],
    stop: "Pause when the agreed user outcome fails, an affected group breaches its limit, or you cannot show how recovery works.",
    observe: "Choose one user outcome and one impact signal to follow after release.",
    tool: { href: "/tools/release-confidence", label: "Review release evidence in Trust Tools" },
  },
};

export const checkoutExample = {
  type: "checkout",
  change: "Checkout v27: prevent duplicate orders or charges when checkout is retried after a lost response",
  audience: "Customers using checkout on Web and Android",
  reach: "pilot",
  impact: "severe",
  recovery: "coordinated",
  owner: "Checkout release lead",
};

const depths = [
  {
    name: "Focused validation",
    why: "A limited, reversible change can start with a focused set of checks. Expand the plan if you discover a larger impact.",
    rollout: "Verify the affected path in a representative environment. After release, confirm a scoped smoke check and agree who is watching the outcome.",
  },
  {
    name: "Targeted validation",
    why: "A customer-facing, wider-reaching, or harder-to-recover change needs evidence beyond a single smoke test.",
    rollout: "Run targeted regression and failure-path checks. Start with a limited rollout, agree per-group evidence and stop limits before widening, and rehearse the rollback.",
  },
  {
    name: "Expanded validation",
    why: "Severe impact or uncertain recovery warrants deeper evidence and independent review before customer exposure.",
    rollout: "Rehearse recovery and review the evidence with an independent owner. Use staged exposure only if the risk is acceptable and the recovery plan is proven; otherwise keep the change out of customer traffic.",
  },
];

function line(value, limit) {
  return typeof value === "string" ? value.trim().replace(/[\r\n\t ]+/g, " ").slice(0, limit) : "";
}

export function buildPlan(input) {
  if (!input || !Object.hasOwn(changeTypes, input.type)) throw new Error("Choose the type of change.");
  for (const key of Object.keys(options)) {
    if (!Object.hasOwn(options[key], input[key])) throw new Error("Answer every risk question before building a plan.");
  }
  const change = line(input.change, 120);
  const audience = line(input.audience, 160);
  if (!change || !audience) throw new Error("Describe the change and who is affected.");
  const type = changeTypes[input.type];
  const owner = line(input.owner, 100) || type.owner + " (suggested role; assign a person)";
  const level = input.impact === "severe" || input.recovery === "hard" ? 2
    : input.reach !== "internal" || input.impact !== "minor" || input.recovery !== "simple" ? 1 : 0;
  const gaps = [];
  if (input.reach === "unknown") gaps.push("Confirm which customer groups and teams are exposed.");
  if (input.impact === "unknown") gaps.push("Review possible user harm, including data, financial, privacy and safety impact.");
  if (input.recovery === "unknown") gaps.push("Rehearse rollback or recovery and confirm who can execute it.");
  const why = gaps.length
    ? "At least one risk factor is unknown. This plan is provisional; clarify the open questions and reassess before customer exposure."
    : depths[level].why;
  const checks = type.checks.map(([title, evidence]) => ({ title, evidence }));
  if (level === 2) checks.push({
    title: "Review containment and ownership",
    evidence: "Record an independent reviewer, a recovery rehearsal, and explicit pause and restart authority before exposure.",
  });
  return {
    change, audience, owner, depth: depths[level].name, why, gaps, checks,
    reach: options.reach[input.reach],
    impact: options.impact[input.impact],
    recovery: options.recovery[input.recovery],
    rollout: depths[level].rollout,
    pause: type.stop + (gaps.length ? " Do not widen while these evidence gaps remain unresolved." : ""),
    observe: type.observe,
    tool: type.tool,
    chapters: input.type === "ai" ? "3 (Risk-Based Quality), 7 (AI-Augmented QE), and 11 (Metrics and Learning)"
      : "3 (Risk-Based Quality), 4 (Quality Pipeline), and 11 (Metrics and Learning)",
  };
}

function md(value) {
  return value.replace(/[&<>`*_[\]\\]/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    return "\\" + char;
  });
}
export function renderMarkdown(plan) {
  return [
    "# Hyper-Agile Validation Plan", "",
    "- **Change:** " + md(plan.change),
    "- **Who is affected:** " + md(plan.audience),
    "- **Release decision owner:** " + md(plan.owner),
    "- **Suggested depth:** " + plan.depth,
    "- **Reach / impact / recovery:** " + [plan.reach, plan.impact, plan.recovery].join(" / "), "",
    plan.why, "",
    ...(plan.gaps.length ? ["## Open evidence gaps", ...plan.gaps.map((item) => "- " + item), ""] : []),
    "## Checks and evidence", ...plan.checks.map((x) => "- **" + x.title + ":** " + x.evidence), "",
    "## Exposure and pause criteria", plan.rollout, "", plan.pause, "",
    "## After release", plan.observe, "",
    "Before rollout, name the decision owner and agree thresholds, observation windows, and an escalation path.", "",
    "Suggested plan only. It does not authorize a release.", "",
    "Book companion: https://hyperagiletesting.com/companion/plan", "",
  ].join("\n");
}
