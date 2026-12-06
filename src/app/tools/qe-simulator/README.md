# Alder Quay investment simulation

This authored scenario compares two monthly allocations under the same 24-day budget,
starting backlog and demand profile. It does not estimate a real team's performance.
The model treats a delivered item as one day of work; it does not model calendar dates,
people, variation in item size or unexpected interruptions other than the stated demand spike.

- `model.mjs` is the stateless browser/Node implementation. Inputs are two plans
  containing nonnegative whole days for each initiative; each plan must fit the budget.
- `compare(planA, planB, profile)` returns a JSON-safe report with the fixture and engine
  version, input allocations, selected demand profile, complete monthly breakdown and totals.
  No timestamp or random input is used.
- Investment days are charged every month. Review work takes priority over delivery.
  Investment and available review may leave some review unstaffed; the model reports the gap.
  Changes within a simulated month do not imply a published forecast or real deployment.
- The demand spike changes incoming work only. It does not change review or the estimated
  initiative benefits. Compare scenarios as a sensitivity exercise, not as a universal strategy.
- The plain page opens at `/tools/qe-simulator`. After static assets load, changes to
  allocations, downloads and reset require no network or persistent storage.

## Reproduce

```sh
node --test tests/labs/qe-simulator.test.mjs
node --input-type=module -e 'import {compare,PRESETS} from "./src/app/tools/qe-simulator/model.mjs"; console.log(JSON.stringify(compare(PRESETS.nearTerm,PRESETS.build),null,2));'
```

At the default assumptions, strategy A finishes month 1 with 43 open items and month 4
with 56. Strategy B ends those months with 52 and 76, respectively. B completes two
more items than A in the fourth month but fewer over all four months. These are examples
of modeled trade-offs: a stronger later throughput does not erase the earlier backlog.
