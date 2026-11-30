import assert from 'node:assert/strict';
import test from 'node:test';

import {
  evaluateManifestFreshness,
  evaluateStagedManifest,
  listStagedManifestStampInputs,
  stampFromEntries,
} from '../lib/manifest-stamp.mjs';

const HOUR = 60 * 60 * 1000;

test('stamp ignores entry order', () => {
  const left = stampFromEntries([
    { path: 'b', content: 'two' },
    { path: 'a', content: 'one' },
  ]);
  const right = stampFromEntries([
    { path: 'a', content: 'one' },
    { path: 'b', content: 'two' },
  ]);
  assert.equal(left, right);
  assert.notEqual(left, stampFromEntries([{ path: 'a', content: 'changed' }]));
});

test('a matching stamp inside the hour reuses the shared cache', () => {
  const now = Date.parse('2026-09-22T18:00:00.000Z');
  const fresh = evaluateManifestFreshness({
    liveStamp: 'abc',
    committedStamp: 'abc',
    cacheStamp: 'abc',
    verifiedAt: '2026-09-22T17:30:00.000Z',
    now,
    windowMs: HOUR,
  });
  assert.equal(fresh.indexStatus, 'fresh');
  assert.equal(fresh.withinWindow, true);
});

test('a matching stamp older than the hour rebuilds and a drifted index fails', () => {
  const now = Date.parse('2026-09-22T18:00:00.000Z');
  const aged = evaluateManifestFreshness({
    liveStamp: 'abc',
    committedStamp: 'abc',
    cacheStamp: 'abc',
    verifiedAt: '2026-09-21T18:00:00.000Z',
    now,
    windowMs: HOUR,
  });
  assert.equal(aged.indexStatus, 'fresh');
  assert.equal(aged.withinWindow, false);

  const drifted = evaluateManifestFreshness({
    liveStamp: 'live',
    committedStamp: 'old',
    cacheStamp: 'old',
    verifiedAt: new Date(now).toISOString(),
    now,
    windowMs: HOUR,
  });
  assert.equal(drifted.indexStatus, 'stale');
  assert.equal(drifted.withinWindow, false);

  const unstamped = evaluateManifestFreshness({ liveStamp: 'live', now, windowMs: HOUR });
  assert.equal(unstamped.indexStatus, 'unstamped');
});

test('a commit is checked against the routes it stages, not the pages on disk', () => {
  assert.equal(evaluateStagedManifest({ touchesInputs: false, touchesIndex: false, stagedStamp: '', indexStamp: null }).ok, true);
  // Another session's unstaged page changes nothing here: only staged content enters the stamp.
  assert.equal(evaluateStagedManifest({ touchesInputs: true, touchesIndex: true, stagedStamp: 'abc', indexStamp: 'abc' }).ok, true);
  // An index an earlier commit already made correct needs no restaging.
  assert.equal(evaluateStagedManifest({ touchesInputs: true, touchesIndex: false, stagedStamp: 'abc', indexStamp: 'abc' }).ok, true);
  const stale = evaluateStagedManifest({ touchesInputs: true, touchesIndex: false, stagedStamp: 'new', indexStamp: 'old' });
  assert.equal(stale.ok, false);
  assert.match(stale.reason, /manifest:staged/);
  assert.match(stale.reason, /then commit again$/);
  // The failure names what moved the stamp, so nobody has to go looking.
  const named = evaluateStagedManifest({
    touchesInputs: true, touchesIndex: false, stagedStamp: 'new', indexStamp: 'old',
    movedBy: ['about/index.html', 'scripts/lib/a.mjs', 'b/index.html', 'c/index.html', 'd/index.html', 'e/index.html'],
  });
  assert.match(named.reason, /staged inputs that move it: about\/index\.html, scripts\/lib\/a\.mjs, b\/index\.html, c\/index\.html and 2 more/);
  assert.equal(evaluateStagedManifest({ touchesInputs: false, touchesIndex: true, stagedStamp: 'new', indexStamp: null }).ok, false);
});

test('staged inputs are tracked routes, partials, the catalog and the generator\'s modules, never ignored trees', () => {
  const inputs = listStagedManifestStampInputs([
    'index.html',
    'about/index.html',
    'about/notes.html',
    'dist/index.html',
    '.agents/plans/x/index.html',
    'design/catalog/index.html',
    '_partials/site-footer.html',
    '_partials/cms/hero.html',
    'scripts/generate-site-search-index.mjs',
    'scripts/lib/visual-capture-plan.mjs',
    'public/js/runtime/catalog/feature.js',
    'public/js/site.js',
  ], ['scripts/generate-site-search-index.mjs', 'scripts/lib/component-search-entries.mjs']);
  assert.deepEqual(inputs, [
    '_partials/cms/hero.html',
    '_partials/site-footer.html',
    'about/index.html',
    'index.html',
    'public/js/runtime/catalog/feature.js',
    'scripts/generate-site-search-index.mjs',
  ]);
});

test('the module graph follows static imports and re-exports, not dynamic imports or packages', async () => {
  const { moduleGraph, relativeImports } = await import('../lib/manifest-stamp.mjs');
  const files = new Map([
    ['scripts/gen.mjs', "import fs from 'node:fs';\nimport {\n  a,\n  b,\n} from './lib/a.mjs';\nimport './lib/side.mjs';\nconst late = await import('./lib/late.mjs');"],
    ['scripts/lib/a.mjs', "export * from '../../public/js/typed/data.js';\nexport { c } from './c.mjs';"],
    ['scripts/lib/side.mjs', ''],
    ['scripts/lib/c.mjs', "import x from 'some-package';"],
    ['public/js/typed/data.js', 'export const DATA = [];'],
    ['scripts/lib/late.mjs', ''],
  ]);
  const readMany = (paths) => new Map(paths.filter((p) => files.has(p)).map((p) => [p, files.get(p)]));
  assert.deepEqual(moduleGraph(readMany, 'scripts/gen.mjs'), [
    'public/js/typed/data.js',
    'scripts/gen.mjs',
    'scripts/lib/a.mjs',
    'scripts/lib/c.mjs',
    'scripts/lib/side.mjs',
  ]);
  assert.deepEqual(relativeImports("import { x } from './x.mjs'; export * from \"../y.js\";"), ['./x.mjs', '../y.js']);
});

test('the recorded stamp is the sidecar\'s, else the one an older index carried inside', async () => {
  const { recordedStamp } = await import('../lib/manifest-stamp.mjs');
  const a = 'a'.repeat(64);
  const b = 'b'.repeat(64);
  assert.equal(recordedStamp(`{"sourceStamp":"${a}"}`, `{"sourceStamp":"${b}"}`), a);
  assert.equal(recordedStamp(null, `{"sourceStamp":"${b}","version":2}`), b);
  assert.equal(recordedStamp('not json', `{"sourceStamp":"${b}"}`), b);
  assert.equal(recordedStamp(null, '{"version":2}'), null);
});

test('the generator imports the search entries from their own module, not the capture library', async () => {
  const { listManifestStampInputs } = await import('../lib/manifest-stamp.mjs');
  const inputs = await listManifestStampInputs();
  assert.ok(inputs.includes('scripts/lib/component-search-entries.mjs'));
  assert.ok(inputs.includes('public/js/typed/component-fixtures.js'), 'fixture data behind the facade');
  assert.ok(inputs.some((p) => p.startsWith('_partials/')), 'partials');
  assert.ok(!inputs.includes('scripts/lib/visual-capture-plan.mjs'));
});

test('the expression manifest stamps routes and its harvester, never the .spw canon or local caches', async () => {
  const { isExpressionStampInput } = await import('../lib/manifest-stamp.mjs');
  for (const input of [
    'index.html', 'design/folios/index.html',
    'scripts/build-expression-manifest.mjs', 'public/js/semantic/expression-query.js',
  ]) assert.ok(isExpressionStampInput(input), input);
  for (const input of [
    '.spw/site.spw', '.spw/surfaces/folio-archive/release-2026-09-27.spw',
    '.spw/gen/session/corpus-memo/a.spw', '.spw/_workbench/x.spw', '.agents/plans/x/index.html',
    'scripts/x/index.html', 'about/notes.html', '.spw/readme.md', 'dist/index.html',
  ]) assert.ok(!isExpressionStampInput(input), input);
});
