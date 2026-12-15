"use client";
import {useState} from "react";
import Link from "next/link";
import skills from "./catalog.json";
export default function Catalog(){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState("All");
 const [availability,setAvailability]=useState("All");
 const categories=["All",...Array.from(new Set(skills.map(s=>s.category))).sort()];
 const visible=skills.filter(s=>(category==="All"||s.category===category)&&(availability==="All"||s.status===availability)&&(s.name+" "+s.category+" "+s.slug).toLowerCase().includes(query.trim().toLowerCase()));
 const live=skills.filter(s=>s.status==="live").length;
 return <section className="mt-8" aria-label="Agent skill catalog">
 <p className="mb-4 text-sm text-ink-700">{live} available · {skills.length-live} under review · Snapshot: December 15, 2026 (UTC)</p>
 <div className="flex flex-wrap items-end gap-4">
 <label className="grid gap-1">Search skills<input className="min-h-11 rounded border border-ink-500 p-2" value={query} onChange={e=>setQuery(e.target.value)} placeholder="e.g. payment or judge"/></label>
 <label className="grid gap-1">Category<select className="min-h-11 rounded border border-ink-500 p-2" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
 <label className="grid gap-1">Availability<select className="min-h-11 rounded border border-ink-500 p-2" value={availability} onChange={e=>setAvailability(e.target.value)}><option value="All">All statuses</option><option value="live">Available at snapshot</option><option value="pending">Under review</option></select></label>
 <button type="button" className="min-h-11 rounded border px-3" onClick={()=>{setQuery("");setCategory("All");setAvailability("All");}}>Clear filters</button>
 </div>
 <p className="my-4" role="status">{visible.length} of {skills.length} skills</p>
 {visible.length===0&&<p className="text-sm">No matching skills. Try another search or clear filters.</p>}
 <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{visible.map(s=><article key={s.slug} className="rounded-lg border border-paper-line bg-white p-5"><p className="text-sm">{s.category} · {s.status==="live"?"Available at snapshot":"Under review"}</p><h2 className="mt-2 font-serif text-xl font-semibold"><Link className="underline" href={"/skills/"+s.slug}>{s.name}</Link></h2><p className="mt-2 text-sm">Free · v{s.version}</p></article>)}</div>
 </section>;
}
