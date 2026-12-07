# Engineering platform delivery status

## Discovery

- Existing source: `evgenytkachenko/hyperagiletesting`; GitHub main was verified at `f5a1d00e57ddd83ee509e3183e754b8708c0effc` before branching. Existing production deployment is GitHub Pages on pushes to main; CI already tests the engine and checks the static export.
- Existing architecture: Next.js App Router, static export, React and local JavaScript engines. The Book Companion, fourteen Trust Calendar labs, trust tools, and workshop CLIs already existed.
- Compared the earlier Labs and Ecosystem plans and the supplied Toolkit/Workbench. Re-ran all 21 tests in the starter archive; those older components are already integrated in the site, with 62 tests in the site's current tools suite.
- Existing private course paths were not modified. Cloud recording material and the latest reviewed Lesson 6 confirmed the routine/exception wording, the five failures in each group, and that the 50/50 view is not a rerun. Public Lab numbers are separate from the video sequence. See [recording map](recording-map.json).

## First integrated increment

| Area | Works locally now | Remaining before calling the full brief complete |
| --- | --- | --- |
| Engineering Lab | Tools hub integrates the existing portal and links the release decision workspace. Candidate evidence, critical veto, policy settings, recommendation and report are distinct. | Full release lifecycle exercise; printed/Markdown evidence packet; consistency of report contracts across all older tools. |
| AI Trust Engineering playground | Trust Calendar replay/export/import; exact email threshold/capacity exercise and Lesson 6 projection; existing datasets, mutations, traces, intervals, guardrails and toolkit are retained. | Deepen competency-aligned activities beyond these slices; improve provenance across supplied research runs; check all inherited lessons in presenter mode and extend evidence handoffs. |
| Reference implementation | Shared calendar engine in browser and Node, versioned replay contract, strict trusted selectors, example fixture, architecture and authoring instructions. | Broaden the contract and parity across modules; add portable schemas and a shared report validation workflow. |
| QE transformation simulator | Compare two strategies, fixed capacity, delayed modeled benefits, demand sensitivity, inspectable calculations, JSON and reset. | More organization scenarios and period/bundle comparison, facilitator material and broader sensitivity analysis. |
| Framework maturity | Four pillars with behavior-based scoring, weighted coverage, unknowns, evidence notes and an action plan; save/restore/export/print/reset. | Add a second worked baseline, explain calibration limits with examples, and connect improvement actions to the matching exercises. |

First increment deployed from `d661729` through the existing [GitHub Pages run](https://github.com/evgenytkachenko/hyperagiletesting/actions/runs/47713809103). Publish later increments only after the release gates for their scope pass. To roll back a published increment, revert its release commit on main and verify the Pages build and affected public routes again. Do not replace historic public data or instructor artifacts.

## Validation of this increment

- Node: 62 tools + 45 Labs + 27 Companion tests (134 total), in addition to the 21 starter controls re-run independently.
- Static production build and metadata/sitemap checks passed (30 indexed pages and the 404; existing tool previews remain non-indexed).
- Headless Chromium: all 14 existing browser labs; platform hub; keyboard/offline calendar replay including a tampered verdict; threshold workload at mobile width; hidden/revealed Lesson 6 projection at desktop and mobile; release workspace, QE simulation and maturity assessment. Checks include no external requests from the tested sessions, and zero post-load requests during the strict interaction exercises. Not cross-browser or assistive-technology certification.
- Targeted ESLint and TypeScript checks passed. Network testing applies to the lab interactions, not the existing site's marketing pages or site-wide external links.

## Testing strategy and course expansion

- The Engineering Lab now starts with three audience paths: test design and automation, AI system evaluation, and quality leadership. The homepage links directly to the course and the strategy planner.
- The Test Design Lab lets a learner spend eight checks on a shipping decision table. The same conditions execute against a correct reference and six controlled faults. The starter detects one; a stronger suite detects all six without rejecting the correct control. These are authored faults, not results from a real service.
- The Automation Strategy Planner derives CI lanes and an editable team's test portfolio from the selected architecture and available evidence. It exports a plan, not measured cost or reliability claims.
- The Eval Evidence Handoff accepts a Trust Calendar replay without trusting stored scores. It recomputes bounded bundled cases, compares a separately supplied known-good result, and exports a decision brief with unresolved risks and an owner. Exercise outcomes never authorize a release.
- The course page separates the first two video modules from the fourteen standalone browser labs. It links to Lesson 5 and Lesson 6 companion exercises, without claiming that recordings have been published.
- Next deeper increment: versioned fixture authoring and safe import, a reusable check library and dataset-review flow, and parity evidence across the browser and local runner. The original private recordings are outside this repository.

Staged for the next portal release: evidence-handoff drafts are scoped to the selected case. A different request starts with its own blank or existing draft. Reopening the same fixture preserves its draft, without copying replay notes or changing the practice policy. The mobile Chromium regression reproduces the carryover on a3f62b2 and passes on the fix, including offline exports and valid replays. The integrated course-to-calendar-to-handoff smoke, Labs tests, static build and metadata checks also passed.

## Dataset Studio increment

The calendar dataset studio supports authoring bounded cases, explicit reference review, Development/Assessment isolation, layered checks, and deterministic JSON import/export. See [Dataset Studio](dataset-studio.md). The CLI and browser share the same engine. The starter is synthetic and includes an interpretation error that passes outcome checks only. This increment also includes 3448a10, which isolates handoff drafts.

Verification: 62 Tools, 67 Labs, and 27 Companion checks passed. Static build, scoped ESLint and SEO (34 indexed pages plus 404) passed. Chromium covered mobile keyboard, offline edit/review, split blockage, JSON round-trip, independent notes and exact browser/CLI report parity without post-load or external requests. Future work: additional fixture families, a reusable rule library, and field guide examples grounded in the real tools.

Staged for the next release: Dataset Studio exports the compact bytes validated under its 64 KiB cap, and requires a feasible interval before marking positive reference labels reviewed. The 40-case export/reimport and same-result Node replay passed in Chromium. Drafts and intentionally empty cases remain valid. All 158 automated tests, scoped ESLint, static build, and metadata checks passed.

## Eval Monitoring flagship

The homepage, Engineering Lab and course now link to a standalone monitoring replay. Three synthetic traffic windows are evaluated at four checkpoints. It separates the reviewed subset from the full window, links delayed reviews to unchanged event IDs, and attributes a later movement to mix versus within-group changes without asserting a cause. Each checkpoint’s JSON matches the local CLI. See [Eval Monitoring Lab](eval-monitoring.md). This release also includes the staged Dataset Studio export and review validation fixes.

Verification: 163 automated tests passed (62 Tools, 74 Labs, 27 Companion), plus scoped lint, static build and SEO for 35 indexed pages. Chromium confirmed the deliberate reveal, keyboard navigation and reset/offline workflows at 390px and 1280px, current-only downloads, CLI parity, dataset round-trip, and the course-to-handoff path.

## Guided AI Eval Project

The guided workflow joins check selection, prepared Development/Assessment cases, evaluation, and a decision brief. The versioned check IDs are reused by Dataset Studio and its Node runner; custom-suite exports reproduce the same report. A starter assessment passes under the selected outcome checks but remains inconclusive for a decision; adding the interpretation check flags the fixed authored fault. The optional exact deadline is a passing control. Linked from the homepage, Engineering Lab and course page. See [Guided AI eval](guided-eval.md).

Verification: 168 automated tests passed (62 Tools, 79 Labs, 27 Companion), scoped lint, static build and SEO for 36 pages. A 390px Chromium session verified keyboard selection, changing the assessment decision, Markdown export, identical Dataset Studio/CLI replay, and zero external/post-load requests. Re-ran offline dataset and handoff regression checks.

## Team AI Eval Workshop

The 30-minute facilitator kit at `/tools/eval-workshop` connects a team prediction, two real check runs on the same stored calendar evidence, and an evidence-linked decision. It includes role prompts, downloadable/printable guidance, identical starter and strengthened dataset rows, a case-level check citation, owner and next action. The exercise is separate from the existing release rehearsal. No live model, credentials, or public recording assets are involved.

Workshop verification: 172 automated tests passed (62 Tools, 83 Labs, 27 Companion). The static export and metadata checks cover 37 indexed pages. The 390px Chromium walkthrough verified keyboard controls, deliberate reveal, same rows in two downloaded suites, case-specific decision export and print, reset/import, and zero external or post-load requests. The existing guided workflow also passed.

## Quality Signals

The /signals release desk adds a filterable, static snapshot of the official releases for Playwright, Grafana k6, axe-core and Promptfoo. It links each project to an upgrade check and portal exercise, and includes a reusable dependency review worksheet and RSS. A twice-weekly Pages build refreshes the snapshot; an invalid upstream response leaves the most recent deployment intact. See [Quality Signals](../signals/README.md).

Verification: 180 tests (62 Tools, 83 Labs, 27 Companion, 8 Signals), static export and SEO for 38 pages. Chromium verified desktop and mobile filtering, anchors, the offline filter, RSS, and worksheet access.

## Find your next quality exercise

The Engineering Lab now recommends a starting exercise based on four jobs (design tests, evaluate AI, make a release decision, or improve a quality program) and two ways to use it (practice or team). Each path names the next step and the output worth keeping. The one-page Markdown plan downloads locally; selecting a path never contacts an API. Home links straight to the finder.

Verified all eight mappings against canonical pages, static export and metadata, and the actual keyboard flow at 390px and 1280px: launch from home, choose an AI team exercise, download its plan offline, and check the destination and evidence prompt. The full tool suite ran 63 checks.

## Visitor paths, file reads, and accessibility

The exercise finder and [Incident Room](https://hyperagiletesting.com/tools/incident-room) are live. The published Incident Room is an authored tabletop with two cases, replay comparisons and a browser-local response brief. No result claims are based on a live incident.

The local file-opening regression test reproduces a slow replay replacing a newer case selection on `a6410e7`. The fix limits each read to an existing byte cap and lets only the most recent request update the page. Manually selecting or editing a case, resetting the dataset, or choosing newer evidence supersedes a still-pending read. The browser retains the previous report after rejected data and never uses imported verdicts as evidence. Dataset Studio now links directly to Workshop materials and tells visitors which of its two downloads to import.

Verification commands after a production build and starting `npm run preview:static` on port 8872:

```sh
node tests/labs/import-order.browser.mjs
node tests/labs/portal-paths.browser.mjs
node tests/tools/portal-accessibility.browser.mjs
```

These scripts use Playwright Chromium and the accessibility script uses axe-core; install them in a test environment or pass their resolved paths through `LAB_PLAYWRIGHT` and `LAB_AXE`. An optional packaged Chromium can be supplied with `LAB_CHROMIUM`. The tests cover real file download and re-import, preserved offline edits and selected cases, course-to-replay navigation, and automated accessibility checks at 390 and 1280 pixels. Automated checks are not screen-reader testing or a conformance claim.

## From incident evidence to a regression

The [Urgent Inbox follow-up](https://hyperagiletesting.com/tools/incident-room#regression-replay)
runs an independently scored set of 100 authored routing cases. The displayed
91 → 94 change reproduces the teaching example's totals; the rows did not come
from a production incident. The original candidate blocks on three wrong
urgent destinations, the corrected one moves to staged review, and a missing
urgent destination holds. The eight urgent case outcomes are inspectable;
baseline and candidate artifacts can be loaded into the existing Regression
Workbench. The same engine exports both artifacts and a review brief from
Node. See [the tabletop instructions](../../workshops/incident-room/README.md).

### Repeat the urgent-route check in CI

The Incident Room links a downloadable Node starter and exports the practice
policy separately from observed destinations. The starter grades only the
eight required routes: confirmed wrong destinations block, missing records
hold, and eight verified routes clear this check for staged review. The
dedicated Inbox release gate rehearsal runs the CLI exit-code tests and checks
the kit against the browser's fixture. It is a synthetic repository check, not
an enforced production gate; no branch protection is changed.

## Judge Drift Lab

The [Judge Drift Lab](https://hyperagiletesting.com/tools/judge-drift) holds
the assistant replies and rubric fixed while comparing two grader versions.
An authored eight-case example separates agreement, approvals, and critical
false approvals. A bounded browser-local import accepts a narrow paired
report format; changed replies and missing grades are excluded from both
scores. The guide and Markdown brief are designed for a repeatable team
exercise. The report is advisory and does not validate human labels, prove
that a rubric was used, or establish live model performance.
