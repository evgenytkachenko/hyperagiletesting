// Shared by the published interactive exercise and the offline workshop.
export const previousCommit = "fedcba9876543210fedcba9876543210fedcba98";

export function compareEvidence(recording, replay) {
  const alternate = structuredClone(recording);
  const android = alternate.checkpoints[1].signals.find(signal => signal.segment === "android");
  android.commit = previousCommit;
  const inspect = pack => {
    const {reports} = replay(pack, {through: 2});
    return reports.map(({id, exposure, decision, findings}) => ({id, exposure, decision, findings}));
  };
  return { bound: inspect(recording), previous: inspect(alternate) };
}

export function exerciseData(recording, replay) {
  const checkpoint = recording.checkpoints[1];
  const android = checkpoint.signals.find(signal => signal.segment === "android");
  const groupTotals = checkpoint.signals.reduce((sum, {candidate}) => ({
    errors: sum.errors + candidate.errors, requests: sum.requests + candidate.requests,
  }), {errors: 0, requests: 0});
  return {
    release: recording.release, checkpoint: checkpoint.exposure,
    policy: recording.policy.lanes[recording.release.risk],
    groupTotals, android, previousCommit, decisions: compareEvidence(recording, replay),
  };
}
