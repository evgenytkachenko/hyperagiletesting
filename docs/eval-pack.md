# Eval Pack Builder

Open the portal preview at `/tools/eval-pack-builder` or open the generated `public/tools-assets/pack.html` directly. There is no account, upload service, or model call. Use synthetic or approved material only. Downloaded cases, source excerpts, and decisions stay in the files you choose to keep.

## Try the two exercises

- **Calendar deadline.** The starter claims to check 45-minute slots ending by 15:00, but the deadline assertion is off. The same 14:16–15:01 slot is caught with a 15:00 busy block and slips past the evaluator when there is no busy block. Enable all checks. The isolated late slot must now be rejected and the exact 15:00 boundary must still be accepted.
- **Grounded answer.** The starter checks a structured answer against one explicit reference label. A correct answer with a different source ID slips through. Enable all checks. It should now be rejected while the no-source abstention case still passes. This tests literal answer matching and citation identifiers, not semantic entailment, paraphrases, or arbitrary claims.

For each case the pack carries an input, one candidate output, and the expected **guard decision**, not a model completion. A negative control passes the eval only when the guard rejects it. This is a regression suite for an evaluator or guard, not a claim that a live app or model satisfies the underlying requirements.

## Run from the terminal

From the repository root:

```sh
node scripts/run-eval-pack.cjs example calendar starter > weak.json
node scripts/run-eval-pack.cjs validate weak.json
# Exits 1. Inspect late-isolated versus late-masked.

node scripts/run-eval-pack.cjs example calendar complete > pack.json
node scripts/run-eval-pack.cjs validate pack.json
# Exits 0. Run the same synthetic cases with every check enabled.

node scripts/run-eval-pack.cjs example grounded complete > grounded.json
node scripts/run-eval-pack.cjs validate grounded.json
```

Use `example` to produce a starter fixture without the browser, or download a customized pack from the UI. Format is `hyper-agile-eval-pack-v1`. Keep the emitted pack in version control as a reviewable contract. On import, cases and expected labels are regenerated from the typed requirement by this version of the engine. Editing the rendered `cases` array does not change what gets scored. To change a requirement, use the builder and intentionally review the regenerated cases.

## Wire the cases to your own evaluator

Pass each exported case's `input` and `candidate` to your existing guard in your own adapter. Emit its actual `accept` or `reject` decision using that case's `id`; do not feed it the expected label. JSON shape:

```json
{
  "schemaVersion": "hyper-agile-guard-decisions-v1",
  "packVersion": "hyper-agile-eval-pack-v1",
  "requirement": {
    "kind": "calendar",
    "title": "Finish a 45-minute session by 3 p.m.",
    "duration": 45,
    "deadline": "15:00"
  },
  "decisions": [
    {"id": "exact-deadline", "decision": "accept"},
    {"id": "late-isolated", "decision": "reject"}
  ]
}
```

Copy the pack schema version to `packVersion` and pass through its `requirement` object unchanged; this prevents accidentally matching decisions made for a different fixture with the same case IDs. The two rows above are illustrative; a complete report must have one decision for every case. Unknown or duplicate case IDs are errors. Missing evidence is marked MISSING and cannot produce a passing report. Include optional `failedChecks` only when its IDs match the check IDs for that family; they are annotations rather than proof that your implementation ran each check.

```sh
node scripts/run-eval-pack.cjs decisions pack.json > synthetic-decisions.json
node scripts/run-eval-pack.cjs validate pack.json synthetic-decisions.json > comparison.json
```

`decisions` in that example uses the tool's built-in guard only. For a real CI integration, replace it with output from your own adapter, then perform the same comparison. The browser can reopen the pack and compare the decision file with the same deterministic scorer. The JSON report can be archived with the inputs and your guard's version.

Example CI shell step after checking out the repository and making Node available:

```yaml
- name: Validate calendar guard against labeled cases
  run: |
    node scripts/run-eval-pack.cjs validate qa/calendar-pack.json out/guard-decisions.json > eval-report.json
```

Exit status: **0** complete match, **1** mismatched or missing decisions, **2** invalid arguments or invalid artifacts. The CLI uses only local files. No test here replaces independently authored cases or a separate end-to-end test on your app.

## Compare two versions of your guard

Run both implementations against the same labeled fixtures. In the browser, load each decision file and choose **Download regression run**. Open both exports in the Workbench. For a no-setup version, choose **Load deadline guard demo** in the Workbench: removing the deadline check only breaks the isolated case; the overlap check still catches the other one.

The command-line workflow produces the same run format:

```sh
node scripts/run-eval-pack.cjs normalize pack.json baseline-decisions.json > baseline-run.json
node scripts/run-eval-pack.cjs normalize pack.json candidate-decisions.json > candidate-run.json
node scripts/compare-eval-runs.cjs --gate baseline-run.json candidate-run.json > eval-comparison.md
```

You can also import the two `*-run.json` files in [AI Eval Regression Workbench](https://hyperagiletesting.com/tools/eval-regression). The conversion independently scores each decision against the regenerated expectation. A missing decision becomes inconclusive, not a pass or a failure. Changed case semantics are fingerprinted so the comparison does not accidentally match different tasks by ID alone. Source excerpts and candidate text are not copied into the exported run. Keep the original pack and decision files locally for detailed inspection.

A report produced by `normalize` does not itself apply a quality gate. Use `validate` on individual runs or `compare-eval-runs.cjs --gate` for the before-and-after check.
