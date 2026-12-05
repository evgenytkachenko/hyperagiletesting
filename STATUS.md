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

## Scenario Studio vertical slice

Preview at `/tools/scenario-studio`. Author a fixed-day scheduling case, choose bounded outcome checks, and evaluate valid alternatives and controlled defects. The default duration-only suite lets a one-minute-late slot escape; selecting the deadline check catches it without rejecting a valid slot at the boundary. Other controlled defects cover wrong day, duration, too early, overlap and a false empty result. Applicable defects are counted separately from controls. Save portable version `calendar-scenario-v1` JSON and replay locally; stored grades are advisory and are regenerated on import.

The authoring form supports a single synthetic day, 1–480 minute duration, 12 busy blocks and a 32 KiB import cap. Cases must admit at least one valid slot. This is bounded outcome assertion authoring, not a general trace DSL, production calendar integration, or a measured agent benchmark.

## Before production

Check Safari/iOS and assistive technology, complete data and licensing review, and verify production deploy and rollback. Do not publicize the preview as an audited benchmark or as evidence of model reliability. Next vertical slice: multi-scenario packs and version-to-version comparisons, with separate scenario-family grouping.

## Verified on this candidate

24 Trust Tools tests and 15 existing Labs tests passed. A fresh static export and sitemap/SEO validation passed. Chromium checks passed at 1280 px and 390 px, including the missing-timeout trace, all nine reference passes, download and import with a tampered verdict, unsupported version rejection, keyboard navigation across the six Toolkit calculators and zero outbound requests during interactions. This is desktop Chromium at a narrow viewport, not a mobile Safari test.

Scenario Studio extension: 29 total tools tests and 15 Labs tests passed. Static export, SEO checks, and Chromium interactions at 1280 and 390 pixels passed. Browser tests verified weak-suite escapes, deadline-boundary control, authoring a 30-minute scenario, download and recomputation after changing a saved score, and no interaction network requests.

### Paired deadline exercise

Open **Can a perfect mutation score hide a missing check?** in Scenario Studio. The same suite catches 5/6 defects in Calendar A and 6/6 in Calendar B, even though neither has a deadline check. The only fixture difference is a 15:00–15:30 busy block in B. The results show that overlap, not the deadline, caught 14:16–15:01 there. Add the deadline check to both calendars. The late slot is now caught on both and 14:15–15:00 remains accepted. The tally is scoped to these inserted defects, not to overall requirement coverage. This dedicated exercise is separate from the authoring form and does not change the existing single-scenario replay format.

Verified: 31 Trust Tools and 15 Labs tests, static export and SEO check, and keyboard operation of the paired exercise in desktop Chromium at 1280 px and 390 px.

## Four-tool portal preview

The preview home at `/tools` now connects the Eval Pack Builder, Judge Calibration Lab, AI Eval Regression Workbench, and Release Confidence Brief. It retains the earlier Scenario Studio, Trust Engineering Workbench, and Trust Toolkit. The four additions accept bounded, local inputs and produce portable artifacts. Synthetic demos are labeled, inconclusive and incompatible evidence stays separate, and no tool approves a release. The regression and pack CLIs reuse the browser engines. See [Trust Tools guide](docs/trust-tools.md).

The build remains on the isolated preview branch, with no public navigation change, public indexing, or deploy. The preview routes explicitly bypass the root Google Ads script; the browser checks observed no external traffic. The Release Confidence Brief was checked with a real Playwright reporter artifact and schema-based k6 fixtures. A live k6 run, Safari/iOS, and manual assistive-technology reviews were not part of this validation.

## Public beta release candidate

The release adds discovery through Labs and indexes only the curated `/tools` hub. Individual tool workspaces and standalone assets remain noindex. The Pages workflow runs the Labs and Trust Tools suites before generating the site. The deployed examples are synthetic or explicitly labeled replays, use author-owned/generated content, and do not need a model key, account, or calendar connection. Existing Labs exercises and course materials are unchanged.

Release checks: 57 Trust Tools and 15 Labs tests; static export and SEO; browser import, analysis and export through the public-beta build at 1280 px and 390 px in Chromium and WebKit; scoped automated axe checks in Chromium. No outbound requests from the portal during browser checks. This is not native Safari/iOS or a formal assistive-technology audit.

Deploy from a verified fast-forward of the known production base. If a live check finds a material regression, preserve history and revert the release range in one commit, then verify Pages rebuilt. Record the exact live revision separately from this candidate.

## Eval Pack to Regression handoff

The workshop now exports Workbench-compatible runs directly from the Pack Builder and offers a built-in deadline guard comparison. The CLI and browser use the same normalizer. Each case's labeled input and candidate fixture determine its compatibility fingerprint; changes to selected guard checks do not. Missing decisions are inconclusive. The run export omits source excerpts and candidate output text. No case contents are placed in links, browser persistence, or requests.

## Labs onboarding and comparison coverage

All 14 published browser labs remain available. Labs highlights the first three, the course page separates available practice from future topics, and L02 labels the actual replay size (ten recorded runs, five per setting). The duplicate static directory indexes repair slash-form Labs and course links while keeping their existing sitemap canonicals and hashes. The overlap regression test checks that an overlap fails the busy-block assertion without depending on the deadline.

The Regression Workbench now reports comparison coverage and flags missing baseline failures, newly failing cases, and persistent failures. The CLI keeps paired-regression enforcement separate from the optional requirement for a clean candidate. No calendar fixtures, stored model runs, or private recording material are published by this change.

## Guided prediction and a shorter workspace

L01 lets learners predict the model and scheduling verdicts before seeing the output. The guess is optional, stays separate from the actual check results, and is reset when the scenario changes. The checks reveal both verdicts and compare the guess only after running. Older saved work and evidence bundles without a guess are still supported. Lesson changes return to the top and focus the lesson label. Browser save, restore, export and import are still available under a collapsed Save or share panel. The first three labs use plain-language prompts and leave raw JSON and the extra L03 format exercise behind disclosures.

## Feedback and plain-language pass (candidate)

The first lab gives a short explanation based on the observed model reply and calendar rules, then changes Run checks to a secondary Run again action. Keyboard or assistive-technology activation focuses the lesson label; pointer navigation and direct links still scroll to the top without moving focus there. L04–L14 introduce the task before terms, use readable evidence labels, and retain raw data and report fingerprints for inspection and export. The live host advertises a 600-second HTML cache. Do not force-refresh visitors or discard unsaved work; the normal cache can outlast a deploy.
