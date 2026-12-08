import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import {CostExercise} from "./cost-exercise";
import Handoff from "./handoff-ui.jsx";

const path = "/tools/eval-evidence-handoff";
const title = "Eval Evidence Handoff";
export const metadata = buildMetadata({title,path,description:"Turn a reproducible Trust Calendar replay into an evidence-linked practice release brief."});

export default function Page(){
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:title,path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Engineering Lab · Release decisions</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">The calendar offered a time that fits. The interpretation may still be wrong. Decide what evidence you need before handing this example to a release reviewer.</p>
        <p className="mt-4 text-sm text-mist-300">Authored examples · No live model · No actual release approval</p>
        <a href="#cost-per-task" className="mt-4 inline-flex min-h-11 items-center font-semibold text-gold-400 underline underline-offset-4">Try the cost-per-task exercise ↓</a>
      </Container>
    </section>
    <Container className="space-y-12 py-10 sm:py-12"><Handoff/><CostExercise/></Container>
  </>;
}
