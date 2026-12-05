'use strict';
const R=globalThis.EvalRegression,$=id=>document.getElementById(id);
const make=(tag,s)=>{const el=document.createElement(tag);if(s!==undefined)el.textContent=s;return el};
let result=null,pending=0;
const fileRevs=[0,0];
const inputs=[$('reg-base'),$('reg-candidate')];
const files=[$('reg-base-file'),$('reg-candidate-file')];
const example=R.createExamples();
const status=s=>{$('reg-input-status').textContent=s};
function invalidate(){
 result=null;
 $('reg-results').hidden=true;$('reg-evidence').hidden=true;
 $('reg-matrix').replaceChildren();$('reg-evidence').replaceChildren();$('reg-headline').replaceChildren();
 $('reg-callout').textContent='';$('reg-row-count').textContent='';
}
function download(name,data,type){
 const url=URL.createObjectURL(new Blob([data],{type}));
 const link=make('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function rate(sum){return sum.scored?`${(100*sum.passed/sum.scored).toFixed(1)}%`:'Not scored'}
function metric(title,value,detail){
 const item=make('div');item.className='reg-metric';
 item.append(make('span',title),make('strong',value),make('small',detail));return item;
}
function showEvidence(row,from){
 const box=$('reg-evidence'),pair=make('div'),returnLink=make('button','Back to case table');
 pair.className='reg-pair';
 returnLink.type='button';returnLink.onclick=()=>from.focus();
 box.replaceChildren(make('h3',`Evidence for ${row.id}`));
 for(const side of ['baseline','candidate']){
  const value=row[side],pane=make('article');
  pane.append(make('h4',side==='baseline'?'Baseline evidence':'Candidate evidence'));
  if(!value){pane.append(make('p','Absent from this run.'));pair.append(pane);continue;}
  const dl=make('dl');
  for(const [label,key] of [['Verdict','verdict'],['Criterion','criterion'],['Expected','expected'],['Actual','actual'],['Trace excerpt','trace']]){
   dl.append(make('dt',label),make('dd',value[key]||'Not supplied'));
  }
  pane.append(dl);pair.append(pane);
 }
 box.append(pair,returnLink);box.hidden=false;box.focus();
}
const priorities=['regression','lost','incompatible','missing','gained','new','improvement','unchanged'];
function renderRows(){
 if(!result)return;
 const filter=$('reg-filter').value;
 const rows=result.rows.filter(r=>filter==='all'||(filter==='changed'?r.type!=='unchanged':r.type===filter))
  .sort((a,b)=>priorities.indexOf(a.type)-priorities.indexOf(b.type));
 const table=make('table'),head=make('thead'),heading=make('tr'),body=make('tbody');
 table.className='reg-matrix';table.append(make('caption','Matched case results'));
 for(const label of ['Case ID','Baseline','Candidate','Change']){const x=make('th',label);x.scope='col';heading.append(x)}
 head.append(heading);table.append(head,body);
 for(const row of rows){
  const tr=make('tr'),th=make('th'),open=make('button',row.id);
  th.scope='row';open.type='button';open.className='reg-case';open.setAttribute('aria-label',`Inspect evidence for ${row.id}`);
  open.onclick=()=>showEvidence(row,open);th.append(open);
  const change=make('td',R.CATEGORIES[row.type]);
  if(['regression','lost','missing','incompatible'].includes(row.type))change.className='warn';
  if(row.type==='improvement')change.className='good';
  tr.append(th,make('td',row.baseline?.verdict??'Absent'),make('td',row.candidate?.verdict??'Absent'),change);body.append(tr);
 }
 $('reg-row-count').textContent=`Showing ${rows.length} of ${result.rows.length} case IDs. Select a case to inspect its evidence.`;
 $('reg-evidence').hidden=true;$('reg-evidence').replaceChildren();
 $('reg-matrix').replaceChildren(rows.length?table:make('p','No cases in this view.'));
}
function show(r,doFocus){
 result=r;const {baseline:a,candidate:b,matched,counts}=r;
 $('reg-headline').replaceChildren(
  metric('Baseline pass rate',rate(a),`${a.passed}/${a.scored} scored · ${a.inconclusive} inconclusive`),
  metric('Candidate pass rate',rate(b),`${b.passed}/${b.scored} scored · ${b.inconclusive} inconclusive`),
  metric('Matched, conclusive cases',String(matched.baseline.scored),`${matched.baseline.passed} → ${matched.candidate.passed} passed`)
 );
 const comparableIssue=counts.missing+counts.new+counts.incompatible;
 const plural=(n,singular,plural=singular+'s')=>`${n} ${n===1?singular:plural}`;
 const sameRate=a.scored&&b.scored&&a.passed*b.scored===b.passed*a.scored;
 $('reg-callout').textContent=`${plural(counts.regression,'regression')}, ${plural(counts.improvement,'improvement')}, ${plural(counts.lost,'case','cases')} with lost evidence. `+
  (sameRate&&counts.regression?'Same headline pass rate, different cases are failing. ':'')+
  (comparableIssue?`${plural(comparableIssue,'case')} could not be paired or changed definition. `:'')+
  (counts.gained?`${counts.gained} previously inconclusive ${counts.gained===1?'case now has':'cases now have'} a verdict. `:'')+
  (!counts.regression?'No PASS → FAIL change was found on comparable cases.':'');
 const coverage=R.comparisonCoverage(r);
 $('reg-coverage').textContent=`${coverage.paired} of ${coverage.total} distinct cases contributed to the paired score. ${coverage.excluded} did not: they were missing, new, changed definition, or inconclusive.`;
 const warnings=$('reg-coverage-warnings');
 warnings.replaceChildren(...[
  ...coverage.newFailures.map(id=>`New failing case: ${id}`),
  ...coverage.newlyConclusiveFailures.map(id=>`Previously inconclusive, now failing: ${id}`),
  ...coverage.missingFailures.map(id=>`Baseline failure missing from candidate: ${id}`),
  ...coverage.persistentFailures.map(id=>`Still failing under the same criterion: ${id}`),
 ].map(text=>make('li',text)));
 warnings.hidden=!warnings.childElementCount;
 const filter=$('reg-filter');filter.replaceChildren(new Option('All changes','changed'),new Option('All cases','all'));
 for(const [type,label] of Object.entries(R.CATEGORIES))if(type!=='unchanged'&&counts[type])filter.add(new Option(`${label} (${counts[type]})`,type));
 $('reg-results').hidden=false;renderRows();if(doFocus)$('reg-result-heading').focus();
}
function compare(doFocus=true){
 invalidate();
 try{
  const runs=inputs.map((input,i)=>{
   try{return R.parse(input.value);}
   catch(err){throw new Error(`${i===0?'Baseline':'Candidate'}: ${err.message}`);}
  });
  show(R.compare(...runs),doFocus);status('');
 }catch(e){status(e.message);}
}
for(const [i,input] of inputs.entries()) input.addEventListener('input',()=>{
 fileRevs[i]++;invalidate();status('Input changed. Compare the runs again to refresh the result.');
});
for(const [i,input] of files.entries()) input.addEventListener('change',async()=>{
 const file=input.files[0];if(!file)return;
 invalidate();inputs[i].value='';const token=++fileRevs[i];pending++;$('reg-compare').disabled=true;
 try{
  if(file.size>R.MAX_BYTES)throw new Error('This file is larger than 256 KiB.');
  const value=await file.text();if(fileRevs[i]!==token)return;
  inputs[i].value=value;status(`${i===0?'Baseline':'Candidate'} file loaded. Select Compare runs when both inputs are ready.`);
 }catch(err){if(token===fileRevs[i])status(err.message);}
 finally{pending--;$('reg-compare').disabled=pending>0;if(input.files[0]===file)input.value='';}
});
function loadDemo(data){
 for(const [i,input] of inputs.entries()){fileRevs[i]++;input.value=R.asJson(data[i]);}
 compare();
}
$('reg-demo').onclick=()=>loadDemo(example);
$('reg-pack-demo').onclick=()=>loadDemo(globalThis.TrustPackDemo);
$('reg-coverage-demo').onclick=()=>loadDemo(R.createCoverageExample());
$('reg-demo-base').onclick=()=>download('example-baseline.json',R.asJson(example[0]),'application/json');
$('reg-demo-candidate').onclick=()=>download('example-candidate.csv',R.asCsv(example[1]),'text/csv');
$('reg-clear').onclick=()=>{for(const [i,input] of inputs.entries()){fileRevs[i]++;input.value='';}invalidate();status('Inputs and results cleared.');inputs[0].focus()};
$('reg-compare').onclick=()=>compare();
$('reg-filter').onchange=renderRows;
$('reg-export').onclick=()=>{if(result)download('ai-eval-regression-brief.md',R.asMarkdown(result),'text/markdown')};
$('reg-export-json').onclick=()=>{if(result)download('ai-eval-comparison.json',R.asJson(result),'application/json')};
