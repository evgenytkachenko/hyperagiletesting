# Same Count, Wrong Data: a migration reconciliation rehearsal

These are authored fictional pickup rows. There is no connection to a store,
customer account, or migration. Files contain only fake pickup IDs, store IDs,
and an eligibility flag. The exercise is not release authorization.

Put both scripts and all three CSV files in the same directory. Use Node.js:

```sh
node check.mjs source.csv candidate.csv
node check.mjs source.csv clean-control.csv
```

The first run returns 1. Both snapshots have 100 rows, and each store's totals
match, yet the target is missing P071 and has two P044 rows in Riverside.
The clean comparison returns 0. Missing, empty, or invalid input returns 2
and prints “Not evaluated.” The checker also reports unexpected keys and
changes to supported fields for uniquely matched IDs. The compact exercise
format doesn't parse quoted CSV or transform schemas.

## 12-minute team exercise

1. **2 min:** Show only the headline totals. Ask each person what the counts
   establish and what could have happened without changing them.
2. **3 min:** Give each group the 15-minute simulated budget and two check
   slots. Let them choose before revealing any results.
3. **3 min:** Compare outcomes. Ask which group can justify a North-only pilot,
   which groups should hold, and what check is still missing.
4. **4 min:** Run the CLI against the broken and clean snapshots. Decide which
   business key and invariants your own migration would need, who owns source
   completeness, and how a scoped cutover and rollback would be demonstrated.

This check compares two provided snapshots. It cannot establish their
completeness, freshness, provenance, readiness of live traffic, or support for
a pilot by itself. Require those in the real release protocol.
