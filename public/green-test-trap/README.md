# The Green Test Trap

This fictional example runs offline without packages. It does not call a real store or AI model.

Before running it, write the business rule in words: returns are allowed from the delivery day through 30 days after delivery, inclusive. On the same case bank, the UI fixture uses independently chosen answers, while the illustrative generated test and the broken service use the order date. Both results can still have a valid boolean field.

- `node return-check.mjs broken`: emits evidence and exits 1. The service violates the independent expectation.
- `node return-check.mjs fixed`: emits evidence and exits 0. The service counts from delivery. The old generated expectation still needs correction.
- `node return-check.mjs compare`: exits 0 only when the intentionally broken case fails and the fixed case passes the independent checks.

## Add the check to CI

Put the downloaded script in your repo. Start by adding a CI step: `run: node return-check.mjs fixed`. Retain the JSON output as a review artifact if useful. The command uses Node 20+ and no credentials. Replace the fictional service adapter with a connection to an authorized test environment or a deployed preview you own. Keep the expected outcomes in a small, separately reviewed fixture derived from the requirement, not generated from the implementation under test.

Case day 33 is 28 days after delivery and is eligible. Day 35 is the inclusive last day. Day 36 is outside the window. Repeat the same expectations across the UI fake and service. If the service could not be checked, mark it not verified, not green. The test says nothing about actual store policies, shipping delays, time zones, or refund completion.
