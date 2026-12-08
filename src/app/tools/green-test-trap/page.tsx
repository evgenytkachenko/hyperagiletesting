import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import Trap from "./trap.jsx";

const path = "/tools/green-test-trap";
const title = "The Green Test Trap";
export const metadata = buildMetadata({title, path, description:"Run one return policy against a UI fixture and a sample service. See how a generated test can agree with incorrect behavior."});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:title,path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Engineering Lab · Test design</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">The generated test is green. A customer who should be able to return an item is turned away. Where did the test get its answer?</p>
        <p className="mt-4 text-sm text-mist-300">Fictional scenario · No live store, model or account</p>
      </Container>
    </section>
    <Container className="py-10 sm:py-12"><Trap/></Container>
  </>;
}
