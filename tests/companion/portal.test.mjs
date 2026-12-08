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
  for (const route of [...routes, '/labs', '/tools', '/courses', '/missions', '/missions/twenty-minute-release']) {
    for (const path of [route, route + '/', route + '.html']) assert.equal(requested(path), 0, path);
  }
  assert.equal(requested('/book'), 1, 'Keep existing marketing behavior on the book page');
});

test('Tools hub supports the shared trailing-slash URL', () => {
  assert.ok(labRouteAliases.includes('tools'));
});
