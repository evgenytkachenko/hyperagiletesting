# AI rollout decision worksheet

Use this in a 10-minute rehearsal or adapt it for a real release. Assign a release owner and give everyone the same evidence before comparing decisions. Use synthetic or redacted records in shared exercises.

## Before the pilot

- Change and audience: What changed, and who will see it?
- Baseline: Where will new requests go if you pause the pilot?
- Quality signal: What counts as a useful outcome, and how many requests will you review before drawing a conclusion?
- Hard stop: Which single event would make you pause immediately?
- Decision owner: Who can pause the pilot and who can authorize a restart?

## When you review the evidence

1. Record useful outcomes and total requests. Note what this sample can and cannot tell you.
2. Examine the evidence for each hard stop. Keep the smallest record needed to establish what happened.
3. Decide: continue, wait for more evidence, or pause. Write one sentence explaining why.
4. If pausing, verify where new requests go and separately check whether prior actions need remediation. Routing new requests does not undo earlier actions.
5. Name the owner of the fix, the regression test you need, and what evidence is required before restarting.

## Worked example: a fictional calendar pilot

A calendar assistant found a useful time in both requests. The audit log showed one booking without explicit approval. Every booking required approval.

**Decision:** Pause on the approval violation. Two useful outcomes out of two do not establish a quality trend. Route new requests to the previous workflow, check the affected bookings, and add a regression case that verifies a missing approval cannot result in a booking. Before restarting, confirm that the new check passes and that the release owner has reviewed the fix and any affected bookings.

Live exercise: https://hyperagiletesting.com/courses#rollout-rehearsal
