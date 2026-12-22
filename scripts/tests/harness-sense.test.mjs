import assert from 'node:assert/strict';
import test from 'node:test';

import { readFileSync } from 'node:fs';

import { createStyle } from '../lib/check-format.mjs';
import { INSTRUMENTS, answerOf, describeSource, instrumentsFor, openFirstRows, search, standingOf, testsFor } from '../lib/instruments.mjs';
import {
  SENSE_KINDS,
  findable,
  formatAnswers,
  formatPlan,
  formatSenseMenu,
  formatStillIds,
  listSenseFixtures,
  parseDiffArgs,
  parseSenseArgs,
  parseWanderArgs,
  resolveInkIds,
  wanderSense,
} from '../harness-sense.mjs';

test('sense args drop npm -- separators', () => {
  assert.deepEqual(parseSenseArgs(['--', 'ink', 'about-opening']), {
    kind: 'ink',
    rest: ['about-opening'],
  });
  assert.equal(parseSenseArgs([]).kind, '');
});

test('ink ids accept bare names and --ids forms', () => {
  assert.deepEqual(resolveInkIds(['about-opening']), ['about-opening']);
  assert.deepEqual(resolveInkIds(['--ids=about-opening,home-opening']), ['about-opening', 'home-opening']);
  assert.deepEqual(resolveInkIds(['--ids', 'about-opening']), ['about-opening']);
});

test('the menu names every instrument with the question it answers', () => {
  assert.ok(SENSE_KINDS.ink.needsId);
  assert.equal(SENSE_KINDS.stills.script, 'audit:stills');
  assert.equal(SENSE_KINDS.roots.script, 'audit:root-writes');
  assert.equal(SENSE_KINDS.signals.script, 'check:signals');
  assert.equal(SENSE_KINDS.wonder.script, 'wonder');
  const menu = formatSenseMenu();
  for (const name of ['copy', 'nouns', 'stills', 'roots', 'ink', 'signals', 'wonder', 'doctor', 'wander', 'sleep', 'wake', 'ids']) {
    assert.match(menu, new RegExp(`^  ${name} .*\\?`, 'm'), name);
  }
  const listed = formatStillIds([
    { id: 'about-opening', specimenRoute: '/about/', label: 'About opening' },
  ]);
  assert.match(listed, /about-opening/);
  assert.match(listed, /\/about\//);
  const fixtures = listSenseFixtures();
  assert.ok(fixtures.some((recipe) => recipe.id === 'about-opening'));
  assert.ok(fixtures.some((recipe) => recipe.id === 'about-opening-dark'));
  assert.ok(fixtures.some((recipe) => recipe.id === 'rpg-wrap-jobs'));
  assert.ok(fixtures.length > 17);
});

test('wander is dry by default and hands back the replay command', () => {
  assert.deepEqual(parseWanderArgs(['moss']), { seed: 'moss', count: 6, run: false });
  assert.deepEqual(parseWanderArgs(['--seed=moss', '--count', '3', '--run']), { seed: 'moss', count: 3, run: true });
  assert.equal(parseWanderArgs([]).seed, undefined);
  const sensed = wanderSense(['moss']);
  assert.equal(sensed.run, false);
  assert.equal(sensed.receipt.seed, 'moss');
  assert.match(sensed.text, /#>wander seed=moss n=6/);
  assert.match(sensed.text, /capture: npm run visual:capture -- --profile wander --seed moss/);
  assert.deepEqual(wanderSense(['moss']).receipt, sensed.receipt);
});

test('every instrument asks a question and names a script that exists', () => {
  const { scripts } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
  assert.equal(new Set(INSTRUMENTS.map((entry) => entry.name)).size, INSTRUMENTS.length);
  for (const entry of INSTRUMENTS) {
    assert.match(entry.asks, /\?$/, entry.name);
    assert.ok(entry.run || scripts[entry.script], `${entry.name}: ${entry.script}`);
    assert.ok(entry.seconds > 0 && entry.when.length, entry.name);
  }
});

test('changed files call for the instruments that can answer about them', () => {
  const called = (...files) => instrumentsFor(files).map(({ instrument }) => instrument.name);
  assert.deepEqual(called('about/index.html'), ['nouns', 'copy', 'links', 'operators', 'braces', 'index']);
  assert.deepEqual(called('public/css/routes/surfaces/services.css'), ['css', 'bundles']);
  assert.ok(called('public/css/tokens/core.css').includes('ink'));
  assert.deepEqual(called('.spw/site.spw'), ['spw', 'integrity']);
  assert.deepEqual(called('AGENTS.md'), ['agents']);
  assert.deepEqual(called('workers/spw-quest/assets/shelf/index.html'), ['workers'], 'a worker page is not a route of this site');
  assert.deepEqual(called('public/js/generated/spw-expressions.js').includes('nouns'), false);
  assert.deepEqual(called('public/images/x.webp'), []);
});

test('nothing that writes, opens a browser, needs a person or takes a minute runs unasked', () => {
  const standing = Object.fromEntries(INSTRUMENTS.map((entry) => [entry.name, standingOf(entry)]));
  for (const name of ['bundles', 'index', 'atlas', 'ink', 'roots', 'packages']) assert.equal(standing[name], 'yours', name);
  assert.equal(standing.integrity, 'slow');
  assert.equal(standing.copy, 'ready');
});

test('diff arguments: a scope, a run, and paths to judge only part of a shared tree', () => {
  assert.deepEqual(parseDiffArgs([]), { staged: false, since: '', run: false, slow: false, paths: [] });
  assert.deepEqual(parseDiffArgs(['--run', '--since=HEAD~2', 'public/js']), { staged: false, since: 'HEAD~2', run: true, slow: false, paths: ['public/js'] });
  const plain = createStyle();
  assert.match(formatPlan([], { scope: 'staged', files: [] }, plain)[0], /^Nothing staged/);
  const plan = formatPlan(instrumentsFor(['about/index.html']), { scope: 'uncommitted', files: ['about/index.html'] }, plain).join('\n');
  assert.ok(plan.indexOf('ready') < plan.indexOf('yours'));
  assert.match(plan, /npm run manifest:staged/, 'what is left to a person comes with its command');
});

test('an answer is one line; a failure adds its reasons once and the way to rerun it', () => {
  assert.equal(answerOf('> npm noise\n[audit:x] 3 found\nmore', 'first'), '3 found');
  assert.equal(answerOf('a\nb\n', 'last'), 'b');
  assert.equal(answerOf('x\n12 copy units; fine\ny', /^\d+ copy units/), '12 copy units; fine');
  const links = INSTRUMENTS.find((entry) => entry.name === 'links');
  const lines = formatAnswers([
    { instrument: links, status: 1, ms: 500, output: '[route-links] 1 link target missing\n  route  /gone/ ← /a/\n' },
  ], createStyle());
  assert.equal(lines.filter((line) => line.includes('1 link target missing')).length, 1);
  assert.ok(lines.some((line) => line.includes('/gone/ ← /a/')));
  assert.match(lines.at(-1), /rerun npm run audit:route-links$/);
});

test('tests are chosen by the module they import', () => {
  const tests = [
    { file: 'scripts/tests/a.test.mjs', source: "import '../../public/js/kernel/landing.js'" },
    { file: 'scripts/tests/b.test.mjs', source: "import '../lib/wonder.mjs'" },
    { file: 'scripts/tests/c.test.mjs', source: '' },
  ];
  assert.deepEqual(testsFor(['public/js/kernel/landing.js'], tests), ['scripts/tests/a.test.mjs']);
  assert.deepEqual(testsFor(['scripts/lib/wonder.mjs', 'scripts/tests/c.test.mjs'], tests), ['scripts/tests/b.test.mjs', 'scripts/tests/c.test.mjs']);
});

test('find reaches past the instruments: scripts describe themselves, and Open first rows answer too', () => {
  assert.equal(describeSource('#!/usr/bin/env node\n/**\n * thing.mjs\n *\n * Measure the thing. Then more.\n */'), 'Measure the thing.');
  assert.equal(describeSource('const x = 1;'), '');
  assert.deepEqual(openFirstRows('## Open first\n\n| If | Open |\n|---|---|\n| commits | `a/PLAN.md` |\n\n## Next\n| x | `y` |'), [{ task: 'commits', open: '`a/PLAN.md`' }]);
  const entries = findable();
  assert.ok(entries.length > 180);
  assert.ok(entries.every((entry) => entry.say), 'nothing is found without saying what it does');
  assert.equal(search(entries, 'commit wording')[0].kind, 'open');
  assert.ok(search(entries, 'root writes arrival').some((entry) => entry.name === 'sense -- roots'));
  assert.deepEqual(search(entries, 'zzzz'), []);
});
