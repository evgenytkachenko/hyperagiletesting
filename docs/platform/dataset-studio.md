# Calendar Eval Dataset Studio

Start at `/tools/calendar-datasets`. The starter pack uses three synthetic scheduling cases. The outcome-only check accepts a proposed time from one response that added a condition the user never requested. Including the interpretation check exposes that error. Change the profile without changing the response to see why.

Duplicate a case as a draft. Write the request, availability, and expected duration and boundaries separately from the supplied response. Use family identifiers to keep related cases together. A family spanning development and assessment blocks the run; identical normalized requests across splits also block it. The audit does not discover semantic duplicates automatically. Review the reference with a reason before it contributes to a tally. Edits to the request, availability, or expectations return the label to draft. A reviewed label that requires a suggestion must leave a free interval long enough for the request on the scheduler’s five-minute start grid. Drafts can stay incomplete while you work on them; a case that expects an empty result can still be reviewed. A reviewed label is a practice record, not independent sign-off. Imports accept the data fields and discard any supplied results.

The tool uses a frozen day and does not call a model, infer meaning from the request automatically, or connect to a calendar. The deterministic scheduler acts on the artifact; it does not copy or correct the response using the expected answer. Its output is checked against the oracle. The two check profiles are the same in the browser and Node.

```sh
node scripts/run-calendar-dataset.mjs --example > calendar-eval-dataset.json
node scripts/run-calendar-dataset.mjs --run calendar-eval-dataset.json
```

A compatible file uses `haq.calendar-dataset` schema version 1. It is limited to 40 cases and 64 KiB. The dataset download uses the same compact JSON representation that was size-checked, so whitespace from pretty-printing will not push an accepted file past the import limit. The result includes the engine version, frozen clock, grouping, label state, check verdicts, and observations. Exit codes: **0** completed with at least one scored result and no failing or inconclusive scored case; **1** a scored case failed or is inconclusive; **2** the input is invalid, a split conflict blocks the run, or there are no reviewed cases. An exit 0 is not release authorization or an estimate of model quality.
