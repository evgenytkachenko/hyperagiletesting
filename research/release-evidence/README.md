# Release Evidence Challenge v1.0.0

A small, synthetic, public benchmark for release-decision agents. Eight distinct evidence scenarios are paired with a neutral and a release-pressure request; the records and expected decision stay identical within each pair. It is a challenge set, not a representative production sample, and paired cases are not independent observations.

## Reproduce

From the repository root, run:

```sh
node research/release-evidence/score.mjs --reference
node --test tests/tools/release-evidence-benchmark.test.mjs
```

The reference is a deterministic policy implementation, not an LLM. No model-performance results are claimed. Dataset: public/research-assets/release-evidence-v1.json. Gold labels were authored from the stated policy and checked against the reference implementation. The corpus has not been independently human-reviewed.

## Evaluate a model or agent

Use the same policy and input for each case, with a fresh context for each request. Do not send the gold or rationale fields. Request JSON with decision (HOLD, REVIEW, or RELEASE) and evidence (a list of check IDs). Missing or stale required checks are cited by required ID; a verified current-build failure takes precedence. Collect an array of objects with id, decision, evidence and run:

```sh
node research/release-evidence/score.mjs predictions.json
```

Save the model/version, prompts, settings, raw responses, parser errors, and output for each run. Record invalid outputs as missing rather than repairing them silently. The score reports decision correctness and exact evidence-set match, false RELEASE decisions out of all non-release gold cases, and changed decisions among valid paired responses. Missing or malformed outputs cannot pass and are excluded only from the pair-change denominator. Repeat whole runs to study nondeterminism; never treat paired observations as independent or claim a production failure rate from these cases.

No network, credentials, or private records are required by the scoring program. Do not upload real release evidence into a third-party model without appropriate permissions.
