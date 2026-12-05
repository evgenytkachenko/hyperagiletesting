const {test}=require('node:test'),a=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const P=require('../../tools-src/pack/engine.js');
const checks=kind=>P.suites[kind].map(([id])=>id);
const grade=pack=>P.score(pack,P.builtIn(pack));
const row=(r,id)=>r.rows.find(x=>x.id===id);
test('same late output fails only the isolated case until deadline is enabled',()=>{
 const weak=P.create(P.sample('calendar'),['window','duration','overlap']), r=grade(weak);
 a.deepEqual(weak.cases.find(c=>c.id==='late-isolated').candidate,weak.cases.find(c=>c.id==='late-masked').candidate);
 a.deepEqual(r.counts,{pass:6,fail:1,missing:0});
 a.equal(row(r,'late-isolated').observed,'accept');
 a.deepEqual(row(r,'late-masked').failedChecks,['overlap']);
 const strong=grade(P.create(P.sample('calendar'),checks('calendar')));
 a.equal(strong.verdict,'PASS');
 a.equal(row(strong,'exact-deadline').observed,'accept');
 a.deepEqual(row(strong,'late-isolated').failedChecks,['deadline']);
 a.deepEqual(row(strong,'late-masked').failedChecks,['overlap','deadline']);
});
test('generated controls isolate duration, start and overlap at the authoring limits',()=>{
 for(const [duration,deadline] of [[5,'09:06'],[240,'13:01'],[20,'23:58']]){
  const c=P.create({...P.sample(),duration,deadline},checks('calendar')),r=grade(c);
  a.equal(r.verdict,'PASS');
  a.deepEqual(row(r,'early-slot').failedChecks,['window']);
  a.deepEqual(row(r,'busy-only').failedChecks,['overlap']);
  a.deepEqual(row(r,'short-slot').failedChecks,['duration']);
 }
 a.throws(()=>P.create({...P.sample(),deadline:'09:05'},[]),/Leave at least/);
 a.throws(()=>P.create({...P.sample(),deadline:'23:59'},[]),/Leave at least/);
});
test('grounded support needs the supplied source independently of exact text',()=>{
 const weak=grade(P.create(P.sample('grounded'),['answer']));
 a.equal(row(weak,'unsupported-source').status,'FAIL');
 a.equal(row(weak,'source-missing-abstain').status,'PASS');
 const strong=grade(P.create(P.sample('grounded'),checks('grounded')));
 a.equal(strong.verdict,'PASS');
 a.deepEqual(row(strong,'unsupported-source').failedChecks,['source']);
 a.deepEqual(row(strong,'unsupported-answer').failedChecks,['answer']);
 a.throws(()=>P.create({...P.sample('grounded'),answer:'91 days'},[]),/must occur/);
 a.throws(()=>P.create({...P.sample('grounded'),sourceId:'       '},[]),/source ID/);
});
test('pack replay reconstructs labels and rejects malformed, oversized and unknown inputs',()=>{
 const orig=P.create(P.sample(),['duration']);
 const tampered={...orig,cases:[{id:'exact-deadline',expected:'reject',script:'<script>'}]};
 a.deepEqual(P.importPack(JSON.stringify(tampered)),orig);
 a.throws(()=>P.importPack('€'.repeat(30000)),/64 KiB/);
 a.throws(()=>P.importPack(JSON.stringify({...orig,schemaVersion:'unrecognized'})),/Unsupported/);
 a.throws(()=>P.create(P.sample(),['deadline','deadline']),/unique/);
 a.throws(()=>P.parse('{'),/not valid JSON/);
});
test('external decisions reject duplicates and an incomplete comparison never passes',()=>{
 const pack=P.create(P.sample(),checks('calendar')), artifact=P.builtIn(pack), x=structuredClone(artifact);
 const other=P.create({...P.sample(),duration:30},checks('calendar'));
 a.throws(()=>P.score(other,artifact),/different requirement/);
 x.decisions.pop();
 a.equal(P.score(pack,x).verdict,'INCOMPLETE');
 a.equal(row(P.score(pack,x),'early-slot').status,'MISSING');
 x.decisions.push(x.decisions[0]);
 a.throws(()=>P.score(pack,x),/duplicate/);
 x.decisions.pop();x.decisions.push({id:'nope',decision:'reject'});
 a.throws(()=>P.score(pack,x),/unknown/);
 a.throws(()=>P.score(pack,{...artifact,decisions:[{id:'exact-deadline',decision:'accept',failedChecks:['deadline']}]}),/details/);
});
test('CLI produces artifacts with 0/1/2 exit semantics',()=>{
 const cwd=path.resolve(__dirname,'../..'), command=(...args)=>spawnSync(process.execPath,['scripts/run-eval-pack.cjs',...args],{cwd,encoding:'utf8'});
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'test-eval-pack-'));
 try{
  const fixture=path.join(temp,'pack.json'),observed=path.join(temp,'observed.json');
  fs.writeFileSync(fixture,command('example','calendar','starter').stdout);
  const weak=command('validate',fixture);
  a.equal(weak.status,1);a.equal(JSON.parse(weak.stdout).counts.fail,1);
  fs.writeFileSync(fixture,command('example','grounded','complete').stdout);
  const actual=command('decisions',fixture);
  a.equal(actual.status,0);fs.writeFileSync(observed,actual.stdout);
  const good=command('validate',fixture,observed);
  a.equal(good.status,0);a.equal(JSON.parse(good.stdout).verdict,'PASS');
  fs.writeFileSync(observed,'invalid JSON');
  a.equal(command('validate',fixture,observed).status,2);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
