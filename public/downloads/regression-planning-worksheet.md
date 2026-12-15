# Regression planning worksheet

Use this in a 15-minute team exercise. Pick one real change and one defect your current test suite would catch. Record the baseline before changing the pipeline.

## 1. What must still work?

- Change or journey:
- Business rule or outcome at risk:
- Defect to reproduce, and how you know it occurred:
- Current merge check and typical duration:
- Target time to useful feedback:

## 2. Decide what runs where

| Failure to catch | Check and expected result | When it runs | Blocks merge? | Owner |
| --- | --- | --- | --- | --- |
| | | | | |
| | | | | |
| | | | | |

For anything you move out of the merge gate, write down when it runs, who gets the result, and how long the team can afford to wait for it.

## 3. Compare the new and old plans

- Run the old and new suites on the same sample of changes.
- Record how long each takes to surface its first actionable failure. For passing changes, record when you get a decision.
- Include a known defect that the new merge gate is supposed to catch. Record which check failed and why.
- List failures found only by the old suite. Decide which exposures are acceptable and who owns each remaining check.
- Keep the old gate until the team can show the new plan preserves the checks it needs before merge.

Decision: Keep the old gate / extend the trial / adopt the new plan  
Evidence and remaining gaps:  
Decision owner and review date:

Live exercise: https://hyperagiletesting.com/tools/automation-strategy#regression-rehearsal
