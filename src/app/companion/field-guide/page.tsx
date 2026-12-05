import { JsonLd } from "@/components/JsonLd";
import { PageHeader } from "@/components/PageHeader";
import { Section } from "@/components/Section";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import guide from "./guide.json";
import { FieldGuide } from "./guide-client";

export const metadata = buildMetadata({
  title:"Hyper-Agile Quality Field Guide",
  description:"A searchable guide to quality engineering, AI evals, and rollout decisions. Learn each term with a real review question and a fictional practice case.",
  path:"/companion/field-guide",
});
export default function FieldGuidePage() {
  const jump="inline-flex min-h-11 items-center rounded-md border border-mist-400 px-3 py-1.5 text-sm font-semibold text-paper hover:bg-charcoal-700";
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Book Companion",path:"/companion"},{name:"Field Guide",path:"/companion/field-guide"}])}/>
    <PageHeader eyebrow="Hyper-Agile Testing · Book Companion" title="Hyper-Agile Quality Field Guide"
      intro="Learn the vocabulary you’ll hear in a release review or an AI eval discussion. For each term, see what it means, what it doesn’t tell you, and the question worth asking next.">
      <nav aria-label="Field guide shortcuts" className="mt-6 flex flex-wrap gap-3">
        <a className={jump} href="#find">Find a term</a>
        <a className={jump} href="#quick-decisions">Practice four decisions</a>
        <a className={jump} href="/companion-assets/quality-field-guide.md" download>Download Markdown</a>
        <a className={jump} href="/companion-assets/quality-field-guide.json" download>Download JSON</a>
      </nav>
      <p className="mt-5 text-sm text-mist-300">{guide.terms.length} terms. Search and practice in your browser. No account or API key.</p>
    </PageHeader>
    <Section size="compact" as="div">
      <FieldGuide />
      <section className="mt-12 border-t border-paper-line pt-6" aria-labelledby="references-heading">
        <h2 id="references-heading" className="font-serif text-2xl font-semibold">Read more</h2>
        <p className="mt-3 leading-relaxed text-ink-700">Start with <a className="font-semibold underline" href="/book#inside-the-book">Chapters 3, 7, and 11</a> for risk, AI-assisted quality, and quality signals. The cards above use original examples; these references go deeper into the methods.</p>
        <ul className="mt-4 space-y-2">
          {guide.sources.map(item=><li key={item.url}><a className="font-semibold underline underline-offset-4" href={item.url}>{item.name}</a></li>)}
        </ul>
        <p className="mt-5"><a className="font-semibold underline" href="/companion">Back to the Book Companion</a></p>
      </section>
    </Section>
  </>;
}
