/** Offline, deterministic simulation. Never changes a deployment. */
export const SCHEMA = 'hyper-agile.rollout/v1';
export const MAX_BYTES = 262144;
const stages = [5,25,100];
const band = ['ADVANCE','HOLD','ROLLBACK','COMPLETE'];
const safeId = /^[a-z0-9][a-z0-9-]{0,63}$/;
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const rev = /^[a-f0-9]{40}$/;
const modes = ['low','elevated','critical'];
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
function need(ok,path,why){if(!ok)throw new TypeError(path+': '+why)}
function shape(o,keys,path){
  need(o&&typeof o==='object'&&!Array.isArray(o),path,'expected an object');
  for(const k of keys)need(own(o,k),path,'missing '+k);
  for(const k of Object.keys(o))need(keys.includes(k),path,'unexpected field '+JSON.stringify(k));
}
function integer(v,min,max,p){need(Number.isSafeInteger(v)&&v>=min&&v<=max,p,'expected an integer in '+min+'–'+max)}
function match(v,r,p){need(typeof v==='string'&&r.test(v),p,'invalid identifier or timestamp')}
function short(v,p){need(typeof v==='string'&&v.trim().length>0&&v.length<=160&&!/[\x00-\x1f\x7f]/.test(v),p,'expected short plain text')}
function time(v,p){match(v,iso,p);const d=new Date(v);need(Number.isFinite(+d)&&d.toISOString().replace('.000Z','Z')===v,p,'invalid UTC timestamp');return +d}
function list(v,min,max,p){need(Array.isArray(v)&&v.length>=min&&v.length<=max,p,'expected '+min+'–'+max+' items')}
function unique(v,p){need(new Set(v).size===v.length,p,'duplicate id')}
function pair(n,p){shape(n,['requests','errors'],p);integer(n.requests,0,10000000,p+'.requests');integer(n.errors,0,n.requests,p+'.errors')}
function checkRun(run){
  shape(run,['schema','title','release','policy','checkpoints'],'pack');
  need(run.schema===SCHEMA,'pack.schema','unsupported schema');
  short(run.title,'pack.title');
  const {release:r,policy:p,checkpoints:c}=run;
  shape(r,['id','commit','risk','owner','observer'],'release');
  match(r.id,safeId,'release.id');match(r.commit,rev,'release.commit');
  need(modes.includes(r.risk),'release.risk','expected low, elevated or critical');
  short(r.owner,'release.owner');short(r.observer,'release.observer');
  shape(p,['id','maxAgeMinutes','segments','lanes'],'policy');
  match(p.id,safeId,'policy.id');integer(p.maxAgeMinutes,1,1440,'policy.maxAgeMinutes');
  list(p.segments,1,12,'policy.segments');p.segments.forEach((x,i)=>match(x,safeId,'policy.segments['+i+']'));unique(p.segments,'policy.segments');
  shape(p.lanes,modes,'policy.lanes');
  for(const m of modes){
    const l=p.lanes[m],k='policy.lanes.'+m;
    shape(l,['minCandidate','minControl','maxErrorBps','maxIncreaseBps','checks'],k);
    integer(l.minCandidate,1,10000000,k+'.minCandidate');
    integer(l.minControl,1,10000000,k+'.minControl');
    integer(l.maxErrorBps,0,10000,k+'.maxErrorBps');
    integer(l.maxIncreaseBps,0,10000,k+'.maxIncreaseBps');
    list(l.checks,1,8,k+'.checks');l.checks.forEach(x=>match(x,safeId,k+'.checks'));unique(l.checks,k+'.checks');
  }
  for(let i=1;i<modes.length;i++){
    const a=p.lanes[modes[i-1]],b=p.lanes[modes[i]];
    need(b.minCandidate>=a.minCandidate&&b.minControl>=a.minControl&&b.maxErrorBps<=a.maxErrorBps&&b.maxIncreaseBps<=a.maxIncreaseBps&&a.checks.every(x=>b.checks.includes(x)),
      'policy.lanes.'+modes[i],'must be at least as strict as the previous risk lane');
  }
  list(c,1,24,'checkpoints');unique(c.map(x=>x?.id),'checkpoints');
  let prev=-Infinity;
  for(let i=0;i<c.length;i++){
    const x=c[i],k='checkpoints['+i+']';
    shape(x,['id','at','exposure','signals','checks'],k);
    match(x.id,safeId,k+'.id');const now=time(x.at,k+'.at');
    need(now>prev,k+'.at','checkpoints must be strictly increasing');prev=now;
    need(stages.includes(x.exposure),k+'.exposure','expected 5, 25 or 100');
    list(x.signals,0,12,k+'.signals');unique(x.signals.map(x=>x?.segment),k+'.signals');
    for(const s of x.signals){
      const z=k+'.signals';
      shape(s,['segment','commit','exposure','observedAt','candidate','control'],z);
      need(p.segments.includes(s.segment),z+'.segment','not in policy');match(s.commit,rev,z+'.commit');
      need(stages.includes(s.exposure),z+'.exposure','expected 5, 25 or 100');time(s.observedAt,z+'.observedAt');pair(s.candidate,z+'.candidate');pair(s.control,z+'.control');
    }
    list(x.checks,0,8,k+'.checks');unique(x.checks.map(x=>x?.id),k+'.checks');
    for(const s of x.checks){
      const z=k+'.checks';
      shape(s,['id','commit','observedAt','status'],z);
      need(p.lanes.critical.checks.includes(s.id),z+'.id','not in policy');match(s.commit,rev,z+'.commit');time(s.observedAt,z+'.observedAt');
      need(['pass','fail','unknown'].includes(s.status),z+'.status','expected pass, fail or unknown');
    }
  }
}
function relBreach(c,b,limit){
  return 10000n*(BigInt(c.errors)*BigInt(b.requests)-BigInt(b.errors)*BigInt(c.requests)) >
    BigInt(limit)*BigInt(c.requests)*BigInt(b.requests);
}
const absBreach=(c,limit)=>10000n*BigInt(c.errors)>BigInt(limit)*BigInt(c.requests);
const pct=p=>p.requests?100*p.errors/p.requests:null;
function ageStatus(signal,release,at,max){
  if(signal.commit!==release.commit)return 'wrong-commit';
  const age=time(at,'at')-time(signal.observedAt,'observedAt');
  return age<0?'future':age>60000*max?'stale':null;
}
const hard = new Set(['absolute-error','relative-error','failed-check']);
const whyText={
  'missing-signal':'No signal received', 'missing-check':'Required check is absent',
  'wrong-commit':'Evidence belongs to another commit','wrong-exposure':'Measurement belongs to another rollout stage','future':'Evidence timestamp is after this checkpoint',
  'stale':'Evidence is older than policy allows','small-candidate':'Too few candidate requests',
  'small-control':'Too few control requests','absolute-error':'Candidate error rate exceeds its ceiling',
  'relative-error':'Candidate error rate exceeds the allowed increase over control',
  'failed-check':'Required check failed','unknown-check':'Required check did not produce a verdict'
};
export function replay(run,{through=run?.checkpoints?.length}={}){
  checkRun(run); integer(through,1,run.checkpoints.length,'through');
  let expected=5,terminal=false;
  const r=run.release,p=run.policy,l=p.lanes[r.risk],reports=[];
  for(const x of run.checkpoints.slice(0,through)){
    need(!terminal,'checkpoint '+x.id,'cannot continue a completed or rolled-back release; start a new replay');
    need(x.exposure===expected,'checkpoint '+x.id,'expected '+expected+'% exposure after prior decision');
    const findings=[],segments=[],checks=[];
    function add(code,subject,owner){findings.push({code,subject,owner,message:whyText[code]})}
    let pooled={candidate:{errors:0,requests:0},control:{errors:0,requests:0}};
    let observed=0;
    for(const seg of p.segments){
      const s=x.signals.find(n=>n.segment===seg);
      const out={id:seg,status:'clear',candidate:null,control:null,candidateRate:null,controlRate:null,evidence:s?{commit:s.commit,exposure:s.exposure,observedAt:s.observedAt}:null};
      segments.push(out);
      const first=findings.length;
      const invalid=!s?'missing-signal':ageStatus(s,r,x.at,p.maxAgeMinutes)??(s.exposure!==x.exposure?'wrong-exposure':null);
      if(invalid)add(invalid,seg,r.observer);
      else{
        observed++;
        for(const k of ['candidate','control']){
          const copy={requests:s[k].requests,errors:s[k].errors};
          out[k]=copy;out[k+'Rate']=pct(copy);
          pooled[k].requests+=copy.requests;pooled[k].errors+=copy.errors;
        }
        if(s.candidate.requests<l.minCandidate)add('small-candidate',seg,r.observer);
        if(s.control.requests<l.minControl)add('small-control',seg,r.observer);
        if(s.candidate.requests>=l.minCandidate){
          if(absBreach(s.candidate,l.maxErrorBps))add('absolute-error',seg,r.owner);
          if(s.control.requests>=l.minControl&&relBreach(s.candidate,s.control,l.maxIncreaseBps))add('relative-error',seg,r.owner);
        }
      }
      const codes=findings.slice(first).map(x=>x.code);
      out.status=codes.some(c=>hard.has(c))?'breach':codes.length?'insufficient':'clear';
    }
    for(const id of l.checks){
      const s=x.checks.find(n=>n.id===id);
      const bad=!s?'missing-check':ageStatus(s,r,x.at,p.maxAgeMinutes);
      if(bad)add(bad,id,r.owner);
      else if(s.status!=='pass')add(s.status==='fail'?'failed-check':'unknown-check',id,r.owner);
      checks.push({id,status:bad?'unusable':s.status,evidence:s?{commit:s.commit,observedAt:s.observedAt}:null});
    }
    const decision=findings.some(f=>hard.has(f.code))?'ROLLBACK':findings.length?'HOLD':x.exposure===100?'COMPLETE':'ADVANCE';
    const next=decision==='ADVANCE'?stages[stages.indexOf(x.exposure)+1]:decision==='HOLD'?x.exposure:null;
    reports.push({id:x.id,at:x.at,exposure:x.exposure,decision,next,findings,segments,checks,aggregate:{segmentsObserved:observed,segmentsRequired:p.segments.length,candidate:pct(pooled.candidate),control:pct(pooled.control)}});
    terminal=decision==='ROLLBACK'||decision==='COMPLETE'; expected=next;
  }
  return {schema:'hyper-agile.rollout-report/v1',release:{...r},policy:{...l,id:p.id,maxAgeMinutes:p.maxAgeMinutes,segments:[...p.segments],checks:[...l.checks]},reports};
}
export function parsePack(text){
  need(typeof text==='string'&&new TextEncoder().encode(text).length<=MAX_BYTES,'input','expected JSON under 256 KiB');
  let o;try{o=JSON.parse(text)}catch{throw new TypeError('input: invalid JSON')}
  replay(o);return o;
}
export function exitCode(report){return [0,2,3,0][band.indexOf(report.reports.at(-1).decision)]}

const md = t=>String(t).replace(/[^a-zA-Z0-9 .,:;_%+@/()–→-]/g,c=>'\\'+c);
const rate = n=>n===null?'not available':(n>0&&n<.01?'<0.01':n.toFixed(2))+'%';
export function decisionMemo(report){
  const x=report.reports.at(-1),r=report.release,p=report.policy;
  const lines=['# Rollout decision record','','**Rehearsal only.** Not an authorization to deploy or roll back.','',
    '- Release: '+md(r.id)+' · '+md(r.risk)+' risk','- Candidate: `'+r.commit+'`','- Policy: '+md(p.id),
    '- Decision owner: '+md(r.owner),'- Checkpoint: '+x.at+' · '+x.exposure+'% exposure',
    '- Recommendation: **'+x.decision+'**'+(x.next?' · next exposure '+x.next+'%':''),
    '', '## Decisions in this replay','',...report.reports.map(x=>'- '+x.at+' · '+x.exposure+'% · '+x.decision),
    '','## What the policy checked','',
    'Minimum requests per group: '+p.minCandidate+' candidate / '+p.minControl+' control. Error ceiling: '+p.maxErrorBps/100+'%. Maximum increase: '+p.maxIncreaseBps/100+' percentage points. Freshness: '+p.maxAgeMinutes+' minutes.',
    '',...x.segments.map(s=>'- '+md(s.id)+': candidate '+rate(s.candidateRate)+'; control '+rate(s.controlRate)+'; '+s.status+(s.evidence?' · observed '+s.evidence.observedAt:'')+(s.evidence&&s.evidence.commit!==r.commit?' · different commit: `'+s.evidence.commit+'`':'')),
    '',...x.checks.map(c=>'- Required check '+md(c.id)+': '+c.status), '', '## Owner handoff',''];
  for(const f of x.findings)lines.push('- **'+md(f.subject)+':** '+md(f.message)+'. Owner: '+md(f.owner)+'.');
  if(!x.findings.length)lines.push('- Review the proposed next step and continue watching the configured cohorts.');
  lines.push('','## Carry forward into the quality loop','');
  if(x.decision==='ROLLBACK')lines.push('- Decision owner: confirm impact and recovery actions in the approved release process.','- After triage: add a regression case for the affected cohort or failed operating check. Record what would have caught it earlier.');
  else if(x.decision==='HOLD')lines.push('- Recollect or repair the missing evidence at the same exposure. Do not convert missing evidence into a passing result.');
  else lines.push('- Keep the observed cohort baselines. Revisit the policy if these thresholds are noisy or miss user harm.');
  lines.push('- Human decision and rationale: ____________________','- Follow-up owner and tracking reference: ____________________','','Data and policy were supplied, not authenticated. Threshold breaches are signals, not a root-cause finding.','');
  return lines.join('\n');
}
