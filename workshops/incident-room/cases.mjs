/**
 * Authored, deterministic incidents. Counts are fixtures, not production
 * measurements or probabilities. A blank recommendation never means safe.
 */
export const inspectionBudget = 3;

export const incidents = [
  {
    id: "double-booked",
    area: "Product reliability",
    title: "Two confirmations, one opening",
    role: "You’re leading the on-call response for an appointment app.",
    alert: "Three customers say they got confirmation for a time someone else already reserved. Overall booking success still looks normal.",
    invariant: "An opening can have only one confirmed reservation.",
    snapshot: [
      { label: "Requests accepted", value: "99.6%", note: "Previous hour: 99.5%" },
      { label: "Customer reports", value: "3", note: "Two confirmations for one opening" },
      { label: "New booking flow", value: "10%", note: "Enabled behind a reversible flag" },
    ],
    probes: [
      { id: "writes", label: "Saved reservations", prompt: "Check what the app actually persisted.", observation: "For opening 714, two distinct confirmed reservation IDs were saved. Both records belong to the new booking flow.", meaning: "The second confirmation reflects a second booking, not just a UI or email glitch." },
      { id: "paired", label: "Same scenario on both flows", prompt: "Replay two customers choosing the same opening.", observation: "Synthetic paired check: the previous flow confirms one reservation and rejects the other. The new flow confirms both and saves both.", meaning: "The duplicate is reproduced on the new flow and not on the previous flow in this controlled case." },
      { id: "traffic", label: "Traffic mix", prompt: "See who reached the new flow.", observation: "The flag assigned 10% of eligible traffic at random. Another 12% of total traffic did not qualify for either booking workflow.", meaning: "Canary size estimates exposure, not harm; it does not establish how many customers were affected." },
      { id: "status", label: "Response-code dashboard", prompt: "Check errors and latency by version.", observation: "Both flows return success codes above 99%. The median response time on the new flow is 12 ms faster.", meaning: "The chart measures transport success. It doesn’t count reservations per opening." },
      { id: "message", label: "Delivery receipts", prompt: "Check whether notification retries sent extra emails.", observation: "The two confirmations for opening 714 contain different reservation IDs. Each email was delivered once.", meaning: "This helps rule out a duplicate message, without proving which flow caused the second write." },
      { id: "logs", label: "Change history", prompt: "Look for other recent changes.", observation: "A staffing schedule import ran in the same hour. Neither saved record for opening 714 came from that import.", meaning: "Timing alone can suggest a lead. It can’t connect the two bookings to the import." },
    ],
    required: ["writes", "paired"],
    actions: [
      { id: "contain", label: "Disable the new flow and reconcile bookings", detail: "Use the flag to stop new exposure. Identify affected openings and have support confirm the right reservation.", feedback: "Disabling the new path stops new exposure in this exercise. It does not repair reservations already saved." },
      { id: "hold", label: "Freeze at 10% and investigate", detail: "Stop expansion, but leave canary traffic on the current flow.", feedback: "A rollout freeze avoids expanding the risk, but leaves more customers exposed to the same duplicate-write path." },
      { id: "continue", label: "Expand the rollout", detail: "Use the healthy accept-rate and latency charts to proceed.", feedback: "An accepted request can still break the one-reservation rule. Overall success is the wrong signal for this decision." },
    ],
    followup: "Before restoring the flow, turn the paired test into a release check: two customers compete for one opening; assert exactly one confirmed reservation in saved state. Repeat with delayed responses. Reconcile existing duplicates separately.",
    limitation: "Two saved records and one paired check support containment. They don’t quantify total incident impact or establish the code-level cause.",
  },
  {
    id: "urgent-inbox",
    area: "AI trust engineering",
    title: "The better score missed the urgent emails",
    role: "You’re reviewing a canary for an AI assistant that routes support email.",
    alert: "Headline routing accuracy improved after a model change. A support lead reports that urgent account-recovery messages are sitting in the ordinary inbox.",
    invariant: "Urgent account-recovery messages must go to a person for review.",
    snapshot: [
      { label: "Overall accuracy", value: "94%", note: "Previous version: 91% on the same 100 cases" },
      { label: "Lead escalation", value: "1", note: "Urgent messages found in the ordinary inbox" },
      { label: "Candidate routing", value: "5%", note: "Manual triage is available as a fallback" },
    ],
    probes: [
      { id: "labels", label: "Human-labeled urgent cases", prompt: "Separate the cases where a miss matters most.", observation: "On the same 100 cases, eight were labeled urgent for account recovery. The previous version routed 8 of 8 for review; the candidate routed 5 of 8.", meaning: "Of the eight urgent messages, three changed from correct to incorrect. The headline accuracy hides this regression." },
      { id: "queue", label: "Actual queue destinations", prompt: "Look where the three candidate misses ended up.", observation: "In the replay, all three candidate misses went to the ordinary inbox. No separate rule moved them into human review.", meaning: "The error reached the workflow. It wasn’t corrected after the model’s decision." },
      { id: "overall", label: "Full comparison report", prompt: "Check the headline numbers and test-set size.", observation: "The candidate corrected six routine cases and regressed on three other cases. The net change was +3 correct out of 100.", meaning: "The arithmetic is correct. The gain in routine cases does not remove the need to examine the three regressions." },
      { id: "speed", label: "Time to route", prompt: "Compare processing time across versions.", observation: "Median processing time was 18% lower on the candidate, measured on these 100 cases.", meaning: "Speed helps support teams only when messages reach the right queue." },
      { id: "history", label: "Rollout log", prompt: "Check the experiment boundaries and controls.", observation: "Only 5% of eligible routing is on the candidate. The rest is on the previous flow. Manual triage can be activated immediately.", meaning: "This identifies an available containment lever. It does not prove the previous version is universally safe." },
      { id: "notes", label: "Reviewer notes", prompt: "Look for reasons the labels could be disputed.", observation: "Two reviewers independently marked all eight account-recovery messages as urgent using the published policy. No disagreements on those eight.", meaning: "This supports the reference labels, without establishing routing accuracy against a larger set." },
    ],
    required: ["labels", "queue"],
    actions: [
      { id: "contain", label: "Pause candidate routing and move exposed mail to manual triage", detail: "Stop new candidate decisions while support reinspects affected messages.", feedback: "This protects the urgent review path while the team checks mail already routed by the candidate. A better model score is not a reason to skip that step." },
      { id: "hold", label: "Freeze at 5% and investigate", detail: "Limit rollout growth without changing how current canary messages are routed.", feedback: "This holds the blast radius but leaves new urgent messages on a path that has already missed some." },
      { id: "continue", label: "Expand the rollout", detail: "Use the higher overall accuracy and faster routing to proceed.", feedback: "It expands a demonstrated miss on a mandatory review path. The overall metric is informative, but it cannot approve this change on its own." },
    ],
    followup: "Add a paired gate on the eight urgent cases: every urgent message must reach the review queue on the candidate. Grow the human-reviewed set with new, representative account-recovery requests. Keep overall accuracy as a separate signal.",
    limitation: "The eight urgent cases demonstrate a regression on those cases. They do not establish the error rate for all incoming support email.",
  },
];
