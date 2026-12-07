# Team AI Eval Workshop

The browser-based workshop at `/tools/eval-workshop` is for 2–5 people sharing one screen. It teaches eval coverage, whereas the Companion release rehearsal is about broader release decisions. No accounts, inference, production systems, or credentials are involved. Keep imported datasets and team notes synthetic. The browser holds them only for the current tab session; save a download to keep them.

The 30-minute agenda assigns facilitator, evaluator, evidence reviewer and decision owner roles. The same reviewed synthetic requests and stored response artifacts run through two versions of the check selection. The starter suite checks shape, count, duration and availability. The strengthened suite adds meaning, date and both bounds of the time window. The assessment goes from 2/2 to 1/2: `after-three` fails for an unsupported `after_last` condition and `exact-deadline` still passes. It is the change in checks, not a rerun of the model, that explains the result.

The facilitator guide is downloadable and printable. The team decision brief requires a concrete reviewed assessment case, check and follow-up. It is not permission to release. Compare the downloadable dataset files in Dataset Studio or run them with the project's existing CLI:

```sh
node scripts/run-calendar-dataset.mjs --run workshop-starter.json
node scripts/run-calendar-dataset.mjs --run workshop-strengthened.json
```

The second exits 1 for the supplied example because the eval found a failure. An imported Dataset Studio v1 export keeps its rows, labels and split. The workshop deliberately substitutes its two suites; it does not use the export’s check selection. Draft cases do not enter the score and overlapping development and assessment case families block scoring.
