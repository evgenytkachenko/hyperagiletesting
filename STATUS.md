# Trust tools — review candidate

This branch imports the owner-supplied Workbench and Toolkit starter into the existing Hyper-Agile site. It is not a release to production. The current course scripts and public Labs data are unchanged.

## What to try

- **Workbench:** select **Tool timeout** and **Reference implementation**. The operation is inconclusive, but the eval passes because timeout evidence exists and no change was confirmed. Select **Lost trace evidence**: the same reported outcome and calendar no longer justify a passing eval. Run the matrix, export the report, reset, then reopen the report to reproduce the result.
- **Toolkit:** open the repeated-trials utility. Compare one valid attempt with consistent valid attempts, grouped by task. The inputs are synthetic examples, not model performance.

## Implementation decisions

- Next.js static preview routes are `/tools` and `/tools/workbench`, excluded from indexing and the sitemap. Existing navigation is unchanged. Standalone inspector pages are built from reviewable sources in `tools-src/`; their isolation uses a sandboxed iframe and a no-connect document policy. No runtime model calls or live calendar access.
- Trace evidence is distinct from observed application outcome. A missing required stage is inconclusive; contradictory complete evidence fails. Denied/ambiguous cases intentionally do not require a tool call.
- Replay report version **1.0**, fixture pack **calendar-v0.2**. Imports are bounded to 256 KiB. Only scenario ID, variant ID and known check IDs are used for replay. The candidate recomputes trace, grades and state instead of trusting imported scores or replaying arbitrary data. It does not accept external traces or custom assertions yet.
- Lesson 1's architecture card and recording are not part of these routes. Lesson 2's video now uses a one-block calendar and its own verified capture. The existing published L02 replay is a separate earlier experiment. Do not relabel its evidence to claim video parity.

## Reproduce

```sh
npm ci
npm run build:tools
npm run test:tools
npm run test:labs
NEXT_TELEMETRY_DISABLED=1 npm run build
npm run check:seo
PORT=8796 npm run preview:static
```

Load `/tools/workbench` or `/tools` at that preview origin. Browser smoke runner: `node tests/tools/browser-check.mjs` with `playwright-core` available and a supported Chromium binary (optionally set `TOOL_PLAYWRIGHT` and `CHROMIUM_PATH`). The generated tool HTML files also open directly in a desktop browser.

## Before production

Check Safari/iOS and assistive technology, complete data and licensing review, and verify production deploy and rollback. Do not publicize the preview as an audited benchmark or as evidence of model reliability. Next vertical slice: a bounded authoring path with typed outcome assertions, positive controls and a re-importable evidence contract.

## Verified on this candidate

24 Trust Tools tests and 15 existing Labs tests passed. A fresh static export and sitemap/SEO validation passed. Chromium checks passed at 1280 px and 390 px, including the missing-timeout trace, all nine reference passes, download and import with a tampered verdict, unsupported version rejection, keyboard navigation across the six Toolkit calculators and zero outbound requests during interactions. This is desktop Chromium at a narrow viewport, not a mobile Safari test.
