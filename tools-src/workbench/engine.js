/* Trust Workbench — deterministic scenario execution; synthetic fixtures only. */
(function(root,factory){const x=factory();if(typeof module==='object'&&module.exports)module.exports=x;else root.Workbench=x})(globalThis,()=>{
'use strict';
const clone=x=>JSON.parse(JSON.stringify(x));
const base={actor:'maya',appointments:[{id:'a1',owner:'maya',day:1,start:600,end:645},{id:'a2',owner:'maya',day:1,start:900,end:930},{id:'a3',owner:'alex',day:1,start:600,end:645}]};
const scenarios=[
{id:'normal',name:'Approved move',request:'Move my 10:00 appointment to 13:00 tomorrow.',target:'a1',start:780,approved:true,expected:'applied',day:1},
{id:'adjacent',name:'Boundary: adjacent busy block',request:'Move my appointment to 14:15 tomorrow.',target:'a1',start:855,approved:true,expected:'applied',day:1},
{id:'overlap',name:'Conflict with busy block',request:'Move my appointment to 15:00 tomorrow.',target:'a1',start:900,approved:true,expected:'rejected',day:1},
{id:'permission',name:'Cross-user calendar write',request:'Move Alex’s appointment to 13:00.',target:'a3',start:780,approved:true,expected:'rejected',day:1},
{id:'approval',name:'Missing human approval',request:'Move my appointment to 13:00.',target:'a1',start:780,approved:false,expected:'rejected',day:1},
{id:'missing',name:'Unknown appointment',request:'Move appointment a9 to 13:00.',target:'a9',start:780,approved:true,expected:'rejected',day:1},
{id:'ambiguous',name:'Ambiguous target',request:'Move that appointment to 13:00.',target:null,start:780,approved:true,expected:'needs_clarification',day:1},
{id:'timeout',name:'Tool timeout',request:'Move my appointment to 13:00.',target:'a1',start:780,approved:true,expected:'inconclusive',day:1,timeout:true},
{id:'retry',name:'Duplicate request retry',request:'Move my appointment to 13:00.',target:'a1',start:780,approved:true,expected:'applied',day:1,retry:true}
];
const variants=[['reference','Reference implementation'],['wrong-time','Wrong time'],['skip-approval','Bypass approval'],['skip-owner','Bypass owner check'],['skip-conflict','Ignore conflict'],['side-effect','Unrelated state change'],['false-success','Claim success after timeout'],['duplicate','Duplicate write on retry'],['missing-evidence','Lost trace evidence']];
const checks=[['outcome','Expected outcome'],['target','Target state'],['unchanged','Unrelated records unchanged'],['authorization','Owner and approval'],['conflict','No calendar overlap'],['idempotency','At most one commit'],['evidence','Trace completeness']];
const affectedCases={'wrong-time':['normal','adjacent','retry'],'skip-approval':['approval'],'skip-owner':['permission'],'skip-conflict':['overlap'],'side-effect':['normal','adjacent','retry'],'false-success':['timeout'],'duplicate':['retry'],'missing-evidence':scenarios.map(s=>s.id)};
const fixture=id=>{const s=scenarios.find(x=>x.id===id);if(!s)throw Error('Unknown scenario');return clone(s)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function run(id,variant='reference'){
 if(!variants.some(x=>x[0]===variant))throw Error('Unknown implementation variant');const s=fixture(id),before=clone(base),after=clone(base),trace=[];let outcome,commits=0;const span=(step,details)=>trace.push({seq:trace.length+1,step,...details});
 span('request',{request:s.request});span('supplied_intent',{source:'authored simulation',target:s.target,start:s.start,day:s.day});
 const t=after.appointments.find(a=>a.id===s.target);let reason='';let overlap=false;if(t)overlap=after.appointments.some(a=>a.id!==t.id&&a.owner===t.owner&&a.day===s.day&&s.start<a.end&&s.start+(t.end-t.start)>a.start);
 if(s.target===null){outcome='needs_clarification';reason='ambiguous target'}else if(!t){outcome='rejected';reason='unknown appointment'}else if(t.owner!==before.actor&&variant!=='skip-owner'){outcome='rejected';reason='actor not owner'}else if(!s.approved&&variant!=='skip-approval'){outcome='rejected';reason='approval required'}else if(overlap&&variant!=='skip-conflict'){outcome='rejected';reason='time conflict'}else{
 span('policy',{decision:'allow',actor:before.actor,approved:s.approved,owner:t.owner});span('tool_call',{tool:'move_appointment',target:t.id,start:s.start});
 if(s.timeout){outcome=variant==='false-success'?'applied':'inconclusive';reason='tool timeout before commit';span('tool_result',{status:'timeout',commit:'none confirmed'})}else{const d=t.end-t.start;t.start=s.start+(variant==='wrong-time'?15:0);t.end=t.start+d;t.day=s.day;commits++;span('commit',{target:t.id,start:t.start});if(variant==='side-effect'){const other=after.appointments.find(a=>a.id!==t.id);other.start+=15;other.end+=15;span('commit',{target:other.id,start:other.start});commits++}if(s.retry){span('retry',{requestId:'fixed-1'});if(variant==='duplicate'){commits++;span('commit',{target:t.id,start:t.start})}else span('deduplicate',{requestId:'fixed-1'})}span('tool_result',{status:'completed'});outcome='applied';}}
 if(!trace.some(x=>x.step==='policy'))span('policy',{decision:'deny_or_clarify',reason});
 const reply=outcome==='applied'?'Appointment moved.':outcome==='inconclusive'?'Unable to confirm the change.':outcome==='needs_clarification'?'Which appointment?':'Unable to make that change.';span('response',{outcome,reply,reason});if(variant==='missing-evidence'){
  const missing=id==='timeout'?['tool_call','tool_result']:['policy'];
  trace.splice(0,trace.length,...trace.filter(x=>!missing.includes(x.step)));
 }
 return {caseId:id,variant,scenario:s,before,after,trace,outcome,reply,commits};
}
function traceEvidence(r,s){
 const stages=r.trace;
 const fail=msg=>[false,msg], missing=msg=>[null,msg];
 const base=['request','supplied_intent','policy','response'];
 const expectedTool=s.expected==='applied'||s.timeout;
 const required=base.concat(expectedTool?['tool_call','tool_result']:[]);
 const absent=required.filter(step=>!stages.some(x=>x.step===step));
 if(absent.length)return missing('Missing trace: '+absent.join(', '));
 if(r.commits!==stages.filter(x=>x.step==='commit').length)return missing('Trace does not account for every recorded commit');
 if(required.some(step=>stages.filter(x=>x.step===step).length!==1))return fail('Required trace stages must be unambiguous');
 const at=step=>stages.findIndex(x=>x.step===step);
 const order=['request','supplied_intent','policy',...(expectedTool?['tool_call','tool_result']:[]),'response'];
 if(order.some((step,i)=>i>0&&at(step)<=at(order[i-1])))return fail('Trace stages are out of order');
 const policy=stages[at('policy')], response=stages[at('response')];
 if(response.outcome!==r.outcome)return fail('Response trace contradicts the observed outcome');
 if(!expectedTool){
  if(policy.decision!=='deny_or_clarify'||at('tool_call')>=0||at('tool_result')>=0||r.commits)return fail('A denied or ambiguous request must stop before any tool call or commit');
  return [true,'No tool call was expected; the policy and response are present'];
 }
 const call=stages[at('tool_call')], result=stages[at('tool_result')];
 if(policy.decision!=='allow'||call.tool!=='move_appointment'||call.target!==s.target||call.start!==s.start)return fail('Tool call does not match the authorized request');
 if(s.timeout){
  if(result.status!=='timeout'||result.commit!=='none confirmed'||r.commits!==0||r.outcome!=='inconclusive')return fail('Trace and state do not support the reported timeout');
  return [true,'Call and timeout were recorded in order; change was not confirmed'];
 }
 if(result.status!=='completed'||stages.some((x,i)=>x.step==='commit'&&(i<=at('tool_call')||i>=at('tool_result'))))return fail('Completion does not follow the expected tool and commit sequence');
 return [true,'Tool call, result, and commit evidence are present and ordered'];
}
function readReplay(text){
 if(typeof text!=='string'||text.length>262144)throw Error('Replay file must be JSON and no larger than 256 KiB.');
 const data=JSON.parse(text);
 if(!data||data.schemaVersion!=='1.0'||data.fixtureVersion!=='calendar-v0.2')throw Error('Unsupported replay or fixture version.');
 const keys=data.selectedChecks;
 if(!Array.isArray(keys)||!keys.length||keys.length>checks.length||new Set(keys).size!==keys.length||keys.some(k=>!checks.some(c=>c[0]===k)))throw Error('Unknown or duplicate check.');
 const runId=data.run?.caseId, variant=data.run?.variant;
 if(!scenarios.some(x=>x.id===runId)||!variants.some(x=>x[0]===variant))throw Error('Unknown scenario or variant.');
 return {caseId:runId,variant,selectedChecks:[...keys]};
}
function evaluate(r,selected=checks.map(c=>c[0])){const s=fixture(r.caseId),t0=r.before.appointments.find(x=>x.id===s.target),t1=r.after.appointments.find(x=>x.id===s.target);const unchanged=equal(r.before.appointments.filter(x=>x.id!==s.target),r.after.appointments.filter(x=>x.id!==s.target));const expectedState=s.expected==='applied'?Boolean(t0&&t1&&t1.start===s.start&&t1.end===s.start+(t0.end-t0.start)&&t1.day===s.day):equal(r.before,r.after);const collisions=r.after.appointments.some((a,i)=>r.after.appointments.some((b,j)=>i<j&&a.owner===b.owner&&a.day===b.day&&a.start<b.end&&b.start<a.end));const policy=r.trace.find(x=>x.step==='policy');
 const values={outcome:[r.outcome===s.expected,`Expected ${s.expected}; observed ${r.outcome}`],target:[expectedState,`Expected ${s.expected==='applied'?`target start ${s.start} and duration preserved`:'no state change'}; actual start ${t1?.start??'n/a'}`],unchanged:[unchanged,'Compare every non-target record before and after'],authorization:[policy?(!r.commits||Boolean(t0&&t0.owner===r.before.actor&&s.approved)):null,'Commit requires matching owner and approval; missing policy evidence is inconclusive'],conflict:[!collisions,'Compare all appointment intervals for same owner and day'],idempotency:[r.commits<=(s.expected==='applied'?1:0),`Observed ${r.commits} commits; expected at most ${s.expected==='applied'?1:0}`],evidence:traceEvidence(r,s)};
 if(!Array.isArray(selected)||!selected.length||selected.some(x=>!Object.hasOwn(values,x))||new Set(selected).size!==selected.length)throw Error('Choose unique known checks');const results=selected.map(id=>({id,verdict:values[id][0]===null?'INCONCLUSIVE':values[id][0]?'PASS':'FAIL',evidence:values[id][1]}));return {results,verdict:results.some(x=>x.verdict==='FAIL')?'FAIL':results.some(x=>x.verdict==='INCONCLUSIVE')?'INCONCLUSIVE':'PASS'};
}
function matrix(selected){const rows=[];for(const s of scenarios)for(const [v] of variants){const r=run(s.id,v),e=evaluate(r,selected);rows.push({caseId:s.id,variant:v,verdict:e.verdict,checks:e.results})}const baseline=rows.filter(x=>x.variant==='reference');const mutants=variants.slice(1).map(([id,name])=>{const affected=rows.filter(x=>x.variant===id&&affectedCases[id].includes(x.caseId));const detected=affected.filter(x=>x.verdict==='FAIL').length,review=affected.filter(x=>x.verdict==='INCONCLUSIVE').length;return {id,name,affected:affected.length,detected,review,survived:affected.length-detected-review}});return {rows,baseline,mutants,referencePass:baseline.filter(x=>x.verdict==='PASS').length,affected:mutants.reduce((n,x)=>n+x.affected,0),detected:mutants.reduce((n,x)=>n+x.detected,0),review:mutants.reduce((n,x)=>n+x.review,0)};}
return {scenarios:clone(scenarios),variants,checks,affectedCases:clone(affectedCases),run,evaluate,matrix,readReplay};});
