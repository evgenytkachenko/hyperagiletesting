// Fictional store policy. Authored case expectations are independent of quote().
export const version = "test-design-lab/1";
export const checkBudget = 8;
export const requirements = [
  {id:"pickup", name:"Pickup bypasses delivery fees", rule:"Pickup always has a $0 base fee and $0 surcharge."},
  {id:"standard-below", name:"Standard below $50", rule:"Standard delivery costs $6 below a $50 subtotal."},
  {id:"standard-boundary", name:"Standard from $50", rule:"At $50 or more, the standard delivery base fee is $0."},
  {id:"express", name:"Express is not discounted", rule:"Express delivery costs $12 regardless of the subtotal."},
  {id:"remote", name:"Remote delivery adds $4", rule:"Remote addresses add $4 to either delivery speed, even if the base fee is $0."},
  {id:"local", name:"Local delivery has no surcharge", rule:"Local delivery never includes a remote surcharge."},
];
const row=(id,name,method,zone,subtotal,base,surcharge,covers)=>({id,name,input:{method,zone,subtotal},expected:{base,surcharge,total:base+surcharge},covers});
export const cases = [
  row("pickup-local","Local pickup","pickup","local",4900,0,0,["pickup"]),
  row("pickup-remote","Pickup from a remote address","pickup","remote",5000,0,0,["pickup"]),
  row("standard-below","Standard, one cent below","standard","local",4999,600,0,["standard-below","local"]),
  row("standard-at","Standard, exactly $50","standard","local",5000,0,0,["standard-boundary","local"]),
  row("standard-above","Standard, one cent above","standard","local",5001,0,0,["standard-boundary","local"]),
  row("remote-below","Remote standard, one cent below","standard","remote",4999,600,400,["standard-below","remote"]),
  row("remote-at","Remote standard, exactly $50","standard","remote",5000,0,400,["standard-boundary","remote"]),
  row("remote-above","Remote standard, one cent above","standard","remote",5001,0,400,["standard-boundary","remote"]),
  row("express-low","Local express below $50","express","local",2500,1200,0,["express","local"]),
  row("express-high","Local express over $50","express","local",7500,1200,0,["express","local"]),
  row("express-remote","Remote express over $50","express","remote",7500,1200,400,["express","remote"]),
];
export const checks=[
  {id:"total",name:"Final total",description:"Checks the amount the shopper pays."},
  {id:"base",name:"Base fee",description:"Checks the delivery fee before any surcharge."},
  {id:"surcharge",name:"Surcharge",description:"Checks the separate remote surcharge line."},
];
export const variants = [
  {id:"reference",name:"Reference implementation",lesson:"A correct build should pass every selected check."},
  {id:"strict-threshold",name:"Free only above $50",lesson:"A common pair of below/above cases misses the exact boundary."},
  {id:"express-discount",name:"Free express on large orders",lesson:"Express needs a large-order example. A cheap order cannot expose this mistake."},
  {id:"pickup-surcharge",name:"Remote pickup charged a surcharge",lesson:"Local pickup alone cannot detect the interaction with the address zone."},
  {id:"remote-waiver",name:"Free standard delivery also waives remote fee",lesson:"The base fee waiver and remote surcharge need a case where both rules apply."},
  {id:"wrong-breakdown",name:"Remote charge moved into the base line",lesson:"The amount charged is still correct. A component check can catch a wrong receipt."},
  {id:"local-surcharge",name:"Local delivery gets a remote charge",lesson:"A delivery case at a local address exposes this scope error."},
];
export const quickSuite = [
  {caseId:"pickup-local",field:"total"},
  {caseId:"standard-below",field:"total"},
  {caseId:"standard-above",field:"total"},
  {caseId:"express-low",field:"total"},
];

export function quote({method,zone,subtotal},variant="reference") {
  if (!["pickup","standard","express"].includes(method)||!["local","remote"].includes(zone)||
      !Number.isSafeInteger(subtotal)||subtotal<0||subtotal>1_000_000||!variants.some(v=>v.id===variant)) throw new TypeError("Invalid quote input");
  if (method==="pickup") {
    const fee=variant==="pickup-surcharge"&&zone==="remote"?400:0;
    return {base:0,surcharge:fee,total:fee};
  }
  const free=variant==="strict-threshold"?subtotal>5000:subtotal>=5000;
  let base=method==="standard"?(free?0:600):variant==="express-discount"&&free?0:1200;
  let surcharge=zone==="remote"||variant==="local-surcharge"?400:0;
  if (variant==="remote-waiver"&&method==="standard"&&free) surcharge=0;
  if (variant==="wrong-breakdown"&&zone==="remote") {base+=surcharge;surcharge=0;}
  return {base,surcharge,total:base+surcharge};
}
const lookup=(caseId,field)=>cases.find(x=>x.id===caseId)&&checks.some(x=>x.id===field);
export function evaluateSuite(selection) {
  if (!Array.isArray(selection)||selection.length<1||selection.length>checkBudget||
      !selection.every(x=>x&&lookup(x.caseId,x.field))||
      new Set(selection.map(x=>x.caseId+":"+x.field)).size!==selection.length) throw new TypeError("Select one to eight unique case checks");
  // Canonical case/field order; selections entered in a different order replay identically.
  const sorted=cases.flatMap(c=>checks.filter(k=>selection.some(x=>x.caseId===c.id&&x.field===k.id)).map(k=>({caseId:c.id,field:k.id})));
  const selectedCases=new Set(sorted.map(c=>c.caseId));
  const coverage=requirements.map(rule=>({...rule,caseIds:cases.filter(c=>selectedCases.has(c.id)&&c.covers.includes(rule.id)).map(c=>c.id)}));
  const results=variants.map(variant=>{
    const all=cases.flatMap(c=>{
      const actual=quote(c.input,variant.id);
      return checks.filter(k=>actual[k.id]!==c.expected[k.id]).map(k=>({caseId:c.id,field:k.id,expected:c.expected[k.id],actual:actual[k.id]}));
    });
    const failures=all.filter(gap=>sorted.some(s=>s.caseId===gap.caseId&&s.field===gap.field));
    const firstGap=all.find(x=>!failures.some(y=>x===y))??null;
    return {...variant,status:!sorted.length?"not-run":failures.length?"failed":"passed",failures,
      counterexample:failures.length?null:firstGap};
  });
  return {version,budget:checkBudget,selection:sorted,coverage,results,
    evaluatedCases:selectedCases.size,detected:results.slice(1).filter(r=>r.status==="failed").length};
}
