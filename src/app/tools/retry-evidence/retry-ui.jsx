"use client";
import {useState} from "react";
import {analyze,example} from "./model.mjs";
const format=v=>v===null?"—":(v*100).toFixed(1)+"%";
const box="rounded-lg border border-paper-line bg-white p-5";
export default function RetryEvidence(){
 const [source,setSource]=useState(JSON.stringify(example,null,2));
 const [result,setResult]=useState(()=>analyze(example));
 const [error,setError]=useState("");
 function run(){try{setResult(analyze(JSON.parse(source)));setError("");}catch(e){setResult(null);setError(e.message);}}
 function download(){const url=URL.createObjectURL(new Blob([JSON.stringify({schema:"retry-evidence-v1",rows:result},null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download="retry-evidence.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 return <div className="mt-6 space-y-5">
 <p>Group one initial execution and at most one retry into four mutually exclusive counts. Use the same build and sampling window. A recovered retry is evidence of inconsistent observed outcomes, not proof of a flaky test or its cause.</p>
 <div className={box}><label className="font-semibold" htmlFor="retry-data">Test execution counts (JSON)</label>
 <p className="mt-2 text-sm">Fields: test, passed (initial pass), recovered (failed then passed), repeated (failed twice), unretried (initial failure without retry). Use nonnegative integer counts. No test logs or credentials are needed.</p>
 <textarea id="retry-data" rows={12} spellCheck={false} className="mt-3 w-full rounded border border-ink-500 p-3 font-mono text-sm" value={source} onChange={e=>{setSource(e.target.value);setResult(null);setError("");}}/>
 <div className="mt-3 flex flex-wrap gap-3"><button type="button" className="min-h-11 rounded bg-charcoal-950 px-4 text-paper" onClick={run}>Analyze counts</button><button type="button" className="min-h-11 rounded border px-4" onClick={()=>{setSource(JSON.stringify(example,null,2));setResult(analyze(example));setError("");}}>Restore example</button>{result&&<button type="button" className="min-h-11 rounded border px-4" onClick={download}>Export JSON</button>}</div>
 {error&&<p role="alert" className="mt-3 font-semibold">{error}</p>}</div>
 {result&&<section aria-labelledby="retry-findings"><h2 id="retry-findings" className="font-serif text-2xl font-semibold">Evidence by test</h2><div className="mt-3 grid gap-4 lg:grid-cols-2">{result.map(row=><article className={box} key={row.test}><h3 className="font-serif text-xl font-semibold break-words">{row.test}</h3><dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
 {[[ "Initial executions",row.total],["Initial failure rate",format(row.firstFailureRate)],["Failed runs retried",format(row.retryCoverage)],["Recovery among retries",format(row.recoveryAmongRetried)],["Observed recovery / all runs",format(row.observedRecoveredRate)],["Failed or not retried",row.unresolvedFailures]].map(([label,value])=><div key={label}><dt>{label}</dt><dd className="font-semibold tabular-nums">{value}</dd></div>)}</dl><p className="mt-3 text-sm"><strong>Next check:</strong> {row.nextCheck}.</p></article>)}</div></section>}
 <p className="text-sm">A dash means no denominator, not zero. Selective retries bias the recovery rate. A green final result may hide initial failures; a repeat failure may be a product defect. Preserve original failure evidence before changing quarantine or release policy. This tool runs locally in the browser.</p></div>
}
