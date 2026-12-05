import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parsePack} from './engine.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
export function renderHtml(){
  const ids=['hidden-cohort','not-enough-traffic','previous-build','healthy','guardrail-failed','stale-data'];
  const samples=Object.fromEntries(ids.map(id=>[id,parsePack(read('./fixtures/'+id+'.json'))]));
  const engine=read('./engine.mjs').replace(/^export /gm,'');
  const app=read('./web/app.js');
  const css=read('./web/style.css');
  if(/<\/script/i.test(engine+app)||/<\/style/i.test(css))throw Error('Unexpected inline closing tag.');
  const license=read('./LICENSE');
  if(license.includes('-->'))throw Error('Unsafe license comment.');
  return read('./web/shell.html').replace('<!doctype html>',()=>`<!doctype html>\n<!-- ${license.trim()} -->`).replace('/*__CSS__*/',()=>css).replace('/*__ENGINE__*/',()=>engine)
    .replace('/*__FIXTURES__*/ {}',()=>JSON.stringify(samples).replace(/</g,'\\u003c')).replace('/*__APP__*/',()=>app);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const html=renderHtml();
  mkdirSync(new URL('./dist/',import.meta.url),{recursive:true});
  writeFileSync(new URL('./dist/Hyper-Agile-Rollout-Lab.html',import.meta.url),html);
  console.log('Built '+Buffer.byteLength(html)+' bytes; open dist/Hyper-Agile-Rollout-Lab.html.');
}
