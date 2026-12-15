import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { labRouteAliases } from '../../scripts/export-lab-route-aliases.mjs';
const read = (name) => readFileSync(new URL('../../' + name, import.meta.url), 'utf8');
const routes = ['/companion', '/companion/plan', '/companion/checkout', '/companion/challenge', '/companion/field-guide'];

test('companion routes are included in sitemap and directory aliases', () => {
  for (const route of routes) {
    assert.ok(read('src/app/sitemap.ts').includes('"' + route + '"'));
    assert.ok(labRouteAliases.includes(route.slice(1)));
  }
});

test('downloadable templates separate plans, release decisions and follow-up', () => {
  for (const [name, pattern] of [
    ['validation-plan', /Hold or pause conditions/],
    ['release-decision', /Pass, fail, or unknown/],
    ['production-follow-up', /What remains unknown or unverified/],
  ]) {
    assert.ok(read('src/app/companion/page.tsx').includes(name + '.md'));
    const doc = read('public/companion-assets/' + name + '.md');
    assert.match(doc, /^# /);
    assert.match(doc, pattern);
  }
});

test('marketing tag never injects on companion canonical routes or aliases', () => {
  const source = read('src/lib/googleTag.ts').match(/export const googleTagLoader = (`[\s\S]*?`);/)[1];
  const script = vm.runInNewContext(source, { siteConfig: {googleTagId: 'test-tag'}, blockedTimeZones: [] });
  function requested(pathname) {
    let n = 0;
    vm.runInNewContext(script, { location: {pathname}, Intl, document: {
      createElement: () => ({}), head: { appendChild: () => { n++; } },
    }, window: {gtag: () => {}}, gtag: () => {} });
    return n;
  }
  for (const route of [...routes, '/practice', '/labs', '/tools', '/courses', '/missions', '/missions/twenty-minute-release', '/skills', '/skills/pos-transaction-recovery-tester', '/research', '/projects', '/tools/pos-recovery', '/tools/retry-evidence', '/tools/automation-economics']) {
    for (const path of [route, route + '/', route + '.html']) assert.equal(requested(path), 0, path);
  }
  assert.equal(requested('/book'), 1, 'Keep existing marketing behavior on the book page');
});

test('Tools hub supports the shared trailing-slash URL', () => {
  assert.ok(labRouteAliases.includes('tools'));
});

test('Practice replaces standalone practice sections in the primary navigation', () => {
  const config = read('src/lib/config.ts');
  const nav = config.split('export const primaryNav:')[1].split('];')[0];
  assert.deepEqual([...nav.matchAll(/href: "([^"]+)"/g)].map((entry) => entry[1]), [
    '/book', '/framework', '/practice', '/speaking', '/about',
  ]);
  const practice = read('src/app/practice/page.tsx');
  assert.ok(labRouteAliases.includes('practice'));
  assert.ok(read('src/app/sitemap.ts').includes('"/practice"'));
  for (const old of ['/companion', '/labs', '/missions', '/in-practice', '/tools', '/courses', '/skills', '/research']) {
    assert.ok(practice.includes('href: "'+old+'"'), old);
    assert.ok(read('src/app'+old+'/page.tsx').length > 0, old);
  }
  for (const id of ['try-a-lab', 'work-through-a-case', 'use-it-with-your-team']) {
    assert.ok(practice.includes('id: "'+id+'"'), id);
    assert.ok(read('src/app/page.tsx').includes('/practice#'+id), id);
  }
});
