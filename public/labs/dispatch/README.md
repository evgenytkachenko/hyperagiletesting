# The Vanishing Delivery

This fictional dispatch app runs in the browser at https://hyperagiletesting.com/labs/vanishing-delivery/. There are no live integrations. The clock advances only with an action, so the same actions produce the same result on a given build.

## Run an exported regression test

Download `engine.mjs` from the lab and put it beside your exported `dispatch-regression.test.mjs`. With Node.js 22+:

```sh
DISPATCH_BUILD=candidate node --test dispatch-regression.test.mjs
DISPATCH_BUILD=fixed node --test dispatch-regression.test.mjs
```

The default (when no build is set) is fixed. The exit status is 0 on pass and nonzero on failure. An exported check replays the actions that had been recorded when you last pressed **Run on both builds**. It asserts the selected view's final status; it doesn't check production, all deliveries, or every possible arrival order.

## Run a team exercise (12 minutes)

1. Two minutes: Open the app. Try one online delivery. Reset. Give the driver an offline route and see what the dispatcher sees before and after sync.
2. Three minutes: Reproduce the discrepancy and compare the revisions before and after the cached snapshot arrives. Pin an event that supports your explanation. If needed, the built-in hint suggests the sequence.
3. Four minutes: Compare a check of the handheld with a check of the board. Run each on both builds. Explain why a green check on the wrong view doesn't protect the dispatcher.
4. Three minutes: Export the test and rerun it locally. Discuss what the result still doesn't tell you: other parcels, simultaneous edits, how long real updates lag, and whether the upstream delivery was actually recorded.
