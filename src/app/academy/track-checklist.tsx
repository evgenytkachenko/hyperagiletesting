"use client";
import {useSyncExternalStore} from "react";
import tracks from "./tracks.json";
const storageKey = "hyper-agile-academy:checklist:v1";
const empty = "[]";
const listeners = new Set<() => void>();
let inPageProgress: string | undefined;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function readProgress() {
  if (inPageProgress !== undefined) return inPageProgress;
  try {
    return window.sessionStorage.getItem(storageKey) ?? empty;
  } catch {
    return empty;
  }
}
function writeProgress(ids: Set<string>) {
  const value = JSON.stringify([...ids]);
  inPageProgress = value;
  try {
    if (ids.size) window.sessionStorage.setItem(storageKey, value);
    else window.sessionStorage.removeItem(storageKey);
  } catch {
    // Browser storage may be disabled; the checklist still works on this page.
  }
  listeners.forEach(listener => listener());
}
function decodeProgress(value: string): Set<string> {
  try {
    const ids: unknown = JSON.parse(value);
    return new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

export default function TrackChecklist(){
const snapshot = useSyncExternalStore(subscribe, readProgress, () => empty);
const done = decodeProgress(snapshot);
const count = tracks.reduce((n,t)=>n+t.steps.filter(s=>done.has(t.id + ":" + s.id)).length,0);
function toggle(key: string, checked: boolean) {
  const ids = decodeProgress(readProgress());
  if (checked) ids.add(key);
  else ids.delete(key);
  writeProgress(ids);
}
const total=tracks.reduce((n,t)=>n+t.steps.length,0);
function download(){const lines=["# Hyper-Agile Testing Academy — self-assessment","",...tracks.flatMap(t=>["## "+t.title,...t.steps.map(s=>"- ["+(done.has(t.id+":"+s.id)?"x":" ")+"] "+s.title+" — "+s.evidence),""])];const url=URL.createObjectURL(new Blob([lines.join("\n")],{type:"text/markdown;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="hyper-agile-learning-checklist.md";a.click();URL.revokeObjectURL(url);}
return <div className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-paper-dim p-4"><p role="status" className="font-semibold">{count} of {total} exercises checked</p><button type="button" className="min-h-11 rounded bg-charcoal-950 px-4 py-2 font-semibold text-paper" onClick={download}>Download checklist</button><button type="button" className="min-h-11 px-3 font-semibold underline underline-offset-4 disabled:opacity-50" disabled={!count} onClick={() => writeProgress(new Set())}>Reset checks</button></div><p className="text-sm text-ink-700">Checks stay in this browser tab if storage is available. Download a copy to keep your progress after closing the tab. Nothing is uploaded.</p>{tracks.map(t=><section key={t.id} id={t.id} aria-labelledby={t.id+"-heading"} className="scroll-mt-24 rounded-xl border border-paper-line bg-white p-5 sm:p-7"><h2 id={t.id+"-heading"} className="font-serif text-3xl font-semibold">{t.title}</h2><p className="mt-2 text-sm text-ink-700">{t.audience}</p><p className="mt-3">{t.outcome}</p><ol className="mt-5 divide-y divide-paper-line">{t.steps.map((s,i)=>{const key=t.id+":"+s.id;return <li key={key} className="py-4"><div className="flex items-start gap-3"><input id={key} className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={done.has(key)} onChange={e=>toggle(key,e.target.checked)}/><div><label htmlFor={key} className="font-semibold">{i+1}. {s.title}</label><p className="mt-1 text-sm text-ink-700">Evidence to produce: {s.evidence}</p><a href={s.href} className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">Open exercise <span className="sr-only">: {s.title}</span></a></div></div></li>})}</ol></section>)}</div>}
