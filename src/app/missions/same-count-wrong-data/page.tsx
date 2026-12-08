import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import Mission from "./mission";

const path="/missions/same-count-wrong-data";
const title="Same Count, Wrong Data";
export const metadata=buildMetadata({title,path,description:"Play a short migration rehearsal. Choose two checks, compare equal row counts with key-level evidence, and decide which stores can switch safely."});

export default function Page(){
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Quality Missions",path:"/missions"},{name:title,path}])}/>
    <header className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-9 sm:py-14">
        <a href="/missions" className="inline-flex min-h-11 items-center font-semibold text-gold-300 underline underline-offset-4">← Quality Missions</a>
        <p className="mt-2 text-xs font-bold uppercase tracking-widest text-gold-400">Mission 02 / Data migration</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-mist-300">Two stores are moving customer pickup records to a new system. Both systems report 100 rows. You have time for two checks before deciding whether to switch.</p>
      </Container>
    </header>
    <Container className="py-8 sm:py-10"><Mission/></Container>
  </>;
}
