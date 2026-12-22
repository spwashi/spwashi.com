#!/usr/bin/env node
/**
 * sense — one door to every instrument the site has.
 *
 *   npm run sense                        what to run for the files changed here
 *   npm run sense -- diff [paths]        the same, for part of the tree: another
 *                                        session's files may be in it too
 *             [--staged | --since REF]   judge the index, or everything since REF
 *             [--run] [--slow]           run the read-only ones, together, and
 *                                        print one line of answer each
 *   npm run sense -- find <words>        search instruments, npm scripts and the
 *                                        Open first table by what they do
 *   npm run sense -- list                every instrument and what it asks
 *   npm run sense -- <name>              one instrument, answer first; --all
 *                                        for its full table
 *
 * The table lives in lib/instruments.mjs. Full output of a --run is kept in
 * .agents/state/runtime/sense/<name>.txt. Ink needs a fixture id, so it never
 * starts the full visual:checks pack.
 */

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { rule, styleForStream, wrap } from './lib/check-format.mjs';
import { testFailureExcerpt } from './lib/check-signals.mjs';
import {
  INSTRUMENTS,
  answerOf,
  commandOf,
  describeSource,
  instrumentsFor,
  openFirstRows,
  search,
  standingOf,
  testsFor,
} from './lib/instruments.mjs';

import {
  VIEWPORT_STILL_CHECKS,
  VIEWPORT_STILL_RECIPES,
  VIEWPORT_STILL_WANDERS,
} from './lib/viewport-still-recipes.mjs';
import {
  WANDER_DEFAULT_COUNT,
  formatWanderReceipt,
  wanderBatch,
  loadWanderSpell,
  wanderCaptureCommand,
} from './lib/visual-capture-plan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KEPT = '.agents/state/runtime/sense';

export function listSenseFixtures() {
  return [...VIEWPORT_STILL_RECIPES, ...VIEWPORT_STILL_CHECKS, ...VIEWPORT_STILL_WANDERS];
}

/** Kinds that hand straight to an npm script; `args` are what a bare call adds. */
export const SENSE_KINDS = Object.freeze({
  ...Object.fromEntries(INSTRUMENTS.filter((entry) => entry.script).map((entry) => [entry.name, { script: entry.script, args: entry.args, passArgs: true }])),
  ink: { script: 'visual:checks', needsId: true },
  signals: { script: 'check:signals', passArgs: true },
  wonder: { script: 'wonder', args: ['--digest'], passArgs: true },
  sleep: { script: 'sleep', passArgs: true },
  wake: { script: 'wake' },
});

/** Kinds that are about the work, not about a set of files. */
const STANDING_KINDS = Object.freeze([
  ['doctor', 'Is this machine ready for a headless browser run?'],
  ['signals', 'What has the gate been saying lately?'],
  ['wonder', 'Which questions are open, and which can be settled now?'],
  ['wander', 'What do a few seeded, odd stills look like? Dry until --run.'],
  ['sleep', 'What changed in the read-only probes since last night? Leaves a note.'],
  ['wake', 'What did that note say?'],
  ['ids', 'Which stills can ink capture?'],
]);

export function parseSenseArgs(argv) {
  const tokens = argv.filter((arg) => arg !== '--');
  const kind = String(tokens[0] || '').trim().toLowerCase();
  return { kind, rest: tokens.slice(1) };
}

export function resolveInkIds(rest) {
  const ids = [];
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--ids' && rest[i + 1]) {
      ids.push(...String(rest[i + 1]).split(','));
      i += 1;
      continue;
    }
    if (arg.startsWith('--ids=')) {
      ids.push(...arg.slice(6).split(','));
      continue;
    }
    if (!arg.startsWith('-')) ids.push(arg);
  }
  return ids.map((id) => id.trim()).filter(Boolean);
}

/** `wander [seed] [--count N] [--run]`. The seed defaults to the UTC date inside wanderBatch. */
export function parseWanderArgs(rest = []) {
  let seed;
  let count = WANDER_DEFAULT_COUNT;
  let run = false;
  for (let i = 0; i < rest.length; i += 1) {
    const arg = String(rest[i]);
    if (arg === '--run') run = true;
    else if (arg === '--count' && rest[i + 1]) count = Number(rest[++i]) || count;
    else if (arg.startsWith('--count=')) count = Number(arg.slice(8)) || count;
    else if (arg === '--seed' && rest[i + 1]) seed = rest[++i];
    else if (arg.startsWith('--seed=')) seed = arg.slice(7);
    else if (!arg.startsWith('-') && seed === undefined) seed = arg;
  }
  return { seed, count, run };
}

/** Dry by default: the receipt, then the one command that captures it. */
export function wanderSense(rest = []) {
  const { seed, count, run } = parseWanderArgs(rest);
  const receipt = wanderBatch({ seed, n: count, spell: loadWanderSpell(seed) });
  const command = wanderCaptureCommand(receipt);
  return { receipt, command, run, text: `${formatWanderReceipt(receipt)}\ncapture: ${command}\n` };
}

export function formatStillIds(recipes = listSenseFixtures()) {
  const width = recipes.reduce((max, recipe) => Math.max(max, recipe.id.length), 0);
  return recipes
    .map((recipe) => `${recipe.id.padEnd(width + 2)}${recipe.specimenRoute}  ${recipe.label}`)
    .join('\n');
}

const COST = { browser: 'browser', person: 'needs you' };
const costOf = (entry) => (entry.writes ? 'writes' : COST[entry.needs] || `${entry.seconds}s`);

export function formatSenseMenu() {
  const width = Math.max(...[...INSTRUMENTS.map((entry) => entry.name), ...STANDING_KINDS.map(([name]) => name)].map((name) => name.length));
  const line = (name, cost, asks) => `  ${name.padEnd(width)}  ${cost.padEnd(9)}  ${asks}`;
  return [
    'npm run sense -- <name>',
    '',
    'about the files',
    ...INSTRUMENTS.map((entry) => line(entry.name, costOf(entry), entry.asks)),
    '',
    'about the work',
    ...STANDING_KINDS.map(([name, asks]) => line(name, '', asks)),
    '',
    'diff --run answers for what you changed. find <words> searches every script.',
  ].join('\n');
}

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const nul = (text) => text.split('\0').filter(Boolean);

/** Changed files that still exist, plus how they were chosen, in words. */
export function changedFiles({ staged = false, since = '', paths = [] } = {}) {
  let files;
  let scope;
  if (since) {
    files = nul(git('diff', '--name-only', '-z', since, '--', ...paths));
    scope = `since ${since}`;
  } else if (staged) {
    files = nul(git('diff', '--cached', '--name-only', '-z', '--', ...paths));
    scope = 'staged';
  } else {
    files = [...nul(git('diff', '--name-only', '-z', 'HEAD', '--', ...paths)), ...nul(git('ls-files', '--others', '--exclude-standard', '-z', '--', ...paths))];
    scope = 'uncommitted';
  }
  return { scope, files: [...new Set(files)].filter((file) => existsSync(path.join(ROOT, file))).sort() };
}

export function parseDiffArgs(rest = []) {
  const options = { staged: false, since: '', run: false, slow: false, paths: [] };
  for (let i = 0; i < rest.length; i += 1) {
    const arg = rest[i];
    if (arg === '--staged') options.staged = true;
    else if (arg === '--run') options.run = true;
    else if (arg === '--slow') options.slow = true;
    else if (arg === '--since') options.since = rest[++i] || 'HEAD';
    else if (arg.startsWith('--since=')) options.since = arg.slice(8);
    else options.paths.push(arg);
  }
  return options;
}

const count = (n, noun) => `${n} ${noun}${n === 1 ? '' : 's'}`;

/** What to run for these files: ready, then slow, then what is left to a person. */
export function formatPlan(matches, { scope, files }, style) {
  if (!files.length) return [`Nothing ${scope} here. npm run sense -- list names every instrument.`];
  if (!matches.length) return [`${count(files.length, 'file')} ${scope}; no instrument reads them. npm run check:local covers the rest.`];
  const width = Math.max(...matches.map(({ instrument }) => instrument.name.length));
  const lines = [`${count(files.length, 'file')} ${scope}.`];
  const groups = [['ready', 'npm run sense -- diff --run answers these'], ['slow', 'add --slow'], ['yours', 'they write files, open a browser or need a person']];
  for (const [standing, note] of groups) {
    const group = matches.filter(({ instrument }) => standingOf(instrument) === standing);
    if (!group.length) continue;
    lines.push('', rule(`${standing} · ${note}`, style));
    for (const { instrument, files: matched } of group) {
      lines.push(...wrap(`${instrument.asks} ${style.dim(`${count(matched.length, 'file')}, ${instrument.seconds}s`)}`, style.width, { first: `  ${style.bold(instrument.name.padEnd(width))}  `, indent: ' '.repeat(width + 4) }));
      if (standing === 'yours') lines.push(`${' '.repeat(width + 4)}${style.dim(commandOf(instrument))}`);
    }
  }
  return lines;
}

function ask({ instrument, files }) {
  const extra = [...(instrument.args || []), ...(instrument.files ? files : [])];
  const [command, args] = instrument.script
    ? ['npm', ['run', '--silent', instrument.script, ...(extra.length ? ['--', ...extra] : [])]]
    : [process.execPath, [...instrument.run, ...extra]];
  const started = Date.now();
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: ROOT, env: { ...process.env, FORCE_COLOR: '0' } });
    let output = '';
    child.stdout.on('data', (chunk) => { output += chunk; });
    child.stderr.on('data', (chunk) => { output += chunk; });
    child.on('error', (error) => resolve({ instrument, status: 1, output: String(error), ms: Date.now() - started }));
    child.on('close', (status) => resolve({ instrument, status: status ?? 1, output, ms: Date.now() - started }));
  });
}

async function runAll(matches, limit = 3) {
  const results = [];
  const queue = [...matches];
  const worker = async () => { while (queue.length) results.push(await ask(queue.shift())); };
  await Promise.all(Array.from({ length: Math.min(limit, queue.length) }, worker));
  return matches.map(({ instrument }) => results.find((result) => result.instrument === instrument));
}

/** One line an instrument, its answer beside its name; a failure keeps its last lines and its rerun. */
export function formatAnswers(results, style) {
  const width = Math.max(...results.map(({ instrument }) => instrument.name.length));
  const indent = ' '.repeat(width + 4);
  return results.flatMap(({ instrument, status, output, ms }) => {
    const ok = status === 0;
    const first = `${ok ? style.green('✔') : style.red('✖')} ${style.bold(instrument.name.padEnd(width))}  `;
    const lines = wrap(`${answerOf(output, instrument.say)} ${style.dim(`${(ms / 1000).toFixed(1)}s`)}`, style.width, { first, indent });
    if (ok) return lines;
    const answer = answerOf(output, instrument.say);
    const tail = output.trimEnd().split('\n').filter((line) => line.trim() && !line.includes(answer)).slice(-10);
    return [...lines, ...tail.map((line) => `${indent}${line}`), `${indent}${style.bold('rerun')} ${commandOf(instrument)}`];
  });
}

async function diffSense(rest, style) {
  const options = parseDiffArgs(rest);
  const changed = changedFiles(options);
  const matches = instrumentsFor(changed.files);
  if (!options.run) {
    process.stdout.write(`${formatPlan(matches, changed, style).join('\n')}\n`);
    return 0;
  }
  const chosen = matches.filter(({ instrument }) => standingOf(instrument) === 'ready' || (options.slow && standingOf(instrument) === 'slow'));
  const left = matches.filter((match) => !chosen.includes(match));
  if (!chosen.length) {
    process.stdout.write(`${formatPlan(matches, changed, style).join('\n')}\n`);
    return 0;
  }
  const results = await runAll(chosen);
  mkdirSync(path.join(ROOT, KEPT), { recursive: true });
  for (const { instrument, output } of results) writeFileSync(path.join(ROOT, KEPT, `${instrument.name}.txt`), output);
  const failed = results.filter(({ status }) => status !== 0);
  const lines = formatAnswers(results, style);
  if (left.length) lines.push('', `not run: ${left.map(({ instrument }) => `${instrument.name} (${commandOf(instrument)})`).join(' · ')}`);
  lines.push(`full output: ${KEPT}/`);
  lines.push(failed.length
    ? style.red(`✖ ${failed.length} of ${results.length} failed: ${failed.map(({ instrument }) => instrument.name).join(', ')}`)
    : style.green(`✔ ${count(results.length, 'instrument')} passed for ${count(changed.files.length, 'file')} ${changed.scope}`));
  process.stdout.write(`${lines.join('\n')}\n`);
  return failed.length ? 1 : 0;
}

/** Everything findable by words: instruments, npm scripts by their file's own opening line, Open first rows. */
export function findable() {
  const scripts = JSON.parse(readFileSync(path.join(ROOT, 'package.json'), 'utf8')).scripts;
  const described = new Set(INSTRUMENTS.map((entry) => entry.script).filter(Boolean));
  const entries = [
    ...INSTRUMENTS.map((entry) => ({ kind: 'sense', name: `sense -- ${entry.name}`, text: `${entry.asks} ${entry.script || ''}`, say: entry.asks })),
    ...STANDING_KINDS.map(([name, asks]) => ({ kind: 'sense', name: `sense -- ${name}`, text: asks, say: asks })),
  ];
  for (const [name, command] of Object.entries(scripts)) {
    if (described.has(name)) continue;
    const file = [...command.matchAll(/(?:scripts|workers)\/[\w/.-]+\.mjs/g)].map((match) => match[0]).filter((hit) => !hit.includes('register-public')).at(-1);
    const source = file && existsSync(path.join(ROOT, file)) ? readFileSync(path.join(ROOT, file), 'utf8') : '';
    const say = describeSource(source) || `runs ${command.replace(/^npm --prefix \S+ run /, 'workbench ').slice(0, 80)}`;
    entries.push({ kind: 'script', name, text: `${say} ${file || ''}`, say });
  }
  for (const { task, open } of openFirstRows(readFileSync(path.join(ROOT, 'AGENTS.md'), 'utf8'))) {
    entries.push({ kind: 'open', name: task, text: open, say: open });
  }
  return entries;
}

export function formatFound(found, query, style) {
  if (!found.length) return [`Nothing here says "${query}". npm run sense -- list names every instrument.`];
  const title = { sense: 'npm run', script: 'npm run', open: 'open first' };
  return ['open', 'sense', 'script'].flatMap((kind) => found.filter((entry) => entry.kind === kind)
    .flatMap((entry) => [`${style.dim(title[kind])} ${style.bold(entry.name)}`, ...wrap(entry.say, style.width, { first: '    ', indent: '    ' })]));
}

/** Parse changed .spw files with the pinned reader; recovery is a failure the linters do not report. */
async function spwSense(files) {
  const { parse } = await import('../public/js/semantic/spw-workbench-reader.js');
  const targets = files.length ? files : changedFiles().files.filter((file) => file.endsWith('.spw'));
  let bad = 0;
  for (const file of targets) {
    const parsed = parse(readFileSync(path.resolve(ROOT, file), 'utf8'));
    const problems = [...(parsed.errors || []), ...(parsed.warnings || [])];
    if (parsed.success && !problems.length) continue;
    bad += 1;
    for (const problem of problems.slice(0, 3)) {
      const at = problem.line ?? problem.span?.start?.line ?? problem.location?.line;
      process.stdout.write(`${file}${at ? `:${at}` : ''} ${problem.message || String(problem)}\n`);
    }
    if (!problems.length) process.stdout.write(`${file} did not parse\n`);
  }
  process.stdout.write(`${count(targets.length, '.spw file')} read, ${bad ? `${bad} with problems` : 'all clean'}\n`);
  return bad ? 1 : 0;
}

function syntaxSense(files) {
  const targets = (files.length ? files : changedFiles().files).filter((file) => /\.(mjs|js)$/.test(file));
  const bad = targets.filter((file) => {
    const { status, stderr } = spawnSync(process.execPath, ['--check', path.resolve(ROOT, file)], { encoding: 'utf8' });
    if (status) process.stdout.write(`${stderr.trim()}\n`);
    return status !== 0;
  });
  process.stdout.write(`${count(targets.length, 'script')} parsed, ${bad.length ? `${bad.length} broken: ${bad.join(', ')}` : 'all clean'}\n`);
  return bad.length ? 1 : 0;
}

async function testsSense(files) {
  const { MODULE_TEST_IMPORTS } = await import('./module-tests.mjs');
  const tests = readdirSync(path.join(ROOT, 'scripts/tests')).filter((name) => name.endsWith('.test.mjs'))
    .map((name) => ({ file: `scripts/tests/${name}`, source: readFileSync(path.join(ROOT, 'scripts/tests', name), 'utf8') }));
  const chosen = testsFor(files.length ? files : changedFiles().files, tests);
  if (!chosen.length) {
    process.stdout.write('no test names these files; npm run test:modules runs them all\n');
    return 0;
  }
  const args = [...MODULE_TEST_IMPORTS.flatMap((specifier) => ['--import', specifier]), '--test', '--test-reporter=spec', ...chosen];
  const { status, stdout } = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const total = (name) => Number(new RegExp(`^(?:#|ℹ) ${name} (\\d+)`, 'm').exec(stdout)?.[1] || 0);
  if (status) process.stdout.write(`${testFailureExcerpt(stdout).slice(0, 24).join('\n')}\n`);
  process.stdout.write(`${total('pass')} of ${total('tests')} tests passed in ${count(chosen.length, 'file')}\n`);
  return status ? 1 : 0;
}

function runNpm(script, extra = []) {
  const args = ['run', '--silent', script, ...(extra.length ? ['--', ...extra] : [])];
  const result = spawnSync('npm', args, { stdio: 'inherit' });
  process.exit(result.status ?? 1);
}

async function main(argv = process.argv.slice(2)) {
  const { kind, rest } = parseSenseArgs(argv);
  const style = styleForStream();
  if (!kind || kind === 'diff') process.exit(await diffSense(rest, style));
  if (kind === 'list' || kind === 'help' || kind === '-h' || kind === '--help') {
    process.stdout.write(`${formatSenseMenu()}\n`);
    process.exit(0);
  }
  if (kind === 'find') {
    const query = rest.join(' ');
    process.stdout.write(`${formatFound(query ? search(findable(), query) : [], query, style).join('\n')}\n`);
    process.exit(0);
  }
  if (kind === 'spw') process.exit(await spwSense(rest));
  if (kind === 'syntax') process.exit(syntaxSense(rest));
  if (kind === 'tests') process.exit(await testsSense(rest));
  if (kind === 'doctor') {
    const script = path.join(path.dirname(new URL(import.meta.url).pathname), 'qa-doctor.mjs');
    const result = spawnSync(process.execPath, [script, ...rest], { stdio: 'inherit' });
    process.exit(result.status ?? 1);
  }
  if (kind === 'wander') {
    const { receipt, text, run } = wanderSense(rest);
    process.stdout.write(text);
    if (!run) process.exit(0);
    const extra = ['--profile', 'wander', '--seed', receipt.seed];
    if (receipt.n !== WANDER_DEFAULT_COUNT) extra.push('--count', String(receipt.n));
    runNpm('visual:capture', extra);
  }
  if (kind === 'ids') {
    process.stdout.write(`${formatStillIds()}\n`);
    process.stdout.write('\nink: npm run sense -- ink about-opening\n');
    process.exit(0);
  }
  const spec = SENSE_KINDS[kind];
  if (!spec) {
    process.stderr.write(`No instrument is called "${kind}". Closest:\n`);
    process.stderr.write(`${formatFound(search(findable(), [kind, ...rest].join(' '), 5), kind, style).join('\n')}\n`);
    process.exit(2);
  }
  if (spec.needsId) {
    const ids = resolveInkIds(rest);
    if (!ids.length) {
      process.stderr.write('ink captures one still at a time. Name one:\n');
      process.stdout.write(`${formatStillIds()}\n`);
      process.stdout.write('\nink: npm run sense -- ink about-opening\n');
      process.exit(2);
    }
    runNpm(spec.script, [`--ids=${ids.join(',')}`]);
  }
  runNpm(spec.script, spec.passArgs && rest.length ? rest : spec.args || []);
}

const isMain = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) main();
