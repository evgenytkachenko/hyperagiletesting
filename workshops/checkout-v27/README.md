# Checkout v27: same numbers, different decision

A 10-minute Hyper-Agile Testing workshop. All payments, reports and counters here are fictional. The Playwright and k6 files are authored examples of output, not test executions. No account, production access, model, credentials or dependencies are required.

## Run it

Extract the ZIP, open a terminal in the extracted `checkout-v27-workshop` directory, and run on Node.js 20 or newer:

```sh
node workshops/checkout-v27/replay.mjs
node workshops/checkout-v27/replay.mjs --json
node --test workshops/checkout-v27/case.test.mjs
```

The tool prints recommendations for fictional checkpoints. It never deploys, rolls back, or contacts a service. In production, establish the trustworthiness of the evidence at collection time; a revision label alone does not authenticate it.

## Facilitate the exercise

1. **Start at the requirement.** If an order was committed but its response was lost, retrying the same checkout must return the original order without a second charge. Ask which check would make that observable.
2. **Review CI.** Open the two JSON reports in `evidence/` (or import them into the [Release Confidence Brief](https://hyperagiletesting.com/tools/release-confidence)). Find the skipped Android resume case. Passing performance thresholds are not evidence that the skipped behavior worked, and no previous k6 run is supplied.
3. **Decide before you run.** At 25% exposure, candidate errors pooled across Web and Android are 24/4,400 (0.55%). Android alone is 12/400 (3.00%), compared with 1/400 (0.25%) in Android control. The policy checks each required group: at least 200 requests per side; no more than 1% errors and no more than a 0.5 percentage point increase over control. What would you recommend for the release?
4. **Change only the revision label.** If the Android reading belongs to a previous candidate, do the same 12/400 errors justify the same action? Run the replay. It shows ROLLBACK for evidence bound to this candidate and HOLD for the previous revision. In the latter case, stop widening, escalate the data gap, and obtain Android evidence for the correct candidate. In neither case does this exercise establish the root cause.
5. **Close the loop.** Fill in the three Markdown templates. Link the retry requirement (R-01), check plan (V-01), CI/rollout evidence (E-01), decision (D-01) and follow-up (L-01). Preserve the missing Android case; don’t quietly turn it green. Set a named owner and a next review time.

## Present it in an interview

Show the 25% reading, ask for a decision, then switch only the revision. Explain why the same measurements now support a different recommendation. Finish by opening the skipped Android test and naming the regression check you would add. The [full checkout walkthrough](https://hyperagiletesting.com/companion/checkout) provides context. The [live showcase](https://hyperagiletesting.com/companion/showcase) runs the same comparison in the browser.
