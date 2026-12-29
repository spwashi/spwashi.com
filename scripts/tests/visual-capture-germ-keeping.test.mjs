import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  ensureLedgerRepo,
  formatKeptBlock,
  formatLedgerSpw,
  mergeLedger,
  recordGermLedger,
  stableGerm,
  upsertKeptBlock,
} from '../lib/visual-capture-germ-keeping.mjs';
import { buildGerms } from '../lib/visual-capture-germs.mjs';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';

function readsClean(text) {
  const out = parse(text, { eventPolicy: 'none' });
  return out.completeness?.complete === true
    && out.completeness?.proseFallback === false
    && (out.errors || []).length === 0
    && (out.warnings || []).length === 0;
}

function sampleGerms() {
  return buildGerms([
    {
      id: 'home-hook', fixtureId: 'home-hook', label: 'Home hook', flow: 'region', viewport: 'pocket', track: 'qa',
      file: 'captures/pocket/01-home-hook.jpg', specimenRoute: '/', selector: '#home-frame', seat: 'hook',
      semantics: { kind: 'frame', operator: 'potential' }, wonder: 'Does the `hook` hold?',
      germContext: {
        within: [], holds: [], voice: { harmony: 'measured' },
        authoredLine: { text: '#>home_frame{ software, art, spw }<atlas>', from: 'self' },
        assumes: { written: ['data-spw-role', 'data-spw-harmony'], pseudo: ['before'], contain: 'layout style' },
        boxSettle: { ms: 700, moved: 31, settled: true },
      },
    },
    {
      id: 'about-hook', fixtureId: 'about-hook', label: 'About hook', flow: 'region', viewport: 'pocket', track: 'qa',
      file: 'captures/pocket/02-about-hook.jpg', specimenRoute: '/about/', selector: '#about-frame', seat: 'hook',
      semantics: { kind: 'frame', operator: 'potential' },
    },
  ]);
}

test('the stable reading drops a run\'s timing and attribute counts', () => {
  const [germ] = sampleGerms();
  const entry = stableGerm(germ);
  assert.equal(entry.own, '#>home_frame{ software, art, spw }<atlas>');
  assert.deepEqual(entry.kin.map((k) => k.germId), ['region/about-hook@pocket']);
  assert.equal(JSON.stringify(entry).includes('moved'), false);
  assert.equal(JSON.stringify(entry).includes('data-spw-role'), false);
  assert.equal(entry.vary, undefined, 'vary carries timing, so it stays out');
  assert.equal(entry.run, undefined, 'the run is the commit message, not a field');
});

test('a full run replaces the ledger; a partial run updates only its own germs', () => {
  const old = [{ germId: 'a@pocket', line: 'old' }, { germId: 'b@pocket', line: 'old' }];
  const next = [{ germId: 'a@pocket', line: 'new' }];
  assert.deepEqual(mergeLedger(old, next, { replace: true }).map((e) => e.germId), ['a@pocket']);
  const merged = mergeLedger(old, next, { replace: false });
  assert.deepEqual(merged.map((e) => `${e.germId}:${e.line}`), ['a@pocket:new', 'b@pocket:old']);
});

test('the ledger file and a kept block read cleanly as Spw, backticks and all', () => {
  const entries = sampleGerms().map((germ) => stableGerm(germ));
  assert.ok(readsClean(formatLedgerSpw(entries, { profile: 'germs' })));
  const block = formatKeptBlock(entries[0], { note: 'the `entry` spine', kept: '2026-11-29 at abc1234' });
  assert.match(block, /note = `the 'entry' spine`/);
  assert.ok(readsClean(upsertKeptBlock('', entries[0], { note: 'the `entry` spine' })));
});

test('re-keeping replaces the block in place and keeps the old note when none is given', () => {
  const [entry] = sampleGerms().map((germ) => stableGerm(germ));
  const once = upsertKeptBlock('', entry, { note: 'why I kept it', kept: 'day one' });
  const twice = upsertKeptBlock(once, { ...entry, line: '~home_hook[region]{frame}<light>' }, { kept: 'day two' });
  assert.equal(twice.match(/^region_home_hook_pocket = \.\{$/gm).length, 1);
  assert.match(twice, /line = ~home_hook\[region\]\{frame\}<light>/);
  assert.match(twice, /note = `why I kept it`/);
  assert.match(twice, /kept = `day two`/);
  assert.ok(readsClean(twice));
});

test('the ledger is its own repository and never commits to an enclosing one', async () => {
  const outer = await mkdtemp(path.join(os.tmpdir(), 'germ-ledger-'));
  try {
    const git = (cwd, args) => spawnSync('git', args, { cwd, encoding: 'utf8' });
    assert.equal(git(outer, ['init', '-q']).status, 0);
    const root = path.join(outer, 'captures');
    await ensureLedgerRepo(root);
    assert.equal(git(root, ['config', '--local', 'user.name', 'Germ Ledger Test']).status, 0);
    assert.equal(git(root, ['config', '--local', 'user.email', 'germ-ledger-test@example.invalid']).status, 0);
    const germs = sampleGerms();
    const first = await recordGermLedger(root, { profile: 'germs', run: 'runs/1', germs, replace: true, stamp: 'abc1234' });
    assert.equal(first.committed, true);
    assert.ok(existsSync(path.join(root, '.git')));
    assert.match(await readFile(path.join(root, 'germs', 'germs.spw'), 'utf8'), /region_home_hook_pocket = ~home_hook/);
    const again = await recordGermLedger(root, { profile: 'germs', run: 'runs/2', germs, replace: true });
    assert.equal(again.committed, false, 'an unchanged reading makes no commit');
    const log = git(root, ['log', '--format=%s']).stdout.trim().split('\n');
    assert.deepEqual(log, ['germs germs: runs/1 at abc1234']);
    assert.notEqual(git(outer, ['log', '-1']).status, 0, 'the enclosing repository has no commits');
  } finally {
    await rm(outer, { recursive: true, force: true });
  }
});

test('kept Spw distinguishes local copy from an enclosing expression and retains the operator route', () => {
  const [germ] = sampleGerms();
  germ.subject.copyUnit = 'work.culture.practice';
  germ.subject.authoredLine.from = 'ancestor';
  germ.subject.destinations = [{ operator: 'wonder', href: '#practice-2016' }, { operator: null, href: '#team-memory' }];
  const block = formatKeptBlock(stableGerm(germ));
  assert.match(block, /copy = "work.culture.practice"/);
  assert.match(block, /source = "ancestor"/);
  assert.match(block, /path\[wonder\]\{ "#practice-2016" \}/);
  assert.match(block, /path\[link\]\{ "#team-memory" \}/);
  assert.ok(readsClean(block));
});
