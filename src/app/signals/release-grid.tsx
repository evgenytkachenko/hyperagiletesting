"use client";

import {useState} from "react";
import s from "./signals.module.css";

export type Source = {
 repo: string; name: string; topic: string; what: string; check: string; tool: string; toolName: string;
};
export type Entry = {repo: string; version: string; published: string; url: string};
const fmt = new Intl.DateTimeFormat("en-US",{dateStyle:"medium",timeZone:"UTC"});
export const sourceAnchor = (repo:string) => repo.toLowerCase().replace("/", "-");

export function ReleaseGrid({sources, entries}: {sources:Source[]; entries:Entry[]}) {
 const [topic,setTopic] = useState("All topics");
 const matching = topic==="All topics" ? entries : entries.filter(entry => sources.some(source=>source.repo===entry.repo&&source.topic===topic));
 return <section aria-labelledby="releases-title" id="releases" className={s.section}>
   <div className={s.sectionHead}>
    <div><p className={s.kicker}>Official sources</p><h2 id="releases-title">Tool release watch</h2><p>Up to three recent stable releases per project. Read the maintainer’s notes, then choose what to verify in your own pipeline.</p></div>
    <div className={s.filter}><label htmlFor="signal-topic">Filter by topic</label><select id="signal-topic" value={topic} onChange={e=>setTopic(e.target.value)}>
      <option>All topics</option>{sources.map(source=><option key={source.repo}>{source.topic}</option>)}
    </select></div>
   </div>
   <p className={s.count} role="status">{matching.length} {matching.length===1?"release":"releases"}</p>
   {matching.length ? <ul className={s.releases}>{matching.map(entry=>{
     const source=sources.find(source=>source.repo===entry.repo);
     if(!source) return null;
     return <li className={s.release} key={entry.url}>
      <p className={s.dateline}><span>{source.topic}</span><time dateTime={entry.published}>{fmt.format(new Date(entry.published))}</time></p>
      <h3>{source.name} <span>{entry.version}</span></h3>
      <p>{source.what}</p>
      <div className={s.links}><a href={entry.url}>Official release notes<span className="sr-only"> for {source.name} {entry.version}</span> <span aria-hidden="true">↗</span></a><a href={"#"+sourceAnchor(source.repo)}>Upgrade check<span className="sr-only"> for {source.name}</span> ↓</a></div>
     </li>;
    })}</ul> : <p>No stable releases for this topic in the current snapshot.</p>}
 </section>;
}
