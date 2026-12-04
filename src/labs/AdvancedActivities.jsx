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
    <p>Compare A and B on the same calendar requests. Several requests belong to the same “case family” (for example paraphrases of one scenario). Resample whole families, keeping matched pairs together. Each family has the same weight in this estimand.</p>
    {seedInput(d,set)}
    <div className={s.metrics}><div><strong>{pp(e.effect)}</strong> B minus A</div><div><strong>{e.interval?.map(pp).join(' to ')??'Unavailable'}</strong> approximate 95% interval</div><div>{e.clusters.length} paired families · {e.exclusions.length} excluded unmatched case</div></div>
    <Table head={['Family','Complete pairs','B − A']} rows={e.clusters.map(x=>[x.family,x.pairs,pp(x.delta)])} caption="Family deltas (computed before resampling)"/>
    <details><summary>Inspect matched source rows and exclusions</summary><Table head={['Case','Family','A','B']} rows={e.rows.map(x=>[x.id,x.family,x.base===1?'Pass':'Fail',x.trial===null?'Unavailable':x.trial===1?'Pass':'Fail'])} caption="Authored outcomes, not recorded model measurements"/></details>
    <p className={s.hint}>Transfer: explain why seeing more paraphrases of one case should not make this interval look more certain. The bootstrap assumes families are representative and independently sampled; this small synthetic example establishes no real-model reliability.</p>
  </>);
  if(id==='L12')return wrap('Decide whether an improvement is worth shipping',<>
    <p>Write the minimum practical gain before reviewing a candidate. The proposed rule requires the lower interval endpoint to meet that gain, all required evidence to be present, and zero critical failures.</p>
    <div className={s.form}><label>Release evidence <select value={a.scenario} onChange={x=>update({scenario:x.target.value})}><option value="cautious">Positive estimate with uncertainty</option><option value="clear">Clear practical gain</option><option value="blocked">Large gain with critical failure</option><option value="missing">Incomplete paired evidence</option></select></label>
    <label>Minimum gain (percentage points) <input type="number" min="0" max="25" value={a.margin} onChange={x=>update({margin:bounded(x.target.value,0,25)})}/></label></div>
    <div className={s.metrics}><div>{pp(e.fixture.effect)} estimate</div><div>{e.fixture.interval?.map(pp).join(' to ')??'Unavailable'} interval</div><div>{e.fixture.criticalFailures} critical failures</div></div>
    <p role="status"><strong>{e.status}.</strong> {e.reason}</p>
    <p className={s.hint}>Transfer: choose incomplete paired evidence. In Decision and limits below, specify the evidence to collect, the fixed margin, and who can approve or block a release. The policy does not release software.</p>
  </>);
  if(id==='L13')return wrap('Measure repeated-trial reliability',<>
    <p>One group is one task attempted multiple times. Score the first k trials in each group. Exclude a group if any of those k results is missing and show the exclusion; changing k can change who is in the denominator.</p>
    <label>Trials per task (k) <input type="number" min="1" max="5" value={a.k} onChange={x=>update({k:bounded(x.target.value,1,5)})}/></label>
    <div className={s.metrics}><div><strong>{e.any}/{e.denominator} ({pct(e.denominator?e.any/e.denominator:null)})</strong> pass@k · any succeed</div><div><strong>{e.all}/{e.denominator} ({pct(e.denominator?e.all/e.denominator:null)})</strong> pass^k · all succeed</div><div>{e.excluded} incomplete groups</div></div>
    <Table head={['Task','Attempt outcomes','Any pass','All pass']} rows={e.groups.map(x=>[x.id,x.trials.map(t=>t===null?'Missing':t?'Pass':'Fail').join(', '),x.eligible?(x.atLeastOne?'Yes':'No'):'Excluded',x.eligible?(x.all?'Yes':'No'):'Excluded'])} caption="Observed fixed-k group rates, not inferred per-trial probabilities"/>
    <p className={s.hint}>Transfer: compare k=1 with k=5. An any-pass result can be enough for finding one candidate offline; it is not a substitute for repeatable behavior in a live workflow.</p>
  </>);
  return wrap('Account for multiple comparisons and grouped data',<>
    <p>Six calendar outcomes were specified up front. The deadline row is a teaching fixture (12 positive family signs out of 14); the other five rows are simulated fair signs under a null model. Changing seed redraws only the null rows. A sign test treats independent families as observations; the duplicated-row column is deliberately wrong.</p>
    <div className={s.form}>{seedInput(d,set)}<label>Decision threshold (%) <input type="number" min="1" max="10" value={a.alpha} onChange={x=>update({alpha:bounded(x.target.value,1,10)})}/></label></div>
    <div className={s.metrics}><div>{e.rows.filter(x=>x.p<=e.alpha).length} called at threshold unadjusted</div><div>{e.rows.filter(x=>x.adjusted<=e.alpha).length} called after Holm adjustment</div></div>
    <Table head={['Outcome','Positive / families','Unadjusted p','Holm-adjusted p','Wrong: repeat every row 3×']} rows={e.rows.map(x=>[x.id,x.positive+'/'+x.families,small(x.p),small(x.adjusted),small(x.duplicatedRowP)])} caption="Exact two-sided sign tests (no ties in this fixture)"/>
    <p className={s.hint}>Transfer: compare the deadline row across columns. Repeating the same family’s evidence adds no independent information, and choosing the best-looking outcome after examining six makes unadjusted results easy to overstate.</p>
  </>);
}
