import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import Workspace from "./workspace.jsx";

const path="/tools/test-design-lab";
const title="Test Design Lab";
export const metadata=buildMetadata({title,path,description:"Design a compact test suite, exercise shipping-rule boundaries, and see which known defects your checks miss."});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:title,path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Engineering Lab · Test design</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">The checkout team is changing its shipping rules. What’s the smallest set of checks you’d trust to catch a bad fee? Build a suite, then run it against a correct implementation and six deliberately broken versions.</p>
        <p className="mt-4 text-sm text-mist-300">Fictional example · Exercises run locally · No model or account needed</p>
        <a href="/tools/green-test-trap" className="mt-4 inline-flex min-h-11 items-center font-semibold text-gold-400 underline underline-offset-4">Try a test that passes for the wrong reason</a>
      </Container>
    </section>
    <Container className="py-10 sm:py-12"><Workspace/></Container>
  </>;
}
