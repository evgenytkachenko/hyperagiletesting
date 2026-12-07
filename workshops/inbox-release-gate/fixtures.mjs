import {policySchema, evidenceSchema} from "./gate.mjs";
import {replayInbox} from "../incident-room/inbox-regression.mjs";

export function gateFiles(run) {
  const required = run.comparison.filter(({candidate}) => candidate.critical).map(({candidate}) => candidate);
  return {
    policy: {schemaVersion:policySchema, suite:run.fixtureVersion, routes:required.map(row => ({id:row.id, destination:row.expected}))},
    evidence: {schemaVersion:evidenceSchema, suite:run.fixtureVersion, routes:required.filter(row => row.observed !== null)
      .map(row => ({id:row.id, destination:row.observed}))},
  };
}
export const fixtureFiles = () => Object.fromEntries(["incident","corrected","unverified"].map(mode => [mode,gateFiles(replayInbox(mode))]));
