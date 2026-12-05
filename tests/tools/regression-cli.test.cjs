'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const E=require('../../tools-src/regression/engine.js');
const cli=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'../../scripts/compare-eval-runs.cjs'),...args],{encoding:'utf8'});
test('demo reports the same headline result but fails the optional regression gate',()=>{
 const advisory=cli('--demo');
 a.equal(advisory.status,0);
 a.match(advisory.stdout,/Baseline: 9\/10/);a.match(advisory.stdout,/Candidate: 9\/10/);
 const gate=cli('--demo','--gate','--json');
 a.equal(gate.status,1);
 a.match(gate.stderr,/Regression gate blocked/);
 a.equal(JSON.parse(gate.stdout).counts.regression,1);
});
test('CLI can mix JSON and CSV; stale verdicts and malformed or oversized evidence cannot silently pass',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'haq-test-'));
 try{
  const base=path.join(dir,'base.json'),current=path.join(dir,'current.csv');
  const [aRun]=E.createExamples();
  fs.writeFileSync(base,E.asJson(aRun));fs.writeFileSync(current,E.asCsv(aRun));
  const ok=cli('--gate',base,current);
  a.equal(ok.status,0);a.match(ok.stdout,/No change in the supplied case verdicts/);
  fs.writeFileSync(current,' ');
  a.equal(cli('--gate',base,current).status,2);
  fs.writeFileSync(current,'x'.repeat(E.MAX_BYTES+1));
  a.equal(cli(base,current).status,2);
  const lost=structuredClone(aRun);lost.cases[0].verdict='INCONCLUSIVE';
  fs.writeFileSync(current,E.asCsv(lost));
  a.equal(cli('--gate',base,current).status,1);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
