export const thresholdFixtureVersion = 'email-threshold@1'
export const thresholdRows = Object.freeze([
  ['A',95,true],['B',88,false],['C',80,true],['D',74,true],['E',62,false],
  ['F',50,true],['G',47,false],['H',32,false],['I',22,false],['J',8,false],
].map(([id,score,needsReview])=>Object.freeze({id,score,needsReview})))

export function scoreThreshold(cutoff, capacity) {
  if (!Number.isInteger(cutoff) || cutoff < 0 || cutoff > 100) throw new Error('Cutoff must be an integer from 0 to 100.')
  if (!Number.isInteger(capacity) || capacity < 0 || capacity > thresholdRows.length) throw new Error('Capacity must be an integer from 0 to 10.')
  const rows = thresholdRows.map(row=>({...row,flagged:row.score>=cutoff}))
  const tp=rows.filter(x=>x.flagged && x.needsReview).length
  const fp=rows.filter(x=>x.flagged && !x.needsReview).length
  const tn=rows.filter(x=>!x.flagged && !x.needsReview).length
  const fn=rows.filter(x=>!x.flagged && x.needsReview).length
  const count=tp+fp
  return {cutoff,capacity,rows,counts:{tp,fp,tn,fn},flagged:count,overCapacity:Math.max(0,count-capacity),
    precision:count ? tp/count : null, recall:tp/(tp+fn), f1:2*tp/(2*tp+fp+fn)}
}
