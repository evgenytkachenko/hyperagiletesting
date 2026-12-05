import Link from "next/link";
import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { DecisionChallenge } from "./challenge";
import { buildRounds } from "./policy.mjs";
import quietCanary from "../../../../tools-src/rollout/fixtures/not-enough-traffic.json";

export const metadata = buildMetadata({
  title: "Would You Widen? The Quiet Canary",
  description: "Make a rollout decision before seeing the answer. This fictional checkout exercise separates a traffic threshold from an urgent signal and a failed required check.",
  path: "/companion/challenge",
});

const link = "font-semibold underline decoration-gold-600 decoration-2 underline-offset-4";

export default function ChallengePage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Book Companion", path: "/companion" },
        { name: "Would You Widen?", path: "/companion/challenge" },
      ])} />
      <PageHeader
        eyebrow="Would You Widen? · December 2026 edition"
        title="The quiet canary"
        intro="You’re deciding whether to widen a checkout release. The first readings are quiet, but what would change your call? Make three decisions using different versions of the same checkpoint."
      >
        <Link href="/companion" className="mt-6 inline-block font-semibold text-gold-300 underline underline-offset-4">
          Back to the book companion
        </Link>
      </PageHeader>

      <Container className="py-10 sm:py-14">
        <DecisionChallenge rounds={buildRounds(quietCanary)} />
        <noscript>
          <p className="mt-6 max-w-2xl rounded-lg border border-paper-line bg-paper-dim p-4 text-ink-900">
            Turn on JavaScript to make a prediction and see the feedback. The exercise uses fictional
            evidence and does not change a release.
          </p>
        </noscript>
        <section className="mt-12 max-w-3xl border-t border-paper-line pt-8" aria-labelledby="takeaway-heading">
          <h2 id="takeaway-heading" className="font-serif text-2xl font-semibold">Take it to your team</h2>
          <p className="mt-3 leading-relaxed text-ink-700">
            Before the next rollout, write down the evidence needed to widen, who investigates an early
            warning, and which independently checked signal can stop the release.
          </p>
          <ul className="mt-5 space-y-3">
            <li><Link href="/tools/rollout-lab" className={link}>Practice a complete rollout in the Rollout Lab</Link></li>
            <li><a href="/companion-assets/production-follow-up.md" download className={link}>Download the production follow-up template (Markdown)</a></li>
            <li><Link href="/book#inside-the-book" className={link}>Read alongside Chapter 11: Metrics, Quality Signals, and Learning Loops</Link></li>
          </ul>
        </section>
      </Container>
    </>
  );
}
