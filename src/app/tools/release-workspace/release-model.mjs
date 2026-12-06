import {gate} from "../../../../workshops/ci-evidence-gate/gate.mjs";

export const schemaVersion = 1;
export const engineVersion = "release-workspace/1";
export const clock = "2026-12-07T15:00:00Z";
export const defaultPolicy = Object.freeze({minCoverage:85,maxFailures:0,maxMinutes:60});
export const recommendations = Object.freeze(["hold","recheck","limited-pilot"]);
const candidate = Object.freeze({revision:"f".repeat(40),run:"pickup-219-attempt-1",environment:"acceptance"});

const checks = Object.freeze([
  {id:"customer-scope",producer:"permission-suite",risk:"critical",title:"Keep reservations account-scoped",expectation:"Another account cannot read or cancel a reservation it does not own."},
  {id:"one-claim",producer:"reservation-suite",risk:"critical",title:"Prevent duplicate inventory claims",expectation:"Retrying a successful request must not reserve an additional item."},
  {id:"reserved-stock",producer:"reservation-suite",risk:"high",title:"Prevent overselling",expectation:"Two customers competing for the last item cannot both receive a confirmation."},
  {id:"cancel-restores",producer:"reservation-suite",risk:"high",title:"Restore stock on cancellation",expectation:"Canceling a reservation makes the item available again."},
  {id:"confirmation",producer:"notification-suite",risk:"medium",title:"Show a usable confirmation",expectation:"The confirmation shows the correct pickup location and time."},
  {id:"slow-path",producer:"performance-suite",risk:"medium",title:"Keep response time within the test limit",expectation:"The 95th percentile is at or below 600 ms in the fixed synthetic workload."},
]);

const happy = [
  "Out-of-scope cancellation denied; reservation unchanged.",
  "Two identical requests returned one reservation ID and decremented stock once.",
  "One confirmation and one out-of-stock response for the last item.",
  "Cancel changed available stock from zero to one.",
  "The confirmation showed Oak Street at 4 p.m.",
  "Measured 540 ms at the 95th percentile in the fictional workload.",
];

function row(check,index,status="pass",options={}) {
  return {summary:options.summary ?? happy[index],result:{
    id:check.id,producer:check.producer,revision:options.revision ?? candidate.revision,run:candidate.run,
    environment:candidate.environment,completedAt:options.completedAt ?? "2026-12-07T14:45:00Z",status,
  }};
}

export const scenarios = Object.freeze([
  {id:"false-green",title:"A green report from the wrong build",brief:"The dashboard looks green. Confirm that each result belongs to the candidate in front of you.",
    rows:checks.map((c,i)=>row(c,i,"pass",i===1 ? {revision:"a".repeat(40),summary:"Passing retry result carried over from the prior revision."} : {}))},
  {id:"critical-break",title:"A current failure on a critical path",brief:"Five checks passed. Decide whether that is enough evidence for a pilot.",
    rows:checks.map((c,i)=>i===0 ? row(c,i,"fail",{summary:"A different account canceled the reservation; stock changed."}) : row(c,i))},
  {id:"reviewable-gap",title:"Critical checks pass, one routine check missing",brief:"The current build passed the critical checks. Set a coverage rule for the missing notification result.",
    rows:checks.flatMap((c,i)=>i===4?[]:[row(c,i)])},
  {id:"noncritical-failure",title:"Pilot decision with a known trade-off",brief:"The workload exceeded the test limit. Decide what your policy tolerates and what the pilot owner still needs to document.",
    rows:checks.map((c,i)=>i===5?row(c,i,"fail",{summary:"Measured 680 ms at the 95th percentile, 80 ms above the test limit."}):row(c,i))},
  {id:"ready-evidence",title:"Complete and current evidence",brief:"All required results belong to this candidate. Treat a passing gate as evidence for a decision, not as deployment approval.",
    rows:checks.map((c,i)=>row(c,i))},
]);

function bounded(value,min,max) {
  return Number.isInteger(value) && value>=min && value<=max;
}
export function assessRelease(id,policy=defaultPolicy) {
  const scenario = scenarios.find(s=>s.id===id);
  if (!scenario) throw new TypeError("Unknown release scenario");
  if (!policy || !bounded(policy.minCoverage,0,100) || !bounded(policy.maxFailures,0,checks.length) ||
      !bounded(policy.maxMinutes,1,1440)) throw new TypeError("Policy is out of bounds");
  const provenance = gate({
    maxMinutes:policy.maxMinutes,
    checks:checks.map(({id,producer})=>({id,producer})),
  },candidate,scenario.rows.map(x=>x.result),clock);
  const findings = checks.map((check,index)=>{
    const validation=provenance.checks[index];
    const evidence=scenario.rows.find(x=>x.result.id===check.id)??null;
    const observed=validation.code==="pass"||validation.code==="fail";
    return {...check,evidence,validation,observed,
      outcome:observed?validation.code:"unknown"};
  });
  const accepted=findings.filter(x=>x.observed).length;
  const blockers=findings.filter(x=>x.risk==="critical" && x.outcome==="fail");
  const criticalGaps=findings.filter(x=>x.risk==="critical" && x.outcome==="unknown");
  const routineFailures=findings.filter(x=>x.risk!=="critical" && x.outcome==="fail");
  const coverage=100*accepted/findings.length;

  const reasons = [
    ...blockers.map(x=>({kind:"stop",id:x.id,text:`${x.title}: confirmed critical failure.`})),
    ...criticalGaps.map(x=>({kind:"hold",id:x.id,text:`${x.title}: ${x.validation.message.toLowerCase()}.`})),
  ];
  if (routineFailures.length>policy.maxFailures)
    reasons.push({kind:"hold",id:"failure-tolerance",text:`${routineFailures.length} noncritical failure(s); policy allows ${policy.maxFailures}.`});
  if (accepted*100<policy.minCoverage*findings.length)
    reasons.push({kind:"hold",id:"minimum-coverage",text:`Current evidence covers ${accepted} of ${findings.length} requirements; policy requires at least ${policy.minCoverage}%.`});
  const result=blockers.length?"blocked":reasons.length?"hold":"eligible";
  if (result==="eligible")
    reasons.push({kind:"eligible",id:"policy-satisfied",text:"Critical checks passed and the coverage and failure limits are met."});
  return {schemaVersion,engineVersion,scenario:{id,title:scenario.title,fixtureVersion:1,provenance:"authored synthetic"},candidate,
    evaluatedAt:clock,policy:{minCoverage:policy.minCoverage,maxFailures:policy.maxFailures,maxMinutes:policy.maxMinutes},
    counts:{accepted,total:findings.length,passed:findings.filter(x=>x.outcome==="pass").length,coverage,
      unknown:findings.length-accepted,criticalFailures:blockers.length,noncriticalFailures:routineFailures.length},
    result,reasons,findings};
}

export function decisionReport(receipt,notes={}) {
  const recommendation=recommendations.includes(notes.recommendation)?notes.recommendation:null;
  const note = k=> typeof notes[k]==="string"?notes[k].trim().slice(0,500):"";
  return {...receipt,learner:{recommendation,owner:note("owner"),rationale:note("rationale"),
    followUp:note("followUp"),monitoring:note("monitoring"),rollback:note("rollback"),
    conflictsWithPolicy:recommendation==="limited-pilot" && receipt.result!=="eligible"}};
}
