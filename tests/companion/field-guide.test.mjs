import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { matchingTerms } from '../../src/app/companion/field-guide/search.mjs';
const guide=JSON.parse(readFileSync(new URL('../../src/app/companion/field-guide/guide.json',import.meta.url),'utf8'));
test('field guide IDs and answers are unique and resolvable',()=>{
  const ids=new Set(guide.terms.map(t=>t.id)),groups=new Set(guide.groups.map(t=>t.id));
  assert.equal(ids.size,guide.terms.length);
  for(const t of guide.terms){
    assert.match(t.id,/^[a-z0-9-]+$/);assert.ok(groups.has(t.group));
    for(const key of ['term','definition','example','ask','avoid','href'])assert.ok(t[key].trim());
    assert.match(t.href,/^\/(?:companion|labs|tools)(?:\/|$)/);
  }
  assert.equal(new Set(guide.cases.map(t=>t.id)).size,guide.cases.length);
  for(const c of guide.cases) {
    assert.ok(ids.has(c.term));assert.equal(c.options.length,3);assert.ok(Number.isInteger(c.answer)&&c.answer>=0&&c.answer<3);
    assert.equal(new Set(c.options).size,3);
  }
});
test('search handles case, punctuation, aliases, intersections and topic filters',()=>{
  const query=(q,g='')=>matchingTerms(guide.terms,q,g).map(t=>t.id);
  assert.ok(query('  P95 \n').includes('percentile'));
  assert.ok(query('pass@k').includes('pass-at-k'));
  assert.ok(query('pass^k').includes('pass-at-k'));
  assert.ok(query('false negative','eval').includes('precision-recall'));
  assert.deepEqual(query('reversibility','rollout'),[]);
  assert.deepEqual(query('impossibletoken'),[]);
  assert.equal(query('').length,guide.terms.length);
});
test('Markdown and JSON public downloads are byte-for-byte current',()=>{
  const file=new URL('../../scripts/build-field-guide.mjs',import.meta.url);
  const r=spawnSync(process.execPath,[file.pathname,'--check'],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
});
