# Eval Monitoring Lab

Open `/tools/eval-monitoring` from the Engineering Lab. This is an authored replay, not live monitoring. The three synthetic inbox traffic cohorts have stable case IDs. At four frozen review checkpoints, the learner goes from reference data to incomplete coverage, then sees the same Tuesday cohort once labels arrive, and finally compares a fully reviewed Wednesday cohort.

- Monday is the Lesson 6 example: 85/90 routine and 5/10 exceptions, 90/100 overall.
- Tuesday early: 95/110 reviewed passes from 180 events. All 70 pending labels are exceptions. The complete-window rate is deliberately withheld. The report includes deterministic extreme-outcome bounds to show what could still happen, not a confidence interval.
- Tuesday complete: 130/180 passes. Both group rates match Monday; the traffic mix changed.
- Wednesday complete: 112/180 passes. Traffic mix matches Tuesday and the exception group moved from 45/90 to 27/90; it is an investigation signal, not evidence of a model-version cause.

Every displayed rate and decision record is derived from the same fixture. In the comparison, the mix term changes weights at the earlier rates; the within-slice term changes rates at the current weights. These two terms add to the observed change. This convention is order-dependent when both terms change, and is descriptive rather than causal. The synthetic fixture is distributed with the app; the exercise conceals later answers in the UI and local downloads, not as a security boundary.

`node scripts/replay-eval-monitoring.mjs 3` outputs the same JSON as downloading checkpoint four. Select `0` through `3` for other checkpoints. An early download excludes pending routes and reference labels. No account, real inbox, request to a model, or production adapter is involved.
