# Checkout v27: prove the retry is safe

Download checkout.mjs and place it in a folder of your choice. Run with Node.js 20 or later:

```sh
node checkout.mjs demo
node checkout.mjs broken
node checkout.mjs fixed
```

The paired demonstration succeeds when the built-in broken version fails and the fixed version passes. Individually, broken exits 1 on failed checks and fixed exits 0 on passed checks. Usage or execution errors exit 2. JSON prints to stdout. No dependency installation or credentials are needed.

To try the customer view:

```sh
node checkout.mjs serve-broken
# Or stop it and run the corrected version:
node checkout.mjs serve-fixed
```

Open the loopback URL it prints. Click **Place order**, then **Retry same checkout**. Both versions recover from the lost reply. Compare the returned order ID and the server's **/ledger** page to see what the customer view alone cannot tell you. Restart the command for a fresh ledger.

The runner sends real HTTP requests on 127.0.0.1. The first request commits an in-memory order and a fictional charge record, then the server cuts the connection before completing the confirmation. The test checks the lost confirmation, the first commit, whether the retry preserves its order ID, and the counts of orders and fictional charges. A new key is a negative control against a trivial fix that rejects all retries or ignores valid purchases.

This is one serial retry case on one process. No real payments, database persistence, gateway calls, Android background/resume, load or production rollout is tested. The main book walkthrough keeps its separately authored Playwright/k6 examples for the release-evidence discussion. The Node reports come from execution, not from those fixtures.

Source and automated checks: https://github.com/evgenytkachenko/hyperagiletesting
