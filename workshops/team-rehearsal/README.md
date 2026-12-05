# Team release rehearsal: The last item on the shelf

Fictional workshop. It never touches a live inventory system. Run the [browser exercise](https://hyperagiletesting.com/companion/rehearsal) or facilitate with this packet. Suggested time: 15 minutes. Use three roles: Product names user impact, Engineering interprets evidence, Release owns the decision. A single participant can play all three.

## Purpose

A change to the pickup flow promises that a customer doesn't lose or duplicate their reservation when retrying after a network interruption. Two customers also cannot both reserve the final unit. See whether the team can ask for the right evidence without demanding every possible test, and whether it can agree on an owner and next action.

## Four timed rounds

1. **Design (4 minutes).** You can fit two checks into this review. Choose from `packet.checks` in `scenario.mjs`. Ask participants to say what could go wrong even if both chosen tests were green. The final-unit race and retry-after-commit cases directly test the change; latency and smoke results don't.
2. **Assess CI (3 minutes).** Read `packet.ci`. Introduce the skipped missing-acknowledgment case. A skipped case isn't a passing check or proof of a product defect. Ask for the smallest run that resolves the gap and who would own it. For the next beat, assume the fault injector is repaired and the targeted CI check passes.
3. **Decide (5 minutes).** In `packet.variants`, pick one 5% checkpoint. Give participants the numbers and policy before revealing a decision. A confirmed duplicate in fresh evidence recommends rollback, even on a small sample. Wrong-build, stale or insufficient evidence cannot justify widening. Valid evidence with no observed duplicates and enough comparisons permits only the next approved stage. Ask who acts, what they'd observe next, and who they inform.
4. **Close the loop (3 minutes).** Capture the action and owner. For late data, test that stale evidence cannot widen a rollout and alert when the feed stalls. For confirmed duplicates, add a mobile-shaped case with a lost response and delayed sync, but do not claim it is the root cause until investigated. For the clean case, preserve the invariant for the next dial. Compare the team recommendation with policy; don't erase disagreements.

## Reuse

Run `node --test scenario.test.mjs` from this directory with Node 20+. To adapt, change the scenario, checks, seeded evidence and policy expectations together. Set the rules with your team before observing results, distinguish direct checks from proxy metrics, and do not treat this sample policy as production-ready or as a statistically calibrated traffic guarantee. The additional blank decision template works without the code.
