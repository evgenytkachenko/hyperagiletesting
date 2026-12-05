import {readFile,writeFile,mkdir} from 'node:fs/promises';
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
  const file=new URL(`${id}.html`,dest);
  if(process.argv.includes('--check')){
    if(await readFile(file,'utf8')!==html)throw new Error(`Outdated ${id} browser build`);
  }else await writeFile(file,html);
}
