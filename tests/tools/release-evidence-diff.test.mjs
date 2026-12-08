import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {comparePacket, MAX_BYTES, readPacket} from '../../public/release-evidence-diff/engine.mjs';

const fixture = readPacket(readFileSync(new URL('../../public/release-evidence-diff/example.json',import.meta.url),'utf8'));
const clone = () => structuredClone(fixture);
const exact = p => p.required.map(({id,target}) => ({id,target,revision:p.candidate.revision,status:'passed'}));

test('a published baseline pass cannot satisfy the hypothetical candidate check', () => {
  const actual = comparePacket(fixture);
  assert.equal(actual.disposition,'incomplete-evidence');
  assert.deepEqual(actual.rows.map(r=>r.candidate.state),['wrong-revision','passed','skipped','missing']);
  assert.equal(actual.rows[0].baseline.state,'passed');
  assert.equal(actual.counts.passed,1);
});

test('exact candidate evidence covers only named checks and ignores extras', () => {
  const p = clone();
  p.candidate.checks = [...exact(p),{id:'not-required',revision:p.candidate.revision,target:'test',status:'failed'}];
  const actual = comparePacket(p);
  assert.equal(actual.disposition,'required-checks-covered');
  assert.equal(actual.counts.passed,4);
  assert.deepEqual(actual.ignored.candidate,['not-required']);
});
test('missing, wrong target, wrong revision, and explicit failure remain distinct', () => {
  const p = clone();
  p.candidate.checks = exact(p);
  p.candidate.checks[0].target = 'localhost-other';
  p.candidate.checks[1].revision = 'other-candidate';
  p.candidate.checks[2].status = 'failed';
  p.candidate.checks.pop();
  const r = comparePacket(p);
  assert.equal(r.disposition,'failed-required-check');
  assert.deepEqual(r.rows.map(row=>row.candidate.state),['wrong-target','wrong-revision','failed','missing']);
});

test('rejects malformed, oversized, vacuous and ambiguous input', () => {
  assert.throws(()=>readPacket('{oops'),/valid JSON/);
  assert.throws(()=>readPacket(' '.repeat(MAX_BYTES + 1)),/limit/);
  assert.throws(()=>comparePacket({...fixture,required:[]}),/at least one/);
  assert.throws(()=>comparePacket({...fixture,candidate:fixture.baseline}),/different revisions/);
  const missing = clone();
  delete missing.candidate.checks[0].revision;
  assert.throws(()=>comparePacket(missing),/needs a check revision/);
  const duplicate = clone();
  duplicate.candidate.checks.push(duplicate.candidate.checks[0]);
  assert.throws(()=>comparePacket(duplicate),/Duplicate/);
  assert.throws(()=>comparePacket({...fixture,schema:'different'}),/Expected schema/);
});

test('CLI outputs the same report with explicit exit codes', () => {
  const cli = fileURLToPath(new URL('../../public/release-evidence-diff/compare.mjs',import.meta.url));
  const folder = mkdtempSync(join(tmpdir(),'haq-evidence-'));
  try {
    const file = join(folder,'evidence.json');
    writeFileSync(file,JSON.stringify(fixture));
    const incomplete = spawnSync(process.execPath,[cli,file],{encoding:'utf8'});
    assert.equal(incomplete.status,1);
    assert.deepEqual(JSON.parse(incomplete.stdout),comparePacket(fixture));
    const good = clone();
    good.candidate.checks = exact(good);
    writeFileSync(file,JSON.stringify(good));
    assert.deepEqual(JSON.parse(execFileSync(process.execPath,[cli,file],{encoding:'utf8'})),comparePacket(good));
    writeFileSync(file,'not valid');
    assert.equal(spawnSync(process.execPath,[cli,file]).status,2);
  } finally { rmSync(folder,{recursive:true,force:true}); }
});
