'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const P=require('../../tools-src/pack/engine.js'),R=require('../../tools-src/regression/engine.js');
const script=path.join(__dirname,'../../scripts/run-eval-pack.cjs');
function fixture(f){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haq-bridge-'));
 try{
  const packFile=path.join(dir,'pack.json'),decisionsFile=path.join(dir,'decisions.json');
  f((pack,artifact=P.builtIn(pack))=>{
   fs.writeFileSync(packFile,JSON.stringify(pack));
   fs.writeFileSync(decisionsFile,JSON.stringify(artifact));
   return spawnSync(process.execPath,[script,'normalize',packFile,decisionsFile],{encoding:'utf8'});
  });
 } finally{fs.rmSync(dir,{recursive:true,force:true});}
}
function parsed(result){
 a.equal(result.status,0,result.stderr);
 return R.parse(result.stdout);
}
test('pack artifacts flow into regression matching without leaking source text',()=>fixture(convert=>{
 const spec=P.sample('calendar'),ids=P.suites.calendar.map(([id])=>id);
 const base=parsed(convert(P.create(spec,ids)));
 const candidate=parsed(convert(P.create(spec,ids.filter(id=>id!=='deadline'))));
 const comparison=R.compare(base,candidate);
 a.equal(comparison.counts.regression,1);
 a.equal(comparison.rows.find(row=>row.type==='regression').id,'calendar.late-isolated');
 const grounded=convert(P.create(P.sample('grounded'),['answer','source']));
 a.equal(grounded.status,0,grounded.stderr);
 a.doesNotMatch(grounded.stdout,/policy-01|Returns are accepted for 30 days/);
}));
test('fixture changes are not compared using case ID alone',()=>fixture(convert=>{
 const spec=P.sample('calendar'),ids=P.suites.calendar.map(([id])=>id);
 const base=parsed(convert(P.create(spec,ids)));
 const changed=parsed(convert(P.create({...spec,deadline:'16:00'},ids)));
 a.ok(R.compare(base,changed).counts.incompatible>0);
 const renamed=parsed(convert(P.create({...spec,title:'New name'},ids)));
 a.equal(R.compare(base,renamed).counts.incompatible,0);
}));
test('does not trust edited cases, mismatched artifact requirements, or missing decisions',()=>fixture(convert=>{
 const pack=P.create(P.sample('calendar'),['duration']);
 const artifact=P.builtIn(pack);
 pack.cases[0].expected='reject';
 const base=parsed(convert(pack,artifact));
 a.match(base.cases[0].expected,/must accept/);
 artifact.decisions.shift();
 const next=parsed(convert(pack,artifact));
 a.equal(R.compare(base,next).counts.lost,1);
 artifact.requirement={...artifact.requirement,deadline:'17:00'};
 a.equal(convert(pack,artifact).status,2);
}));
