'use strict';
const P=globalThis.EvalPack,$=id=>document.getElementById(id);
const element=(type,text)=>{const e=document.createElement(type);if(text!==undefined)e.textContent=text;return e};
const fieldMap={title:'title',duration:'duration',deadline:'deadline',question:'question',sourceId:'source',excerpt:'excerpt',answer:'answer',wrong:'wrong'};
let pack,decisions,report,graded,revision=0;
function choices(kind,ids){
 $('pack-checks').replaceChildren(...P.suites[kind].map(([id,label])=>{
  const node=element('label'),input=element('input');input.type='checkbox';input.value=id;input.checked=ids.includes(id);
  node.append(input,document.createTextNode(label));return node;
 }));
}
function showForm(spec,ids){
 $('kind').value=spec.kind;
 $('calendar-fields').hidden=spec.kind!=='calendar';
 $('grounded-fields').hidden=spec.kind!=='grounded';
 for(const [k,id] of Object.entries(fieldMap))if(Object.hasOwn(spec,k))$('pack-'+id).value=spec[k];
 choices(spec.kind,ids);
 $('pack-guide').textContent=spec.kind==='calendar'?
  'Compare the two one-minute-late slots below. The overlap check catches only the case with a busy block. Enable the deadline check and verify that the isolated case is caught while the on-time slot is still accepted.':
  'An exact answer can still cite the wrong source. Enable the source ID check and see which previously accepted output the evaluator now rejects. The no-source case should still accept abstention.';
}
function readForm(){
 const kind=$('kind').value;
 const spec=P.sample(kind);
 for(const [k,id] of Object.entries(fieldMap))if(Object.hasOwn(spec,k)){
  const node=$('pack-'+id);spec[k]=k==='duration'?node.valueAsNumber:node.value;
 }
 return spec;
}
function invalidate(){
 revision++;
 pack=decisions=report=graded=undefined;
 $('pack-score').textContent='Inputs changed. Run the pack to update results.';
 $('pack-rows').replaceChildren();setActions(false);$('pack-message').textContent='';
}
function setActions(enabled){
 for(const id of ['pack-export','decisions-export','report-export','decisions-import','run-export'])$(id).disabled=!enabled;
}
function rowClass(status){return status==='PASS'?'good':status==='FAIL'?'warn':''}
function render(source,r){
 report=r;
 const intro=element('strong',r.verdict+' · '+source),nums=element('ul');nums.className='pack-score-list';
 for(const [i,n] of Object.entries(r.counts))nums.append(element('li',n+' '+i));
 $('pack-score').replaceChildren(intro,nums);
 const table=element('table'),head=element('thead'),header=element('tr'),body=element('tbody');
 const names=['Case','Expected','Observed','Eval result'];
 for(const name of names){const th=element('th',name);th.scope='col';header.append(th);}
 head.append(header);table.append(element('caption',pack.requirement.title),head,body);
 const checkNames=Object.fromEntries(P.suites[pack.requirement.kind]);
 for(const [i,row] of r.rows.entries()){
  const c=pack.cases[i],tr=element('tr'),name=element('th',c.label);name.scope='row';
  const detail=element('details'),criterion=element('p',c.criterion),summary=element('summary','Inspect case');
  detail.className='pack-case-note';
  const data=element('pre',JSON.stringify({input:c.input,candidate:c.candidate},null,2));data.className='pack-case-data';
  detail.append(summary,criterion,data);name.append(detail);
  const verdict=element('td'),label=element('strong',row.status);label.className=rowClass(row.status);verdict.append(label);
  if(row.failedChecks.length)verdict.append(element('br'),document.createTextNode(row.failedChecks.map(id=>checkNames[id]).join('; ')));
  tr.append(name,element('td',row.expected),element('td',row.observed??'No decision'),verdict);body.append(tr);
 }
 $('pack-rows').replaceChildren(table);setActions(true);
}
function load(next){
 revision++;
 pack=next;decisions=P.builtIn(pack);graded=decisions;render('built-in evaluator',P.score(pack,decisions));
}
function run(){
 try{
  load(P.create(readForm(),[...$('pack-checks').querySelectorAll('input:checked')].map(x=>x.value)));
  $('pack-message').textContent='';
 }catch(e){invalidate();$('pack-message').textContent=e.message;}
}
function starter(){
 const kind=$('kind').value;
 showForm(P.sample(kind),kind==='calendar'?['window','duration','overlap']:['answer']);
 run();
}
function download(value,filename){
 const link=element('a');
 link.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'}));
 link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
async function file(input,apply){
 const f=input.files[0],started=revision;if(!f)return;
 try{
  if(f.size>P.limit)throw Error('Use a JSON file no larger than 64 KiB.');
  const content=await f.text();if(input.files[0]!==f||started!==revision)return;
  apply(content);
 }catch(e){if(input.files[0]===f&&started===revision)$('pack-message').textContent=e.message;}
 finally{if(input.files[0]===f)input.value='';}
}
$('kind').onchange=starter;
for(const id of [...Object.values(fieldMap).map(x=>'pack-'+x),'pack-checks'])$(id).addEventListener('input',invalidate);
$('pack-run').onclick=run;
$('pack-complete').onclick=()=>{for(const c of $('pack-checks').querySelectorAll('input'))c.checked=true;run();};
$('pack-export').onclick=()=>{if(pack)download(pack,'hyper-agile-eval-pack.json');};
$('decisions-export').onclick=()=>{if(decisions)download(decisions,'hyper-agile-built-in-decisions.json');};
$('report-export').onclick=()=>{if(report)download(report,'hyper-agile-eval-pack-report.json');};
$('run-export').onclick=async()=>{
 const start=revision;
 try{
  if(!pack||!graded)return;
  if(!globalThis.crypto?.subtle)throw Error('Open the tool on the secure portal, or use the Node normalize command.');
  const result=await P.regressionRun(pack,graded,async input=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(input))),b=>b.toString(16).padStart(2,'0')).join(''));
  if(start===revision){
   download(result,'eval-pack-regression-run.json');
   $('pack-message').textContent='Regression run saved. Compare it with another run in the AI Eval Regression Workbench.';
  }
 }catch(e){if(start===revision)$('pack-message').textContent=e.message;}
};
$('pack-import').onchange=e=>file(e.currentTarget,content=>{
 const x=P.importPack(content);
 showForm(x.requirement,x.selectedChecks);load(x);
 $('pack-message').textContent='Labeled cases regenerated from the requirement; saved case content was not trusted.';
});
$('decisions-import').onchange=e=>file(e.currentTarget,content=>{
 if(!pack)throw Error('Run an eval pack first.');
 const next=P.parse(content),r=P.score(pack,next);revision++;graded=next;
 render('external guard decisions',r);$('pack-message').textContent='External decisions compared with the regenerated labels.';
});
starter();
