# Author a lab scenario

1. Copy examples/deadline.json to a new JSON file. Use a new stable ID for a new case and a new version for changes to an existing public case. Keep related paraphrases in the same family ID.
2. Set the frozen request, allowed application parameters, busy intervals in local minutes, and the supplied raw interpretation. The preview accepts authored simulations only. For recorded data, preserve the original artifact, source metadata, and observed results as separate objects in the recording pack.
3. Set the independent expectations without looking at the scheduler output. The day, finish, duration, no-overlap, and candidate availability rules are evaluated separately. A teaching vector confirms the example still illustrates the intended distinction; it does not set the verdict.
4. Run npm run validate:scenario -- path/to/scenario.json from the checkout. Compare the computed slots, transformation with before/after values, and actual three-part vector. Create a valid control, a mutation that changes an actual output field, and a transfer exercise, then add focused unit tests and learner feedback.
5. Add a case to the correct catalog in src/labs/content.mjs and preview with npm run build && npm run preview:static. Use the direct lesson hash. Do not add generated author/reference labels to a held-out dataset unless they have actually been reviewed.

The time-window rules here support typed exercise inputs only. The CLI is a local author tool and does not publish changes or execute arbitrary code.
