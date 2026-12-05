import { readFile,writeFile,mkdir,copyFile } from 'node:fs/promises';
import { dirname,resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
if(process.argv.length!==3)throw Error('Usage: node scripts/stage-trust-tools-offline.mjs NEW_DIRECTORY');
const dest=resolve(process.argv[2]);
await mkdir(dest,{recursive:false});
const read=p=>readFile(join(root,p),'utf8');
const index=await read('tools-src/offline-index.html');
if(index.split('/*STYLE*/').length!==2)throw Error('Expected one offline style marker.');
const css=await read('tools-src/shared.css');
if(/<\/style/i.test(css))throw Error('Unsafe style terminator.');
await writeFile(join(dest,'index.html'),index.replace('/*STYLE*/',()=>css));
async function file(source,target=source){
 const output=join(dest,target);
 await mkdir(dirname(output),{recursive:true});
 await copyFile(join(root,source),output);
}
for(const name of ['pack','judge','regression','brief','scenario','workbench','toolkit']){
 await file(`public/tools-assets/${name}.html`,`tools-assets/${name}.html`);
}
for(const name of ['trust-tools','eval-pack'])await file(`docs/${name}.md`);
for(const name of ['compare-eval-runs','run-eval-pack'])await file(`scripts/${name}.cjs`);
for(const name of ['regression','pack'])await file(`tools-src/${name}/engine.js`);
await writeFile(join(dest,'START HERE.txt'),[
 'Hyper-Agile Trust Tools — Offline preview',
 '',
 '1. Extract the entire ZIP to a folder.',
 '2. Open index.html in Chrome or another modern browser.',
 '3. Try the 90% vs. 90% regression demo. No installation or sign-in needed.',
 '',
 'The demos are synthetic. Exports can contain your imported evidence.',
 'Optional command line: install Node.js 20+; open Terminal in this folder.',
 'Run: node scripts/compare-eval-runs.cjs --demo',
 'See docs/eval-pack.md for the pack runner.',
 ''
].join('\n'));
console.log('Staged offline preview at '+dest);
