# Hyper-Agile Trust Tools

This review branch adds a browser-only workspace at `/tools`. No model call, account, calendar, or server upload is needed. Use synthetic or sanitized artifacts, and review reports before sharing them: some export formats include the evidence text you entered.

| Tool | Starting exercise | What the result does not establish |
| --- | --- | --- |
| Eval Pack Builder | Run the deadline pack with and without its deadline check; inspect the isolated late slot, overlap-masked late slot, and correct boundary. | A matched label proves only what happened on those selected cases. |
| Judge Calibration Lab | Compare false approvals and rejections as you move a threshold, then lock it before viewing holdout. | Agreement with supplied labels is not proof of model quality or production performance. |
| AI Eval Regression Workbench | Compare the sample runs: each is 9/10, but a deadline case regressed while a different case improved. | It compares supplied verdicts; it does not regenerate them. Use identical criteria and fixtures for comparisons. |
| Release Confidence Brief | Load the Playwright and k6 sample reports and separate regressions, threshold results, and missing evidence. | It is not release approval. A before/after delta is not a statistical conclusion. |

## Run the site locally

```sh
npm ci
npm run build:tools
npm run test:tools
npm run test:labs
NEXT_TELEMETRY_DISABLED=1 npm run build
npm run check:seo
PORT=8796 npm run preview:static
```

Open `http://127.0.0.1:8796/tools`. The generated files in `public/tools-assets/` also open directly in a browser. No production deploy occurs during any command above.

## Use the same regression comparison in CI

Version `haq-eval-run-v1` accepts JSON with a `cases` array or UTF-8 CSV. Fields are `id,criterion,expected,actual,trace,verdict`. Use unique stable IDs, a stable criterion identifier (include a rubric version), and identical expected text to match cases. Verdicts are `PASS`, `FAIL`, or `INCONCLUSIVE`. Store normalized grades rather than relying on mutable screenshots. Different criteria are explicitly noncomparable. Do not feed raw provider exports into this comparison without normalization.

```sh
# The demo report has equal scores and deliberately contains a regression.
node scripts/compare-eval-runs.cjs --demo > eval-comparison.md

# Compare your normalized artifacts, one approved baseline and one candidate.
node scripts/compare-eval-runs.cjs baseline.json candidate.csv > eval-comparison.md
```

Use advisory reports first. To make CI block on a new comparable regression, lost evidence, missing cases, incompatible criteria, or no matched conclusive cases, add `--gate`. Exit `0` means this specific policy did not block; exit `1` means it blocked; exit `2` means input or execution error. Newly added cases and unchanged failures still need their own policy. Do not interpret this gate as release approval. The default Markdown export omits expected, actual and trace text; optional `--json` keeps it and may be sensitive.

After your eval steps produce the two normalized files, use this GitHub Actions step. It keeps the Markdown visible even when the gate blocks. Only put approved, sanitized case IDs in this summary.

```yaml
- name: Compare AI evals with an approved baseline
  shell: bash
  run: |
    code=0
    node scripts/compare-eval-runs.cjs --gate evidence/baseline.json evidence/candidate.json > eval-comparison.md || code=$?
    cat eval-comparison.md >> "$GITHUB_STEP_SUMMARY"
    exit "$code"
```

Retain an approved baseline separately from the candidate run. Do not replace it automatically on a failed, missing, or noncomparable run. For the Eval Pack Builder CLI workflow, see [Eval Pack Builder](eval-pack.md).

## Build an offline review bundle

```sh
npm run build:tools
node scripts/stage-trust-tools-offline.mjs /tmp/hyper-agile-trust-tools
```

The destination must be new. Zip the folder or open its `index.html`. Keep the subfolders together so the tools and optional CI scripts open correctly. The preview pages exclude the site's existing Google Ads tag; hosting and page navigation still use the website when you work online. Review any exported case text before sharing.

For browser verification, run `node tests/tools/portal-browser-check.mjs` against the local static preview with `playwright-core` and Chromium available. `TOOL_PLAYWRIGHT` may point to the installed Playwright module, `CHROMIUM_PATH` to a Chromium executable, and `TOOL_AXE` to an optional axe-core browser script. The browser checks exercise the four tools through the portal and assert no external HTTP requests. Automated checks are not a substitute for actual Safari, iOS, or assistive-technology testing.

### Optional: require a clean candidate

The differential `--gate` does not block every bad candidate result. It can pass with a new failure, a previously inconclusive case that now fails, or a known failure that stayed unchanged. Use `--require-clean-candidate` to block on any FAIL or INCONCLUSIVE result in the supplied candidate. Combine it with `--gate` to also block regressions and coverage gaps, including missing cases.

```sh
node scripts/compare-eval-runs.cjs --gate --require-clean-candidate baseline.json candidate.json > eval-comparison.md
```

Exit 0 means neither selected check blocked. A clean candidate alone cannot detect missing baseline cases. Neither check is release approval or a claim that the evals cover the product.

## Two ways a green result can mislead

- [Green Test Trap](/tools/green-test-trap) tests the expectation itself. An order was placed on day 0 and delivered on day 5. A return request on day 33 is 28 days after delivery. If the customer has 30 days **from delivery**, it must be eligible. A normal-looking boolean, or a fast component test against a fake, doesn't establish what the service actually does.
- [Release Evidence Diff](/tools/release-evidence-diff) tests whether a report applies to the exact release under review. Use Checkout v27's historical HTTP replay as a reference, then compare with a separate fictional candidate. A genuine result for the older build is useful context, not a substitute for checking the candidate.

In a team exercise, start by naming the customer promise. Then ask what signal would disprove it and which candidate, environment, or device the signal actually covers. A missing or skipped check stays visible as a gap. Neither exercise deploys software or calls a model.
