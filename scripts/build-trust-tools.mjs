import {renderHtml as renderRollout} from '../tools-src/rollout/build.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
const require=createRequire(import.meta.url);
const P=require('../tools-src/pack/engine.js');
const R=require('../tools-src/regression/engine.js');
const sampleChecks=P.suites.calendar.map(([id])=>id);
const sampleRuns=await Promise.all([sampleChecks,sampleChecks.filter(id=>id!=='deadline')].map(async checks=>{
  const pack=P.create(P.sample('calendar'),checks);
  return R.parse(JSON.stringify(await P.regressionRun(pack,P.builtIn(pack),x=>createHash('sha256').update(x).digest('hex'))));
}));
const read = path => readFile(new URL('../'+path, import.meta.url), 'utf8');
const dest = new URL('../public/tools-assets/', import.meta.url);
const newTools=['regression','pack','judge','brief'];
const tools={toolkit:{CORE:'core.js',UI:'ui.js'},workbench:{ENGINE:'engine.js',UI:'ui.js'},scenario:{ENGINE:'engine.js',UI:'ui.js'}};
for(const id of newTools)tools[id]={STYLE:'../shared.css',ENGINE:'engine.js',UI:'ui.js'};
await mkdir(dest,{recursive:true});
for (const [id,scripts] of Object.entries(tools)) {
  let html=await read(`tools-src/${id}/template.html`);
  for (const [key,name] of Object.entries(scripts)) {
    const source=await read(`tools-src/${id}/${name}`);
    if (/<\/(?:script|style)/i.test(source)) throw new Error(`Unsafe inline terminator in ${id}/${name}`);
    const marker=`/*${key}*/`;
    if(html.split(marker).length!==2)throw new Error(`Expected exactly one ${marker} in ${id}`);
    html=html.replace(marker,()=>source);
  }
  if(id==='regression'){
    const marker='/*PACK_DEMO*/';
    if(html.split(marker).length!==2)throw new Error('Expected one pack demo marker');
    const data=JSON.stringify(sampleRuns).replace(/</g,'\\u003c');
    html=html.replace(marker,()=>`globalThis.TrustPackDemo=${data};`);
  }
  const file=new URL(`${id}.html`,dest);
  if(process.argv.includes('--check')){
    if(await readFile(file,'utf8')!==html)throw new Error(`Outdated ${id} browser build`);
  }else await writeFile(file,html);
}

const rolloutFile=new URL('rollout.html',dest);
const rollout=renderRollout();
if(process.argv.includes('--check')){
  if(await readFile(rolloutFile,'utf8')!==rollout)throw new Error('Outdated rollout browser build');
}else await writeFile(rolloutFile,rollout);
