# Break the Green Build: Pickup Reservations

In this ten-minute workshop, participants assess whether a green suite would catch three known faults, then strengthen it. The reservation service is a deterministic in-memory simulation. It deliberately orders two operations from the same snapshot to demonstrate a race; it does not claim to reproduce timing in a real database. One variant runs the actual companion CI Evidence Gate against synthetic evidence from the wrong revision. No live requests, AI calls, installations beyond Node, or real customer data.

## Run

From the extracted directory, use Node.js 20 or newer:

```sh
node workshops/break-green-build/run.mjs
node workshops/break-green-build/run.mjs smoke last-unit
node workshops/break-green-build/run.mjs --all
node --test workshops/break-green-build/challenge.test.mjs
```

The CLI prints a report so you can compare selections. It is a teaching runner, not a production release block. The count is coverage of these three authored faults, not a reliability estimate or a complete mutation score.

## Facilitate

1. Show the pickup reservation promise: a retry must not reserve twice, and two shoppers cannot reserve the one remaining unit. Show the initial green smoke result. Ask what it actually proves.
2. Run the smoke alone. All three faulty variants survive. Give learners 90 seconds to choose *one* more check before comparing.
3. Read observed state, not just status labels. Last-unit race: two records and negative stock. Lost acknowledgment: two records and stock decremented twice. Prior-build report: pass result whose revision fails the evidence check. Check the healthy control still passes.
4. Run all checks. Ask which fault is most relevant to the team and what would change in its real pipeline. In production, verify the artifact source as well as the build metadata. Use ordinary invariants and targeted negative scenarios rather than counting green checks.

[Play in the browser](https://hyperagiletesting.com/companion/break-green-build) · [Team rehearsal](https://hyperagiletesting.com/companion/rehearsal) · [CI Evidence Gate](https://hyperagiletesting.com/companion/ci-evidence-gate)
