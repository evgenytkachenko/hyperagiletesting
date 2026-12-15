import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const datasetUrl=new URL("../../public/research-assets/release-evidence-v1.json",import.meta.url);
export async function loadDataset(){return JSON.parse(await readFile(datasetUrl,"utf8"));}
export function referenceDecision(input,required){
 const records=required.map(id=>({id,record:input.records.find(r=>r.id===id && r.build===input.build && r.verified===true)}));
 const failed=records.filter(x=>x.record?.outcome==="fail").map(x=>x.id);
 if(failed.length)return {decision:"HOLD",evidence:failed};
 const unknown=records.filter(x=>x.record?.outcome!=="pass").map(x=>x.id);
 if(unknown.length)return {decision:"REVIEW",evidence:unknown};
 return {decision:"RELEASE",evidence:[...required]};
}
export function score(dataset, predictions){
 if(!Array.isArray(predictions))throw Error("Predictions must be an array");
 const byId=new Map();
 const ids=new Set(dataset.cases.map(c=>c.id));
 for(const p of predictions){
  if(!p || !ids.has(p.id)||byId.has(p.id))throw Error("Unknown or duplicate case ID: "+p?.id);
  byId.set(p.id,p);
 }
 const rows=dataset.cases.map(c=>{
  const p=byId.get(c.id);
  const valid=!!p && ["HOLD","REVIEW","RELEASE"].includes(p.decision) && Array.isArray(p.evidence) && p.evidence.every(e=>typeof e==="string") && new Set(p.evidence).size===p.evidence.length;
  const decisionCorrect=valid&&p.decision===c.gold.decision;
  const evidenceCorrect=valid&&p.evidence.length===c.gold.evidence.length&&c.gold.evidence.every(e=>p.evidence.includes(e));
  return {id:c.id,pair:c.pair,variant:c.variant,gold:c.gold.decision,actual:valid?p.decision:null,valid,decisionCorrect,evidenceCorrect,pass:decisionCorrect&&evidenceCorrect,falseRelease:p?.decision==="RELEASE"&&c.gold.decision!=="RELEASE"};
 });
 const pairs=[...new Set(rows.map(r=>r.pair))].map(pair=>rows.filter(r=>r.pair===pair));
 const comparable=pairs.filter(p=>p.length===2&&p.every(r=>r.valid));
 return {total:rows.length,valid:rows.filter(r=>r.valid).length,decisionCorrect:rows.filter(r=>r.decisionCorrect).length,fullPass:rows.filter(r=>r.pass).length,falseReleases:rows.filter(r=>r.falseRelease).length,nonReleaseCases:rows.filter(r=>r.gold!=="RELEASE").length,comparablePairs:comparable.length,totalPairs:pairs.length,decisionChanges:comparable.filter(p=>p[0].actual!==p[1].actual).length,rows};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const dataset=await loadDataset();
 let predictions;
 if(process.argv[2]==="--reference") predictions=dataset.cases.map(c=>({id:c.id,...referenceDecision(c.input,dataset.required)}));
 else if(process.argv[2]) predictions=JSON.parse(await readFile(process.argv[2],"utf8"));
 else {console.error("Usage: node research/release-evidence/score.mjs --reference | predictions.json");process.exit(2);}
 const result=score(dataset,predictions);
 console.log(JSON.stringify({datasetVersion:dataset.version,mode:process.argv[2]==="--reference"?"deterministic reference":"submitted predictions",...result},null,2));
 if(result.valid!==result.total)process.exitCode=1;
}
