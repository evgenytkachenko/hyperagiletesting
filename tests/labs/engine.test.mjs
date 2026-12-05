import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {L01,SCHEMA_CASES,MUTATION_CASE,TRACES,RUBRIC,replay,statisticsData} from '../../src/labs/content.mjs';
import {execute,makeCase,raw,evaluate,verdict,mutationReport,PRESET,wilson,zeroBound,sampleSize,simulate,timezoneExamples,datasetIssues,validateCheck,summarize,fingerprint,time} from '../../src/labs/engine.mjs';

import {actualL01Guess,l01ResultExplanation,validL01Guess,L01_GUESSES} from '../../src/labs/prediction.mjs';

const trials=JSON.parse(readFileSync(new URL('../../src/labs/trials.json',import.meta.url),'utf8'));
const courses=JSON.parse(readFileSync(new URL('../../src/labs/course.json',import.meta.url),'utf8'));
const vector=x=>[x[0].verdict,x[1].verdict,verdict(x.slice(2))];

test('current lesson A and B distinguish format, interpretation and outcome',()=>{
  for(const [i,first] of [[0,'15:00'],[2,'09:00']]){
    const s=L01[i],o=execute(s);
    assert.equal(time(o.slots[0].start),first);
    assert.deepEqual(vector(evaluate(s,o)),['PASS','FAIL','PASS']);
    assert.equal(o.raw.after_last,true);assert.equal(o.applied.after_last,false);
    assert.equal(s.rawText,o.rawText);assert.deepEqual(JSON.parse(s.rawText),o.raw);
  }
  const s=L01[1],o=execute(s);assert.equal(time(o.slots[0].start),'17:00');
  assert.deepEqual(vector(evaluate(s,o)),['PASS','PASS','PASS']);
});
test('guided predictions compare actual independent verdicts and are optional for older saves',()=>{
  for (const [scenario,expected] of [[L01[0],'time'],[L01[1],'both'],[L01[2],'time']]) {
    const checks=evaluate(scenario,execute(scenario));
    assert.equal(actualL01Guess(checks[1].verdict,verdict(checks.slice(2))),expected);
  }
  assert.equal(actualL01Guess('PASS','FAIL'),'model');
  assert.equal(actualL01Guess('FAIL','FAIL'),'neither');
  assert.equal(actualL01Guess('INCONCLUSIVE','PASS'),null);
  assert.ok(validL01Guess(undefined)&&validL01Guess(null));
  assert.ok(Object.keys(L01_GUESSES).every(validL01Guess));
  assert.equal(validL01Guess('constructor'),false);
  assert.equal(validL01Guess({label:'Both pass'}),false);
});
test('L01 feedback describes the observed correction without asserting causation',()=>{
  const after=execute(L01[0]), last=execute(L01[1]), by=execute(L01[2]);
  assert.match(l01ResultExplanation('time',after.raw,after.applied),/calendar removed it/);
  assert.match(l01ResultExplanation('both',last.raw,last.applied),/rule you asked for/);
  assert.match(l01ResultExplanation('time',by.raw,by.applied),/calendar used it as a deadline/);
  assert.match(l01ResultExplanation(null,null,null),/isn’t enough evidence/);
  assert.doesNotMatch(l01ResultExplanation('time',after.raw,after.applied),/only because|most people/i);
});
test('transfer duration changes, all other deadline constraints still apply',()=>{
  const s=L01[3],o=execute(s);
  assert.ok(o.slots.every(t=>t.end-t.start===30&&t.end<=900&&t.date==='2026-12-08'));
  assert.deepEqual(vector(evaluate(s,o)),['PASS','FAIL','PASS']);
});
test('inclusive deadline, half-open overlaps, independent outcomes',()=>{
  for(const [variant,status] of [['boundary','PASS'],['late','FAIL']]){
    const r=evaluate(MUTATION_CASE,execute(MUTATION_CASE,variant),[{kind:'duration'},{kind:'clear'},{kind:'finish'}]);
    assert.deepEqual(r.map(x=>x.verdict),['PASS','PASS',status]);
  }
  const s=makeCase('adjacent',{busy:[[510,540],[585,630]]}),o=execute(s);
  assert.deepEqual([o.slots[0].start,o.slots[0].end],[540,585]);
  assert.equal(verdict(evaluate(s,o,[{kind:'clear'}])),'PASS');
});
test('the overlap mutation fails the busy-block check without failing the deadline',()=>{
  const observed=execute(MUTATION_CASE,'overlap');
  assert.deepEqual(evaluate(MUTATION_CASE,observed,[{kind:'clear'},{kind:'finish'},{kind:'duration'}]).map(row=>row.verdict),
    ['FAIL','PASS','PASS']);
  assert.equal(evaluate(MUTATION_CASE,execute(MUTATION_CASE),[{kind:'clear'}])[0].verdict,'PASS');
});
test('empty, missing, malformed, checker error and no-availability are distinct',()=>{
  const k=[{kind:'collection'},{kind:'finish'}],s=MUTATION_CASE;
  const empty=evaluate(s,execute(s,'empty'),k);
  assert.deepEqual(empty.map(x=>[x.executionStatus,x.verdict]),[['completed','FAIL'],['skipped',null]]);
  const missing=evaluate(s,execute(s,'missing'),k);
  assert.deepEqual(missing.map(x=>x.verdict),['INCONCLUSIVE','INCONCLUSIVE']);
  const bad=SCHEMA_CASES[2],r=evaluate(bad,execute(bad));
  assert.deepEqual(r.slice(0,2).map(x=>[x.executionStatus,x.verdict]),[['completed','FAIL'],['skipped',null]]);
  assert.equal(evaluate(s,execute(s),[{kind:'unknown'}])[0].executionStatus,'error');
  const no=makeCase('unavailable',{busy:[[540,1080]],expected:{proposals:false}});
  assert.equal(evaluate(no,execute(no),k)[0].verdict,'PASS');
  assert.equal(validateCheck({kind:'unchanged',ids:[]}),false);
  assert.equal(evaluate(s,execute(s),[{kind:'unchanged',ids:['busy-9']}])[0].verdict,'FAIL');
});
test('schema valid does not imply semantic validity',()=>{
  const verdicts=SCHEMA_CASES.map(x=>evaluate(x,execute(x),PRESET.slice(0,2)).map(y=>y.verdict));
  assert.deepEqual(verdicts,[['PASS','PASS'],['PASS','FAIL'],['FAIL',null],['FAIL',null],['FAIL',null]]);
});
test('all ten L02 saved trials replay identically to recorded slot lists',()=>{
  const groups={};
  for(const r of trials){
    const {observation:o,outcome}=replay(r);
    assert.deepEqual(o.slots.map(t=>[time(t.start),time(t.end)]),r.slots);
    assert.deepEqual(o.raw,r.raw);assert.deepEqual(o.applied,r.normalized);
    assert.equal(verdict(outcome),'PASS');
    (groups[r.temperature]??=[]).push(r);
  }
  const seeds=t=>groups[t].map(x=>x.seed);
  assert.deepEqual(seeds(0),[11,23,42,73,89]);assert.deepEqual(seeds(0),seeds(.95));
  const distinct=(t,key)=>new Set(groups[t].map(x=>JSON.stringify(x[key]))).size;
  assert.deepEqual([distinct(0,'raw'),distinct(.95,'raw'),distinct(0,'slots'),distinct(.95,'slots')],[1,4,1,2]);
  assert.equal(groups[.95].filter(x=>x.raw.buffer>0).length,3);
});
test('behavioral mutations detect six concrete defects with valid controls and separate missing evidence',()=>{
  const scored=mutationReport(MUTATION_CASE,PRESET);
  assert.equal(scored.filter(x=>x.status==='Accepted valid control').length,3);
  assert.equal(scored.filter(x=>x.status==='Detected').length,6);
  assert.equal(scored.find(x=>x.key==='missing').status,'Unavailable');
  const weak=mutationReport(MUTATION_CASE,PRESET.filter(x=>x.kind!=='finish'));
  assert.equal(weak.find(x=>x.key==='late').status,'Survived');
  assert.ok(mutationReport(MUTATION_CASE,[{kind:'field',field:'buffer',value:100}]).some(x=>x.control&&x.status==='Rejected valid control'));
  assert.equal(execute(MUTATION_CASE,'rawExtra').sourceRawText,MUTATION_CASE.rawText);
});
test('dataset splits, labels and counts',()=>{
  const row={id:'01',family:'family',label:'supported',split:'development',review:'author_reviewed',requirement:'test',allowed:'works',forbidden:'invalid',risk:'late',category:'deadline'};
  assert.deepEqual(datasetIssues([row]),[]);
  assert.ok(datasetIssues([row,{...row,id:'02',split:'assessment',label:'unresolved'}]).some(s=>s.includes('crosses protected splits')));
  assert.ok(datasetIssues([{...row,review:'unreviewed'}]).some(s=>s.includes('not resolved')));
  assert.equal(TRACES.filter(x=>x.split==='guided').length,12);
  assert.equal(TRACES.filter(x=>x.split==='practice').length,6);
  assert.equal(RUBRIC.length,4);
  assert.equal(courses.filter(x=>x.release==='included').length,14);
  assert.equal(courses.length,38);
});
test('statistics match independent references and explicit denominators',()=>{
  const first=wilson(1,5);assert.ok(Math.abs(first[0]-.0362241)<1e-6);assert.ok(Math.abs(first[1]-.6244654)<1e-6);
  assert.ok(Math.abs(zeroBound(20)-.13910834)<1e-7);
  assert.ok(Math.abs(zeroBound(200)-.01486704)<1e-7);
  assert.equal(sampleSize(.01),299);assert.equal(wilson(0,0),null);assert.equal(zeroBound(0),null);
  const rows=statisticsData('mix');
  const a=summarize(rows.filter(x=>x.period==='A')),b=summarize(rows.filter(x=>x.period==='B'));
  assert.deepEqual([a.FAIL,a.judged,b.FAIL,b.judged],[3,16,1,16]);
  for(const p of ['A','B']) assert.equal(summarize(rows.filter(x=>x.period===p&&x.category==='Deadline')).rate,.25);
  assert.equal(summarize([{verdict:'INCONCLUSIVE'}]).rate,null);
  assert.equal(simulate(20,.05,42).length,160);
  assert.deepEqual(simulate(20,.05,42),simulate(20,.05,42));
  assert.notDeepEqual(simulate(20,.05,42),simulate(20,.05,43));
});
test('timezone wall times resolve explicitly and fingerprints ignore object key order',()=>{
  assert.deepEqual(timezoneExamples().map(r=>r.matches),[[],['2027-11-07T05:30:00.000Z','2027-11-07T06:30:00.000Z']]);
  assert.equal(fingerprint({b:1,a:[1,2]}),fingerprint({a:[1,2],b:1}));
  assert.notEqual(fingerprint({b:1,a:[1,2]}),fingerprint({a:[2,1],b:1}));
  const s=makeCase('test',{rawText:JSON.stringify(raw({date:'2026-02-30'}))});
  assert.match(execute(s).shapeError,/date/);
});
