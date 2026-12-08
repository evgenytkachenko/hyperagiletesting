import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import DiffWorkspace from "./workspace";

const path = "/tools/release-evidence-diff";
const title = "Release Evidence Diff";
export const metadata = buildMetadata({
  title, path, description: "Compare two release reports and find green checks that don't apply to the candidate build. Runs in your browser or CI.",
});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Tools", path: "/tools" }, { name: title, path }])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Engineering Lab · Release evidence</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">The check passed. Did it pass on the build you’re about to release? Compare two reports against the checks and environments you actually need.</p>
        <p className="mt-5 text-sm text-mist-300">No account · Files stay in this browser · No releases are approved here</p>
      </Container>
    </section>
    <Container className="py-10 sm:py-12"><DiffWorkspace/></Container>
  </>;
}
