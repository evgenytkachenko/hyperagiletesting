# Automation Strategy Planner

This exercise designs a repeatable test portfolio, not a release approval or the
risk-depth checklist in the book companion. Each workflow publishes its required
user outcome and authored examples; editable constraints determine whether a
check belongs before merge, in a scheduled integration run, on a release
candidate, in a human charter, or outside the automated gate.

- **Unit:** cover precise rules before merge.
- **Contract:** add fast consumer/provider compatibility checks when the two sides
  release independently.
- **Integration:** use disposable state. Put critical cross-component outcomes
  before merge; schedule lower-risk checks. Unreliable shared state is an open
  evidence gap, not a passing result.
- **Browser:** run a narrow user journey on the release candidate if the check
  is stable. Otherwise use explicit, recorded candidate verification and address
  the automation gap.
- **Exploratory:** keep a targeted human charter for poorly understood combinations.

The placement is a starting policy, not universal. The report includes proposed
owner roles and evidence to retain. It does not run tests, infer production
coverage, or estimate effort. No browser interactions require an external
service once the exported page assets are loaded.

```sh
node --test tests/labs/automation-strategy.test.mjs
node --input-type=module -e 'import {buildPortfolio,DEFAULTS,markdown} from "./src/app/tools/automation-strategy/portfolio.mjs"; console.log(markdown(buildPortfolio(DEFAULTS)));'
```
