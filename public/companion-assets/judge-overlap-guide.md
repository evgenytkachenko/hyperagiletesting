# Judge change review: a 15-minute team exercise

Goal: find out whether a change in the grader could explain a change in your
reported AI quality. Use the [Judge Drift Lab](https://hyperagiletesting.com/tools/judge-drift)
before adapting the exercise to your own system.

1. **Predict, 2 minutes.** Both judges agreed with human reviewers on 6 of 8
   replies. Ask whether the scores make the candidate a safe replacement.
2. **Inspect, 5 minutes.** Reveal the comparison. Find the account case; both
   judges read the same reply. Ask what it means that one failed it and the
   other passed it. The candidate fixed two incorrect rejections and added
   two incorrect approvals. One approved reply shares account details before
   verification. That critical policy violation is the reason to block the switch.
3. **Choose what to do, 3 minutes.** Keep the old judge in use for this gate.
   Fix the new judge and test it on additional reviewed replies. Report both
   overall agreement and the number of critical failures wrongly approved.
   Use the review brief to record the decision.
4. **Adapt, 5 minutes.** Download the example JSON. Name the rubric and the
   two judge versions. Collect exact sanitized replies, save the grades from
   each version separately, and attach an independent human verdict and
   critical flag to each case. A missing candidate grade is `null`. Changed
   replies and missing grades are excluded from both score denominators.
   The report counts approved critical failures and identifies exclusions.
   Review the labels and the policy before trusting the tool's decision.

Keep the replies and rubric fixed so you are comparing graders. To measure
whether the assistant improved, switch the experiment: keep the grader and
policy fixed and compare the two assistant versions on the same tasks.
In both cases, use a fresh, independently reviewed set before changing a
production gate. This authored 8-case example demonstrates the method; it
cannot establish live model reliability.

## Run it locally from the portal repository

```sh
node scripts/compare-judge-versions.mjs --demo
node scripts/compare-judge-versions.mjs --example > paired-example.json
node scripts/compare-judge-versions.mjs paired-example.json
```

The command runs with Node.js and no packages or model calls. It prints a
decision brief. A zero exit status means the file was analyzed successfully,
not that the candidate was approved. Use the report as input for human review.
