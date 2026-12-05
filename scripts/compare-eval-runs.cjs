#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const E=require('../tools-src/regression/engine.js');
const usage='Usage: node scripts/compare-eval-runs.cjs [--gate] [--require-clean-candidate] [--json] BASELINE CANDIDATE\n       node scripts/compare-eval-runs.cjs [--gate] [--require-clean-candidate] [--json] --demo';
function readInput(path){
 const fd=fs.openSync(path,fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK??0));
 try{
  if(!fs.fstatSync(fd).isFile())throw Error('Inputs must be ordinary files.');
  const buf=Buffer.alloc(E.MAX_BYTES+1);
  let total=0;
  while(total<buf.length){
   const n=fs.readSync(fd,buf,total,buf.length-total,null);
   if(!n)break;
   total+=n;
  }
  if(total>E.MAX_BYTES)throw Error('Input exceeds the run size limit.');
  return E.parse(new TextDecoder('utf-8',{fatal:true}).decode(buf.subarray(0,total)));
 }finally{fs.closeSync(fd);}
}
function main(argv){
 if(argv.includes('--help')){process.stdout.write(usage+'\n');return 0;}
 const options=new Set(argv.filter(x=>x.startsWith('--')));
 if([...options].some(x=>!['--gate','--require-clean-candidate','--json','--demo'].includes(x)))throw Error(usage);
 const files=argv.filter(x=>!x.startsWith('--'));
 const demo=options.has('--demo');
 if(files.length!==(demo?0:2))throw Error(usage);
 const [a,b]=demo?E.createExamples():files.map(readInput);
 const r=E.compare(a,b);
 process.stdout.write(options.has('--json')?E.asJson(r):E.asMarkdown(r));
 let blocked=false;
 if(options.has('--gate')){
  const gaps=['regression','lost','missing','incompatible'].filter(k=>r.counts[k]);
  if(!r.matched.candidate.scored||gaps.length){
   const reason=gaps.map(k=>`${E.CATEGORIES[k]}: ${r.counts[k]}`).join('; ');
   process.stderr.write(`Regression gate blocked: ${reason||'no matched conclusive cases'}\n`);
   blocked=true;
  }
 }
 if(options.has('--require-clean-candidate')&&(r.candidate.failed||r.candidate.inconclusive)){
  process.stderr.write(`Clean-candidate check blocked: ${r.candidate.failed} failing and ${r.candidate.inconclusive} inconclusive cases in the supplied candidate.\n`);
  blocked=true;
 }
 return blocked?1:0;
}
try{process.exitCode=main(process.argv.slice(2));}
catch(e){process.stderr.write(`Could not compare runs: ${e.message}\n`);process.exitCode=2;}
