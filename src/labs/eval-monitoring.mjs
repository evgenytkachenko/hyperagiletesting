export const replayVersion = 'inbox-monitoring/v1'
const groups = ['routine','exception']
export const checkpoints = Object.freeze([
  Object.freeze({cohort:'monday',eventWindow:'Mon · 09:00–10:00',asOf:'Mon · 16:00',title:'Establish the baseline'}),
  Object.freeze({cohort:'tuesday',eventWindow:'Tue · 09:00–10:00',asOf:'Tue · 10:15',title:'Read the early dashboard'}),
  Object.freeze({cohort:'tuesday',eventWindow:'Tue · 09:00–10:00',asOf:'Tue · 16:00',title:'Revisit the same traffic'}),
  Object.freeze({cohort:'wednesday',eventWindow:'Wed · 09:00–10:00',asOf:'Wed · 16:00',title:'Investigate a new change'}),
])

function cases(cohort,group,arrivalCount,passed,reviewStep,offset=0) {
  return Array.from({length:arrivalCount},(_,i)=>Object.freeze({
    id:cohort.toUpperCase().slice(0,3)+'-'+group.toUpperCase().slice(0,3)+'-'+String(offset+i+1).padStart(3,'0'),
    cohort,group,reviewStep,
    reference:group==='exception'?'human-review':'routine-queue',
    route:i<passed?(group==='exception'?'human-review':'routine-queue'):
      (group==='exception'?'routine-queue':'human-review'),
  }))
}
const rows=Object.freeze([
  ...cases('monday','routine',90,85,0), ...cases('monday','exception',10,5,0),
  ...cases('tuesday','routine',90,85,1), ...cases('tuesday','exception',20,10,1),
  ...cases('tuesday','exception',70,35,2,20),
  ...cases('wednesday','routine',90,85,3), ...cases('wednesday','exception',90,27,3),
])

function fraction(n,d){return d===0?null:n/d}
function summary(records) {
  const reviewed=records.filter(x=>x.status!=='pending')
  const passed=reviewed.filter(x=>x.status==='pass').length
  const total=records.length, pending=total-reviewed.length
  return {total,reviewed:reviewed.length,passed,failed:reviewed.length-passed,pending,
    reviewedRate:fraction(passed,reviewed.length),coverage:fraction(reviewed.length,total),
    fullRate:pending===0?fraction(passed,total):null,
    unresolvedBounds:pending>0?[fraction(passed,total),fraction(passed+pending,total)]:null}
}
export function monitoringSnapshot(step) {
  if(!Number.isInteger(step)||step<0||step>=checkpoints.length) throw Error('Choose a monitoring checkpoint from 0 to 3.')
  const checkpoint=checkpoints[step]
  const decisions=rows.filter(x=>x.cohort===checkpoint.cohort).map(x=>{
    const ready=x.reviewStep<=step
    return {id:x.id,group:x.group,route:ready?x.route:null,reference:ready?x.reference:null,
      status:ready?(x.route===x.reference?'pass':'fail'):'pending'}
  })
  return {step,...checkpoint,...summary(decisions),groups:Object.fromEntries(groups.map(g=>[g,summary(decisions.filter(x=>x.group===g))])),decisions}
}

const equal=(a,b)=>Math.abs(a-b)<1e-12
export function compareMonitoring(reference,current) {
  if(reference.fullRate===null||current.fullRate===null||
     groups.some(g=>reference.groups[g].fullRate===null||current.groups[g].fullRate===null)) {
    return {kind:'await-labels',delta:null,mixEffect:null,withinSliceEffect:null,changes:[]}
  }
  const mixAdjusted=groups.reduce((sum,g)=>sum+current.groups[g].total/current.total*reference.groups[g].fullRate,0)
  const mixEffect=mixAdjusted-reference.fullRate
  const withinSliceEffect=current.fullRate-mixAdjusted
  const changes=groups.map(g=>({
    group:g,previousShare:reference.groups[g].total/reference.total,share:current.groups[g].total/current.total,
    previousRate:reference.groups[g].fullRate,rate:current.groups[g].fullRate,
  }))
  const mix=changes.some(g=>!equal(g.share,g.previousShare))
  const quality=changes.some(g=>!equal(g.rate,g.previousRate))
  return {kind:mix?(quality?'both':'mix-only'):(quality?'slice-change':'unchanged'),
    delta:current.fullRate-reference.fullRate,mixEffect,withinSliceEffect,changes}
}

export function monitoringReport(step) {
  const observation=monitoringSnapshot(step)
  const reference=step===0?null:monitoringSnapshot(step===3?2:0)
  const comparison=reference?compareMonitoring(reference,observation):null
  return {version:replayVersion,origin:'Synthetic inbox rows, frozen checkpoints; no service or model calls.',
    observation,reference:reference?{cohort:reference.cohort,eventWindow:reference.eventWindow,
      asOf:reference.asOf,fullRate:reference.fullRate}:null,comparison}
}
