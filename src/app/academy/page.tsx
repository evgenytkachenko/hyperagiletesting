import {Container} from "@/components/Container";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {buildMetadata} from "@/lib/metadata";
import tracks from "./tracks.json";
import TrackChecklist from "./track-checklist";
const path="/academy";
export const metadata=buildMetadata({title:"Hyper-Agile Testing Academy",description:"Four free self-paced learning paths for AI trust, test automation, retail reliability and quality engineering leadership.",path});
export default function Academy(){return <>
<JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"Academy",path}])}/>
<header className="bg-charcoal-950 text-paper"><Container className="py-12 sm:py-16"><p className="text-sm font-semibold uppercase tracking-wide text-gold-400">Hyper-Agile Testing · Academy</p><h1 className="mt-3 font-serif text-4xl font-semibold sm:text-5xl">Learn by producing evidence</h1><p className="mt-4 max-w-3xl text-lg text-mist-300">Four free, self-paced learning paths connect the course, existing practice labs and working tools. Choose the work you want to get better at and keep a record of what you can demonstrate.</p></Container></header>
<Container className="space-y-8 py-10"><p className="max-w-3xl text-ink-700">No enrollment, payment, or account required. Check off exercises as you complete them and download your learning checklist. The checklist is a self-assessment, not a credential or independent certification.</p><nav aria-label="Learning paths" className="flex flex-wrap gap-4">{tracks.map(t=><a key={t.id} href={"#"+t.id} className="font-semibold underline underline-offset-4">{t.title}</a>)}</nav><TrackChecklist/><p className="text-sm text-ink-700">Looking for reusable workflows? <a className="font-semibold underline" href="/skills">Browse agent skills</a>. For source and reproducible examples, <a className="font-semibold underline" href="/projects">explore projects</a>.</p></Container></>}
