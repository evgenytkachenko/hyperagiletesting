# Urgent Inbox · CI starter kit

Companion to the [Urgent Inbox regression lab](https://hyperagiletesting.com/tools/incident-room#regression-replay).
When overall accuracy goes up, can the team still be sure that every urgent
email reached a person? This check tests that particular requirement. It
does not score routine mail or approve a production rollout.

## Run the three examples

Use Node.js 20 or later, no package install, account, model or network needed.
Run the commands in this folder. The files contain synthetic IDs and queue names.

```sh
node --test gate.test.mjs
node run.mjs policy.json incident.json
node run.mjs policy.json corrected.json
node run.mjs policy.json unverified.json
```

| Evidence | Verified urgent routes | Decision | Exit |
| --- | ---: | --- | ---: |
| Incident candidate | 5 of 8 | BLOCK: three went to the ordinary inbox | 1 |
| Corrected routing | 8 of 8 | READY_FOR_REVIEW: required routes verified | 0 |
| Missing record | 7 of 8 | HOLD: one destination was not recorded | 3 |

Bad inputs (including a different suite, duplicate IDs or unexpected fields)
exit 2 without a verdict. A known wrong route takes priority over missing
evidence when both are present. The CLI prints one JSON report with each
required case and SHA-256 digests of the input files; these support exact-file
comparison, not authentication or evidence of who ran the test.

## Bring it into your team's pipeline

1. Keep `policy.json` under review, separate from output produced by the
   system under test. Set a suite/version, required case IDs, and the expected
   destination of each required case. Change the suite identifier when the
   requirements or fixture change.
2. Run the matching cases against the candidate in your test environment.
   Export `haq-route-evidence-v1` with the matching suite and one row per
   **observed** destination. Use what a test runner can see in the receiving
   queue, not the model's claimed destination. Omit a case if you have no
   destination record; include a wrong destination if you actually observed it.
3. Call `node run.mjs policy.json OBSERVATIONS.json`. In CI, only exit 0 clears
   this particular gate. Route exit 1 to a fix and exit 3 to evidence recovery.
   Keep the report with the candidate build ID in your protected CI system.
4. If this should block a merge, configure it as a required check and protect
   the workflow, policy and test code with independent review. Copy
   `workflow-example.yml` to `.github/workflows/verify-routes.yml` in a repository
   with the kit files at its root. The example checks a fixed fixture until
   you replace the input with evidence collected in that pipeline.

This narrow starter expects one authoritative destination per required case.
If your system can send a message twice or to multiple destinations, your
collector must surface those as failures instead of dropping the extra
records. The check does not validate live delivery, robustness, or whether the
fixture represents production traffic. Keep sensitive payloads out of the JSON.
