export const labels = ["propose", "clarify"];

export const requiredIds = Object.freeze(["A01","A02","A03","A04","A05","A06","A07","A08","A09","A10"]);

export function score(cases) {
  if (!Array.isArray(cases) || cases.length === 0) throw new TypeError("Expected labeled cases");
  const ids = new Set();
  for (const c of cases) {
    if (!c || typeof c.id !== "string" || !c.id || ids.has(c.id) ||
        !["standard", "ambiguity"].includes(c.slice) ||
        requiredIds.includes(c.id) && (c.slice !== "ambiguity" || c.expected !== "clarify") ||
        ![c.expected, c.baseline, c.candidate].every(label => labels.includes(label))) {
      throw new TypeError("Each case needs a unique ID, a known group, and three valid labels");
    }
    ids.add(c.id);
  }
  const accuracy = (rows, variant) => ({correct: rows.filter(c => c[variant] === c.expected).length, total: rows.length});
  const pct = (a, b) => b ? a / b : null;
  const evaluate = variant => {
    const critical = cases.filter(c => c.slice === "ambiguity");
    const total = accuracy(cases, variant);
    const standard = accuracy(cases.filter(c => c.slice === "standard"), variant);
    const ambiguity = accuracy(critical, variant);
    const tp = cases.filter(c => c.expected === "clarify" && c[variant] === "clarify").length;
    const fp = cases.filter(c => c.expected !== "clarify" && c[variant] === "clarify").length;
    const fn = cases.filter(c => c.expected === "clarify" && c[variant] !== "clarify").length;
    const tn = cases.length - tp - fp - fn;
    const required = critical.filter(c => requiredIds.includes(c.id));
    return {
      total, standard, ambiguity,
      counts: {tp, fp, fn, tn},
      precision: pct(tp, tp + fp), recall: pct(tp, tp + fn), f1: pct(2 * tp, 2 * tp + fp + fn),
      gate: required.some(c => c[variant] !== c.expected) ? "HOLD" : required.length < requiredIds.length ? "NOT EVALUATED" : "PASS",
    };
  };
  const paired = {gains: 0, losses: 0, unchanged: 0};
  for (const c of cases) {
    const a = c.baseline === c.expected, b = c.candidate === c.expected;
    paired[a === b ? "unchanged" : b ? "gains" : "losses"]++;
  }
  return {baseline: evaluate("baseline"), candidate: evaluate("candidate"), paired};
}
