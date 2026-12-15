import {buildMetadata} from "@/lib/metadata";
import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import Catalog from "./catalog";
export const metadata=buildMetadata({title:"AI Agent Skills",description:"Explore free quality engineering agent skills for automation, retail, healthcare and AI evaluation.",path:"/skills"});
export default function SkillsPage(){return <section className="mx-auto max-w-6xl px-5 py-12"><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"AI Agent Skills",path:"/skills"}])}/><h1 className="font-serif text-4xl font-semibold">AI Agent Skills</h1><p className="mt-4 max-w-2xl text-lg">Reusable workflows for quality engineers. Explore the catalog and open approved listings on Agensi. Status reflects the catalog snapshot, not a live marketplace check.</p><Catalog/><p className="mt-8">Use synthetic or sanitized evidence. Marketplace approval does not establish production readiness or live agent compatibility.</p></section>}
