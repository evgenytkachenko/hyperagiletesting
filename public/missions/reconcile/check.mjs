import {readFileSync} from 'node:fs';
import {reconcile} from './reconcile.mjs';
const [before,after,...extra]=process.argv.slice(2);
try{
  if(!before||!after||extra.length)throw new Error('Usage: node check.mjs source.csv candidate.csv');
  const result=reconcile(readFileSync(before,'utf8'),readFileSync(after,'utf8'));
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.clean?0:1;
}catch(error){
  console.error('Not evaluated: '+error.message);
  process.exitCode=2;
}
