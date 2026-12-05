#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),P=require('../tools-src/pack/engine.js');
const {createHash}=require('node:crypto');
const R=require('../tools-src/regression/engine.js');
const usage='Usage: node scripts/run-eval-pack.cjs example [calendar|grounded] [starter|complete] | decisions PACK.json | validate PACK.json [DECISIONS.json] | normalize PACK.json DECISIONS.json';
function read(file){
 const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NONBLOCK);
 try{
  const stat=fs.fstatSync(fd);
  if(!stat.isFile()||stat.size>P.limit)throw Error('Use a regular JSON file no larger than 64 KiB.');
  const bytes=Buffer.alloc(P.limit+1);
  let n=0;
  while(n<bytes.length){
   const count=fs.readSync(fd,bytes,n,bytes.length-n,null);
   if(!count)break;
   n+=count;
  }
  if(n>P.limit)throw Error('Use a JSON file no larger than 64 KiB.');
  return new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n));
 }finally{fs.closeSync(fd);}
}
function normalize(pack,artifact){
 const report=P.score(pack,artifact);
 const rows=report.rows.map((row,i)=>{
  const {id,criterion,input,candidate,expected}=pack.cases[i];
  // Full generated semantics, not selected checks, define comparability. A title change does not.
  const fixture=JSON.stringify([pack.schemaVersion,pack.requirement.kind,id,criterion,input,candidate,expected]);
  const fingerprint=createHash('sha256').update(fixture).digest('hex');
  return {
   id:pack.requirement.kind+'.'+id,
   criterion:pack.schemaVersion+':sha256:'+fingerprint,
   expected:`Guard must ${expected}. ${criterion}`,
   actual:row.observed===null?'No decision supplied.':`Guard reported ${row.observed}.`,
   trace:row.failedChecks.length?`Reported failed checks: ${row.failedChecks.join(', ')}.`:'',
   verdict:row.status==='MISSING'?'INCONCLUSIVE':row.status,
  };
 });
 // Validate the exact target format without accepting a claimed verdict or raw artifact text.
 return R.parse(JSON.stringify({schemaVersion:R.RUN_VERSION,cases:rows}));
}
function main([command,...args]){
 if(command==='--help'&&args.length===0){console.log(usage);return;}
 let result;
 if(command==='example'&&args.length<=2){
  const [kind='calendar',mode='starter']=args;
  if(!Object.hasOwn(P.suites,kind)||!['starter','complete'].includes(mode))throw Error(usage);
  const ids=mode==='complete'?P.suites[kind].map(x=>x[0]):kind==='calendar'?['window','duration','overlap']:['answer'];
  result=P.create(P.sample(kind),ids);
 }else if(command==='decisions'&&args.length===1){
  result=P.builtIn(P.importPack(read(args[0])));
 }else if(command==='normalize'&&args.length===2){
  result=normalize(P.importPack(read(args[0])),P.parse(read(args[1])));
 }else if(command==='validate'&&args.length>=1&&args.length<=2){
  const pack=P.importPack(read(args[0]));
  result=P.score(pack,args[1]?P.parse(read(args[1])):P.builtIn(pack));
  process.exitCode=result.verdict==='PASS'?0:1;
 }else throw Error(usage);
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
}
try{main(process.argv.slice(2));}
catch(e){console.error(e.message);process.exitCode=2;}
