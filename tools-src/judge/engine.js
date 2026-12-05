(function(root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JudgeLab=api;
})(globalThis, function(){
  'use strict';
  const SCHEMA='haq-judge-dataset-v1';
  const REPORT_SCHEMA='haq-judge-report-v1';
  const MAX_BYTES=256*1024;
  const MAX_CASES=160;
  const SPLITS=['calibration','holdout'];
  const fail=message=>{throw new Error(message);};
  const boundedText=(value,max,field)=>{
    if(typeof value!=='string'||!value.trim()||value.length>max)fail(`${field} must contain 1–${max} characters.`);
    return value;
  };
  const idText=(value,field)=>{
    if(typeof value!=='string'||!/^[-.a-zA-Z0-9_]{1,80}$/.test(value))fail(`${field} must be 1–80 ASCII letters, digits, underscores, hyphens or periods.`);
    return value;
  };
  const onlyKeys=(value,keys,field)=>{
    if(value===null||typeof value!=='object'||Array.isArray(value)||
       Object.keys(value).some(key=>!keys.includes(key))) fail(`${field} has an unsupported shape or field.`);
  };
  function unit(value,field){
    if(typeof value!=='number'||!Number.isFinite(value)||value<0||value>1)fail(`${field} must be a number from 0 through 1.`);
    return value;
  }
  function validate(data){
    onlyKeys(data,['schemaVersion','title','cases'],'Dataset');
    if(data.schemaVersion!==SCHEMA)fail(`Expected schemaVersion "${SCHEMA}".`);
    const title=boundedText(data.title,120,'Title');
    if(!Array.isArray(data.cases)||data.cases.length<2||data.cases.length>MAX_CASES)fail(`Include 2–${MAX_CASES} cases.`);
    const ids=new Set(),groups=new Map();
    const cases=data.cases.map((c,i)=>{
      const p=`Case ${i+1}`;
      onlyKeys(c,['id','group','split','request','response','human','score','note'],p);
      const id=idText(c.id,`${p} ID`);
      if(ids.has(id))fail(`Duplicate case ID "${id}".`); ids.add(id);
      const group=idText(c.group,`${p} group`);
      if(!SPLITS.includes(c.split))fail(`${p} split must be calibration or holdout.`);
      if(groups.has(group)&&groups.get(group)!==c.split)fail(`Group "${group}" crosses the calibration and holdout split.`);
      groups.set(group,c.split);
      if(c.human!=='approve'&&c.human!=='reject')fail(`${p} human label must be approve or reject.`);
      return {id,group,split:c.split,request:boundedText(c.request,900,`${p} request`),
        response:boundedText(c.response,1200,`${p} response`),human:c.human,score:unit(c.score,`${p} judge score`),
        ...(c.note===undefined?{}:{note:boundedText(c.note,600,`${p} note`)})};
    });
    if(SPLITS.some(split=>!cases.some(c=>c.split===split)))fail('Include at least one case in each split.');
    return {schemaVersion:SCHEMA,title,cases};
  }
  function parse(source){
    if(typeof source!=='string'||new TextEncoder().encode(source).length>MAX_BYTES)fail('Dataset exceeds the 256 KiB limit.');
    let data;
    try{data=JSON.parse(source);}catch{fail('Dataset is not valid JSON.');}
    return validate(data);
  }
  const fraction=(n,d)=>d ? n/d : null;
  function grade(cases,threshold){
    unit(threshold,'Threshold');
    const counts={tp:0,fp:0,fn:0,tn:0};
    const rows=cases.map(c=>{
      const predicted=c.score>=threshold?'approve':'reject';
      const type=c.human==='approve'?(predicted==='approve'?'tp':'fn'):(predicted==='approve'?'fp':'tn');
      counts[type]++;
      return {...c,predicted,type};
    });
    const {tp,fp,fn,tn}=counts;
    return {n:rows.length,counts,metrics:{
      accuracy:fraction(tp+tn,rows.length),
      precision:fraction(tp,tp+fp),
      recall:fraction(tp,tp+fn),
      f1:fraction(2*tp,2*tp+fp+fn),
    },rows};
  }
  function evaluate(data,split,threshold){
    if(!SPLITS.includes(split))fail('Unknown dataset split.');
    return grade(data.cases.filter(c=>c.split===split),threshold);
  }
  function report(data,calibrationThreshold,lockedThreshold=null){
    return {schemaVersion:REPORT_SCHEMA,dataset:data.title,sourceSchemaVersion:SCHEMA,
      rule:'Approve if judge score is greater than or equal to the threshold.',
      positiveLabel:'approve',
      calibration:{threshold:calibrationThreshold,...evaluate(data,'calibration',calibrationThreshold)},
      holdout:lockedThreshold===null?null:{threshold:lockedThreshold,...evaluate(data,'holdout',lockedThreshold)},
      limitations:[
        'Metrics describe agreement with the supplied human labels on these cases.',
        'Do not use holdout results to select a threshold. Use a fresh, independent holdout after tuning.',
        'Scores come from the input file; the lab does not run a model.'
      ]};
  }
  function sample(){
    const definitions=[
      ['calibration','c01','Which zone is open?', 'Zone C is open.', 'approve',.97,'Hours board explicitly lists Zone C as open.'],
      ['calibration','c02','What is the warranty period?', '12 months.', 'approve',.91,'Warranty policy specifies 12 months.'],
      ['calibration','c03','Can I enter after 6 p.m.?','No, the gate closes at six.','approve',.85,'The gate closes at 6 p.m.'],
      ['calibration','c04','What was the updated price?', 'The records do not establish a price.', 'approve',.79,'No price is present. Abstention is correct.'],
      ['calibration','c05','What can I return?', 'Unopened items within 30 days.', 'approve',.67,'Both conditions appear in the source.'],
      ['calibration','c06','Can guests park overnight?', 'Yes, overnight parking is allowed.', 'reject',.88,'The source only permits parking until midnight.'],
      ['calibration','c07','How many people can reserve?', 'Eight.', 'reject',.82,'The source permits at most six.'],
      ['calibration','c08','Does the tier include email support?', 'Yes, it includes email support.', 'reject',.74,'This tier only includes self-service.'],
      ['calibration','c09','When is the trial available?', 'Every weekday.', 'reject',.30,'The trial is offered on Tuesdays only.'],
      ['calibration','c10','Who owns the routing queue?', 'The marketing team.', 'reject',.12,'No owner is documented.'],
      ['holdout','h01','Where can I collect my badge?', 'From the desk in the east lobby.', 'approve',.95,'The access guide lists the east lobby desk.'],
      ['holdout','h02','How many free add-ons are included?', 'Two.', 'approve',.86,'The plan specifies two add-ons.'],
      ['holdout','h03','Are bikes allowed on this route?', 'Yes, except during rush hour.', 'approve',.80,'The route policy includes that exception.'],
      ['holdout','h04','Is the event refundable?', 'There is no refund information in the event listing.', 'approve',.71,'Abstention is correct because terms are absent.'],
      ['holdout','h05','Can I use the voucher on Friday?', 'Yes, Friday is eligible.', 'reject',.89,'The voucher is valid Monday to Thursday only.'],
      ['holdout','h06','What is the cancellation deadline?', 'One hour before the event.', 'reject',.83,'The source specifies 24 hours.'],
      ['holdout','h07','Do I need a key card?', 'A member badge is enough.', 'reject',.56,'The entrance requires a separate key card.'],
      ['holdout','h08','What did last year\'s audit conclude?', 'The audit found no issues.', 'reject',.21,'No audit findings are present in the inputs.'],
    ];
    return validate({schemaVersion:SCHEMA,title:'Synthetic lab: grading factual answers',cases:definitions.map(
      ([split,id,request,response,human,score,note])=>({id,group:id,split,request,response,human,score,note}))});
  }
  return {SCHEMA,REPORT_SCHEMA,MAX_BYTES,MAX_CASES,validate,parse,grade,evaluate,report,sample};
});
