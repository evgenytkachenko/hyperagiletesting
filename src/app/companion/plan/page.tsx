import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import { ValidationPlanner } from "./validation-planner";

export const metadata = buildMetadata({
  title: "Risk-Based Validation Planner",
  description: "Bring a change and leave with a validation plan: checks, evidence, release ownership and when to pause. A free Hyper-Agile Testing book companion tool.",
  path: "/companion/plan",
});

export default function PlannerPage() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Book Companion", path: "/companion" },
        { name: "Validation Planner", path: "/companion/plan" },
      ])} />
      <PageHeader
        eyebrow="Hyper-Agile Testing · Book companion"
        title="Bring a change. Leave with a validation plan."
        intro="Answer a few questions about reach, impact and recovery. Get a starting plan your team can review before exposing the change to customers."
      >
        <p className="mt-5">
          <Link prefetch={false} href="/companion" className="font-semibold text-gold-300 underline underline-offset-4">
            Back to the book companion
          </Link>
        </p>
      </PageHeader>
      <Section size="compact" as="div">
        <ValidationPlanner />
      </Section>
    </>
  );
}
