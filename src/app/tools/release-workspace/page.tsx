import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import Workspace from "./workspace.jsx";

const path="/tools/release-workspace";
const title="Release Decision Workspace";
export const metadata=buildMetadata({title,path,description:"Inspect release evidence, change a policy, and defend a rollout recommendation using a fictional example."});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Tools",path:"/tools"},{name:title,path}])}/>
    <section className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-12 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Engineering Lab · Release decisions</p>
        <h1 className="mt-4 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-mist-300">The pickup team wants to pilot a reservation change. CI is green, but one of the checks may be for yesterday’s build. Decide which results count, then say what you’d do next.</p>
        <p className="mt-4 text-sm text-mist-300">Fictional evidence · Runs locally in your browser · Does not deploy anything</p>
      </Container>
    </section>
    <Container className="py-10 sm:py-12"><Workspace/></Container>
  </>;
}
