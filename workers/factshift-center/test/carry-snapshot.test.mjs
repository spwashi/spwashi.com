import test from 'node:test';
import assert from 'node:assert/strict';
import { mirrorPlan, queryKeysIn, refreshedVersion, today } from '../carry-snapshot.mjs';

test('a query key is one the canvas reads from its own address, by a literal or a const', () => {
  const source = [
    "const SHADER = 'shader';",
    "const scene = new URLSearchParams(window.location.search).get('scene');",
    "const line = url.searchParams.get('spw');",
    'const name = params().get(SHADER);',
    "if (searchParameters.has('debug')) {}",
    "const pasted = s.params.get('seed');",
    "const shader = SHADERS.get('crux');",
  ].join('\n');
  assert.deepEqual(queryKeysIn(source), ['scene', 'spw', 'shader', 'debug'], "a pasted link's keys and a Map's get are not the canvas's");
});

test('the mirror copies the build and deletes what it lacks, but never a source map or the ignore list', () => {
  const plan = mirrorPlan(
    ['assets/index-new.js', 'assets/index-new.js.map', 'index.html', '.assetsignore'],
    ['assets/index-old.js', 'assets/old.js.map', 'index.html', '.assetsignore', 'branding/icon-32.png'],
  );
  assert.deepEqual(plan.copies, ['assets/index-new.js', 'index.html']);
  assert.deepEqual(plan.deletes, ['assets/index-old.js', 'branding/icon-32.png'], 'carry-shell restores the site files');
});

test('version.json names the revision, its day, the vendored reader and the query keys, in its own order', () => {
  const version = { app: 'app', snapshot: '2026-12-01', revision: 'aaaaaaa', checkout: 'app', reader: { release: 'old', workbench: 'old' }, query: ['spw'] };
  const release = { release: '2026.12.11-pre.1', workbench_revision: '320515e052fc192de199bf52e36b6445270470ed' };
  const next = refreshedVersion(version, { revision: 'bbbbbbb', snapshot: '2026-12-11', release, query: ['zoom', 'spw', 'zoom'] });
  assert.deepEqual(Object.keys(next), Object.keys(version));
  assert.equal(next.snapshot, '2026-12-11');
  assert.deepEqual(next.reader, { release: '2026.12.11-pre.1', workbench: '320515e0' });
  assert.deepEqual(next.query, ['spw', 'zoom']);
  const again = refreshedVersion(next, { revision: 'bbbbbbb', snapshot: '2026-12-20', release, query: next.query });
  assert.equal(again.snapshot, '2026-12-11', 'the same revision keeps its day, so the shell does not ask readers to reload');
});

test('the day is written as YYYY-MM-DD where the run happens', () => {
  assert.equal(today(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});
