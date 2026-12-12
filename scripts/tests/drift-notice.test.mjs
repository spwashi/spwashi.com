import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  assembleNotice,
  auditReceipt,
  carryList,
  citationReceipt,
  noticeSummary,
  reproduceCommand,
  smokeReceipt,
  subjectsReceipt,
  updateLedger,
} from '../drift-notice.mjs';

test('smoke receipt keeps the reason and drops the probe', () => {
  const receipt = smokeReceipt({
    ok: false,
    results: [
      {
        route: '/settings/',
        hardOk: false,
        failureReasons: ['horizontal-overflow'],
        wallMs: 900,
        settled: true,
        overflowXFrames: 1,
        probe: { spw: { pendingModules: ['a', 'b'] } },
        consoleErrors: ['nope'],
      },
      { route: '/', hardOk: true, wallMs: 400, settled: true, consoleErrorCount: 0 },
    ],
  });
  assert.equal(receipt.ok, false);
  assert.deepEqual(receipt.failures, [
    { where: '/settings/', reason: 'horizontal-overflow', detail: '1 frame' },
  ]);
  assert.equal(JSON.stringify(receipt).includes('pendingModules'), false);
  assert.equal(receipt.routes[1].ok, true);
});

test('citation receipt lists missing files and anchors', () => {
  const receipt = citationReceipt({
    scanned: 3,
    pathRefs: 4,
    findings: [
      { file: 'a.spw', line: 2, verdict: 'ok', target: './b.spw' },
      { file: 'a.spw', line: 8, verdict: 'missing-anchor', target: './b.spw#gone' },
      { file: 'c.spw', line: 1, verdict: 'malformed', target: 'not a path' },
    ],
  });
  assert.equal(receipt.ok, false);
  assert.equal(receipt.failures.length, 1);
  assert.equal(receipt.failures[0].reason, 'missing-anchor');
  assert.equal(receipt.failures[0].where, 'a.spw:8');
});

test('audit receipt fails the moderate gate and lists high advisories', () => {
  const receipt = auditReceipt({
    vulnerabilities: {
      left: { severity: 'low', via: [], range: '<1' },
      mid: { severity: 'moderate', via: [{ title: 'Moderate title' }], range: '<2' },
      top: { severity: 'high', via: ['mid', { title: 'High title' }], range: '<3' },
    },
  });
  assert.equal(receipt.ok, false);
  assert.equal(receipt.moderate, 1);
  assert.deepEqual(receipt.failures, [{ where: 'top', reason: 'high', detail: 'High title' }]);
});

test('assemble skips a missing job and fails when a present job failed', () => {
  const notice = assembleNotice({
    sha: 'abc',
    jobs: {
      smoke: { ok: false, failures: [{ where: '/', reason: 'navigation', detail: '' }] },
      attention: null,
      subjects: subjectsReceipt('abc subject\n'),
    },
  });
  assert.equal(notice.schema, 'drift-notice.v0');
  assert.equal(notice.ok, false);
  assert.equal(notice.jobs.attention.skipped, true);
  assert.deepEqual(notice.jobs.subjects.subjects, ['abc subject']);

  const mapped = assembleNotice({
    sha: 'abc',
    jobs: {
      month: null,
      attention: { ok: true, failures: [] },
    },
  });
  assert.equal(mapped.ok, true);
  assert.equal(mapped.jobs.month.skipped, true);
  const kept = assembleNotice({
    sha: 'abc',
    jobs: {
      month: {
        schema: 'month-receipt.v0',
        ok: true,
        day: 7,
        week: 1,
        weekClose: true,
        ids: ['about-opening', 'research-opening', 'about-opening-dark'],
        failures: [],
      },
    },
  });
  assert.equal(kept.jobs.month.day, 7);
  assert.equal(kept.jobs.month.weekClose, true);
  assert.equal(kept.ok, true);
});

test('the ledger keeps a failure open until its check runs clean, and carries it', () => {
  const night1 = updateLedger(null, {
    attention: { ok: false, failures: [{ where: 'curriculum-hero-focus', reason: 'step-not-landed', detail: 'focus', reading: 'Focus did not stay.' }] },
    month: { ids: ['about-opening', 'curriculum-hero-focus'] },
    plans: { ok: true, failures: [] },
  }, { date: '2026-10-14', sha: 'a' });
  assert.equal(night1.open.length, 1);
  assert.equal(night1.open[0].isNew, true);
  assert.equal(night1.open[0].carry, 'curriculum-hero-focus');

  // The rotation moves on; the still is carried into the next night's ids.
  assert.deepEqual(carryList(night1.ledger, 'attention', ['about-opening', 'topics-opening-dark']), ['about-opening', 'topics-opening-dark', 'curriculum-hero-focus']);
  const night2 = updateLedger(night1.ledger, {
    attention: { ok: false, failures: [{ where: 'curriculum-hero-focus', reason: 'step-not-landed' }] },
    month: { ids: ['about-opening', 'topics-opening-dark', 'curriculum-hero-focus'] },
  }, { date: '2026-10-15' });
  assert.equal(night2.open[0].isNew, false);
  assert.equal(night2.open[0].firstSeen, '2026-10-14');
  assert.equal(night2.open[0].runs, 2);

  // A night the still did not run leaves it open; a night it passes clears it.
  const skipped = updateLedger(night2.ledger, { attention: { ok: true, failures: [] }, month: { ids: ['about-opening'] } }, { date: '2026-10-16' });
  assert.equal(skipped.open.length, 1);
  const passed = updateLedger(skipped.ledger, { attention: { ok: true, failures: [] }, month: { ids: ['about-opening', 'curriculum-hero-focus'] } }, { date: '2026-10-17' });
  assert.equal(passed.open.length, 0);
  assert.equal(passed.cleared[0].where, 'curriculum-hero-focus');
  assert.equal(passed.ledger.cleared[0].firstSeen, '2026-10-14');
});

test('a variant still is carried as the still that was asked for', () => {
  const folded = updateLedger(null, {
    attention: { ok: false, failures: [{ where: 'about-opening-keys', reason: 'step-not-landed' }] },
    month: { ids: ['about-opening', 'about-opening-dark'] },
  }, { date: '2026-10-28' });
  assert.equal(folded.open[0].carry, 'about-opening');
});

test('advisories and pending deploys are decisions: listed, marked new, and never fail the notice', () => {
  const notice = assembleNotice({
    sha: 'abc',
    jobs: {
      smoke: { ok: true, failures: [], routes: [] },
      audit: { ok: false, failures: [{ where: 'pkg', reason: 'high', detail: 'title' }] },
      workers: { ok: true, failures: [], pending: [{ where: 'spw.quest', reason: 'deploy-pending', detail: 'live HTTP 404 · repository 96481bdea451' }] },
    },
  });
  assert.equal(notice.ok, true);
  const first = updateLedger(null, notice.jobs, { date: '2026-10-28' });
  assert.equal(first.open.length, 0);
  assert.equal(first.decide.length, 2);
  assert.ok(first.decide.every((item) => item.isNew));
  const second = updateLedger(first.ledger, notice.jobs, { date: '2026-10-29' });
  assert.ok(second.decide.every((item) => !item.isNew && item.firstSeen === '2026-10-28'));
});

test('the summary says what is open, new or standing, how to see it again, and what waits on a decision', () => {
  const night1 = updateLedger(null, {
    attention: { ok: false, failures: [{ where: 'curriculum-hero-focus', reason: 'step-not-landed', reading: 'Focus did not stay.' }] },
    month: { ids: ['curriculum-hero-focus'] },
    workers: { ok: true, failures: [], pending: [{ where: 'spw.quest', reason: 'deploy-pending', detail: 'live HTTP 404' }] },
  }, { date: '2026-10-28' });
  const page = noticeSummary({ sha: '67318849abc' }, night1, {
    month: { day: 28, ids: ['curriculum-hero-focus'], carried: [] },
    workers: { unprobed: ['wap-mom'], unseen: [{ where: 'smut.today', detail: '6 commits after d5e076c77' }] },
  });
  assert.match(page, /^## Drift notice 67318849/);
  assert.match(page, /\*\*1 open\*\* \(1 new, 0 standing\)/);
  assert.match(page, /\| new \| Pocket attention \| curriculum-hero-focus \| step-not-landed \(Focus did not stay\.\) \| 2026-10-28 \| 1 \|/);
  assert.match(page, /--ids curriculum-hero-focus/);
  assert.match(page, /\*\*new\*\* Worker deploys: spw\.quest \(deploy-pending\)/);
  assert.match(page, /Not fingerprinted yet: wap-mom\./);
  assert.match(page, /Commits a fetch cannot see, which may be live: smut\.today \(6 commits after d5e076c77\)\./);
  assert.match(noticeSummary({ sha: 'x' }, updateLedger(null, {}, { date: '2026-10-28' })), /\*\*Nothing open\.\*\*/);
  assert.equal(reproduceCommand('smoke', '/about/'), 'npm run smoke:nav:ci -- --routes "/about/"');
});

test('worker drift: a live file reads as one side of a commit\'s change, hashed as git hashes it', async () => {
  const { gitBlobId, sideOf, verdictOf } = await import('../worker-drift.mjs');
  assert.equal(gitBlobId('hello\n'), 'ce013625030ba8dba906f756967f9e9ca394464a');
  const edit = { status: 'M', old: 'a', new: 'b' };
  assert.equal(sideOf(edit, { status: 200, blob: 'b' }), 'live');
  assert.equal(sideOf(edit, { status: 200, blob: 'a' }), 'pending');
  assert.equal(sideOf(edit, { status: 200, blob: 'c' }), 'other');
  assert.equal(sideOf(edit, { error: 'timeout' }), 'unread');
  assert.equal(sideOf({ status: 'A', old: '0', new: 'b' }, { status: 404, blob: 'b' }), 'pending', 'a 404 body is never the file');
  assert.equal(sideOf({ status: 'D', old: 'a', new: '0' }, { status: 200, blob: 'page' }), 'live', 'a fallback page answers a deleted file');
  assert.equal(sideOf({ status: 'D', old: 'a', new: '0' }, { status: 200, blob: 'a' }), 'pending');
  assert.equal(verdictOf(['live', 'live']), 'live');
  assert.equal(verdictOf(['live', 'pending']), 'partly');
  assert.equal(verdictOf(['pending', 'unread']), 'pending');
  assert.equal(verdictOf(['other']), 'other');
  assert.equal(verdictOf(['unread']), 'unread');
});

test('worker drift: which changes a fetch can show, and at what address', async () => {
  const { headerRules, headerSide, headersAt, ignoreTest, kindOf, urlFor, workerFirstTest } = await import('../worker-drift.mjs');
  assert.deepEqual(['index.html', 'shelf/index.html', 'about.html', 'constructs'].map(urlFor), ['/', '/shelf/', '/about', '/constructs']);
  const maps = ignoreTest(['# built', '**/*.map']);
  assert.ok(maps('app.js.map') && maps('assets/app.js.map') && !maps('app.js'));
  const first = workerFirstTest(['/*', '!/', '!/fonts/*']);
  assert.ok(first('/learn') && !first('/') && !first('/fonts/a.woff2'));
  assert.ok(!workerFirstTest(undefined)('/x') && workerFirstTest(true)('/x'));
  const plan = {
    config: 'workers/u/wrangler.jsonc', assets: 'workers/u/assets', ignored: maps,
    workerFirst: workerFirstTest(['/m/*']), code: new Set(['workers/u/src/index.js', 'workers/lib/http.js']),
  };
  assert.deepEqual([
    'workers/u/assets/index.html', 'workers/u/assets/m/x.html', 'workers/u/assets/app.js.map', 'workers/u/assets/_headers',
    'workers/u/wrangler.jsonc', 'workers/lib/http.js', 'workers/u/test/a.test.mjs',
  ].map((file) => kindOf(plan, file)), ['file', 'routed', 'skip', 'headers', 'config', 'code', 'skip']);

  // _headers: a comment changes nothing served; a rule is read from the live answer's headers.
  assert.deepEqual(headerRules('# Written by a.\n/*\n  A: 1\n'), headerRules('# Written by b.\n/*\n  A: 1\n'));
  const before = headersAt(headerRules('/*\n  X-Frame-Options: DENY\n'), '/');
  const after = headersAt(headerRules('/*\n  X-Frame-Options: DENY\n  X-Drift: 1\n/icons/*\n  Cache-Control: max-age=60\n'), '/');
  assert.deepEqual(after, { 'x-frame-options': 'DENY', 'x-drift': '1' });
  assert.equal(headerSide(before, after, { 'x-frame-options': 'DENY' }), 'pending');
  assert.equal(headerSide(before, after, { 'x-frame-options': 'DENY', 'x-drift': '1' }), 'live');
  assert.equal(headerSide(before, before, {}), 'none');
});

test('worker drift: newest commit first until one is live; newer ones ship or stay unseen', async () => {
  const { closingLine, lineOf, noticeRows, statusOf, walkCommits } = await import('../worker-drift.mjs');
  const commit = (sha, subject, verdict) => ({ sha: sha.padEnd(40, '0'), date: `2026-12-1${sha[0]}T09:00:00+00:00`, subject, changes: [], verdict });
  const walk = await walkCommits([
    commit('5e', 'code only', 'unseen'), commit('4d', 'a page', 'pending'), commit('3c', 'a comment in _headers', 'none'),
    commit('2b', 'the page before', 'live'), commit('1a', 'older', 'live'),
  ], async (one) => one.verdict);
  assert.equal(walk.serves.subject, 'the page before');
  assert.ok(!('changes' in walk.serves));
  assert.deepEqual([walk.toShip.map((one) => one.subject), walk.unseen.map((one) => one.subject)], [['a page'], ['code only']]);
  assert.equal((await walkCommits([commit('4d', 'a page', 'unread')], async (one) => one.verdict)).unread, true);

  const result = { worker: 'door', host: 'door.example', walked: 5, ...walk, asTree: null, render: [], tree: { served: [], carried: ['src/index.js'] } };
  assert.equal(statusOf(result), 'behind');
  assert.equal(lineOf(result), 'door.example: 1 to ship after 2b0000000 (2026-12-12): 4d0000000 a page; 1 commit since a fetch cannot see: 5e0000000 code only; a deploy from this tree would also carry src/index.js');
  assert.deepEqual(noticeRows([result]), {
    pending: [{ where: 'door.example', reason: 'deploy-pending', detail: '1 to ship after 2b0000000 (2026-12-12): 4d0000000 a page' }],
    unseen: [{ where: 'door.example', detail: '1 commit after 2b0000000' }],
  });
  const current = { ...result, toShip: [], unseen: [], tree: { served: [], carried: [] } };
  assert.equal(lineOf(current), 'door.example: current at 2b0000000 (2026-12-12)');
  const rendered = { ...current, host: 'quest.example', walked: 0, serves: null, render: [{ path: '/learn', same: false }, { path: '/build', same: true }] };
  assert.equal(lineOf(rendered), 'quest.example: /learn renders differently live');
  assert.equal(closingLine([result, current, rendered]), '1 of 3 hosts current; to ship: door.example (1), quest.example (/learn)');
});

test('worker drift: a unit\'s history against what its host answers, in a scratch repository', async () => {
  const { checkUnit, checkWorkers, gitBlobId, lineOf } = await import('../worker-drift.mjs');
  const root = mkdtempSync(path.join(tmpdir(), 'worker-drift-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=drift', '-c', 'user.email=drift@example.test', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'pipe' });
  const put = (file, text) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  const host = (files) => async (_, at) => (files[at]
    ? { status: 200, blob: gitBlobId(files[at]), bytes: Buffer.from(files[at]), headers: { 'x-frame-options': 'DENY' } }
    : { status: 404, blob: gitBlobId('Not found'), bytes: Buffer.from('Not found'), headers: {} });
  const unit = { id: 'door', dir: 'workers/door', hosts: ['door.example'] };
  try {
    git('init', '-q', '-b', 'main');
    put('workers/door/wrangler.jsonc', '{\n  // a door\n  "name": "door",\n  "assets": { "directory": "./assets" },\n}\n');
    put('workers/door/assets/index.html', '<p>one</p>\n');
    put('workers/door/assets/_headers', '# Written by a.\n/*\n  X-Frame-Options: DENY\n');
    git('add', '.');
    git('commit', '-qm', 'first door');
    put('workers/door/assets/index.html', '<p>two</p>\n');
    put('workers/door/assets/app.js', 'console.log(2);\n');
    git('add', '.');
    git('commit', '-qm', 'second door');
    put('workers/door/assets/_headers', '# Written by b.\n/*\n  X-Frame-Options: DENY\n');
    git('commit', '-qam', 'a comment in the headers');

    const behind = await checkUnit(unit, { root, ask: host({ '/': '<p>one</p>\n' }) });
    assert.equal(behind.serves.subject, 'first door');
    assert.deepEqual(behind.toShip.map((one) => one.subject), ['second door']);
    assert.match(lineOf(behind), /^door\.example: 1 to ship after [0-9a-f]{9} \(\d{4}-\d\d-\d\d\): [0-9a-f]{9} second door$/);
    const receipt = await checkWorkers({ root, cluster: { units: [unit] }, ask: host({ '/': '<p>one</p>\n' }) });
    assert.equal(receipt.schema, 'workers-receipt.v1');
    assert.deepEqual(receipt.pending.map((row) => [row.where, row.reason]), [['door.example', 'deploy-pending']]);

    const live = { '/': '<p>two</p>\n', '/app.js': 'console.log(2);\n' };
    const current = await checkUnit(unit, { root, ask: host(live) });
    assert.deepEqual([current.serves.subject, current.toShip.length], ['second door', 0]);

    put('workers/door/assets/index.html', '<p>three</p>\n');
    assert.deepEqual((await checkUnit(unit, { root, ask: host(live) })).tree, { served: [], carried: ['assets/index.html'] });
    const served = await checkUnit(unit, { root, ask: host({ ...live, '/': '<p>three</p>\n' }) });
    assert.deepEqual(served.tree, { served: ['assets/index.html'], carried: [] });
    assert.equal(served.serves.subject, 'second door', 'served from this tree, which holds the second door');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
