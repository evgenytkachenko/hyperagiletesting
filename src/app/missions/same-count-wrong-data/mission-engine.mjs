import {diffRows} from '../../../../public/missions/reconcile/reconcile.mjs';

export const budget=15;
export const maxChecks=2;
export const checks=[
  {id:'counts',name:'Compare rows by store',minutes:3,why:'See whether any store gained or lost rows overall.'},
  {id:'keys',name:'Reconcile pickup IDs',minutes:8,why:'Check whether every source pickup exists exactly once in the target.'},
  {id:'shape',name:'Validate stored fields',minutes:5,why:'Check whether each stored row has a supported store and a recognized eligibility value.'},
  {id:'isolation',name:'Rehearse a store-only cutover',minutes:6,why:'See whether North can run on the new system while Riverside stays on the old one.'},
];
export function makeFixture(clean=false){
  const source=Array.from({length:100},(_,index)=>({
    id:'P'+String(index+1).padStart(3,'0'),store:index<40?'NORTH':'RIVERSIDE',
    eligible:(index+1)%4===0?'no':'yes',
  }));
  const target=source.filter(row=>clean||row.id!=='P071').map(row=>({...row}));
  if(!clean)target.push({...source.find(row=>row.id==='P044')});
  return {source,target};
}
export const rows=makeFixture();
const report=diffRows(rows.source,rows.target);
export const summary={source:report.sourceRows,target:report.targetRows};
export function minutes(ids) {
  return ids.reduce((n,id)=>n+(checks.find(c=>c.id===id)?.minutes??Infinity),0);
}
export function validPlan(ids){return Array.isArray(ids)&&ids.length>=1&&ids.length<=maxChecks&&new Set(ids).size===ids.length&&minutes(ids)<=budget;}
export function runChecks(ids){
  if(!validPlan(ids))return null;
  return Object.fromEntries(ids.map(id=>[id,({
    counts:{groups:report.groups},
    keys:report,
    shape:{accepted:rows.target.filter(r=>/^P\d{3}$/.test(r.id)&&['NORTH','RIVERSIDE'].includes(r.store)&&['yes','no'].includes(r.eligible)).length,total:rows.target.length},
    isolation:{northOnly:true,riversideStaysLegacy:true,rollbackRehearsed:true},
  })[id]]));
}
export const choices=[
 {id:'hold',label:'Hold the cutover'},
 {id:'pilot',label:'Pilot North only'},
 {id:'all',label:'Switch both stores'},
];
export function review(results,decision){
  if(!results||!choices.some(c=>c.id===decision))return null;
  const keys=results.keys, isolated=!!results.isolation?.northOnly;
  if(decision==='hold')return {supported:true,text:keys?'Hold and repair the Riverside migration before switching both stores. Rerun the ID check against the repaired snapshot.':'Holding is supported. You haven’t verified that each pickup ID made it across exactly once.'};
  if(decision==='pilot'){
    if(keys&&isolated&&!keys.unexpected.length&&!keys.changed.length&&keys.missing.every(x=>x.store!=='NORTH')&&keys.duplicates.every(x=>!x.stores.includes('NORTH'))){
      return {supported:true,text:'North’s pickup IDs reconcile and the store-only cutover was rehearsed. This supports a North-only pilot in the exercise. Keep Riverside on the old system until its data is repaired and checked again.'};
    }
    return {supported:false,text:!keys?'You don’t have pickup ID evidence for North. Matching totals and valid fields cannot substitute for that.':'You haven’t checked whether North can switch independently while Riverside stays on the old system.'};
  }
  return {supported:false,text:keys?'A missing pickup and a duplicate are confirmed in Riverside. Hold the full cutover, repair the data, and reconcile the new snapshot.':'The matching total is not enough to switch both stores. Pickup IDs have not been verified.'};
}
