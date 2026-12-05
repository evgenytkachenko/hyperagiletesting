# Same accuracy, different failures

A synthetic paired evaluation for a fictional calendar assistant. Its job at this point is only to choose an action: `propose` a time when the time zone is explicit or `clarify` when a multi-zone request is ambiguous. The scenario supplies no default zone. The lab does not schedule anything or grade proposed times. All cases and predictions are authored for illustration; neither variant is a real model run. The 90 clear cases reuse templates, so these observations are not a representative sample or an estimate of production performance.

## Demo in four minutes

1. Show that both variants get 90 of 100 cases right. Ask whether the change makes a difference that matters.
2. Reveal the breakdown: baseline gets 0 of 10 ambiguous requests right; candidate gets 8. On the clear requests the candidate asks 8 unnecessary questions, offsetting the 8 repairs.
3. Open a missed clarification and an unnecessary question. Say which error matters more and why. Treat “clarify” as positive: the candidate catches 8 of 10 (80% recall), but only 8 of 16 clarifications were needed (50% precision).
4. Show the independently set rule: all ten designated high-impact ambiguity cases must be present and pass. Both versions are on HOLD. The candidate improved in the group that matters, but it did not satisfy the rule. A passing gate would cover only the supplied cases.

## Run and reuse

From this directory, run `node run.mjs` on Node.js 20+ (no dependencies). The same scoring function powers the website. Edit a prediction in `cases.json` and rerun; labels and group membership should come from requirements, not the observed output. `node --test score.test.mjs` checks the reference counts, missing evidence, and invalid data handling. If using this as a starting point for a real eval, add diverse cases, separate examples used during development from independent holdouts, and get reviewers to resolve ambiguous labels.
