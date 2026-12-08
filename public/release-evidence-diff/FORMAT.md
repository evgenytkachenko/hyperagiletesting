# Release Evidence Diff: input packet

Use one JSON file (maximum 256 KiB) with schema `haq-release-evidence-v1`.
It contains a checklist you define independently of the reports, plus two tagged runs:

```json
{
  "schema": "haq-release-evidence-v1",
  "required": [{"id":"checkout.serial-retry","target":"http-loopback"}],
  "baseline": {
    "revision": "commit-a",
    "checks": [{"id":"checkout.serial-retry","revision":"commit-a","target":"http-loopback","status":"passed"}]
  },
  "candidate": {
    "revision": "commit-b",
    "checks": [{"id":"checkout.serial-retry","revision":"commit-b","target":"http-loopback","status":"skipped"}]
  }
}
```

- Use distinct immutable baseline and candidate revision IDs (for example, full commit hashes).
- List 1–100 required IDs and up to 100 checks per report. An ID must be unique within each list. Encode different required environments as different check IDs when checking the same behavior on multiple targets.
- IDs, revisions, and targets use 1–128 ASCII letters/digits or `._:/@-`, beginning with a letter or digit. They are case-sensitive.
- Evidence records need their own revision and target. The status must be exactly `passed`, `failed`, or `skipped`.
- Missing records stay missing. An older revision or different target does not satisfy the candidate check. An exact failed check is a recorded failure; an exact skipped check means execution did not happen. Missing, skipped, and mismatched records call for a rerun or fresh evidence. Unknown fields are ignored and are not exported.
- The result covers only the named required checks. It does not authenticate any report or approve a release.

Use the site’s Import comparison file control, or download `compare.mjs` and `engine.mjs` into the same directory and run:

```sh
node compare.mjs comparison.json > release-evidence-diff.json
```

Exit codes: **0** named required checks covered, **1** failed or incomplete required evidence, **2** invalid input or usage. No account, dependency install or runtime API is needed. Use the demo file for a mixed historical/hypothetical example: only the historical Checkout HTTP replay is backed by the published CI receipt.
