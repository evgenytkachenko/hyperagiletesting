import Link from "next/link";
import { CtaButton } from "@/components/CtaButton";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { CheckoutHttpEvidence } from "./http-evidence";
import { evidenceContext, k6Fixture, playwrightFixture } from "./evidence.mjs";

export const metadata = buildMetadata({
  title: "Follow a Checkout Change from Intent to Rollback",
  description:
    "Work through a fictional checkout release in the Hyper-Agile Testing book companion. Define duplicate-order protections, review synthetic test evidence, make a rollout call, and turn the findings into next-release tests.",
  path: "/companion/checkout",
});

const stages = [
  ["promise", "Define the promise"],
  ["plan", "Choose what to test"],
  ["evidence", "Review the evidence"],
  ["rollout", "Make the rollout call"],
  ["follow-up", "Carry the learning forward"],
] as const;

const link = "font-semibold underline decoration-2 underline-offset-4";
const title = "font-serif text-2xl font-semibold sm:text-3xl";
const prose = "mt-4 max-w-3xl leading-relaxed text-ink-700";
const record = "mt-6 max-w-3xl border-l-4 border-gold-600 bg-white px-5 py-4 text-ink-900";
const badge = "mb-2 block text-sm font-semibold uppercase tracking-wide text-ink-700";
const artifact = "inline-flex min-h-11 items-center rounded-lg border border-ink-700 px-4 py-2 text-sm font-semibold hover:bg-paper-dim";
const jsonDownload = (data: unknown) => `data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(data, null, 2))}`;

export default function CheckoutCompanionPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Book Companion", path: "/companion" },
        { name: "Checkout Release Walkthrough", path: "/companion/checkout" },
      ])} />

      <PageHeader
        eyebrow="Book companion · Worked example"
        title="Follow one checkout change from intent to rollback"
        intro="A customer taps Place order. The connection drops before they see a confirmation, so they try again. Can we make sure the retry doesn’t create a second order or payment?"
      >
        <p className="mt-6 text-sm font-semibold text-gold-300">
          Fictional release checkout-v27 · No real payments or deployments
        </p>
      </PageHeader>

      <CheckoutHttpEvidence />

      <Section size="compact" tone="dim" as="div">
        <nav aria-label="Checkout walkthrough steps">
          <ol className="grid gap-y-2 sm:grid-cols-2 lg:grid-cols-5">
            {stages.map(([id, label], i) => (
              <li key={id}>
                <a href={`#${id}`} className="flex min-h-11 items-center gap-2 rounded-md px-2 py-2 font-semibold hover:bg-white">
                  <span className="text-sm text-ink-700">{String(i + 1).padStart(2, "0")}</span>
                  <span className="underline underline-offset-4">{label}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </Section>

      <Section size="compact" id="promise" ariaLabelledby="checkout-promise">
        <p className={badge}>01 · Product intent</p>
        <h2 id="checkout-promise" className={title}>Write a promise the team can check</h2>
        <p className={prose}>
          The change makes order submission <strong>idempotent</strong>. A retry of the
          same checkout attempt must not create another order or capture another payment.
          The customer should receive the original confirmation even if their first response
          never arrived. A different checkout attempt must still be able to place its own order.
        </p>
        <p className={record}><strong>Carry forward · R-01:</strong> Create at most one order and
          one payment capture per checkout attempt. Reuse the original confirmation on retry.
        </p>
      </Section>

      <Section size="compact" tone="dim" id="plan" ariaLabelledby="checkout-plan">
        <p className={badge}>02 · Risk and validation</p>
        <h2 id="checkout-plan" className={title}>Match the checks to the cost of being wrong</h2>
        <p className={prose}>
          A flag can stop more exposure, but it cannot undo an order or refund a payment.
          The planner suggests expanded pre-release validation because duplicate charges can
          affect customers financially. Later, the fictional Rollout Lab uses its preset elevated
          telemetry policy. Here, test the boundary where a request succeeds on the server and fails
          on the customer’s device.
        </p>
        <ul className="mt-4 max-w-3xl list-disc space-y-2 pl-6 leading-relaxed text-ink-700">
          <li>Repeat a request after the server records an order but the client loses the response.</li>
          <li>Send two submissions concurrently with the same checkout key; inspect orders and payment captures, not just response codes.</li>
          <li>Check that two independent purchases still create two distinct orders.</li>
          <li>On Android, interrupt the connection, put the app in the background, and resume before retrying.</li>
        </ul>
        <p className={record}><strong>Carry forward · V-01:</strong> Record the order and payment
          outcomes for R-01, the devices covered, and what remains untested.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <CtaButton href="/companion/plan?example=checkout" size="compact">Load checkout in the planner</CtaButton>
          <a className={link} href="/companion-assets/validation-plan.md" download>Download validation plan template</a>
        </div>
      </Section>

      <Section size="compact" id="evidence" ariaLabelledby="checkout-evidence">
        <p className={badge}>03 · CI evidence</p>
        <h2 id="checkout-evidence" className={title}>Find the gap in a seemingly green run</h2>
        <p className={prose}>
          The two <strong>authored practice files</strong> below are shaped like reports from
          Playwright and k6. They were not generated by running tests. Three
          functional checks pass, but Android background and resume is skipped. The
          performance summary is within the supplied thresholds, but there is no
          comparable baseline. Neither fact proves that Android customers can safely retry.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a className={artifact} href={jsonDownload(playwrightFixture)} download="checkout-v27-authored-playwright.json">Download authored Playwright JSON</a>
          <a className={artifact} href={jsonDownload(k6Fixture)} download="checkout-v27-authored-k6.json">Download authored k6 JSON</a>
        </div>
        <p className={prose}>
          Open <Link className={link} href="/tools/release-confidence">Release Confidence Brief</Link>.
          Load the downloads into <strong>Current Playwright report</strong> and <strong>Current k6 summary</strong>,
          then select <strong>Build release brief</strong>. Optional context: {evidenceContext}. The files are not
          imported automatically. The tool’s built-in sample is a separate exercise.
        </p>
        <p className={record}><strong>Carry forward · E-01:</strong> Keep the brief and explicitly
          name the missing Android check. In practice, fill the gap or document who accepts it
          before the pilot. The fictional pilot below is for learning, not an approval based on E-01.
        </p>
      </Section>

      <Section size="compact" tone="dim" id="rollout" ariaLabelledby="checkout-rollout">
        <p className={badge}>04 · Release decision</p>
        <h2 id="checkout-rollout" className={title}>At 25%, error rates look fine overall. Would you widen?</h2>
        <p className={prose}>
          Open <Link className={link} href="/tools/rollout-lab">Rollout Lab</Link> and
          start with <strong>The green dashboard</strong>. Clear the 5% checkpoint to reach 25%.
          The pooled candidate error rate at 25% is <strong>0.55%</strong>. Look at the individual
          groups before deciding whether to advance, hold, or roll back.
        </p>
        <details className="mt-6 max-w-3xl rounded-lg border border-paper-line bg-white p-4 sm:p-6">
          <summary className="cursor-pointer py-2 font-semibold">Reveal the decision and why</summary>
          <p className="mt-4 leading-relaxed text-ink-700">
            <strong>Roll back under this fictional policy.</strong> Android reports <strong>3.00%
            (12 of 400)</strong> versus <strong>0.25% (1 of 400)</strong> in its control.
            That is a 2.75 percentage-point increase. It exceeds both the 1% maximum
            error rate and the 0.50 percentage-point maximum increase for each group.
            A healthy pooled rate does not override either limit.
          </p>
          <p className="mt-4 leading-relaxed text-ink-700">
            The receipt supports a rollout decision, not a root cause. It does not prove customers
            were charged twice, that Android resume caused the failures, or that the checkout change caused them.
          </p>
        </details>
        <p className={record}><strong>Carry forward · D-01:</strong> Download the decision receipt or
          handoff note in Rollout Lab. Record the checkout release lead as decision owner and the
          on-call engineer as the person following the affected group.</p>
        <a className={`mt-4 inline-block ${link}`} href="/companion-assets/release-decision.md" download>Download release decision template</a>
      </Section>

      <Section size="compact" id="follow-up" ariaLabelledby="checkout-follow-up">
        <p className={badge}>05 · Production learning</p>
        <h2 id="checkout-follow-up" className={title}>Turn the evidence gap into a test for the next release</h2>
        <p className={prose}>
          First confirm that the rollback took effect and see whether Android errors return toward control.
          The on-call engineer then compares Android error categories, app versions, and request paths, and
          checks order and payment records for actual duplicates. The skipped case is worth investigating,
          but it stays a hypothesis until the evidence supports it.
        </p>
        <p className={prose}>
          Add a reliable Android lost-response-and-resume check to the next validation plan.
          If the investigation identifies a different cause, add a regression case for that cause too.
          Before the next pilot, confirm who reviews the Android signal and who can pause or roll back.
        </p>
        <p className={record}><strong>Carry forward · L-01:</strong> Write down what was observed, what
          remains unknown, and the condition that closes the follow-up. Link the new test to R-01 and
          keep the next rollout’s cohort evidence separate from this one.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <a className={link} href="/companion-assets/production-follow-up.md" download>Download production follow-up template</a>
          <Link className={link} href="/book#inside-the-book">Read alongside Chapters 3, 5, 8, and 11</Link>
          <Link className={link} href="/companion">Back to the book companion</Link>
          <a href="/companion-assets/checkout-v27-workshop.zip" className={link} download>Download the offline checkout workshop</a>
        </div>
      </Section>
    </>
  );
}
