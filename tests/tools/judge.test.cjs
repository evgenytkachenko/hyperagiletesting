const test=require('node:test');
const assert=require('node:assert/strict');
const lab=require('../../tools-src/judge/engine.js');

test('threshold is inclusive and holds back the holdout until locked',()=>{
  const data=lab.sample(), before=lab.report(data,.80), after=lab.report(data,.90,.80);
  assert.equal(before.schemaVersion,lab.REPORT_SCHEMA);
  assert.equal(before.holdout,null);
  assert.deepEqual(before.calibration.counts,{tp:3,fp:2,fn:2,tn:3});
  assert.equal(after.calibration.threshold,.90);
  assert.equal(after.holdout.threshold,.80);
  assert.equal(after.holdout.rows.find(r=>r.id==='h03').predicted,'approve');
  assert.deepEqual(after.holdout.counts,{tp:3,fp:2,fn:1,tn:2});
  assert.ok(before.calibration.rows.every(row=>row.split==='calibration'));
  assert.ok(after.holdout.rows.every(row=>row.split==='holdout'));
});
test('reports standard metrics against human approval',()=>{
  const r=lab.evaluate(lab.sample(),'holdout',.8);
  assert.equal(r.metrics.accuracy,5/8);
  assert.equal(r.metrics.precision,3/5);
  assert.equal(r.metrics.recall,3/4);
  assert.equal(r.metrics.f1,6/9);
});
test('distinguishes undefined metrics from real zeroes',()=>{
  const rejects=lab.grade([{human:'reject',score:0}],1);
  assert.deepEqual(rejects.metrics,{accuracy:1,precision:null,recall:null,f1:null});
  const misses=lab.grade([{human:'approve',score:0}],1);
  assert.deepEqual(misses.metrics,{accuracy:0,precision:null,recall:0,f1:0});
  const falseApprovals=lab.grade([{human:'reject',score:1}],1);
  assert.deepEqual(falseApprovals.metrics,{accuracy:0,precision:0,recall:null,f1:0});
});
test('validates IDs, split groups, types, and dataset version',()=>{
  const d=lab.sample();
  assert.throws(()=>lab.validate({...d,schemaVersion:'latest'}),/schemaVersion/);
  assert.throws(()=>lab.validate({...d,cases:[d.cases[0],d.cases[0]]}),/Duplicate/);
  assert.throws(()=>lab.validate({...d,cases:[d.cases[0],{...d.cases.at(-1),group:d.cases[0].group}]}),/crosses/);
  assert.throws(()=>lab.validate({...d,cases:[d.cases[0],{...d.cases.at(-1),score:'0.5'}]}),/judge score/);
  assert.throws(()=>lab.validate({...d,cases:d.cases.filter(c=>c.split==='holdout')}),/each split/);
  assert.throws(()=>lab.validate({...d,pass:true}),/unsupported/);
  assert.throws(()=>lab.evaluate(d,'test',.8),/Unknown/);
  assert.throws(()=>lab.grade([],Infinity),/Threshold/);
});
test('reopens portable sample and bounds bytes before parse',()=>{
  assert.deepEqual(lab.parse(JSON.stringify(lab.sample())),lab.sample());
  assert.throws(()=>lab.parse('{'),/not valid JSON/);
  assert.throws(()=>lab.parse('é'.repeat(lab.MAX_BYTES/2+1)),/256 KiB/);
  assert.throws(()=>lab.parse(JSON.stringify(lab.report(lab.sample(),.8))),/unsupported/);
});
