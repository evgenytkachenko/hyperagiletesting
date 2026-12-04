// Synthetic, disclosed fixtures. No network or model scoring.
const families = Array.from({length: 10}, (_, i) => 'calendar-family-' + (i + 1));
export const PAIRED = Object.freeze(families.flatMap((family, i) => [
  {family, id: family+'-a', base:i<7?0:1, trial:i<8?1:0},
  {family, id: family+'-b', base:i%3===0?0:1, trial:i<8?1:0},
]).concat({family:'unmatched', id:'unmatched-a', base:1, trial:null}).map(Object.freeze));
export const TRIALS = Object.freeze([
  ['deadline',[1,1,1,1,1]], ['duration',[1,0,1,0,1]], ['overlap',[1,1,0,1,1]],
  ['timezone',[0,0,0,0,0]], ['empty',[0,1,1,1,1]], ['buffer',[1,1,1,1,1]],
  ['after-last',[1,1,1,null,1]], ['date',[0,0,0,0,1]],
].map(([id,result])=>Object.freeze({id,result:Object.freeze(result)})));

const binary = x => x===0 || x===1;
const mean = xs => xs.reduce((s,x)=>s+x,0)/xs.length;
const simulations=(seed)=>{
  let state=seed>>>0;
  return () => {
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return state/4294967296;
  };
};

export function pairedBootstrap(rows,seed=42){
  const groups=new Map();
  const exclusions=[];
  for(const x of rows){
    if(!binary(x.base)||!binary(x.trial)){exclusions.push(x.id);continue;}
    if(!groups.has(x.family))groups.set(x.family,[]);
    groups.get(x.family).push(x.trial-x.base);
  }
  const clusters=[...groups].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([family,values])=>({family,pairs:values.length,delta:mean(values)}));
  const common={clusters,exclusions,method:'Seeded family-cluster percentile bootstrap (95%, 2000 draws)',seed};
  if(clusters.length<2)return {...common,effect:clusters.length?clusters[0].delta:null,interval:null};
  const r=simulations(seed);
  const draws=Array.from({length:2000},()=>mean(Array.from({length:clusters.length},()=>clusters[Math.floor(r()*clusters.length)].delta))).sort((a,b)=>a-b);
  const at=q=>{
    const i=(draws.length-1)*q, lo=Math.floor(i), hi=Math.ceil(i);
    return draws[lo]+(draws[hi]-draws[lo])*(i-lo);
  };
  return {...common,effect:mean(clusters.map(x=>x.delta)),interval:[at(.025),at(.975)]};
}

export const RELEASE_FIXTURES = Object.freeze({
  cautious:Object.freeze({effect:.08, interval:Object.freeze([-.02,.18]),criticalFailures:0,evidenceComplete:true}),
  clear:Object.freeze({effect:.09, interval:Object.freeze([.06,.15]),criticalFailures:0,evidenceComplete:true}),
  blocked:Object.freeze({effect:.20, interval:Object.freeze([.13,.28]),criticalFailures:1,evidenceComplete:true}),
  missing:Object.freeze({effect:.09, interval:null,criticalFailures:0,evidenceComplete:false}),
});
export function applyPolicy(record,margin){
  if(record.criticalFailures>0)return {status:'Hold',reason:'A critical scheduling check failed. Aggregate improvement cannot offset it.'};
  if(!record.evidenceComplete||!record.interval)return {status:'Hold',reason:'Evidence is incomplete. Collect the missing paired results before making a release recommendation.'};
  if(record.interval[0]<margin)return {status:'Hold',reason:'The interval includes improvements below the minimum practical margin.'};
  return {status:'Eligible for review',reason:'The full interval meets the margin, with no critical failure in this fixture. Human approval is separate.'};
}
export function groupedReliability(rows,k){
  const groups=rows.map(({id,result})=>{
    const trials=result.slice(0,k);
    const eligible=trials.length===k&&trials.every(binary);
    return {id,trials,eligible,atLeastOne:eligible?trials.some(x=>x===1):null,all:eligible?trials.every(x=>x===1):null};
  });
  const eligible=groups.filter(x=>x.eligible);
  return {groups,k,denominator:eligible.length,excluded:groups.length-eligible.length,any:eligible.filter(x=>x.atLeastOne).length,all:eligible.filter(x=>x.all).length};
}
export function holm(p){
  const sorted=p.map((value,index)=>({value,index})).sort((a,b)=>a.value-b.value||a.index-b.index);
  let largest=0;const out=[];
  for(const [i,{value,index}] of sorted.entries()){
    largest=Math.max(largest,Math.min(1,value*(p.length-i)));
    out[index]=largest;
  }
  return out;
}
export function signP(positive,total){
  const choose=Math.min(positive,total-positive);
  let t=2**(-total), sum=t;
  for(let i=1;i<=choose;i++){t*= (total-i+1)/i;sum+=t;}
  return Math.min(1,2*sum);
}
export function multiplicity(seed){
  const r=simulations(seed);
  const known=[true,true,true,true,true,true,true,true,true,true,true,true,false,false];
  const groups=Array.from({length:6},(_,i)=>{
    const directions=i===0?known:Array.from({length:14},()=>r()<.5);
    const positive=directions.filter(Boolean).length;
    return {id:['Deadline','Duration','Overlap','Date','Availability','Buffer'][i],positive,families:directions.length,
      p:signP(positive,directions.length), duplicatedRowP:signP(positive*3,directions.length*3)};
  });
  const adjusted=holm(groups.map(x=>x.p));
  return groups.map((x,i)=>({...x,adjusted:adjusted[i]}));
}
export const ADVANCED_DEFAULTS=Object.freeze({scenario:'cautious',margin:5,k:5,alpha:5});
export function validAdvanced(a){
  return a===undefined || a && typeof a==='object' && !Array.isArray(a) &&
    Object.hasOwn(RELEASE_FIXTURES,a.scenario) &&
    Number.isInteger(a.margin)&&a.margin>=0&&a.margin<=25 &&
    Number.isInteger(a.k)&&a.k>=1&&a.k<=5 &&
    Number.isInteger(a.alpha)&&a.alpha>=1&&a.alpha<=10;
}
export function advancedEvidence(id,d){
  const a=d.advanced??ADVANCED_DEFAULTS;
  if(id==='L11')return {origin:'authored_simulation',rows:PAIRED,...pairedBootstrap(PAIRED,d.seed)};
  if(id==='L12'){
    const fixture=RELEASE_FIXTURES[a.scenario];
    return {origin:'authored_simulation',fixture,scenario:a.scenario,margin:a.margin/100,...applyPolicy(fixture,a.margin/100)};
  }
  if(id==='L13')return {origin:'authored_simulation',measure:'observed groups with a complete first k trials',...groupedReliability(TRIALS,a.k)};
  return {origin:'authored_simulation',alpha:a.alpha/100,seed:d.seed,rows:multiplicity(d.seed),
    rules:'Exact two-sided sign tests; Holm adjustment across six prespecified endpoints. Each family counts once.'};
}
