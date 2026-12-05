import { replay } from "../../../../tools-src/rollout/engine.mjs";

export const choices = [
  { code: "ADVANCE", label: "Widen" },
  { code: "HOLD", label: "Hold at 5%" },
  { code: "ROLLBACK", label: "Recommend rollback" },
];

/** Three counterfactuals of the same recorded first checkpoint, not consecutive rollout events. */
export function buildRounds(recording) {
  const descriptions = [
    "A quiet first window",
    "Every observed Android request fails",
    "The independent checkout check fails",
  ];
  return descriptions.map((title, index) => {
    const pack = structuredClone(recording);
    const checkpoint = pack.checkpoints[0];
    const android = checkpoint.signals.find((signal) => signal.segment === "android");
    const web = checkpoint.signals.find((signal) => signal.segment === "web");
    const contract = checkpoint.checks.find((check) => check.id === "checkout-contract");
    if (!android || !web || !contract) throw new Error("Quiet canary fixture is missing required evidence");
    if (index > 0) android.candidate.errors = android.candidate.requests;
    if (index > 1) contract.status = "fail";
    const { reports: [report] } = replay(pack, { through: 1 });
    return {
      title,
      exposure: checkpoint.exposure,
      androidErrors: android.candidate.errors,
      androidRequests: android.candidate.requests,
      controlErrors: android.control.errors,
      controlRequests: android.control.requests,
      webErrors: web.candidate.errors,
      webRequests: web.candidate.requests,
      webControlErrors: web.control.errors,
      webControlRequests: web.control.requests,
      contractPasses: contract.status === "pass",
      minimum: pack.policy.lanes[pack.release.risk].minCandidate,
      verdict: report.decision,
      findingCodes: report.findings.map((finding) => finding.code),
    };
  });
}
