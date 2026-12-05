import {writeFileSync} from 'node:fs';
import {SCHEMA,replay} from '../engine.mjs';
const commit='0123456789abcdef0123456789abcdef01234567';
const policy={id:'checkout-rollout-v1',maxAgeMinutes:15,segments:['web','android'],lanes:{
  low:{minCandidate:100,minControl:100,maxErrorBps:150,maxIncreaseBps:100,checks:['rollback-ready']},
  elevated:{minCandidate:200,minControl:200,maxErrorBps:100,maxIncreaseBps:50,checks:['rollback-ready','checkout-contract']},
  critical:{minCandidate:500,minControl:500,maxErrorBps:80,maxIncreaseBps:30,checks:['rollback-ready','checkout-contract','recovery-rehearsal']}
}};
const release={id:'checkout-v27',commit,risk:'elevated',owner:'Checkout release lead',observer:'On-call engineer'};
const stamp=m=>'2026-12-05T15:'+String(m).padStart(2,'0')+':00Z';
function point(id,m,exposure,{android=[400,1],web=[4000,12],skip=[],status={},otherCommit,stale=false}={}){
  return {id,at:stamp(m),exposure,signals:[['web',web,[4000,12]],['android',android,[400,1]]].filter(([s])=>!skip.includes(s)).map(([segment,candidate,control])=>({
    segment,exposure,commit:segment==='android'&&otherCommit?'f'.repeat(40):commit,observedAt:stamp(stale?0:m-1),candidate:{requests:candidate[0],errors:candidate[1]},control:{requests:control[0],errors:control[1]}
  })),checks:policy.lanes[release.risk].checks.map(id=>({id,commit,observedAt:stamp(m-1),status:status[id]??'pass'}))};
}
const steady=()=>[point('pilot',5,5),point('widen',15,25),point('full',25,100)];
const list={
  'hidden-cohort':{title:'The green average hides an Android regression',checkpoints:[point('pilot',5,5),point('widen',15,25,{android:[400,12]})]},
  'not-enough-traffic':{title:'Zero errors, but too little evidence',checkpoints:[point('early',5,5,{android:[31,0]}),point('retry',15,5),point('widen',25,25),point('full',35,100)]},
  'previous-build':{title:'A green signal from the previous commit',checkpoints:[point('wrong-build',5,5,{otherCommit:true}),point('recollected',15,5),point('widen',25,25),point('full',35,100)]},
  'healthy':{title:'The rollout clears each checkpoint',checkpoints:steady()},
  'guardrail-failed':{title:'Healthy metrics, but the rollback drill failed',checkpoints:[point('failed-drill',5,5,{status:{'rollback-ready':'fail'}})]},
  'stale-data':{title:'The dashboard stopped updating',checkpoints:[point('stale',25,5,{stale:true}),point('refreshed',35,5),point('widen',45,25),point('full',55,100)]}
};
for(const [id,v] of Object.entries(list)){
  const pack={schema:SCHEMA,title:v.title,release,policy,checkpoints:v.checkpoints};
  replay(pack);writeFileSync(new URL(id+'.json',import.meta.url),JSON.stringify(pack,null,2)+'\n');
}
