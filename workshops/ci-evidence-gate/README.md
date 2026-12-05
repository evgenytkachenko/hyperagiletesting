# CI Evidence Gate

A dependency-free Node 20+ example for reviewing pickup-v17 before a canary. It answers one question: **Do the required checks have passing evidence for this exact candidate and execution context?** It does not deploy anything or prove the program under test is correct.

```sh
node --test gate.test.mjs
node run.mjs --demo wrong-build
node run.mjs --demo complete
```

A JSON receipt appears on standard output. Exit **0** = PASS, **2** = HOLD (insufficient evidence), **3** = FAIL (matched negative result), **4** = invalid inputs. HOLD and FAIL should both block an automated progression, but prompt different follow-up. A current failure takes priority when another required check is missing. Extra checks cannot replace required ones.

## Adapt to CI

`node run.mjs POLICY.json EVIDENCE.json REVISION RUN ENVIRONMENT UTC_TIME`

To run the included JSON files through that path (returns HOLD):

```sh
node run.mjs example-policy.json example-evidence.json 0123456789abcdef0123456789abcdef01234567 184-1 staging 2026-12-05T18:00:00Z
```

Use trusted workflow context for the expected revision, run and attempt, environment, and evaluation time. Use the same revision scheme in producers (for example, consistently use the tested merge commit, not the PR head). `UTC_TIME` must be seconds-precision UTC, e.g. `2026-12-05T18:00:00Z`. Normalize results from the expected jobs into the shape shown in `demo.mjs`; do not infer pass from an absent or skipped job. Bind RUN to both the run ID and attempt. One record per required ID avoids silently preferring one of two conflicting reports.

Protect policy and workload identity in the consuming pipeline. The gate compares metadata; a producer string or SHA in a JSON file is **not** proof of origin. Verify artifact identity and integrity independently and only use results from authorized producers. Do not run unreviewed repository code in a privileged release job. Keep this separate from deployment credentials. Before enforcing it, test how time limits and retry semantics fit your actual workflow.

`workflow-example.yml` exercises all four synthetic cases and stores their receipts. It is a non-deploying example, not a preconfigured integration with your test runner. The [browser version](https://hyperagiletesting.com/companion/ci-evidence-gate) uses the same gate implementation.
