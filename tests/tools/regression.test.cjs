const test=require('node:test'),a=require('node:assert/strict'),R=require('../../tools-src/regression/engine.js');
const copy=x=>JSON.parse(JSON.stringify(x));
const row=(report,id)=>report.rows.find(row=>row.id===id);
test('equal headline averages explicitly expose the synthetic deadline regression and an improvement',()=>{
 const report=R.compare(...R.createExamples());
 a.deepEqual(report.baseline,{passed:9,failed:1,inconclusive:0,scored:10,total:10});
 a.deepEqual(report.baseline,report.candidate);
 a.deepEqual(report.matched,{baseline:report.baseline,candidate:report.candidate});
 a.equal(report.counts.regression,1);a.equal(report.counts.improvement,1);
 a.equal(row(report,'calendar.deadline').type,'regression');
 a.equal(row(report,'calendar.deadline').candidate.actual,'14:16–15:01');
 a.equal(row(report,'calendar.after-last').type,'improvement');
});
test('compare uses IDs regardless of order and identifies removed, added, and redefined cases',()=>{
 const [baseline,candidate]=R.createExamples();
 candidate.cases.reverse();
 const dead=candidate.cases.find(r=>r.id==='calendar.deadline');dead.criterion='deadline-v2';
 const dur=candidate.cases.find(r=>r.id==='calendar.duration');dur.expected='Exactly 30 minutes';
 candidate.cases.find(r=>r.id==='calendar.start').id='calendar.new-case';
 const r=R.compare(baseline,candidate);
 a.equal(r.counts.regression,0);a.equal(r.counts.new,1);a.equal(r.counts.missing,1);a.equal(r.counts.incompatible,2);
 a.equal(row(r,'calendar.deadline').type,'incompatible');
 a.equal(row(r,'calendar.duration').type,'incompatible');
 a.equal(r.matched.baseline.scored,7);a.equal(r.matched.candidate.scored,7);
});
test('inconclusive transitions are separate from binary changes and excluded from matched denominator',()=>{
 const [baseline,candidate]=R.createExamples();
 baseline.cases[0].verdict='INCONCLUSIVE';
 candidate.cases[2].verdict='INCONCLUSIVE';
 const r=R.compare(baseline,candidate);
 a.equal(r.counts.gained,1);a.equal(r.counts.lost,1);a.equal(r.counts.regression,0);
 a.equal(r.candidate.inconclusive,1);a.equal(r.candidate.scored,9);
 a.equal(r.matched.candidate.scored,8);a.equal(r.matched.baseline.scored,8);
});
test('CSV and JSON round-trip text evidence including quote, comma, multiline, and Unicode',()=>{
 const [run]=R.createExamples();
 run.cases[0].actual='System said "yes," then waited.\r\nTime: 15:00';
 run.cases[0].trace='Évidence → step 1\nStep 2';
 a.deepEqual(R.parse('\uFEFF'+R.asCsv(run)),run);
 a.deepEqual(R.parse('\uFEFF'+R.asJson(run)),run);
 const reordered='verdict,trace,actual,expected,criterion,id\nPASS,,,,,id';
 a.throws(()=>R.parse(reordered),/invalid criterion/);
 a.equal(R.parse('verdict,trace,actual,expected,criterion,id\nPASS,,,expected,criterion,id').cases[0].id,'id');
});
test('malformed or hostile inputs fail closed rather than quietly admitting partial rows',()=>{
 const [run]=R.createExamples(),csv='id,criterion,expected,actual,trace,verdict\n';
 a.throws(()=>R.parse('{oops'),/Invalid JSON/);
 a.throws(()=>R.parse('{"schemaVersion":"x","schemaVersion":"haq-eval-run-v1","cases":[]}'),/repeated object key/);
 a.throws(()=>R.parse(JSON.stringify(run).replace('"id":"calendar.deadline"','"id":"calendar.deadline","i\\u0064":"changed"')),/repeated object key/);
 a.throws(()=>R.parse(csv+'id,c,e,a,"oops,PASS'),/Unclosed/);
 a.throws(()=>R.parse(csv+'id,c,e,a,"t"oops,PASS'),/after a quoted/);
 a.throws(()=>R.parse(csv+'id,c,e,PASS'),/wrong number/);
 a.throws(()=>R.parse(csv.replace('verdict','id')+'id,c,e,a,t,PASS'),/exactly once/);
 a.throws(()=>R.parse('é'.repeat(R.MAX_BYTES/2+1)),/256 KiB/);
 const duplicate=copy(run);duplicate.cases.push(duplicate.cases[0]);a.throws(()=>R.compare(duplicate,run),/Duplicate case ID/);
 const oversized={...run,cases:Array.from({length:R.MAX_CASES+1},(_,i)=>({...run.cases[0],id:'C'+i}))};
 a.throws(()=>R.compare(oversized,run),/1–500/);
 const extra=copy(run);extra.cases[0].unknown='x';a.throws(()=>R.compare(run,extra),/use exactly/);
 const malformed=copy(run);malformed.cases[0].verdict='SKIP';a.throws(()=>R.compare(run,malformed),/verdict/);
 const tooLong=copy(run);tooLong.cases[0].trace='x'.repeat(2401);a.throws(()=>R.compare(run,tooLong),/invalid trace/);
});
test('portable JSON retains evidence and PR brief excludes it',()=>{
 const [baseline,candidate]=R.createExamples();
 candidate.cases[0].trace='<img onerror="alert()"> #secret test @nobody';
 const report=R.compare(baseline,candidate),markdown=R.asMarkdown(report);
 a.match(markdown,/Regressed: `calendar.deadline` \(PASS → FAIL\)/);
 a.match(markdown,/Baseline: 9\/10 conclusive cases passed/);
 a.doesNotMatch(markdown,/secret|alert|@nobody/);
 a.equal(JSON.parse(R.asJson(report)).schemaVersion,R.REPORT_VERSION);
 a.match(row(JSON.parse(R.asJson(report)),'calendar.deadline').candidate.trace,/#secret/);
});

test('comparison coverage exposes a full candidate score with missing failures or incomparable cases',()=>{
 const pair=R.createCoverageExample(),r=R.compare(...pair),coverage=R.comparisonCoverage(r);
 a.deepEqual([r.baseline.passed,r.baseline.scored,r.candidate.passed,r.candidate.scored],[9,10,8,8]);
 a.deepEqual(coverage,{total:10,paired:7,excluded:3,newFailures:[],newlyConclusiveFailures:[],missingFailures:['calendar.after-last'],persistentFailures:[]});
 a.match(R.asMarkdown(r),/Baseline failure missing from candidate: `calendar.after-last`/);
 const [base]=R.createExamples();
 a.deepEqual(R.comparisonCoverage(R.compare(base,base)).persistentFailures,['calendar.after-last']);
});
