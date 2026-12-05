# Hyper-Agile Testing Book Companion

The companion is a free, static entry point into the book's operating model. It does not require an account, API key, or an AI model.

| Reader task | Route | What stays with the reader |
| --- | --- | --- |
| Make a validation plan | `/companion/plan` | Editable Markdown with checks, evidence, ownership, and pause criteria |
| See the whole Quality Loop | `/companion/checkout` | A fictional checkout case and two authored CI-report files that can be loaded into Release Confidence Brief |
| Practice a rollout judgment | `/companion/challenge` | One scenario with three decisions and a link to the production follow-up template |
| Use the vocabulary in a review | `/companion/field-guide` | Searchable terms, four practice decisions, and Markdown / JSON exports |
| Download blank templates | `/companion#templates` | Validation plan, release decision, and production follow-up |

The checkout walkthrough is one fictional release (`checkout-v27`), but the pre-release reports are authored practice files, and the public tool's built-in CI example is separate. Learners import the walkthrough's files manually. A skipped test and a rollout failure are not proof of causation.

## Add another decision edition

Choose one meaningful tradeoff rather than another tool. Write a short fictional brief, make a decision possible before the reveal, and keep the expected output tied to replayed evidence. Link to a chapter and give the reader a template or concrete team action. Keep older editions accessible when adding a new edition. Do not imply that a launch cadence is automated or guaranteed.

The December 2026 case distinguishes three facts: a small cohort cannot clear the rule to widen; an alarming observation requires escalation despite insufficient traffic; and a failed independent mandatory check changes the recommendation. It uses the existing Rollout Lab evaluator. Treat real policies, severe-event playbooks, reporting windows, and reference cohorts as organization-specific.

## Verification

Run `npm run test:companion`, `npm run test:labs`, `npm run test:tools`, `npm run build`, and `npm run check:seo`. The optional Chromium integration script is `tests/companion/browser-check.mjs`. Run it against the exported site with `COMPANION_PLAYWRIGHT` and `COMPANION_CHROMIUM` pointing to the Playwright Core and Sparticuz Chromium entry points. `COMPANION_AXE` can point to axe.min.js.

The planner and challenge do not save or submit inputs. Marketing pages link to the companion with full-document navigation so their analytics runtime cannot carry into the companion. Direct requests to the companion skip the marketing tag as well.
