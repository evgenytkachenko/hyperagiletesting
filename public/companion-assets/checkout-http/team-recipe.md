# Test recipe: A retry must not charge twice

**Use when:** The server can finish an operation before the caller receives confirmation. Examples: checkout, booking, or creating a support request.

**Customer promise:** Retrying the same checkout should return the original order. It should not create a second order or charge.

## Run the check

1. Start with an empty test ledger and a synthetic checkout attempt. Use a stable key that identifies this one attempt.
2. Let the server commit the order and record the simulated charge. Drop the response before the customer receives a usable confirmation.
3. Retry with the same key. Record the ID returned. Check authoritative order and charge records for this attempt.
4. Place a separate order with a new key. Confirm that it succeeds. This control detects a fix that blocks legitimate new orders.

## Record the result

| Check | Expected result | Observed |
| --- | --- | --- |
| First reply lost | No usable confirmation | |
| First commit | One order before the retry | |
| Retry response | Same order ID | |
| Order ledger | One order for this attempt | |
| Charge ledger | One charge for this attempt | |
| Separate attempt | A new order with a new key | |

Record the build revision, environment, command, and link to the run. If you cannot inspect a required record, mark that check **not verified**. A confirmation or an HTTP success code cannot substitute for it.

## Scope and follow-up

The [worked example](https://hyperagiletesting.com/companion/checkout#run-checkout) runs one retry in sequence on a local service with simulated charges. Plan separate checks for concurrent requests, persistent storage or restarts, actual device background/resume, and integrations with a payment provider's sandbox. Use synthetic data and no real charges.

Adapt the same pattern to other workflows: replace “order” and “charge” with the durable records that should be created only once.
