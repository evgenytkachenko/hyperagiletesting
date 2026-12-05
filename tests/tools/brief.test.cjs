const test=require('node:test'),a=require('node:assert/strict'),R=require('../../tools-src/brief/engine.js');
const json=JSON.stringify;
function fixture(){
 const s=R.sample();
 return {currentPlaywright:R.playwright(json(s.currentPlaywright)),baselinePlaywright:R.playwright(json(s.baselinePlaywright)),currentK6:R.k6(json(s.currentK6)),baselineK6:R.k6(json(s.baselineK6)),currentContext:s.context,baselineContext:s.context,functionalConfirmed:true,synthetic:true};
}
test('synthetic release flags functional regression, recovered retry, and distinct threshold/metric evidence',()=>{
 const x=R.report(fixture());
 a.deepEqual(x.cp.totals,{pass:2,flaky:1,fail:1,skipped:1,known:0,incomplete:0});
 a.match(x.functional.regressions[0],/deadline/);
 a.match(x.functional.unstable[0],/overlapping.*flaky/);
 a.equal(x.functional.matched,5);
 a.equal(x.comparison.find(m=>m.id==='p95').delta,80);
 a.equal(x.comparison.find(m=>m.id==='p99').delta,150);
 a.match(R.deltaDisplay(x.comparison.find(m=>m.id==='errorRate').delta,'errorRate'),/\+0\.4 pp/);
 a.deepEqual(x.violations.map(t=>t.rule),['p(95)<250']);
 a.match(R.markdown(x),/Synthetic example/);
 a.match(R.markdown(x),/Reported threshold breaches: 1 of 3/);
});
test('legacy summary-export threshold boolean is breach; handleSummary nested ok is success',()=>{
 const flat=R.k6(json({metrics:{http_req_failed:{value:.08,thresholds:{'rate<0.02':true,'rate<0.1':false}}}}));
 const nested=R.k6(json({metrics:{http_req_failed:{type:'rate',values:{rate:.08},thresholds:{'rate<0.02':{ok:false},'rate<0.1':{ok:true}}}}}));
 a.deepEqual(flat,nested);
 a.equal(flat.values.errorRate,.08);
 a.deepEqual(flat.thresholds.map(x=>x.ok),[false,true]);
});
test('k6 machine-readable summary identifies absent threshold verdicts and unavailable percentiles',()=>{
 const input={version:'1.0.0',metadata:{k6Version:'2.0.0'},config:{duration:60,execution:'local'},results:{metrics:[
  {name:'http_reqs',type:'counter',contains:'default',values:{count:500}},
  {name:'http_req_duration',type:'trend',contains:'time',values:{'p(95)':120}},
  {name:'http_req_failed',type:'rate',contains:'default',values:{rate:.007,matches:7,total:1000}}
 ]}};
 const parsed=R.k6(json(input));a.equal(parsed.values.p95,120);a.equal(parsed.values.p99,null);
 const r=R.report({currentK6:parsed});
 a.match(r.missing.join(' '),/no threshold verdicts.*HTTP p99/);
 a.equal(r.violations.length,0);a.doesNotMatch(r.headline,/No failures shown/);
 input.results.metrics.push(input.results.metrics[0]);a.throws(()=>R.k6(json(input)),/Duplicate/);
 input.version='2.0.0';a.throws(()=>R.k6(json(input)),/1\.0\.0/);
});
test('withhold comparisons without equal context, comparable suite confirmation, positive HTTP counts',()=>{
 const f=fixture();
 let r=R.report({...f,currentContext:'different',functionalConfirmed:false});
 a.equal(r.functional,null);a(r.comparison.every(x=>x.delta===null));a.equal(r.violations.length,1);
 r=R.report({...f,currentContext:'x'.repeat(120)+'X',baselineContext:'x'.repeat(120)+'Y'});
 a(r.comparison.every(x=>x.delta===null));
 f.baselineK6.values.requests=0;
 r=R.report(f);a.equal(r.comparison.find(m=>m.id==='p95').delta,null);
 a.match(r.missing.join(' '),/no verified positive HTTP request count/);
 r=R.report({currentK6:f.currentK6});a.match(r.missing.join(' '),/No baseline k6/);
});
test('incomplete, expected failures and repeat instances do not look clean',()=>{
 const input=R.sample().currentPlaywright;
 const specs=input.suites[0].specs;
 const known=structuredClone(specs[0]);known.title='Expected product defect';known.tests[0].expectedStatus='failed';known.tests[0].results[0].status='failed';
 const interrupted=structuredClone(specs[1]);interrupted.title='Interrupted test';interrupted.tests[0].results[0].status='interrupted';
 specs.push(known,interrupted);input.stats.expected++;input.stats.unexpected++;
 let p=R.playwright(json(input));a.equal(p.totals.known,1);a.equal(p.totals.incomplete,1);a(p.consistent);
 const same=structuredClone(specs[0]);specs.push(same);input.stats.expected++;
 p=R.playwright(json(input));
 a.equal(R.report({...fixture(),currentPlaywright:p}).functional.ambiguous,1);
 input.stats.expected=0;input.errors.push({message:'Global setup error'});
 p=R.playwright(json(input));a.equal(p.consistent,false);
 const r=R.report({...fixture(),currentPlaywright:p});a.equal(r.functional,null);a.match(r.missing.join(' '),/run-level error/);
});
test('output escapes imported Markdown or HTML and strips control characters',()=>{
 const s=R.sample().currentPlaywright;
 s.suites[0].specs[1].title='Failure\n<img src="https://test.invalid" /> @team';
 const out=R.markdown(R.report({...fixture(),currentPlaywright:R.playwright(json(s))}));
 a.match(out,/Failure \\<img/);a.doesNotMatch(out,/(?:^|\n)<img/);
 a.match(out,/\\@team/);
});
test('invalid shapes get bounded errors instead of empty evidence',()=>{
 a.throws(()=>R.playwright('[]'),/JSON object/);
 a.throws(()=>R.playwright(' '.repeat(R.MAX_BYTES+1)),/2 MiB/);
 a.throws(()=>R.k6(json({metrics:{http_req_failed:{value:33}}})),/Invalid numeric/);
 a.throws(()=>R.k6(json({metrics:{http_req_duration:{'p(95)':10,thresholds:{some:{ok:true}}}}})),/Invalid k6 threshold/);
 a.throws(()=>R.report({}),/at least one/);
});
