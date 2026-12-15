import {JsonLd} from "@/components/JsonLd";
import {breadcrumbJsonLd} from "@/lib/jsonld";
import {notFound} from "next/navigation";
import Link from "next/link";
import {buildMetadata} from "@/lib/metadata";
import skills from "../catalog.json";
export function generateStaticParams(){return skills.map(s=>({slug:s.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const s=skills.find(x=>x.slug===slug);if(!s)return {};return buildMetadata({title:s.name,description:s.name+": free agent skill for "+s.category,path:"/skills/"+slug})}
export default async function SkillPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const s=skills.find(x=>x.slug===slug);if(!s)notFound();return <article className="mx-auto max-w-3xl px-5 py-12"><JsonLd data={breadcrumbJsonLd([{name:"Home",path:"/"},{name:"AI Agent Skills",path:"/skills"},{name:s.name,path:"/skills/"+slug}])}/><Link href="/skills" className="underline">Back to skills</Link><h1 className="mt-6 font-serif text-4xl font-semibold">{s.name}</h1><p className="mt-4">{s.category} · Free · v{s.version}</p><p className="mt-4">{s.status==="live"?"Available at catalog snapshot.":"Under marketplace review at catalog snapshot."}</p>{s.status==="live"&&<a className="mt-5 inline-block rounded bg-charcoal-950 px-5 py-3 text-paper" href={s.url}>View documentation and install on Agensi</a>}<h2 className="mt-8 font-serif text-2xl">Using this skill</h2><p className="mt-3">Review the listing instructions, provide sanitized evidence, and verify findings against original artifacts. Do not treat agent output as release certification.</p><Link className="mt-6 inline-block underline" href="/tools">Explore engineering tools</Link></article>}
