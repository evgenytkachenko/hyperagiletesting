'use strict';
const S=globalThis.ScenarioStudio,$=id=>document.getElementById(id);
const create=(type,text)=>{const e=document.createElement(type);if(text!==undefined)e.textContent=text;return e};
let result;
for(const [id,name] of S.checks){
 const label=create('label'),input=create('input');
 label.className='choice';input.type='checkbox';input.value=id;
 label.append(input,document.createTextNode(name));$('checks').append(label);
}
const name=id=>S.checks.find(x=>x[0]===id)?.[1];
const checkInputs=()=>$('checks').querySelectorAll('input');
function initialize(x,selected){
 for(const k of ['title','duration','earliest','deadline'])$(k).value=x[k];
 $('busy').value=x.busy.map(x=>x.join('-')).join('\n');
 checkInputs().forEach(x=>x.checked=selected.includes(x.value));
}
function getInput(){
 const busy=$('busy').value.trim();
 return {title:$('title').value,duration:$('duration').valueAsNumber,earliest:$('earliest').value.trim(),
 deadline:$('deadline').value.trim(),busy:busy?busy.split(/\r?\n/).filter(x=>x.trim()).map(x=>x.trim().split(/\s*[-–]\s*/)):[]};
}
function invalidate(){
 result=undefined;
 $('score').textContent='Inputs changed. Run the suite to update the results.';
 $('matrix').replaceChildren();$('export').disabled=true;$('message').textContent='';
}
function render(r){
 result=r;const summary=create('strong',r.verdict==='CONTROLS AND MUTATIONS PASS'?'All tested controls and defects scored as expected':r.verdict);
 $('score').replaceChildren(summary,document.createTextNode(`${r.caught} of ${r.applicable} applicable defects caught. Not-applicable rows are excluded.`));
 const table=create('table'),head=create('thead'),h=create('tr'),body=create('tbody');
 table.append(create('caption',r.scenario.title));
 for(const label of ['Candidate','Proposed slot','Suite result']){const c=create('th',label);c.scope='col';h.append(c)}
 head.append(h);table.append(head,body);
 for(const r of result.rows){
  const tr=create('tr'),label=create('th',r.label),slot=create('td',r.slot?`Day ${r.slot.day} · ${r.slot.start}–${r.slot.end}`:r.status==='NOT APPLICABLE'?'—':'None');
  label.scope='row';slot.className='mono';
  const verdict=create('td'),badge=create('strong',r.status);
  badge.className=['CAUGHT','CONTROL PASSED'].includes(r.status)?'good':['ESCAPED','CONTROL REJECTED'].includes(r.status)?'warn':'';
  const broken=r.checks.filter(c=>c.verdict==='FAIL').map(c=>name(c.id));
  verdict.append(badge);if(broken.length)verdict.append(create('br'),document.createTextNode(broken.join('; ')));
  tr.append(label,slot,verdict);body.append(tr);
 }
 $('matrix').replaceChildren(table);$('export').disabled=false;
}
function run(){
 try{const ids=[...checkInputs()].filter(i=>i.checked).map(x=>x.value);render(S.execute(getInput(),ids));$('message').textContent='';}
 catch(e){invalidate();$('message').textContent=e.message;}
}
$('run').onclick=run;
$('all').onclick=()=>{checkInputs().forEach(x=>x.checked=true);run();};
$('reset').onclick=()=>{initialize(S.sample(),['duration']);run();};
for(const id of ['title','duration','earliest','deadline','busy','checks'])$(id).addEventListener('input',invalidate);
$('export').onclick=()=>{
 if(!result)return;const a=create('a');
 a.href=URL.createObjectURL(new Blob([S.exportReplay(result)],{type:'application/json'}));
 a.download='hyper-agile-scenario.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('import').onchange=async e=>{
 const input=e.currentTarget,f=input.files[0];if(!f)return;
 try{
  if(f.size>S.MAX_BYTES)throw Error('This file is larger than 32 KiB.');
  const parsed=S.readReplay(await f.text());if(input.files[0]!==f)return;
  initialize(parsed.scenario,parsed.selectedChecks);render(parsed);$('message').textContent='Recomputed from the imported scenario and checks. Saved verdicts were not used.';
 }catch(err){if(input.files[0]===f)$('message').textContent=err.message;}
 finally{if(input.files[0]===f)input.value='';}
};
initialize(S.sample(),['duration']);run();

function renderContrast(){
 const withDeadline=$('contrast-deadline').checked;
 const runs=S.compareDeadlineFixtures(withDeadline);
 const table=create('table'),caption=create('caption','Same checks, different calendars');
 const head=create('thead'),heading=create('tr'),body=create('tbody');
 caption.id='contrast-caption';
 for(const h of ['What we checked','A · No afternoon block','B · Afternoon block']){const c=create('th',h);c.scope='col';heading.append(c)}
 head.append(heading);table.append(caption,head,body);
 const details=[
  ['Valid slot: 14:15–15:00',r=>r.rows.find(x=>x.id==='alternate')],
  ['Late slot: 14:16–15:01',r=>r.rows.find(x=>x.id==='late')],
  ['Defects caught on this calendar',r=>({status:`${r.caught}/${r.applicable}`})],
 ];
 for(const [label,getRow] of details){
  const tr=create('tr'),th=create('th',label);th.scope='row';tr.append(th);
  for(const run of runs){
   const row=getRow(run),td=create('td'),badge=create('strong',row.status==='CONTROL PASSED'?'Accepted':row.status==='CAUGHT'?'Caught':row.status==='ESCAPED'?'Escaped':row.status);
   badge.className=['CAUGHT','CONTROL PASSED'].includes(row.status)?'good':row.status==='ESCAPED'?'warn':'';
   td.append(badge);
   const reasons=row.checks?.filter(c=>c.verdict==='FAIL').map(c=>name(c.id));
   if(reasons?.length)td.append(document.createTextNode(reasons.join('; ')));
   tr.append(td);
  }
  body.append(tr);
 }
 $('contrast-table').replaceChildren(table);
 $('contrast-note').textContent=withDeadline?
  'The deadline check now catches 15:01 on both calendars. The valid 15:00 slot still passes. Calendar A isolates the deadline because the late slot does not overlap a busy block.':
  'Calendar B caught all six inserted defects, but overlap alone caught the late slot. Calendar A exposes the missing deadline check: without that busy block, 15:01 slips through.';
}
$('contrast-deadline').onchange=renderContrast;
renderContrast();
