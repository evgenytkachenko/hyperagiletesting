'use client';
import {advancedEvidence,ADVANCED_DEFAULTS} from './advanced.mjs';
import s from './labs.module.css';

const pct=n=>n==null?'Unavailable':(n*100).toFixed(2)+'%';
const pp=n=>n==null?'Unavailable':(n*100).toFixed(2)+' pp';
const small=n=>n<.0001?n.toExponential(2):n.toFixed(4);
const bounded=(v,a,b)=>Math.min(b,Math.max(a,Math.trunc(Number(v)||0)));
function Table({head,rows,caption}){
  return <div className={s.scroll}><table><caption>{caption}</caption><thead><tr>{head.map(x=><th scope="col" key={x}>{x}</th>)}</tr></thead>
  <tbody>{rows.map(([first,...rest])=><tr key={first}><th scope="row">{first}</th>{rest.map((x,i)=><td key={i}>{x}</td>)}</tr>)}</tbody></table></div>;
}
const seedInput=(d,set)=><label>Simulation seed <input type="number" min="0" max="4294967295" value={d.seed} onChange={e=>set({seed:bounded(e.target.value,0,4294967295)})}/></label>;
export default function AdvancedActivities({id,d,set}){
  const a=d.advanced??ADVANCED_DEFAULTS;
  const update=change=>set({advanced:{...a,...change}});
  const e=advancedEvidence(id,d);
  const wrap=(title,body)=><section className={s.card}><span className={s.kicker}>Advanced statistics · {id} · synthetic examples</span><h2>{title}</h2>{body}</section>;
  if(id==='L11')return wrap('Run a paired model comparison',<>
    <p>Did B do better than A on the same requests? Treat rewrites of one scenario as a group. The interval samples whole groups, keeps A and B paired, and gives each group equal weight.</p>
    {seedInput(d,set)}
    <div className={s.metrics}><div><strong>{pp(e.effect)}</strong> B minus A</div><div><strong>{e.interval?.map(pp).join(' to ')??'Unavailable'}</strong> approximate 95% interval</div><div>{e.clusters.length} paired families · {e.exclusions.length} excluded unmatched case</div></div>
    <Table head={['Family','Complete pairs','B − A']} rows={e.clusters.map(x=>[x.family,x.pairs,pp(x.delta)])} caption="Change for each group before resampling"/>
    <details><summary>See the original results and which ones were left out</summary><Table head={['Case','Family','A','B']} rows={e.rows.map(x=>[x.id,x.family,x.base===1?'Pass':'Fail',x.trial===null?'Unavailable':x.trial===1?'Pass':'Fail'])} caption="Authored outcomes, not recorded model measurements"/></details>
    <p className={s.hint}>Would ten rewrites of one request make you more confident? The bootstrap treats case groups as independent and representative. These practice results don’t establish how a real model performs.</p>
  </>);
  if(id==='L12')return wrap('Decide whether an improvement is worth shipping',<>
    <p>How much better would a new version need to be? Set that bar before looking. In this example the lower end of the interval must meet the bar, all required results must be present, and no critical check can fail.</p>
    <div className={s.form}><label>Release evidence <select value={a.scenario} onChange={x=>update({scenario:x.target.value})}><option value="cautious">Positive estimate with uncertainty</option><option value="clear">Clear practical gain</option><option value="blocked">Large gain with critical failure</option><option value="missing">Incomplete paired evidence</option></select></label>
    <label>Minimum gain (percentage points) <input type="number" min="0" max="25" value={a.margin} onChange={x=>update({margin:bounded(x.target.value,0,25)})}/></label></div>
    <div className={s.metrics}><div>{pp(e.fixture.effect)} estimate</div><div>{e.fixture.interval?.map(pp).join(' to ')??'Unavailable'} interval</div><div>{e.fixture.criticalFailures} critical failures</div></div>
    <p role="status"><strong>{e.status}.</strong> {e.reason}</p>
    <p className={s.hint}>Try the option with missing results. Under Save or share, note what you’d collect, how much improvement you’d require, and who should decide. The lab does not release software.</p>
  </>);
  if(id==='L13')return wrap('Measure repeated-trial reliability',<>
    <p>Would one success be enough, or do you need every attempt to work? Pick the number of attempts to count (k). A task is left out if any of its first k results is missing.</p>
    <label>Trials per task (k) <input type="number" min="1" max="5" value={a.k} onChange={x=>update({k:bounded(x.target.value,1,5)})}/></label>
    <div className={s.metrics}><div><strong>{e.any}/{e.denominator} ({pct(e.denominator?e.any/e.denominator:null)})</strong> pass@k · any succeed</div><div><strong>{e.all}/{e.denominator} ({pct(e.denominator?e.all/e.denominator:null)})</strong> pass^k · all succeed</div><div>{e.excluded} incomplete groups</div></div>
    <Table head={['Task','Attempt outcomes','Any pass','All pass']} rows={e.groups.map(x=>[x.id,x.trials.map(t=>t===null?'Missing':t?'Pass':'Fail').join(', '),x.eligible?(x.atLeastOne?'Yes':'No'):'Excluded',x.eligible?(x.all?'Yes':'No'):'Excluded'])} caption="What happened for each task, not a prediction of the next attempt"/>
    <p className={s.hint}>Compare one attempt with five. One pass may be enough to find a usable candidate in a lab. It doesn’t mean a live user can depend on every run.</p>
  </>);
  return wrap('Account for multiple comparisons and grouped data',<>
    <p>If you check six outcomes, one can look good by chance. The deadline example is fixed: 12 of 14 case groups favor the candidate. The other five outcomes simulate no advantage. Changing the seed redraws those five; the last column deliberately counts repeated evidence as new.</p>
    <div className={s.form}>{seedInput(d,set)}<label>Decision threshold (%) <input type="number" min="1" max="10" value={a.alpha} onChange={x=>update({alpha:bounded(x.target.value,1,10)})}/></label></div>
    <div className={s.metrics}><div>{e.rows.filter(x=>x.p<=e.alpha).length} called at threshold unadjusted</div><div>{e.rows.filter(x=>x.adjusted<=e.alpha).length} called after Holm adjustment</div></div>
    <Table head={['Outcome','Positive / families','Unadjusted p','Holm-adjusted p','Wrong: repeat every row 3×']} rows={e.rows.map(x=>[x.id,x.positive+'/'+x.families,small(x.p),small(x.adjusted),small(x.duplicatedRowP)])} caption="Exact two-sided sign tests (no ties in this fixture)"/>
    <p className={s.hint}>Compare the deadline row across columns. Holm’s adjustment accounts for checking six outcomes. Repeating a case group doesn’t add evidence, and picking the best-looking result afterward can overstate confidence.</p>
  </>);
}
