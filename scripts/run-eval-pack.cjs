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
async function main([command,...args]){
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
  const run=await P.regressionRun(P.importPack(read(args[0])),P.parse(read(args[1])),x=>createHash('sha256').update(x).digest('hex'));
  result=R.parse(JSON.stringify(run));
 }else if(command==='validate'&&args.length>=1&&args.length<=2){
  const pack=P.importPack(read(args[0]));
  result=P.score(pack,args[1]?P.parse(read(args[1])):P.builtIn(pack));
  process.exitCode=result.verdict==='PASS'?0:1;
 }else throw Error(usage);
 process.stdout.write(JSON.stringify(result,null,2)+'\n');
}
main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=2;});
