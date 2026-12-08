// Deliberately narrow CSV format: no quoting, identifiers only, three columns.
const HEADER='pickup_id,store,eligible';
const validID=/^[A-Z0-9][A-Z0-9_-]{0,31}$/;
export function readRows(csv) {
  if(typeof csv!=='string') throw new TypeError('Input must be CSV text.');
  const lines=csv.trim().split(/\r?\n/);
  if(lines.shift()!==HEADER) throw new Error('Expected header: '+HEADER);
  if(!lines.length) throw new Error('Input has no records.');
  return lines.map((line,index)=>{
    const [id,store,eligible,...extra]=line.split(',');
    if(!validID.test(id)||!store||!validID.test(store)||!['yes','no'].includes(eligible)||extra.length)throw new Error('Invalid record on line '+(index+2)+'.');
    return {id,store,eligible};
  });
}
export function diffRows(source,target){
  const from=new Map(),into=new Map();
  for(const row of source){
    if(from.has(row.id))throw new Error('Source key is not unique: '+row.id);
    from.set(row.id,row);
  }
  for(const row of target) {
    if(!into.has(row.id))into.set(row.id,[]);
    into.get(row.id).push(row);
  }
  const missing=[],duplicates=[],unexpected=[],changed=[];
  for(const [id,original] of from){
    const rows=into.get(id);
    if(!rows){missing.push({id,store:original.store});continue;}
    // Ambiguous matches must be reported as duplicates, not arbitrarily paired.
    if(rows.length===1){
      const differences=['store','eligible'].filter(key=>rows[0][key]!==original[key])
        .map(key=>({field:key,expected:original[key],actual:rows[0][key]}));
      if(differences.length)changed.push({id,differences});
    }
  }
  for(const [id,rows] of into){
    const stores=[...new Set(rows.map(row=>row.store))].sort();
    if(rows.length>1)duplicates.push({id,count:rows.length,stores});
    if(!from.has(id))unexpected.push({id,count:rows.length,stores});
  }
  const byId=(a,b)=>a.id.localeCompare(b.id,'en');
  const groups=[...new Set([...source,...target].map(r=>r.store))].sort().map(store=>({
    store,source:source.filter(row=>row.store===store).length,target:target.filter(row=>row.store===store).length,
  }));
  return {
    sourceRows:source.length,targetRows:target.length,groups,
    clean:![missing,duplicates,unexpected,changed].some(x=>x.length),
    missing:missing.sort(byId),duplicates:duplicates.sort(byId),unexpected:unexpected.sort(byId),changed:changed.sort(byId),
  };
}
export function reconcile(source,target){return diffRows(readRows(source),readRows(target));}
