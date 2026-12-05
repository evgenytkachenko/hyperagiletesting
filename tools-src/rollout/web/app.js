const el=id=>document.getElementById(id);
const labels={
  'hidden-cohort':['The green dashboard','Start with the pooled error rate. Would you widen from this checkpoint?'],
  'not-enough-traffic':['The quiet canary','No Android candidate requests failed in the first window. Is that enough?'],
  'previous-build':['The wrong build','A green measurement only helps if it came from the candidate being evaluated.'],
  'healthy':['The steady rollout','Follow the candidate through three observation checkpoints.'],
  'guardrail-failed':['The failed recovery check','App metrics pass. What happens when a mandatory recovery check fails?'],
  'stale-data':['The stale dashboard','Are these readings current enough to use at the checkpoint?']
};
let key='hidden-cohort',pack=fixtures[key],stage=0,revealed=false,inspecting=false,guess='';
const htmlEscape=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pctText=n=>n===null?'Unavailable':(n===0?'0':n<.01?'<0.01':n.toFixed(2))+'%';
const e=htmlEscape,pretty=s=>s==='web'?'Web':s==='android'?'Android':s.replaceAll('-',' ');
const phrasing={ADVANCE:'Advance',HOLD:'Hold',ROLLBACK:'Roll back',COMPLETE:'Complete'};
function download(name,object){
  const url=URL.createObjectURL(new Blob([typeof object==='string'?object:JSON.stringify(object,null,2)+'\n'],{type:name.endsWith('.md')?'text/markdown':'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function library(){
  el('cases').replaceChildren();
  for(const [i,k] of Object.keys(fixtures).entries()){
    const b=document.createElement('button');b.type='button';b.className='case';
    b.setAttribute('aria-current',String(k===key));
    b.innerHTML='<em aria-hidden="true">'+String(i+1).padStart(2,'0')+'</em><span>'+e(labels[k][0])+'</span>';
    b.addEventListener('click',()=>{select(k,fixtures[k]);el('deck').focus()});
    el('cases').append(b);
  }
}
function select(k,scenario){
  key=k;pack=scenario;stage=0;revealed=false;inspecting=false;guess='';
  el('error').hidden=true;library();render();
}
function segmentCards(segments,withVerdict){
  return segments.map(s=>{
    const bar=(v,bad)=>'<div aria-hidden="true" class="meter'+(bad?' bad':'')+'"><i style="width:'+Math.min(100,Math.max(0,(v??0)*25))+'%"></i></div>';
    const has=s.candidate;
    return '<article class="signal'+(withVerdict&&s.status==='breach'?' breach':'')+'"><h4>'+e(pretty(s.id))+'</h4>'+
      (has?'<div>Candidate <strong>'+e(pctText(s.candidateRate))+'</strong> · '+s.candidate.errors+'/'+s.candidate.requests+bar(s.candidateRate,withVerdict&&s.status==='breach')+
      '</div><div>Control <strong>'+e(pctText(s.controlRate))+'</strong> · '+s.control.errors+'/'+s.control.requests+bar(s.controlRate,false)+'</div>'
      :'<p class="note">No usable measurement at this checkpoint.</p>')+'</article>';
  }).join('');
}
function report(){
  return replay(pack,{through:stage+1});
}
function render(){
  const r=report(),x=r.reports.at(-1),p=r.policy;
  const [title,hint]=key?labels[key]:[pack.title,'Imported scenario. Review its policy before drawing a conclusion.'];
  const cohortCount=x.aggregate.segmentsObserved+'/'+x.aggregate.segmentsRequired;
  const aggregateLabel=x.aggregate.segmentsObserved<x.aggregate.segmentsRequired?'Partial pooled error rate':'Pooled error rate';
  const result=phrasing[x.decision];const guesses=x.exposure===100?['COMPLETE','HOLD','ROLLBACK']:['ADVANCE','HOLD','ROLLBACK'];
  const next=r.reports.length<pack.checkpoints.length;
  let feedback=guess?(guess===x.decision?'You made the same call as the policy.':'The policy recommends '+result.toLowerCase()+'.'):'Policy recommendation: '+result.toLowerCase()+'.';
  if(x.decision==='ROLLBACK')feedback+=' Review the breached evidence with the release owner; this lab never executes a rollback.';
  else if(x.decision==='HOLD')feedback+=' Stay at '+x.exposure+'% and resolve the evidence gap before widening.';
  else if(x.decision==='COMPLETE')feedback+=' All configured checks cleared at full exposure. Continue monitoring.';
  else feedback+=' The checks clear this checkpoint for a proposed move to '+x.next+'%.';
  el('deck').innerHTML=
    '<header class="deck-head"><p class="eyebrow">'+(key?'RECORDED SIMULATION':'IMPORTED REHEARSAL')+'</p><h2 id="scenario-title">'+e(title)+'</h2><p class="context">'+e(hint)+'</p>'+
    '<ol class="checkpoints" aria-label="Checkpoints">'+pack.checkpoints.map((d,i)=>'<li class="cp'+(i===stage?' current':'')+'"'+(i===stage?' aria-current="step"':'')+'>'+(i+1)+'. '+(i<=stage?d.exposure+'% exposure':'Checkpoint')+'</li>').join('')+'</ol></header>'+
    '<div class="content"><p class="eyebrow">CHECKPOINT '+(stage+1)+' OF '+pack.checkpoints.length+' · '+e(r.release.risk.toUpperCase())+' RISK</p>'+
    '<h3>'+aggregateLabel+'</h3><div class="numbers"><div class="number"><span class="label">CANDIDATE</span><strong>'+e(pctText(x.aggregate.candidate))+'</strong></div><div class="number"><span class="label">REFERENCE CONTROL</span><strong>'+e(pctText(x.aggregate.control))+'</strong></div></div>'+
    '<p class="note">'+cohortCount+' customer groups reported usable measurements. The pooled rate is context, not a release gate.</p>'+
    '<details class="policy-box"'+(inspecting?' open':'')+'><summary>Inspect per-group evidence and criteria</summary><p>Per group: at least '+p.minCandidate+' candidate and '+p.minControl+' control requests. Ceiling: '+p.maxErrorBps/100+'% errors; no more than '+p.maxIncreaseBps/100+' percentage points over control. Evidence must match the candidate commit and stage, and be at most '+p.maxAgeMinutes+' minutes old. Bars show 0–4%; larger values are clipped at the right edge.</p>'+
    '<div class="signal-grid">'+segmentCards(x.segments,revealed)+'</div>'+
    '<p>Required checks: '+x.checks.map(c=>e(pretty(c.id)+': '+c.status)).join(' · ')+'</p></details>'+
    (revealed?'<div id="verdict" tabindex="-1" class="result '+(x.decision==='ROLLBACK'?'bad':x.decision==='HOLD'?'hold':'')+'"><p class="eyebrow">RECOMMENDATION · '+e(x.at)+'</p><h3>'+result+'</h3><p>'+e(feedback)+'</p></div>'+
      (x.findings.length?'<h3>What drove the decision</h3><ul class="finding-list">'+x.findings.map(f=>'<li><b>'+e(pretty(f.subject))+'</b> · '+e(f.message)+'<br><small>Next owner: '+e(f.owner)+'</small></li>').join('')+'</ul>':
        '<p class="note">All configured checks passed for this checkpoint. That is not a guarantee of future performance.</p>')+
      '<div class="actions">'+(next?'<button id="continue" type="button" class="primary">Open next checkpoint</button>':'')+'<button id="export" type="button" class="secondary">Download JSON receipt</button><button id="export-memo" type="button" class="secondary">Download handoff note</button><button id="restart" type="button" class="secondary">Replay from start</button></div>'
      :'<fieldset class="guess"><legend>What would you recommend?</legend><div class="actions">'+
        guesses.map(g=>'<button class="option'+(g===guess?' active':'')+'" type="button" data-guess="'+g+'" aria-pressed="'+(g===guess)+'">'+phrasing[g]+'</button>').join('')+'</div></fieldset>'+
      '<button type="button" id="reveal" class="primary">Reveal policy decision</button>')+'</div>';
  const details=el('deck').querySelector('details');
  details.addEventListener('toggle',()=>{inspecting=details.open});
  el('deck').querySelectorAll('[data-guess]').forEach(b=>b.addEventListener('click',()=>{
    guess=b.dataset.guess;
    el('deck').querySelectorAll('[data-guess]').forEach(item=>{const on=item.dataset.guess===guess;item.classList.toggle('active',on);item.setAttribute('aria-pressed',String(on))});
    el('announcement').textContent='Prediction: '+phrasing[guess];
  }));
  el('reveal')?.addEventListener('click',()=>{revealed=true;inspecting=details.open;render();el('verdict').focus()});
  el('continue')?.addEventListener('click',()=>{stage++;revealed=false;guess='';inspecting=false;render();el('deck').focus()});
  el('export')?.addEventListener('click',()=>download(r.release.id+'-receipt.json',{...r,usage:'historical-rehearsal',attribution:'supplied and not authenticated',lastPrediction:guess||null}));
  el('export-memo')?.addEventListener('click',()=>download(r.release.id+'-decision.md',decisionMemo(r)));
  el('restart')?.addEventListener('click',()=>{select(key,pack);el('deck').focus()});
}
el('download-pack').addEventListener('click',()=>download(pack.release.id+'-scenario.json',pack));
el('import-pack').addEventListener('change',async ev=>{
  const f=ev.target.files[0];if(!f)return;
  try{
    if(f.size>MAX_BYTES)throw Error('Import must be under 256 KiB.');
    const incoming=parsePack(await f.text());select(null,incoming);el('deck').focus();el('announcement').textContent='Imported scenario: '+incoming.title;
  }catch(error){el('error').textContent=error.message;el('error').hidden=false}
  finally{ev.target.value=''}
});
library();render();
