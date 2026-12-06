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

Not deployed. Publish only from a verified branch through the existing Pages workflow after the release gates for the intended scope pass. To roll back a published increment, revert its release commit on main and verify the Pages build and affected public routes again. Do not replace historic public data or instructor artifacts.

## Validation of this increment

- Node: 62 tools + 45 Labs + 27 Companion tests (134 total), in addition to the 21 starter controls re-run independently.
- Static production build and metadata/sitemap checks passed (30 indexed pages and the 404; existing tool previews remain non-indexed).
- Headless Chromium: all 14 existing browser labs; platform hub; keyboard/offline calendar replay including a tampered verdict; threshold workload at mobile width; hidden/revealed Lesson 6 projection at desktop and mobile; release workspace, QE simulation and maturity assessment. Checks include no external requests from the tested sessions, and zero post-load requests during the strict interaction exercises. Not cross-browser or assistive-technology certification.
- Targeted ESLint and TypeScript checks passed. Network testing applies to the lab interactions, not the existing site's marketing pages or site-wide external links.
