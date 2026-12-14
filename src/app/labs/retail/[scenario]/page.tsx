import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { buildMetadata } from "@/lib/metadata";
import RetailLab from "@/labs/RetailLab";

const cases = [
  { scenario: "inventory", title: "Was stock counted twice?",
    description: "A warehouse sends a jacket restock by file and API. Change the quantity and compare event IDs to decide how many jackets the store can sell." },
  { scenario: "renewal", title: "One renewal, two shipments?",
    description: "A subscription request timed out. Trace the retry through orders, payments and fulfillment. Decide whether the customer could receive a second shipment." },
];

type Props = { params: Promise<{scenario:string}> };
export const dynamicParams = false;

export function generateStaticParams() {
  return cases.map(({scenario}) => ({scenario}));
}

async function details({params}: Props) {
  const {scenario} = await params;
  const entry = cases.find(item => item.scenario === scenario);
  if (!entry) notFound();
  return {...entry, path: "/labs/retail/" + scenario};
}

export async function generateMetadata(props: Props) {
  const {path,title,description} = await details(props);
  return buildMetadata({path,title,description});
}

export default async function Page(props: Props) {
  const {path,title,description,scenario} = await details(props);
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Labs",path:"/labs"},{name:title,path}])}/>
    <header className="bg-charcoal-950 text-paper">
      <Container className="pt-8 sm:pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <a className="font-semibold text-gold-300 underline underline-offset-4" href="/labs#retail">Retail QE labs</a>
          <span className="text-mist-300">Fictional records · Runs in your browser</span>
        </div>
        <h1 className="mt-5 font-serif text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 max-w-3xl text-lg leading-relaxed text-mist-300">{description}</p>
        <nav className="mt-5 flex flex-wrap gap-x-7" aria-label="Retail exercises">
          {cases.map(item=><a key={item.scenario} href={"/labs/retail/"+item.scenario}
            aria-current={scenario===item.scenario?"page":undefined}
            className="border-b-4 border-transparent py-3 font-semibold text-mist-300 hover:text-paper aria-[current=page]:border-gold-400 aria-[current=page]:text-gold-300">
            {item.scenario==="inventory"?"Inventory replay":"Subscription retry"}
          </a>)}
        </nav>
      </Container>
    </header>
    <Container className="py-7 sm:py-9">
      <RetailLab key={scenario} scenario={scenario}/>
    </Container>
  </>;
}
