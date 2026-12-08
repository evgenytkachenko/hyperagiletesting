import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import Mission from "./mission";

const path = "/missions/twenty-minute-release";
const title = "The 20-Minute Release";
export const metadata = buildMetadata({title,path,description:"Play a branching release review. Spend a limited test budget, weigh checkout evidence, and compare your decision on a replay."});

export default function Page() {
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Quality Missions",path:"/missions"},{name:title,path}])}/>
    <header className="border-b border-charcoal-line bg-charcoal-950 text-paper">
      <Container className="py-10 sm:py-14">
        <a href="/missions" className="inline-flex min-h-11 items-center font-semibold text-gold-300 underline underline-offset-4">← Quality Missions</a>
        <div className="mt-2 grid items-end gap-5 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-gold-400">Mission 01 / Release decisions</p>
            <h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-xl text-lg text-mist-300">You have two checks left before the release review. A customer could be charged twice. Which checks deserve the time?</p>
          </div>
          <aside className="rounded-xl border border-charcoal-line bg-charcoal-900 p-4">
            <p className="font-serif text-xl font-semibold">Checkout 28</p>
            <p className="mt-1 text-sm text-mist-300">Fictional rehearsal · No real deployments or charges</p>
          </aside>
        </div>
      </Container>
    </header>
    <Container className="py-7 sm:py-10"><Mission/></Container>
  </>;
}
