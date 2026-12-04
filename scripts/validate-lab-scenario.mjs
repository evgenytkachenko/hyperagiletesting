import {readFileSync} from 'node:fs';
import {VERSION,DATE,makeCase,execute,evaluate,verdict,inspectShape,time} from '../src/labs/engine.mjs';

export function previewScenario(data){
  const strings=['id','request','family','source'];
  if(data?.version!==VERSION||!strings.every(k=>typeof data[k]==='string'&&data[k].trim()&&data[k].length<=500)) throw Error('Scenario needs the current version, ID, request, family, and source.');
  if(data.source!=='Authored simulation') throw Error('Author preview accepts authored simulations only. Recorded sources require separate review.');
  if(!/^[a-z0-9-]+$/.test(data.id)) throw Error('Use a stable scenario ID with lowercase letters, numbers, and hyphens.');
  if(!Array.isArray(data.busy)||data.busy.length>40||data.busy.some(x=>!Array.isArray(x)||x.length!==2||!x.every(y=>Number.isInteger(y)&&y>=0&&y<=1440)||x[0]>=x[1])) throw Error('Invalid busy interval.');
  const text=JSON.stringify(data.artifact,null,2),shape=inspectShape(text);
  if(shape.error) throw Error(shape.error);
  const e=data.expected,i=data.input;
  const expectedKeys=['date','duration','start','finish','afterLast','buffer','proposals'];
  if(!e||expectedKeys.some(k=>!Object.hasOwn(e,k))||e.date!==DATE||!Number.isInteger(e.duration)||typeof e.proposals!=='boolean'||!Number.isInteger(e.buffer)||typeof e.afterLast!=='boolean'||[e.start,e.finish].some(v=>v!==null&&(!Number.isInteger(v)||v<0||v>=1440))) throw Error('Write independent expectations for the frozen date, boundaries, duration, buffer, conditions, and availability.');
  const validBound=k=>Object.hasOwn(i,k)&&(i[k]===null||typeof i[k]==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(i[k]));
  if(!i||!Number.isInteger(i.duration)||i.duration<5||i.duration>480||typeof i.afterLast!=='boolean'||!validBound('start')||!validBound('finish')) throw Error('Malformed application input.');
  const scenario=makeCase(data.id,{request:data.request,source:data.source,family:data.family,busy:data.busy,input:i,expected:e,rawText:text});
  const o=execute(scenario), checks=evaluate(scenario,o);
  const actual=[checks[0].verdict,checks[1].verdict,verdict(checks.slice(2))];
  if(JSON.stringify(data.teachingVector)!==JSON.stringify(actual)) throw Error('Teaching vector differs from execution: '+actual.join(' / '));
  return {scenario:scenario.id,vector:actual,slots:o.slots?.map(x=>time(x.start)+'–'+time(x.end)),changes:o.transformations};
}

try{
  const file=process.argv[2]??'docs/labs/examples/deadline.json';
  console.log(JSON.stringify(previewScenario(JSON.parse(readFileSync(file,'utf8'))),null,2));
}catch(e){console.error(e.message);process.exitCode=1;}
