import test from 'node:test'
import assert from 'node:assert/strict'
import { scoreThreshold } from '../../src/labs/threshold.mjs'

test('at .80 two reference positives fit in the queue of three, including the exact boundary', () => {
  const r=scoreThreshold(80,3)
  assert.deepEqual(r.rows.filter(x=>x.flagged).map(x=>x.id), ['A','B','C'])
  assert.deepEqual(r.counts,{tp:2,fp:1,tn:5,fn:2})
  assert.equal(r.recall,.5)
  assert.equal(r.precision,2/3)
  assert.equal(r.overCapacity,0)
})

test('at .50 recall rises without changing precision, but queue exceeds capacity by three', () => {
  const r=scoreThreshold(50,3)
  assert.equal(r.flagged,6)
  assert.equal(r.recall,1)
  assert.equal(r.precision,2/3)
  assert.equal(r.f1,.8)
  assert.equal(r.overCapacity,3)
  assert.equal(scoreThreshold(50,6).overCapacity,0)
})

test('no flags means undefined precision rather than 0 or 100%', () => {
  const r=scoreThreshold(100,3)
  assert.equal(r.precision,null)
  assert.equal(r.recall,0)
  assert.equal(r.f1,0)
  assert.throws(()=>scoreThreshold(101,3))
  assert.throws(()=>scoreThreshold(50,-1))
})
