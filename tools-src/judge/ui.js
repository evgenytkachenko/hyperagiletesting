'use strict';
(() => {
  const lab=globalThis.JudgeLab, $=id=>document.getElementById(id);
  const el=(type,text)=>{const n=document.createElement(type);if(text!==undefined)n.textContent=text;return n;};
  const humanLabel=value=>value==='approve'?'Approve':'Reject';
  const decisions={tp:'Correct approval',fp:'False approval',fn:'False rejection',tn:'Correct rejection'};
  const pct=n=>n===null?'Not defined':`${(100*n).toFixed(1)}%`;
  const metricInfo=[
    ['accuracy','Accuracy','All decisions that match the human label'],
    ['precision','Precision','Among judge approvals, the fraction people approved'],
    ['recall','Recall','Among human approvals, the fraction the judge approved'],
    ['f1','F1','Harmonic mean of precision and recall; calculated as 2TP ÷ (2TP + FP + FN)'],
  ];
  let data, key, lock=null, loadSequence=0;
  const locks=new Map();
  const threshold=()=>$('judge-threshold').valueAsNumber;
  function datasetKey(dataset){
    return JSON.stringify(dataset.cases.slice().sort((a,b)=>a.id.localeCompare(b.id)));
  }
  function load(next,status){
    data=next;
    key=datasetKey(next);
    lock=locks.get(key)??null;
    $('judge-threshold').value='0.80';
    const c=next.cases.filter(x=>x.split==='calibration').length;
    $('data-name').textContent=`${next.title} · ${c} calibration cases · ${next.cases.length-c} holdout cases`;
    $('import-status').textContent=status;
    renderCalibration();
    renderHoldout();
  }
  function metrics(parent,r){
    const tally=el('dl');tally.className='tally';
    for(const [key,label,description] of metricInfo){
      const item=el('div'),term=el('dt',label),value=el('dd',pct(r.metrics[key]));
      value.title=description; item.append(term,value);tally.append(item);
    }
    parent.append(tally);
  }
  function labelCell(tag,text){
    const cell=el(tag,text);
    if(tag==='th')cell.scope='col';
    return cell;
  }
  function caseTable(parent,r,name){
    const scroll=el('div');scroll.className='scroller table-boundary';scroll.tabIndex=0;
    scroll.setAttribute('role','region');scroll.setAttribute('aria-label',`${name} case table`);
    const table=el('table'),caption=el('caption',`${name} decisions · mismatches first`),head=el('thead'),body=el('tbody'),row=el('tr');
    row.append(...['Case','Score','Human','Judge','Result'].map(h=>labelCell('th',h)));head.append(row);
    const ordered=r.rows.slice().sort((a,b)=>Number(['fp','fn'].includes(b.type))-Number(['fp','fn'].includes(a.type)));
    for(const c of ordered){
      const tr=el('tr'),name=el('th');name.scope='row';name.append(el('span',c.id));
      const detail=el('details'),summary=el('summary','Read example'),terms=el('dl');
      detail.className='case-detail';
      summary.setAttribute('aria-label',`Read example ${c.id}`);
      for(const [key,value] of [['Request',c.request],['Answer',c.response],['Human note',c.note]]){
        if(value!==undefined)terms.append(el('dt',key),el('dd',value));
      }
      detail.append(summary,terms);name.append(detail);
      const result=el('td',decisions[c.type]);result.className=['fp','fn'].includes(c.type)?'warn':'good';
      tr.append(name,el('td',String(c.score)),el('td',humanLabel(c.human)),el('td',humanLabel(c.predicted)),result);
      body.append(tr);
    }
    table.append(caption,head,body);scroll.append(table);parent.append(scroll);
  }
  function renderSplit(target,r,name){
    const {tp,fp,fn,tn}=r.counts;
    const summary=el('p',`${tp} correct approvals · ${fp} false approvals · ${fn} false rejections · ${tn} correct rejections`);
    summary.className='hint';target.replaceChildren(summary);metrics(target,r);
    const explanation=el('details'),summaryTitle=el('summary','How these metrics are computed'),list=el('ul');
    for(const [,title,description] of metricInfo)list.append(el('li',`${title}: ${description}.`));
    const note=el('p','“Not defined” means there is no applicable denominator, not that the score was zero.');
    explanation.append(summaryTitle,list,note);target.append(explanation);
    caseTable(target,r,name);
  }
  function renderCalibration(){
    const t=threshold();
    $('judge-threshold-value').textContent=t.toFixed(2);
    renderSplit($('judge-calibration'),lab.evaluate(data,'calibration',t),'Calibration');
  }
  function renderHoldout(){
    const target=$('judge-holdout');
    target.hidden=lock===null;
    // Keep the current focus on the lock button when reading results; aria-disabled is enforceable in its click handler.
    $('judge-lock').setAttribute('aria-disabled',String(lock!==null));
    if(lock===null){
      target.replaceChildren();
      $('judge-lock-status').textContent='Holdout is hidden until you lock a threshold.';
    } else {
      $('judge-lock-status').textContent=`Holdout evaluated at locked threshold ${lock.toFixed(2)}. Moving the slider changes calibration only.`;
      renderSplit(target,lab.evaluate(data,'holdout',lock),'Holdout');
    }
  }
  function download(value,filename){
    const blob=new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json'});
    const url=URL.createObjectURL(blob), link=el('a');
    link.href=url;link.download=filename;
    document.body.append(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  $('judge-threshold').addEventListener('input',renderCalibration);
  $('judge-lock').addEventListener('click',()=>{
    if(lock!==null)return;
    if(locks.size>=24){
      $('judge-lock-status').textContent='This page session has reached its 24-dataset limit. Refresh to open a new session; do not reuse inspected data as a fresh holdout.';
      return;
    }
    lock=threshold();locks.set(key,lock);renderHoldout();
  });
  $('judge-export').addEventListener('click',()=>download(lab.report(data,threshold(),lock),'judge-agreement-report.json'));
  $('download-sample').addEventListener('click',()=>download(lab.sample(),'judge-sample-dataset.json'));
  $('sample-data').addEventListener('click',()=>{
    loadSequence++;
    $('judge-import').value='';
    load(lab.sample(),'Synthetic sample loaded.');
  });
  $('judge-import').addEventListener('change',async event=>{
    const file=event.currentTarget.files[0],request=++loadSequence;
    if(!file)return;
    try{
      if(file.size>lab.MAX_BYTES)throw new Error('Dataset exceeds the 256 KiB limit.');
      const parsed=lab.parse(await file.text());
      if(request!==loadSequence)return;
      load(parsed,'Dataset loaded from this device.');
    }catch(err){
      if(request===loadSequence)$('import-status').textContent=`${err.message} Current dataset kept.`;
    }finally{
      if(request===loadSequence)$('judge-import').value='';
    }
  });
  load(lab.sample(),'');
})();
