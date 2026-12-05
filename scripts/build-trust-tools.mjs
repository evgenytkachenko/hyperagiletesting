import {readFile,writeFile,mkdir} from 'node:fs/promises';
const read = path => readFile(new URL('../'+path, import.meta.url), 'utf8');
const dest = new URL('../public/tools-assets/', import.meta.url);
await mkdir(dest,{recursive:true});
for (const [id,scripts] of Object.entries({toolkit:{CORE:'core.js',UI:'ui.js'},workbench:{ENGINE:'engine.js',UI:'ui.js'},scenario:{ENGINE:'engine.js',UI:'ui.js'}})) {
  let html=await read(`tools-src/${id}/template.html`);
  for (const [key,name] of Object.entries(scripts)) {
    const source=await read(`tools-src/${id}/${name}`);
    if (/<\/script/i.test(source)) throw new Error(`Unsafe inline script terminator in ${name}`);
    const marker=`/*${key}*/`;
    if(html.split(marker).length!==2)throw new Error(`Expected exactly one ${marker}`);
    html=html.replace(marker,()=>source);
  }
  const file=new URL(`${id}.html`,dest);
  if(process.argv.includes('--check')){
    if(await readFile(file,'utf8')!==html)throw new Error(`Outdated ${id} browser build`);
  }else await writeFile(file,html);
}
