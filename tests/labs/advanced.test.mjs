import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PAIRED,TRIALS,RELEASE_FIXTURES,pairedBootstrap,applyPolicy,groupedReliability,holm,signP,multiplicity,advancedEvidence,validAdvanced} from '../../src/labs/advanced.mjs';

test('L11 retains paired families, excludes incomplete pairs, and is deterministic',()=>{
  const a=pairedBootstrap(PAIRED,42);
  assert.equal(a.clusters.length,10);assert.equal(a.effect,.35);
  assert.deepEqual(a.exclusions,['unmatched-a']);assert.deepEqual(a.interval,[-.05,.7]);
  assert.deepEqual(a,pairedBootstrap(PAIRED,42));
  // Repeating identical data inside one family must not change its influence.
  assert.deepEqual(pairedBootstrap([...PAIRED,PAIRED[0],PAIRED[1]],42).interval,a.interval);
  assert.equal(pairedBootstrap([PAIRED[0]],42).interval,null);
});
test('L12 uncertainty, missing evidence and critical failures hold release',()=>{
  assert.equal(applyPolicy(RELEASE_FIXTURES.cautious,.05).status,'Hold');
  assert.equal(applyPolicy(RELEASE_FIXTURES.clear,.05).status,'Eligible for review');
  assert.equal(applyPolicy(RELEASE_FIXTURES.clear,.06).status,'Eligible for review');
  assert.equal(applyPolicy(RELEASE_FIXTURES.clear,.07).status,'Hold');
  assert.match(applyPolicy(RELEASE_FIXTURES.blocked,0).reason,/critical/);
  assert.match(applyPolicy(RELEASE_FIXTURES.missing,0).reason,/incomplete/);
});
test('L13 first-k trials produce clear observed counts and drop incomplete groups',()=>{
  const counts=k=>Object.values(groupedReliability(TRIALS,k)).slice(1);
  assert.deepEqual(counts(5),[5,7,1,6,2]);
  assert.deepEqual(counts(1),[1,8,0,5,5]);
  assert.equal(groupedReliability(TRIALS,5).groups.find(x=>x.id==='after-last').all,null);
});
test('L14 sign tests and Holm adjustment match independently calculable binomial tails',()=>{
  assert.equal(signP(4,4),2/16);assert.equal(signP(12,14),2*(1+14+91)/16384);
  assert.deepEqual(holm([.04,.01,.03]),[.06,.03,.06]);
  const r=multiplicity(42);assert.equal(r[0].adjusted,6*r[0].p);assert.ok(r[0].p<.05&&r[0].adjusted>.05);
  assert.ok(r[0].duplicatedRowP<r[0].p/100);
  assert.deepEqual(r,multiplicity(42));assert.notDeepEqual(r,multiplicity(43));
});
test('L11–L14 are available and exported evidence is recomputable',()=>{
  const manifest=JSON.parse(readFileSync(new URL('../../src/labs/course.json',import.meta.url),'utf8'));
  assert.deepEqual(manifest.filter(x=>x.release==='included').map(x=>x.id).slice(10),['L11','L12','L13','L14']);
  assert.equal(manifest.filter(x=>x.release==='included').length,14);
  assert.equal(validAdvanced(undefined),true);assert.equal(validAdvanced({scenario:'clear',margin:5,k:5,alpha:5}),true);
  assert.equal(validAdvanced({scenario:'constructor',margin:5,k:5,alpha:5}),false);
  assert.equal(advancedEvidence('L13',{seed:42}).all,2);
});
