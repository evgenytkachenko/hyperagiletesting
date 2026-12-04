# Hyper-Agile Labs review

The site now includes ten browser exercises, a course map through L38, and replayable learner exports. Only L01–L10 have live exercise screens. L11–L38 are mapped future lessons.

- Lesson 1 uses an authored 4–5 p.m. practice block and computed suggestions. “After 3” starts at 15:00; “after my last meeting” starts at 17:00; “by 3” starts at 09:00. The first and third requests produce PASS / FAIL / PASS across independent format, interpretation, and outcome checks.
- Lesson 2 reruns the calendar logic over ten stored Llama 3.2 3B interpretations and compares against the original observed slots, not live inference. The fixed fixture reproduces all ten saved lists.
- Lessons 3–8 provide a deadline boundary exercise, shape/meaning distinction, trace annotations, a dataset editor, typed assertions, evidence-backed rubric practice, and controls/mutations. The Python export is starter code for named slot operators; it does not run in the browser.
- Lessons 9–10 use authored datasets to demonstrate mix effects, rates, distributions, Wilson intervals, a separately labeled zero-failure bound, and a seeded simulation.
- Save/restore is local and explicit. Exported results are recomputed on import. Fingerprints are for reproduction, not tamper-proof attestations or certificates.

## Run from the project

1. npm ci
2. npm run build
3. npm run preview:static
4. Open http://127.0.0.1:8794/labs. Direct example: http://127.0.0.1:8794/labs/trust-calendar#L01-presentation.

## Review commands

- npm run test:labs
- TZ=Pacific/Auckland LANG=de_DE.UTF-8 npm run test:labs
- npm run validate:scenario
- npm run check:seo (after the static build)
- npm run lint (the pre-existing in-practice CtaButton warning is unrelated)
- For browser checks, install your local Playwright tooling separately and set LAB_PLAYWRIGHT to its module path (default playwright-core). If Playwright uses a bundled Chromium package, set LAB_CHROMIUM to its module path. Start the preview, and run node tests/labs/browser-check.mjs. LAB_URL optionally overrides the base.

Integrated review exercised all ten lessons in Chromium, including offline after load, desktop keyboard interaction, mobile-width and alternate locale/timezone, direct links, tampered verdict import, and deterministic re-export. No interactive POST requests or requests to external domains were seen in the browser check. The existing marketing tag is suppressed on lab routes. These checks do not assert Safari/Firefox parity or full accessibility conformance. Scenario authoring currently uses the validated fixture CLI and source review, not a graphical author editor. No production deployment or remote changes.
