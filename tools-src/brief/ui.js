'use strict';
const R=globalThis.ReleaseBrief,$=key=>document.getElementById(key);
const names=['currentPlaywright','baselinePlaywright','currentK6','baselineK6'];
let scores={},errors={},uploadVersion={},pending=new Set(),demo=false,current=null;
const ele=(tag,value,cls)=>{
 const e=document.createElement(tag);
 if(value!==undefined)e.textContent=value;
 if(cls)e.className=cls;
 return e;
};
const panel=title=>{const s=ele('section',undefined,'panel');s.append(ele('h3',title));return s};
function list(root,values){
 const ul=ele('ul');values.slice(0,100).forEach(v=>ul.append(ele('li',v)));
 if(values.length>100) ul.append(ele('li',(values.length-100)+' more in the input reports.'));
 root.append(ul);
}
function download(filename,text,type){
 const url=URL.createObjectURL(new Blob([text],{type}));
 const a=ele('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function invalidate(){
 current=null;$('export-brief').disabled=true;
 $('brief-output').replaceChildren();
 $('brief-error').textContent='';
 $('brief-summary').textContent='Inputs changed. Build the brief to review this evidence.';
}
function clear(){
 scores={};errors={};pending.clear();demo=false;
 for(const key of names){
  uploadVersion[key]=(uploadVersion[key]||0)+1;
  $(key).value='';$(key+'-note').textContent='No file loaded.';
 }
 $('currentContext').value='';$('baselineContext').value='';$('functional-confirmed').checked=false;
 $('brief-example-status').textContent='No reports loaded. Files stay in this tab.';
 invalidate();$('brief-summary').textContent='Build a brief to review the supplied evidence.';
}
for(const key of names){
 $(key).onchange=async e=>{
  const file=e.currentTarget.files[0], id=(uploadVersion[key]||0)+1;
  uploadVersion[key]=id;
  if(demo)clear();
  uploadVersion[key]=id;
  demo=false;delete scores[key];delete errors[key];pending.delete(key);invalidate();
  $('brief-example-status').textContent='Reading supplied evidence. Files stay in this tab.';
  if(!file){$(key+'-note').textContent='No file loaded.';return;}
  pending.add(key);$(key+'-note').textContent='Reading…';
  try{
   if(file.size>R.MAX_BYTES)throw Error('Use a JSON file up to 2 MiB.');
   const parse=key.endsWith('Playwright')?R.playwright:R.k6;
   const parsed=parse(await file.text());
   if(uploadVersion[key]!==id)return;
   scores[key]=parsed;$(key+'-note').textContent='Loaded '+file.name.slice(0,100);
  }catch(err){
   if(uploadVersion[key]!==id)return;
   errors[key]=true;$(key+'-note').textContent='Not loaded: '+err.message;
  }finally{
   if(uploadVersion[key]===id){pending.delete(key);$('brief-example-status').textContent=pending.size?'Reading supplied evidence.':'Ready to build from the supplied evidence. Files stay in this tab.';}
  }
 };
}
for(const id of ['currentContext','baselineContext','functional-confirmed'])$(id).oninput=invalidate;
$('reset-brief').onclick=clear;
for(const button of document.querySelectorAll('[data-fixture]'))button.onclick=()=>{
 const key=button.dataset.fixture;download('synthetic-'+key+'.json',JSON.stringify(R.sample()[key],null,2),'application/json');
};
$('load-brief-demo').onclick=()=>{
 clear();const fixture=R.sample();
 for(const key of names){
  const parse=key.endsWith('Playwright')?R.playwright:R.k6;
  scores[key]=parse(JSON.stringify(fixture[key]));$(key+'-note').textContent='Loaded synthetic report.';
 }
 $('currentContext').value=$('baselineContext').value=fixture.context;$('functional-confirmed').checked=true;
 demo=true;$('brief-example-status').textContent='Synthetic example loaded. No real release was tested.';
 build();
};
function render(r){
 $('brief-summary').textContent=(r.synthetic?'Synthetic example · ':'')+r.headline+'. Advisory only, not release approval.';
 const play=panel('Playwright · functional checks'),perf=panel('k6 · performance'),review=panel('Review and missing evidence');
 if(r.cp){
  const t=r.cp.totals;
  play.append(ele('p',t.pass+' clean pass · '+t.fail+' unexpected · '+t.flaky+' flaky/retry-dependent · '+t.known+' expected failure · '+t.skipped+' skipped · '+t.incomplete+' incomplete.','numeric'));
  if(t.fail){play.append(ele('h4','Unexpected current outcomes'));list(play,r.cp.tests.filter(x=>x.status==='fail').map(x=>x.label));}
  if(t.flaky){play.append(ele('h4','Flaky or retry-dependent outcomes'));list(play,r.cp.tests.filter(x=>x.status==='flaky').map(x=>x.label));}
  if(r.functional){
   const f=r.functional;
   play.append(ele('h4','Baseline comparison'),ele('p',f.matched+' matched · '+f.regressions.length+' new failures from clean passes · '+f.unstable.length+' no longer clean · '+f.recoveries.length+' recovered to clean passes · '+f.removed.length+' missing · '+f.added.length+' new · '+f.ambiguous+' ambiguous.','numeric'));
   list(play,[...f.regressions.map(x=>'New failure: '+x),...f.unstable.map(x=>'No longer clean: '+x),...f.recoveries.map(x=>'Recovered: '+x),...f.removed.map(x=>'Missing from current: '+x),...f.added.map(x=>'New to current: '+x)]);
  }else play.append(ele('p','Functional baseline comparison not assessed.','hint'));
 }else play.append(ele('p','No current Playwright report.'));
 if(r.ck){
  perf.append(ele('p','Current file: '+r.ck.shape+'.','hint'));
  const wrap=ele('div',undefined,'scroller'), table=ele('table'),head=ele('thead'),h=ele('tr'),body=ele('tbody');
  table.append(ele('caption','HTTP metric changes'),head,body);
  for(const title of ['Metric','Baseline','Current','Change']){const th=ele('th',title);th.scope='col';h.append(th);}
  head.append(h);
  for(const x of r.comparison){
   const row=ele('tr'),th=ele('th',x.label);th.scope='row';
   row.append(th,ele('td',R.display(x.prev,x.id),'numeric'),ele('td',R.display(x.now,x.id),'numeric'),ele('td',R.deltaDisplay(x.delta,x.id),'numeric'));body.append(row);
  }
  wrap.append(table);perf.append(wrap);
  perf.append(ele('p','Changes are descriptive, not statistical proof of a regression.','hint'));
  if(r.ck.thresholds.length){
   perf.append(ele('h4','Reported threshold verdicts'),ele('p',r.violations.length+' breached of '+r.ck.thresholds.length+' reported.'));
   list(perf,r.ck.thresholds.slice().sort((a,b)=>Number(a.ok)-Number(b.ok)).map(x=>(x.ok?'Met: ':'Breached: ')+x.metric+' · '+x.rule));
  }else perf.append(ele('p','No threshold verdicts in the current file; threshold compliance is unknown.','warn'));
 }else perf.append(ele('p','No current k6 summary.'));
 if(r.concerns.length){review.append(ele('h4','Review'));list(review,r.concerns);}
 if(r.missing.length){review.append(ele('h4','Missing or withheld'));list(review,r.missing);}
 if(!r.concerns.length&&!r.missing.length)review.append(ele('p','No evidence gaps flagged by the importer. This does not validate the release policy or test coverage.'));
 $('brief-output').replaceChildren(play,perf,review);
}
function build(){
 invalidate();
 try{
  if(pending.size)throw Error('Wait for the reports to finish loading.');
  if(Object.keys(errors).length)throw Error('One or more files did not load. Replace them or clear the inputs.');
  const result=R.report({...scores,currentContext:$('currentContext').value,baselineContext:$('baselineContext').value,functionalConfirmed:$('functional-confirmed').checked,synthetic:demo});
  render(result);current=result;$('export-brief').disabled=false;
 }catch(err){$('brief-error').textContent=err.message;}
}
$('build-brief').onclick=build;
$('export-brief').onclick=()=>{if(current)download('release-confidence-brief.md',R.markdown(current),'text/markdown;charset=utf-8');};
