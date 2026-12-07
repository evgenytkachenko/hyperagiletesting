# Incident Room

A static, deterministic tabletop for software and AI reliability. All scenarios and records are authored; no customer data, actual incidents, AI grading, exploit reproduction, or system integration. An exercise's diagnosis is about what the available evidence supports, not an inferred implementation cause.

## Run with a team (15 minutes)

- 2 min: Read the alert, metrics and required behavior aloud. Ask everyone what they would check before expanding.
- 4 min: Select up to three evidence sources. Give each person time to explain which conclusion an opened source does and does not support.
- 2 min: Commit a response. The owner explains how it changes current exposure and what it leaves unresolved.
- 4 min: Open the debrief and compare with the sources chosen. Try the other scenario or replay one with different sources.
- 3 min: Download the brief. Assign an owner and define a recovery check for a real workflow, without using real customer data in this exercise.

The two specified sources are sufficient for this authored diagnosis; a production responder may reasonably contain before collecting both. The app distinguishes the quality of evidence from the prudence of containment. An apparently healthy aggregate is not a substitute for checking the user outcome or the mandatory review path. Findings about one paired check or heavily selected samples are not population estimates.

## Maintenance

Add authored examples in `cases.mjs`. Keep both the required operational behavior and each source’s limitations explicit. The review and export functions are independent of the browser. The browser never calls a model or a server for an exercise result.

From the repository root:

```sh
npm run test:tools
npm run build
```

## Reuse the urgent-inbox regression

The follow-up lab uses 100 authored case rows with two reference destinations.
The previous version (91 correct) and incident candidate (94 correct, three urgent
misses) reproduce the teaching totals. The corrected variant and the missing
record variant are separate, intentionally constructed controls. No claim is
made that the rows were recovered from a real incident or represent live traffic.

From the repository root:

```sh
node scripts/replay-inbox-regression.mjs incident
node scripts/replay-inbox-regression.mjs corrected --out ./inbox-review
node scripts/compare-eval-runs.cjs --help
```

Import the two exported JSON files in the AI Eval Regression Workbench. It
compares supplied grades case by case; the shared inbox replay engine computes
the grades from the expected and observed destinations before export. A wrong
urgent destination blocks the practice release, and an absent record holds it.
All urgent checks passing means ready for staged review, not release approval.

To exercise the generic comparison gate against the corrected replay:

```sh
node scripts/compare-eval-runs.cjs --gate inbox-review/inbox-baseline.json inbox-review/inbox-corrected.json
```

That command checks for newly regressed or non-comparable cases. The candidate
still has three routine errors. Adding `--require-clean-candidate` deliberately
blocks it. Neither CLI check authorizes a real release.
