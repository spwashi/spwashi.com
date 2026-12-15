import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  assembleNotice,
  auditReceipt,
  carryList,
  citationReceipt,
  deployReceipt,
  lastNotice,
  lastNoticeLines,
  ledgerSlot,
  noticeSummary,
  reproduceCommand,
  smokeReceipt,
  subjectsReceipt,
  updateLedger,
} from '../drift-notice.mjs';
import {
  checkUnit,
  checkWorkers,
  closingLine,
  gitBlobId,
  headerSide,
  kindOf,
  lineOf,
  noticeRows,
  sideOf,
  statusOf,
  unitPlan,
  verdictOf,
  walkCommits,
} from '../worker-drift.mjs';
import { headerRules, headersAt } from '../../workers/lib/edge.js';

// A scratch repository to commit a unit's history into, and to clone as a shallow checkout would.
function scratchRepo(t) {
  const base = mkdtempSync(path.join(tmpdir(), 'worker-drift-'));
  t.after(() => rmSync(base, { recursive: true, force: true }));
  const root = path.join(base, 'repo');
  mkdirSync(root);
  const gitAt = (cwd) => (...args) => execFileSync('git', ['-c', 'user.name=drift', '-c', 'user.email=drift@example.test', '-c', 'commit.gpgsign=false', ...args], { cwd, stdio: 'pipe' });
  const git = gitAt(root);
  git('init', '-q', '-b', 'main');
  const put = (file, text) => {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), text);
  };
  const shallow = () => {
    gitAt(base)('clone', '-q', '--depth', '1', `file://${root}`, 'shallow');
    return path.join(base, 'shallow');
  };
  return { root, git, put, shallow };
}

// A host that answers the addresses it holds, and 404 elsewhere.
const answering = (files, headers = { 'x-frame-options': 'DENY' }) => async (_, at) => (files[at]
  ? { status: 200, blob: gitBlobId(files[at]), bytes: Buffer.from(files[at]), headers }
  : { status: 404, blob: gitBlobId('Not found'), bytes: Buffer.from('Not found'), headers: {} });
const silent = async () => ({ error: 'timed out' });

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

test('the roster is a queue: a late or skipped scheduled run takes the next slot and loses no room', () => {
  // No place kept yet: the UTC day starts the roster.
  assert.equal(ledgerSlot(null, 9), 9);

  // A scheduled run that finished slot 8 keeps it; the next run takes 9,
  // whatever day GitHub starts it on.
  const night8 = updateLedger(null, {
    attention: { ok: true, failures: [] },
    month: { day: 8, ids: ['about-opening', 'now-opening'] },
  }, { date: '2026-12-08', sha: 'a', advance: true });
  assert.deepEqual(night8.ledger.rotation, { day: 8, date: '2026-12-08', sha: 'a' });
  assert.equal(ledgerSlot(night8.ledger, 10), 9);

  // A run after a deploy takes the same slot and leaves the place where it was.
  const afterDeploy = updateLedger(night8.ledger, {
    attention: { ok: true, failures: [] },
    month: { day: 9, ids: ['about-opening', 'membership-opening'] },
  }, { date: '2026-12-10' });
  assert.equal(afterDeploy.ledger.rotation.day, 8);

  // A check that did not finish, or did not run, leaves the place too, so its slot comes again.
  const broke = updateLedger(night8.ledger, {
    attention: { ok: true, failures: [], broke: true },
    month: { day: 9, ids: ['about-opening', 'membership-opening'] },
  }, { date: '2026-12-10', advance: true });
  assert.equal(broke.ledger.rotation.day, 8);
  const skipped = updateLedger(night8.ledger, { month: { day: 9 } }, { date: '2026-12-10', advance: true });
  assert.equal(skipped.ledger.rotation.day, 8);

  // The last slot wraps to the first.
  const last = updateLedger(null, { attention: { ok: true, failures: [] }, month: { day: 31 } }, { date: '2026-12-31', advance: true });
  assert.equal(ledgerSlot(last.ledger, 1), 1);
});

test('the slot command reads the ledger and falls back to the given day', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'drift-slot-'));
  try {
    const script = fileURLToPath(new URL('../drift-notice.mjs', import.meta.url));
    const ledgerFile = path.join(dir, 'drift-ledger.json');
    const slot = (args) => execFileSync(process.execPath, [script, 'slot', '--ledger', ledgerFile, ...args], { encoding: 'utf8' });
    assert.equal(slot(['--fallback', '14']), '14');
    writeFileSync(ledgerFile, JSON.stringify({ schema: 'drift-ledger.v0', open: {}, rotation: { day: 12 } }));
    assert.equal(slot(['--fallback', '14']), '13');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a check that runs whole clears what it no longer lists; a rotating one clears only what it ran', () => {
  const night1 = updateLedger(null, {
    plans: { ok: false, failures: [{ where: '.agents/plans/door/PLAN.md', reason: 'index-stale' }] },
    smoke: { ok: false, failures: [{ where: '/about/', reason: 'nav-missing' }, { where: '/topics/', reason: 'nav-missing' }], routes: [{ route: '/about/' }, { route: '/topics/' }] },
  }, { date: '2026-10-14' });
  assert.equal(night1.open.length, 3);
  assert.deepEqual(carryList(night1.ledger, 'smoke', ['/']), ['/', '/about/', '/topics/']);
  const night2 = updateLedger(night1.ledger, {
    plans: { ok: true, failures: [] },
    smoke: { ok: true, failures: [], routes: [{ route: '/' }, { route: '/about/' }] },
  }, { date: '2026-10-15' });
  assert.deepEqual(night2.open.map((item) => item.where), ['/topics/'], 'a route that did not run stays open');
  assert.deepEqual(night2.cleared.map((item) => `${item.job} ${item.where}`).sort(), ['plans .agents/plans/door/PLAN.md', 'smoke /about/']);
});

test('a variant still is carried, and asked for again, as the still that was asked for', () => {
  const folded = updateLedger(null, {
    attention: { ok: false, failures: [{ where: 'about-opening-keys', reason: 'step-not-landed' }] },
    month: { ids: ['about-opening', 'about-opening-dark'] },
  }, { date: '2026-10-28' });
  assert.equal(folded.open[0].carry, 'about-opening');
  const page = noticeSummary({ sha: 'abc' }, folded);
  assert.match(page, /--ids about-opening --out/);
  assert.doesNotMatch(page, /--ids about-opening-keys/);
  const passed = updateLedger(folded.ledger, { attention: { ok: true, failures: [] }, month: { ids: ['about-opening'] } }, { date: '2026-10-29' });
  assert.deepEqual([passed.open.length, passed.cleared[0]?.where], [0, 'about-opening-keys'], 'it clears when the still it was carried as runs clean');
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

test('the notice CLI flags new failures, ages standing ones, and carries them through a checker crash', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'drift-notice-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const script = fileURLToPath(new URL('../drift-notice.mjs', import.meta.url));
  const put = (name, data) => writeFileSync(path.join(dir, name), JSON.stringify(data));
  const run = (date, checks, status) => {
    const result = spawnSync(process.execPath, [
      script, 'assemble', '--date', date, '--checks', checks, '--judge', '--annotate',
      '--attention', 'attention.json', '--month', 'month.json',
      '--deploy', 'deploy.json', '--ledger', 'ledger.json', '--ledger-out', 'ledger.json',
      '--out', 'notice.json', '--summary', 'notice.md',
    ], { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, status, result.stderr || result.stdout);
    return {
      stdout: result.stdout,
      notice: JSON.parse(readFileSync(path.join(dir, 'notice.json'), 'utf8')),
      summary: readFileSync(path.join(dir, 'notice.md'), 'utf8'),
    };
  };

  const failure = { where: 'about-opening', reason: 'attention-miss', reading: 'Clipped 6%\nAt rest' };
  put('attention.json', { ok: false, failures: [failure] });
  put('month.json', { ids: ['about-opening'], whole: false });
  const first = run('2026-12-12', 'attention=success/1,built=skipped/', 1);
  assert.match(first.stdout, /::error title=New failure::.*Clipped 6%25%0AAt rest/);
  assert.deepEqual(first.notice.broke, []);

  const daily = run('2026-12-13', 'attention=success/1', 0);
  assert.match(daily.stdout, /::warning title=Standing 1 day::/);
  assert.match(daily.summary, /\| standing 1 day \| Pocket attention/);

  put('month.json', { ids: ['about-opening'], whole: true });
  const weekly = run('2026-12-14', 'attention=success/1', 1);
  assert.match(weekly.stdout, /1 standing failure on the weekly run, open since 2026-12-12/);

  put('month.json', { ids: ['about-opening'], whole: false });
  put('attention.json', { ok: false, crashed: true, failures: [{ where: 'capture', detail: 'cannot write out' }] });
  const crash = run('2026-12-15', 'attention=success/1,plans=success/0,citations=success/', 1);
  assert.deepEqual(crash.notice.open.map((row) => row.where), ['about-opening']);
  assert.equal(crash.notice.open[0].lastSeen, '2026-12-14');
  assert.deepEqual(crash.notice.broke, [
    { job: 'attention', detail: 'cannot write out' },
    { job: 'plans', detail: 'exit 0 without a receipt' },
    { job: 'citations', detail: 'the check did not report an exit code' },
  ]);

  const deploy = deployReceipt({
    conclusion: 'failure',
    sha: 'aaaaaaaa',
    jobs: { jobs: [
      { name: 'Other job', conclusion: 'cancelled' },
      { name: 'Build', conclusion: 'failure', steps: [
        { name: 'Checkout', conclusion: 'success' },
        { name: 'Validate source', conclusion: 'failure' },
      ] },
    ] },
    served: { workflow_runs: [{ conclusion: 'success', head_sha: 'bbbbbbbbbbbb' }] },
  });
  put('deploy.json', deploy);
  rmSync(path.join(dir, 'attention.json'));
  const afterDeploy = run('2026-12-16', 'attention=skipped/,built=skipped/', 1);
  assert.match(afterDeploy.summary, /^## Drift notice[^\n]*\n\n\*\*Red:\*\* Deploy failed at Validate source; last successful Pages deploy bbbbbbbb/);
  assert.deepEqual(afterDeploy.notice.open.map((row) => row.where), ['about-opening']);
});

test('the public reader uses the Notice check run URL, leads with its headline, and lists the rest by weight', async () => {
  const base = '/repos/owner/site';
  const run = { id: 42, head_sha: 'abcdefghxyz', conclusion: 'failure', event: 'schedule', created_at: '2026-12-12T09:17:00Z' };
  const annotations = [
    { title: 'Waiting on a decision', annotation_level: 'notice', message: 'Worker deploys: a host (deploy-pending)' },
    { title: 'New failure', annotation_level: 'failure', message: 'About clipped' },
    { title: 'Drift notice abcdefgh', annotation_level: 'failure', message: 'Red: 1 new failure' },
    { title: 'Runner startup', annotation_level: 'warning', message: 'Runner log' },
  ];
  const responses = new Map([
    [`${base}/actions/workflows/nightly.yml/runs?status=completed&per_page=1`, { workflow_runs: [run] }],
    [`${base}/actions/runs/42/jobs?per_page=30`, { jobs: [{ name: 'Notice', id: 53, check_run_url: `https://api.github.com${base}/check-runs/64` }] }],
    [`${base}/check-runs/64/annotations?per_page=50`, annotations],
  ]);
  const read = await lastNotice('owner/site', async (route) => {
    assert.ok(responses.has(route), route);
    return responses.get(route);
  });
  assert.deepEqual(lastNoticeLines(read), [
    '[drift:last] Drift notice abcdefgh · scheduled · red · 2026-12-12 09:17 UTC',
    '  ✖ Drift notice abcdefgh: Red: 1 new failure',
    '  ✖ New failure: About clipped',
    '  · Waiting on a decision: Worker deploys: a host (deploy-pending)',
  ]);
  const oldRun = lastNoticeLines({ run, jobs: [{ name: 'Pocket attention', conclusion: 'failure' }] });
  assert.match(oldRun.join('\n'), /✖ Pocket attention\n.*wrote no notice lines/);
});

test('worker drift: a live file reads as one side of a commit\'s change, hashed as git hashes it', () => {
  assert.equal(gitBlobId('hello\n'), 'ce013625030ba8dba906f756967f9e9ca394464a');
  const edit = { status: 'M', old: 'a', new: 'b' };
  assert.equal(sideOf(edit, { status: 200, blob: 'b' }), 'live');
  assert.equal(sideOf(edit, { status: 200, blob: 'a' }), 'pending');
  assert.equal(sideOf(edit, { status: 200, blob: 'c' }), 'other');
  assert.equal(sideOf(edit, { error: 'timeout' }), 'unread');
  assert.equal(sideOf(edit, { status: 400, blob: 'b' }), 'other', 'an error answer is never the file');
  assert.equal(sideOf({ status: 'A', old: '0', new: 'b' }, { status: 404, blob: 'b' }), 'pending', 'a 404 body is never the file');
  assert.equal(sideOf({ status: 'D', old: 'a', new: '0' }, { status: 200, blob: 'page' }), 'live', 'a fallback page answers a deleted file');
  assert.equal(sideOf({ status: 'D', old: 'a', new: '0' }, { status: 200, blob: 'a' }), 'pending');
  assert.equal(verdictOf(['live', 'live']), 'live');
  assert.equal(verdictOf(['live', 'pending']), 'partly');
  assert.equal(verdictOf(['pending', 'unread']), 'pending');
  assert.equal(verdictOf(['other']), 'other');
  assert.equal(verdictOf(['unread']), 'unread');
});

test('worker drift: which changes a fetch can show, and at what address', () => {
  // The edge model itself is held in workers/lib/test/edge.test.mjs; here, what the probe makes of it.
  // A worker's code is what its main module imports, followed through: a missing import is no file, and a cycle ends.
  const files = {
    'workers/u/wrangler.jsonc': '{ "main": "src/index.js", "assets": { "directory": "./assets", "run_worker_first": ["/m/*"] } }',
    'workers/u/assets/.assetsignore': '**/*.map\n',
    'workers/u/src/index.js': "import { a } from './a.js';\nimport '../../lib/http.js';\nexport { b } from './gone.js';\nconst later = () => import('./later.js');\n",
    'workers/u/src/a.js': "import main from './index.js';\n",
    'workers/u/src/later.js': '',
    'workers/lib/http.js': '',
  };
  const plan = unitPlan({ id: 'u', dir: 'workers/u', hosts: ['u.example'] }, (file) => files[file] ?? null);
  assert.deepEqual([...plan.code].sort(), ['workers/lib/http.js', 'workers/u/src/a.js', 'workers/u/src/index.js', 'workers/u/src/later.js']);
  assert.deepEqual([
    'workers/u/assets/index.html', 'workers/u/assets/m/x.html', 'workers/u/assets/app.js.map', 'workers/u/assets/_headers',
    'workers/u/assets/_redirects', 'workers/u/assets/.assetsignore', 'workers/u/wrangler.jsonc', 'workers/lib/http.js', 'workers/u/test/a.test.mjs',
  ].map((file) => kindOf(plan, file)), ['file', 'routed', 'skip', 'headers', 'config', 'config', 'config', 'code', 'skip']);

  // _headers: a rule is read from the live answer's headers.
  const before = headersAt(headerRules('/*\n  X-Frame-Options: DENY\n'), '/');
  const after = headersAt(headerRules('/*\n  X-Frame-Options: DENY\n  X-Drift: 1\n/icons/*\n  Cache-Control: max-age=60\n'), '/');
  assert.equal(headerSide(before, after, { 'x-frame-options': 'DENY' }), 'pending');
  assert.equal(headerSide(before, after, { 'x-frame-options': 'DENY', 'x-drift': '1' }), 'live');
  assert.equal(headerSide(before, before, {}), 'none');
});

test('worker drift: newest commit first until one is live; newer ones ship or stay unseen', async () => {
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

  const failed = { ...current, error: 'not a git repository' };
  assert.deepEqual([statusOf(failed), lineOf(failed)], ['unread', 'door.example: could not be read (not a git repository)']);
  assert.deepEqual(noticeRows([failed]).pending, [{ where: 'door.example', reason: 'unreadable', detail: 'repository: not a git repository' }]);
  const neither = { ...current, unmatched: [walk.toShip[0]] };
  assert.equal(statusOf(neither), 'behind');
  assert.deepEqual(noticeRows([neither]).pending, [{ where: 'door.example', reason: 'unmatched', detail: 'live matches neither side of 4d0000000 a page' }]);
});

test('worker drift: a unit\'s history against what its host answers, in a scratch repository', async (t) => {
  const { root, git, put } = scratchRepo(t);
  const unit = { id: 'door', dir: 'workers/door', hosts: ['door.example'] };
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

  const behind = await checkUnit(unit, { root, ask: answering({ '/': '<p>one</p>\n' }) });
  assert.equal(behind.serves.subject, 'first door');
  assert.deepEqual(behind.toShip.map((one) => one.subject), ['second door']);
  assert.match(lineOf(behind), /^door\.example: 1 to ship after [0-9a-f]{9} \(\d{4}-\d\d-\d\d\): [0-9a-f]{9} second door$/);
  const receipt = await checkWorkers({ root, cluster: { units: [unit] }, ask: answering({ '/': '<p>one</p>\n' }) });
  assert.equal(receipt.schema, 'workers-receipt.v1');
  assert.deepEqual(receipt.pending.map((row) => [row.where, row.reason]), [['door.example', 'deploy-pending']]);

  const live = { '/': '<p>two</p>\n', '/app.js': 'console.log(2);\n' };
  const current = await checkUnit(unit, { root, ask: answering(live) });
  assert.deepEqual([current.serves.subject, current.toShip.length, current.asTree], ['second door', 0, null], 'a live commit ends the walk before any sample of the tree');

  put('workers/door/assets/index.html', '<p>three</p>\n');
  assert.deepEqual((await checkUnit(unit, { root, ask: answering(live) })).tree, { served: [], carried: ['assets/index.html'] });
  const served = await checkUnit(unit, { root, ask: answering({ ...live, '/': '<p>three</p>\n' }) });
  assert.deepEqual(served.tree, { served: ['assets/index.html'], carried: [] });
  assert.equal(served.serves.subject, 'second door', 'served from this tree, which holds the second door');
});

test('worker drift: what a fetch cannot see stays unseen, the tree\'s header edits count when a rule changes, and a shallow history is read by its files', async (t) => {
  const { root, git, put, shallow } = scratchRepo(t);
  const unit = { id: 'gate', dir: 'workers/gate', hosts: ['gate.example'] };
  const rules = (...more) => ['/*', '  X-Frame-Options: DENY', ...more, ''].join('\n');
  put('workers/gate/wrangler.jsonc', '{ "name": "gate", "main": "src/index.js", "assets": { "directory": "./assets" } }\n');
  put('workers/gate/src/index.js', "import { answer } from '../../lib/answer.js';\nexport default { fetch: answer };\n");
  put('workers/lib/answer.js', "export const answer = () => new Response('ok');\n");
  put('workers/gate/assets/index.html', '<p>gate</p>\n');
  put('workers/gate/assets/_headers', rules());
  git('add', '.');
  git('commit', '-qm', 'first gate');
  put('workers/gate/assets/_headers', rules('  X-Drift: 1'));
  git('commit', '-qam', 'drift header');
  put('workers/gate/assets/_headers', rules('  X-Drift: 1', '/icons/*', '  Cache-Control: max-age=60'));
  git('commit', '-qam', 'icons cache');
  put('workers/lib/answer.js', "export const answer = () => new Response('kind');\n");
  git('commit', '-qam', 'answer kindly');

  const page = { '/': '<p>gate</p>\n' };
  const drifted = answering(page, { 'x-frame-options': 'DENY', 'x-drift': '1' });
  const live = await checkUnit(unit, { root, ask: drifted });
  assert.equal(live.serves.subject, 'drift header', 'a rule at / is read from the answer\'s headers');
  assert.deepEqual(live.unseen.map((one) => one.subject), ['answer kindly', 'icons cache'], 'code the worker imports, and a rule / does not answer with');
  assert.equal(statusOf(live), 'unseen');
  assert.match(lineOf(live), /^gate\.example: live at [0-9a-f]{9} \(\d{4}-\d\d-\d\d\); 2 commits since a fetch cannot see: [0-9a-f]{9} answer kindly; [0-9a-f]{9} icons cache$/);
  const before = await checkUnit(unit, { root, ask: answering(page) });
  assert.deepEqual([before.serves.subject, before.toShip.map((one) => one.subject), statusOf(before)], ['first gate', ['drift header'], 'behind']);

  // This tree's own edits to _headers: a comment changes nothing a deploy would carry; a rule does.
  put('workers/gate/assets/_headers', `# Kept by hand.\n${rules('  X-Drift: 1', '/icons/*', '  Cache-Control: max-age=60')}`);
  assert.deepEqual((await checkUnit(unit, { root, ask: drifted })).tree, { served: [], carried: [] });
  put('workers/gate/assets/_headers', rules('  X-Drift: 2', '/icons/*', '  Cache-Control: max-age=60'));
  assert.deepEqual((await checkUnit(unit, { root, ask: drifted })).tree, { served: [], carried: ['assets/_headers'] });
  git('checkout', '-q', '--', '.');

  // A shallow checkout's one commit is where its history ends: the host is read by a few of its files.
  const edge = shallow();
  const same = await checkUnit(unit, { root: edge, ask: drifted });
  assert.deepEqual([same.walked, same.serves, same.asTree, statusOf(same)], [0, null, true, 'current']);
  assert.equal(lineOf(same), "gate.example: its files are as this tree's");
  const older = await checkUnit(unit, { root: edge, ask: answering({ '/': '<p>an older gate</p>\n' }) });
  assert.equal(statusOf(older), 'behind');
  assert.deepEqual(noticeRows([older]).pending, [{ where: 'gate.example', reason: 'deploy-pending', detail: 'its files differ from this tree' }]);
  assert.equal(closingLine([same, older]), '1 of 2 hosts current; to ship: gate.example (files)');
  const unanswered = await checkUnit(unit, { root: edge, ask: silent });
  assert.deepEqual([statusOf(unanswered), lineOf(unanswered)], ['unread', 'gate.example: did not answer'], 'asked and not answered is not nothing to fetch');
});

test('worker drift: a file the host puts its own lines before still reads as the unit\'s, but never from an error answer', async (t) => {
  const { root, git, put } = scratchRepo(t);
  const unit = { id: 'robots', dir: 'workers/robots', hosts: ['robots.example'] };
  const robots = 'User-agent: *\nAllow: /\n';
  put('workers/robots/wrangler.jsonc', '{ "name": "robots", "assets": { "directory": "./assets" } }\n');
  put('workers/robots/assets/robots.txt', 'User-agent: *\nDisallow: /\n');
  git('add', '.');
  git('commit', '-qm', 'closed');
  put('workers/robots/assets/robots.txt', robots);
  git('commit', '-qam', 'open');
  const prefixed = `# Lines the host adds.\nUser-agent: Example\nDisallow: /\n\n${robots}`;
  const host = (status) => async () => ({ status, blob: gitBlobId(prefixed), bytes: Buffer.from(prefixed), headers: {} });
  assert.equal((await checkUnit(unit, { root, ask: host(200) })).serves?.subject, 'open');
  const refused = await checkUnit(unit, { root, ask: host(400) });
  assert.deepEqual([refused.serves, statusOf(refused)], [null, 'behind'], 'an error answer is never the file, whatever it ends with');
});

test('worker drift: a host with no files of its own is read by its worker\'s render, scripts aside', async (t) => {
  const { root, git, put } = scratchRepo(t);
  const unit = { id: 'echo', dir: 'workers/echo', hosts: ['echo.example'] };
  put('workers/echo/wrangler.jsonc', '{ "name": "echo", "main": "src/index.mjs" }\n');
  put('workers/echo/src/index.mjs', "export default { fetch: (request) => new Response(`<p>${new URL(request.url).pathname}</p><script>${Math.random()}</script>`) };\n");
  git('add', '.');
  git('commit', '-qm', 'echo');
  const probe = { module: 'workers/echo/src/index.mjs', paths: ['/a', '/b'] };
  const host = answering({ '/a': '<p>/a</p><script>0.5</script>', '/b': '<p>an older b</p>' });
  const result = await checkUnit(unit, { root, ask: host, probe });
  assert.deepEqual(result.render, [{ path: '/a', same: true }, { path: '/b', same: false }]);
  assert.deepEqual([statusOf(result), lineOf(result)], ['behind', 'echo.example: /b renders differently live']);
  const unanswered = await checkUnit(unit, { root, ask: silent, probe });
  assert.deepEqual([statusOf(unanswered), lineOf(unanswered)], ['unread', 'echo.example: did not answer']);
  const unprobed = await checkUnit(unit, { root, ask: host, probe: null });
  assert.deepEqual([statusOf(unprobed), lineOf(unprobed)], ['unprobed', 'echo.example: nothing to fetch and no render to compare']);
});
