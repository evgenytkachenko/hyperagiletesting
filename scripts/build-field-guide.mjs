import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../',import.meta.url);
const guide = JSON.parse(readFileSync(new URL('src/app/companion/field-guide/guide.json',root),'utf8'));
const target = new URL('public/companion-assets/',root);
const rows = ['# '+guide.title, '', 'Companion to Hyper-Agile Testing. Examples are fictional unless stated otherwise.', '', 'Web version: https://hyperagiletesting.com/companion/field-guide',''];
for(const group of guide.groups) {
  rows.push('## '+group.name, '', group.description,'');
  for(const t of guide.terms.filter(t=>t.group===group.id)) {
    rows.push('### '+t.term, '',t.definition,'','- **Example:** '+t.example,'- **Ask in a review:** '+t.ask,'- **Watch for:** '+t.avoid,'- **Practice:** https://hyperagiletesting.com'+t.href,'');
  }
}
rows.push('## Quick decisions', '', 'Try each decision before reading the answer key.', '');
for(const practice of guide.cases) {
  rows.push('### '+practice.title,'',practice.prompt,'',...practice.options.map((option,i)=>(i+1)+'. '+option),'');
}
rows.push('## Answer key','',...guide.cases.map(c=>'- **'+c.title+'**: '+c.options[c.answer]+' '+c.why),'','## References','',...guide.sources.map(s=>'- ['+s.name+']('+s.url+')'),'');
const exports = {
  'quality-field-guide.md':rows.join('\n'),
  'quality-field-guide.json':JSON.stringify(guide,null,2)+'\n',
};
if(!process.argv.includes('--check'))mkdirSync(target,{recursive:true});
for(const [name,content] of Object.entries(exports)){
  const path=new URL(name,target);
  if(process.argv.includes('--check')){
    if(readFileSync(path,'utf8')!==content)throw new Error(name+' is out of date. Run node scripts/build-field-guide.mjs.');
  }else writeFileSync(path,content);
}
