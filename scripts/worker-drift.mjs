#!/usr/bin/env node
/**
 * Which commits each worker host serves, and which wait on a deploy. Workers
 * are deployed by hand, outside CI, so the Drift notice asks each unit's host
 * (workers/cluster.json) about the unit's own history: newest commit first,
 * does the host serve the files that commit changed? Live bytes are hashed as
 * git hashes a blob, so a file reads as the commit's side of the change or
 * the side before it. The walk stops at the first commit the host serves; the
 * commits above it wait on a deploy: a decision for the creator, never a
 * failure.
 *
 *   node scripts/worker-drift.mjs [--receipt workers-receipt.json] [--summary]
 *
 * --summary (npm run workers:drift) prints only the hosts that need a look,
 * then the closing line.
 *
 * What a fetch cannot show is named, not guessed:
 *   unseen     a commit that changes only worker code (what the unit's main
 *              imports), its config, or files its worker answers first; it
 *              may be live
 *   render     a worker's own render of a page against the live page, inline
 *              script bodies set aside, since the bundler rewrites them
 *   this tree  uncommitted edits in a unit's paths: a deploy from this tree
 *              would carry them, or the host serves them already
 * smut.today renders by the reader's hour and time zone, so it has no render
 * probe; its icons are walked like any other files.
 */

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FETCH_TIMEOUT_MS = 15000;
const HOSTS_AT_ONCE = 6;
// Commits asked per unit, newest first; files fetched per commit, smallest
// first; commits named on a line before "N more".
const WALK_DEPTH = 30;
const FILES_PER_COMMIT = 3;
const NAMED = 2;
const NO_ASSETS = Object.freeze({ fetch: async () => new Response('Not found', { status: 404 }) });

/** Workers whose own render of these pages is compared with the live pages. */
export const RENDER_PROBES = Object.freeze({
  'spw-quest': Object.freeze({ module: 'workers/spw-quest/src/index.js', paths: Object.freeze(['/learn', '/build']) }),
  'autonomous-feedback': Object.freeze({ module: 'workers/autonomous-feedback/src/index.js', paths: Object.freeze(['/privacy']) }),
  'wap-mom': Object.freeze({ module: 'workers/wap-mom/src/index.js', paths: Object.freeze(['/pi/draw']) }),
});

/** Bytes as git names them: the blob id. */
export function gitBlobId(bytes) {
  const body = Buffer.from(bytes);
  return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
}

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** An address pattern, where "*" spans folders, as a test of an address. */
function addressTest(pattern) {
  const re = new RegExp(`^${pattern.split('*').map(escapeRe).join('.*')}$`);
  return (at) => re.test(at);
}

/** run_worker_first as a test of an address: true for every address, or patterns where "!" excludes. */
export function workerFirstTest(setting) {
  if (setting === true) return () => true;
  if (!Array.isArray(setting)) return () => false;
  const rules = setting.map((pattern) => ({ not: pattern.startsWith('!'), test: addressTest(pattern.replace(/^!/, '')) }));
  return (at) => rules.some((rule) => !rule.not && rule.test(at)) && !rules.some((rule) => rule.not && rule.test(at));
}

/** A glob's regular expression source: "**\/" any folders, "*" within one. */
function globSource(glob) {
  let out = '';
  for (let at = 0; at < glob.length; at += 1) {
    if (glob.startsWith('**/', at)) {
      out += '(?:.*/)?';
      at += 2;
    } else if (glob.startsWith('**', at)) {
      out += '.*';
      at += 1;
    } else if (glob[at] === '*') out += '[^/]*';
    else if (glob[at] === '?') out += '[^/]';
    else out += escapeRe(glob[at]);
  }
  return out;
}

/** .assetsignore lines as a test of a path inside the assets folder. */
export function ignoreTest(lines = []) {
  const rules = lines.map((line) => line.trim()).filter((line) => line && !line.startsWith('#')).map((line) => {
    const glob = line.replace(/^\//, '').replace(/\/$/, '');
    const anchored = line.startsWith('/') || glob.includes('/');
    return new RegExp(`${anchored ? '^' : '(?:^|/)'}${globSource(glob)}(?:$|/)`);
  });
  return (rel) => rules.some((rule) => rule.test(rel));
}

/** The address a file in a unit's assets answers at, by html_handling's default. */
export function urlFor(rel) {
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  if (rel.endsWith('.html')) return `/${rel.slice(0, -'.html'.length)}`;
  return `/${rel}`;
}

const IMPORT = /(?:^|[\s;}])(?:import|export)\s[^;]*?\sfrom\s*["'](\.{1,2}\/[^"']+)["']|(?:^|[\s;])import\s*["'](\.{1,2}\/[^"']+)["']|\bimport\(\s*["'](\.{1,2}\/[^"']+)["']\s*\)/g;

/** The files a worker's main module imports by relative path, itself included. */
export function codeFiles(main, read) {
  const seen = new Set();
  const queue = [main];
  while (queue.length) {
    const file = queue.shift();
    const text = seen.has(file) ? null : read(file);
    if (text === null) continue;
    seen.add(file);
    for (const match of text.matchAll(IMPORT)) {
      queue.push(path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1] || match[2] || match[3])));
    }
  }
  return seen;
}

function parseJsonc(text) {
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'));
}

/** What a unit serves and from where, read from its config. */
export function unitPlan(unit, read) {
  const config = parseJsonc(read(`${unit.dir}/wrangler.jsonc`) || '{}');
  const assets = config.assets?.directory ? path.posix.join(unit.dir, config.assets.directory) : null;
  return {
    worker: unit.id,
    host: unit.hosts[0],
    dir: unit.dir,
    config: `${unit.dir}/wrangler.jsonc`,
    assets,
    ignored: ignoreTest(((assets && read(`${assets}/.assetsignore`)) || '').split('\n')),
    workerFirst: workerFirstTest(config.assets?.run_worker_first),
    code: config.main ? codeFiles(path.posix.join(unit.dir, config.main), read) : new Set(),
  };
}

const unitPaths = (plan) => [plan.assets, plan.config, ...plan.code].filter(Boolean);

/**
 * What a changed path is to a unit's host: a file to fetch, the headers it
 * answers with, or something a fetch cannot show (its worker's code, its
 * config, a file its worker answers first). skip: not served at all.
 */
export function kindOf(plan, file) {
  if (file === plan.config) return 'config';
  if (plan.assets && file.startsWith(`${plan.assets}/`)) {
    const rel = file.slice(plan.assets.length + 1);
    if (rel === '_headers') return 'headers';
    if (rel === '_redirects' || rel === '.assetsignore') return 'config';
    if (plan.ignored(rel)) return 'skip';
    return plan.workerFirst(urlFor(rel)) ? 'routed' : 'file';
  }
  return plan.code.has(file) ? 'code' : 'skip';
}

const LOG_FORMAT = '--format=%x1e%H%x1f%cI%x1f%s';

/** `git log --raw --no-abbrev` in LOG_FORMAT, as commits and the files each changed. */
export function parseLog(text = '') {
  return String(text).split('\x1e').filter((chunk) => chunk.trim()).map((chunk) => {
    const [head, ...lines] = chunk.split('\n');
    const [sha, date, subject] = head.split('\x1f');
    const changes = lines.filter((line) => line.startsWith(':')).map((line) => {
      const [meta, file] = line.split('\t');
      const [, , old, next, status] = meta.slice(1).split(' ');
      return { status: status[0], path: file, old, new: next };
    });
    return { sha, date, subject, changes };
  });
}

const STATUS_ORDER = { M: 0, T: 0, A: 1, D: 2 };

/** The changes worth a fetch: edits, then adds, then deletions; smallest first. */
export function pickFiles(changes, sizeOf = () => 0, limit = FILES_PER_COMMIT) {
  return [...changes]
    .sort((a, b) => (STATUS_ORDER[a.status] ?? 3) - (STATUS_ORDER[b.status] ?? 3) || sizeOf(a.path) - sizeOf(b.path) || a.path.localeCompare(b.path))
    .slice(0, limit);
}

/**
 * Which side of a change the host serves: live (the commit's side), pending
 * (the side before it), other (neither), or unread. A host without the file
 * reads as the side before an add, and as a deletion served.
 */
export function sideOf(change, live) {
  if (!live || live.error) return 'unread';
  const blob = live.status < 400 ? live.blob : null;
  if (change.status === 'D') return blob === change.old ? 'pending' : 'live';
  if (blob === change.new) return 'live';
  if (change.status === 'A' || blob === change.old) return 'pending';
  return 'other';
}

/** One commit's verdict from the sides of its fetched files: partly when some are live and some not. */
export function verdictOf(sides) {
  const read = sides.filter((side) => side !== 'unread');
  if (!read.length) return 'unread';
  const live = read.includes('live');
  const pending = read.includes('pending');
  if (live && pending) return 'partly';
  if (live) return 'live';
  return pending ? 'pending' : 'other';
}

/** _headers as rules: an address pattern and the lines under it, comments dropped. */
export function headerRules(text = '') {
  const rules = [];
  for (const line of String(text).split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) rules.push({ pattern: line.trim(), lines: [] });
    else rules.at(-1)?.lines.push(line.trim());
  }
  return rules;
}

/** The headers rules set at one address, by lowercase name. */
export function headersAt(rules, at) {
  const set = {};
  for (const rule of rules) {
    if (!addressTest(rule.pattern)(at)) continue;
    for (const line of rule.lines) {
      if (line.startsWith('!')) {
        delete set[line.slice(1).trim().toLowerCase()];
        continue;
      }
      const colon = line.indexOf(':');
      if (colon < 1) continue;
      const name = line.slice(0, colon).trim().toLowerCase();
      const value = line.slice(colon + 1).trim();
      set[name] = set[name] ? `${set[name]}, ${value}` : value;
    }
  }
  return set;
}

/** Which side of a _headers change the host's answer shows; none when nothing at that address changed. */
export function headerSide(before, after, live = {}) {
  const tidy = (value) => (value == null ? null : String(value).replace(/\s+/g, ' ').trim());
  const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => tidy(before[name]) !== tidy(after[name]));
  if (!names.length) return 'none';
  return verdictOf(names.map((name) => {
    const value = tidy(live[name]);
    if (value === tidy(after[name])) return 'live';
    return value === tidy(before[name]) ? 'pending' : 'other';
  }));
}

/**
 * Newest commit first, until one the host serves. look(commit) answers live,
 * pending, partly, other, unseen, none (nothing served changed) or unread.
 */
export async function walkCommits(commits, look) {
  const walk = { serves: null, toShip: [], unseen: [], unmatched: [], unread: false };
  for (const commit of commits) {
    const verdict = await look(commit);
    const { changes, ...named } = commit;
    if (verdict === 'live') return { ...walk, serves: named };
    if (verdict === 'unread') return { ...walk, unread: true };
    if (verdict === 'unseen') walk.unseen.push(named);
    else if (verdict === 'other') walk.unmatched.push(named);
    else if (verdict === 'pending') walk.toShip.push(named);
    else if (verdict === 'partly') walk.toShip.push({ ...named, partly: true });
  }
  return walk;
}

const gitIn = (root) => (args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], {
  cwd: root, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'],
});

const readIn = (root) => (file) => {
  try {
    return readFileSync(path.join(root, file), 'utf8');
  } catch {
    return null;
  }
};

const sizeIn = (root) => (file) => {
  try {
    return statSync(path.join(root, file)).size;
  } catch {
    return Infinity;
  }
};

const blobText = (git, id) => (id && !/^0+$/.test(id) ? git(['cat-file', '-p', id]) : '');
const PREFIX_ROOM = 256 * 1024;

/**
 * Whether the live bytes end with a blob's own, after lines the host put in
 * front: some hosts prepend their own robots.txt lines to a unit's.
 */
function endsWithBlob(git, live, id) {
  if (live.error || live.status >= 400 || !id || /^0+$/.test(id)) return false;
  if (Number(git(['cat-file', '-s', id]).trim()) > PREFIX_ROOM) return false;
  const own = Buffer.from(git(['cat-file', '-p', id]), 'utf8');
  return own.length > 0 && live.bytes.length > own.length && live.bytes.subarray(live.bytes.length - own.length).equals(own);
}

/** What one address answers: status, blob id, headers and bytes; or why it did not. */
export async function fetchLive(host, at) {
  try {
    const response = await fetch(`https://${host}${encodeURI(at)}`, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), redirect: 'follow' });
    const bytes = Buffer.from(await response.arrayBuffer());
    return { status: response.status, blob: gitBlobId(bytes), headers: Object.fromEntries(response.headers), bytes };
  } catch (error) {
    return { error: error.message };
  }
}

/** One answer per address per run. */
function asker(fetchOne = fetchLive) {
  const answers = new Map();
  return (host, at) => {
    const key = `${host}${at}`;
    if (!answers.has(key)) answers.set(key, fetchOne(host, at));
    return answers.get(key);
  };
}

/** How the host answers a commit: by the files it changed, else its headers, else unseen or none. */
function lookAt(plan, { ask, git, size, treeBlobs }) {
  return async (commit) => {
    const changes = commit.changes.map((change) => ({ ...change, kind: kindOf(plan, change.path) }));
    const files = changes.filter((change) => change.kind === 'file');
    if (files.length) {
      const sides = await Promise.all(pickFiles(files, size).map(async (change) => {
        const live = await ask(plan.host, urlFor(change.path.slice(plan.assets.length + 1)));
        // Served from this tree before its edits were committed: this commit came with them.
        if (!live.error && live.status < 400 && treeBlobs.get(change.path) === live.blob) return 'live';
        const side = sideOf(change, live);
        if (side !== 'other') return side;
        if (endsWithBlob(git, live, change.new)) return 'live';
        return endsWithBlob(git, live, change.old) ? 'pending' : 'other';
      }));
      return verdictOf(sides);
    }
    const headers = changes.find((change) => change.kind === 'headers');
    if (headers) {
      const before = headerRules(blobText(git, headers.old));
      const after = headerRules(blobText(git, headers.new));
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        const live = await ask(plan.host, '/');
        if (live.error) return 'unread';
        const side = headerSide(headersAt(before, '/'), headersAt(after, '/'), live.headers);
        return side === 'none' ? 'unseen' : side;
      }
    }
    return changes.some((change) => ['code', 'config', 'routed'].includes(change.kind)) ? 'unseen' : 'none';
  };
}

/** The commits a shallow history ends at, as git lists them. */
function shallowEdge(git, root) {
  const listed = readIn(root)(path.relative(root, path.resolve(root, git(['rev-parse', '--git-path', 'shallow']).trim())));
  return new Set((listed || '').split('\n').filter(Boolean));
}

/** Uncommitted edits under a unit's paths, as git status names them. */
function treeEdits(git, paths) {
  return git(['status', '--porcelain=v1', '-uall', '--', ...paths]).split('\n').filter(Boolean)
    .map((line) => ({ status: line.slice(0, 2), path: line.slice(3).split(' -> ').pop() }));
}

/** The host's files as this tree holds them, a few: whether it serves them byte for byte. */
async function asTree(plan, { ask, git }) {
  const files = git(['ls-tree', '-r', '-l', 'HEAD', '--', plan.assets]).split('\n').filter(Boolean).map((line) => {
    const [meta, file] = line.split('\t');
    const [, , blob, size] = meta.split(/\s+/);
    return { path: file, blob, size: Number(size) };
  }).filter((file) => kindOf(plan, file.path) === 'file');
  const page = files.filter((file) => file.path === `${plan.assets}/index.html`);
  const rest = files.filter((file) => !page.includes(file)).sort((a, b) => a.size - b.size);
  const sample = [...page, ...rest].slice(0, FILES_PER_COMMIT);
  if (!sample.length) return null;
  const answers = await Promise.all(sample.map((file) => ask(plan.host, urlFor(file.path.slice(plan.assets.length + 1)))));
  if (answers.every((live) => live.error)) return null;
  return sample.every((file, at) => (answers[at].status < 400 && answers[at].blob === file.blob) || endsWithBlob(git, answers[at], file.blob));
}

const scriptless = (html) => String(html).replace(/(<script\b[^>]*>)[\s\S]*?(<\/script>)/gi, '$1$2');

/** The worker's own render of each probe page against the live page. */
async function renders(probe, host, { ask, root }) {
  let worker = null;
  try {
    worker = (await import(pathToFileURL(path.join(root, probe.module)).href)).default;
  } catch {
    // An unreadable module leaves each page unread.
  }
  return Promise.all(probe.paths.map(async (at) => {
    const live = await ask(host, at);
    if (live.error || !worker) return { path: at, same: null };
    try {
      const local = await worker.fetch(new Request(`https://${host}${at}`), { ASSETS: NO_ASSETS });
      return { path: at, same: local.status === live.status && scriptless(await local.text()) === scriptless(live.bytes.toString('utf8')) };
    } catch {
      return { path: at, same: null };
    }
  }));
}

/** Uncommitted edits the host serves already, and those a deploy from this tree would carry. */
async function treeSides(plan, edits, { ask, git, read, root }) {
  const served = [];
  const carried = [];
  const files = [];
  for (const edit of edits) {
    const kind = kindOf(plan, edit.path);
    if (kind === 'skip') continue;
    if (kind === 'headers') {
      const before = headerRules(blobText(git, git(['rev-parse', '--verify', '-q', `HEAD:${edit.path}`]).trim()));
      if (JSON.stringify(before) !== JSON.stringify(headerRules(read(edit.path) || ''))) carried.push(edit.path);
    } else if (kind === 'file' && read(edit.path) !== null) files.push(edit);
    else carried.push(edit.path);
  }
  const size = sizeIn(root);
  const asked = pickFiles(files.map((edit) => ({ ...edit, status: 'M' })), size);
  for (const edit of files) {
    if (!asked.some((one) => one.path === edit.path)) {
      carried.push(edit.path);
      continue;
    }
    const live = await ask(plan.host, urlFor(edit.path.slice(plan.assets.length + 1)));
    const here = gitBlobId(readFileSync(path.join(root, edit.path)));
    (!live.error && live.status < 400 && live.blob === here ? served : carried).push(edit.path);
  }
  const shown = (file) => (file.startsWith(`${plan.dir}/`) ? file.slice(plan.dir.length + 1) : file);
  return { served: served.map(shown), carried: carried.map(shown) };
}

/** One unit: the commits its host serves and does not, its render probe, and this tree's edits. */
export async function checkUnit(unit, { root = ROOT, ask = asker(), probe = RENDER_PROBES[unit.id] } = {}) {
  const git = gitIn(root);
  const read = readIn(root);
  const plan = unitPlan(unit, read);
  const paths = unitPaths(plan);
  const edits = treeEdits(git, paths);
  const treeBlobs = new Map(edits.filter((edit) => read(edit.path) !== null)
    .map((edit) => [edit.path, gitBlobId(readFileSync(path.join(root, edit.path)))]));
  const result = {
    worker: plan.worker, host: plan.host, walked: 0, serves: null, toShip: [], unseen: [], unmatched: [], unread: false,
    asTree: null, render: [], tree: { served: [], carried: [] }, unprobed: !plan.assets && !probe,
  };
  if (plan.assets) {
    // A shallow history's edge commits have no parent here, so git shows each
    // as adding every file; they are where the walk ends, not changes.
    const edge = shallowEdge(git, root);
    const commits = parseLog(git(['log', `-n${WALK_DEPTH}`, '--first-parent', '--diff-merges=first-parent', '--no-renames', '--raw', '--no-abbrev', LOG_FORMAT, 'HEAD', '--', ...paths]))
      .filter((commit) => !edge.has(commit.sha));
    Object.assign(result, { walked: commits.length }, await walkCommits(commits, lookAt(plan, { ask, git, size: sizeIn(root), treeBlobs })));
    if (!result.serves && !result.toShip.length && !result.unread) result.asTree = await asTree(plan, { ask, git });
  }
  if (probe) result.render = await renders(probe, plan.host, { ask, root });
  if (!plan.assets && result.render.length && result.render.every((page) => page.same === null)) result.unread = true;
  result.tree = await treeSides(plan, edits, { ask, git, read, root });
  return result;
}

const short = (sha) => sha.slice(0, 9);
const clip = (text, room = 72) => (text.length > room ? `${text.slice(0, room - 1)}…` : text);
const plural = (count, word) => `${count} ${word}${count === 1 ? '' : 's'}`;
const named = (commits) => [
  ...commits.slice(0, NAMED).map((commit) => `${short(commit.sha)}${commit.partly ? ' (part live)' : ''} ${clip(commit.subject)}`),
  ...(commits.length > NAMED ? [`${commits.length - NAMED} more`] : []),
].join('; ');
const onDay = (commit) => `${short(commit.sha)} (${commit.date.slice(0, 10)})`;
const andList = (items) => (items.length > 1 ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}` : items[0]);

/** current, behind, unseen, unread or unprobed. */
export function statusOf(result) {
  if (result.error || result.unread) return 'unread';
  if (result.toShip.length || result.unmatched.length || result.asTree === false || result.render.some((page) => page.same === false)) return 'behind';
  if (result.unseen.length) return 'unseen';
  if (result.unprobed || (!result.serves && result.asTree === null && !result.render.some((page) => page.same))) return 'unprobed';
  return 'current';
}

const shipWords = (result) => {
  const after = result.serves ? ` after ${onDay(result.serves)}`
    : `; none of the ${result.walked >= WALK_DEPTH ? `last ${result.walked}` : `${result.walked} this history holds`} is live`;
  return `${result.toShip.length} to ship${after}: ${named(result.toShip)}`;
};
const filesWords = (result) => (result.asTree ? "its files are as this tree's" : 'its files differ from this tree');
const differ = (result) => result.render.filter((page) => page.same === false).map((page) => page.path);

/** How the worker's own render compares: differently live, or as this tree. */
function renderWords(result) {
  const pages = differ(result).length ? differ(result) : result.render.filter((page) => page.same).map((page) => page.path);
  if (!pages.length) return [];
  const verb = pages.length > 1 ? 'render' : 'renders';
  return [`${andList(pages)} ${verb} ${differ(result).length ? 'differently live' : 'as this tree'}`];
}

/** One host's line: what it serves, what waits, what a fetch cannot see, its render, this tree. */
export function lineOf(result) {
  if (result.error) return `${result.host}: could not be read (${result.error})`;
  const words = [];
  if (result.unread) words.push('did not answer');
  else if (result.toShip.length) words.push(shipWords(result));
  else if (result.serves) words.push(`${result.unseen.length ? 'live at' : 'current at'} ${onDay(result.serves)}`);
  else if (result.asTree !== null) words.push(filesWords(result));
  if (result.unmatched.length) words.push(`live matches neither side of ${named(result.unmatched)}`);
  if (result.unseen.length) words.push(`${plural(result.unseen.length, 'commit')} ${result.serves ? 'since ' : ''}a fetch cannot see: ${named(result.unseen)}`);
  words.push(...renderWords(result));
  if (result.tree.served.length) words.push(`serves this tree's uncommitted ${result.tree.served.join(', ')}`);
  if (result.tree.carried.length) {
    const carried = result.tree.carried.length > 4 ? [...result.tree.carried.slice(0, 3), `${result.tree.carried.length - 3} more`] : result.tree.carried;
    words.push(`a deploy from this tree would also carry ${carried.join(', ')}`);
  }
  if (!words.length) words.push(statusOf(result) === 'unprobed' ? 'nothing to fetch and no render to compare' : 'nothing to compare');
  return `${result.host}: ${words.join('; ')}`;
}

/** The notice's rows: deploys that wait (a decision each) and commits a fetch cannot see. */
export function noticeRows(results) {
  const pending = [];
  const unseen = [];
  for (const result of results) {
    if (result.error || result.unread) {
      pending.push({ where: result.host, reason: 'unreadable', detail: result.error ? `repository: ${result.error}` : 'live did not answer' });
      continue;
    }
    const words = [
      ...(result.toShip.length ? [shipWords(result)] : []),
      ...(result.asTree === false ? [filesWords(result)] : []),
      ...(differ(result).length ? renderWords(result) : []),
    ];
    if (words.length) pending.push({ where: result.host, reason: 'deploy-pending', detail: words.join('; ') });
    if (result.unmatched.length) pending.push({ where: result.host, reason: 'unmatched', detail: `live matches neither side of ${named(result.unmatched)}` });
    if (result.unseen.length) unseen.push({ where: result.host, detail: `${plural(result.unseen.length, 'commit')}${result.serves ? ` after ${short(result.serves.sha)}` : ''}` });
  }
  return { pending, unseen };
}

/** The closing line: how many hosts are current, and what is not. */
export function closingLine(results) {
  const of = (status) => results.filter((result) => statusOf(result) === status);
  const parts = [`${of('current').length} of ${results.length} hosts current`];
  const behind = of('behind');
  const why = (result) => (result.toShip.length ? result.toShip.length : differ(result).join(' ') || (result.asTree === false ? 'files' : 'unmatched'));
  if (behind.length) parts.push(`to ship: ${behind.map((result) => `${result.host} (${why(result)})`).join(', ')}`);
  const unseen = of('unseen');
  if (unseen.length) parts.push(`a fetch cannot see: ${unseen.map((result) => `${result.host} (${result.unseen.length})`).join(', ')}`);
  const unread = of('unread');
  if (unread.length) parts.push(`no answer: ${unread.map((result) => result.host).join(', ')}`);
  const unprobed = of('unprobed');
  if (unprobed.length) parts.push(`nothing to compare: ${unprobed.map((result) => result.host).join(', ')}`);
  return parts.join('; ');
}

/** Each item through fn, `limit` at a time; results in the order given. */
async function mapLimit(items, limit, fn) {
  const results = [];
  let next = 0;
  const lane = async () => {
    while (next < items.length) {
      const at = next;
      next += 1;
      results[at] = await fn(items[at]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}

function readCluster(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, 'workers', 'cluster.json'), 'utf8'));
  } catch {
    return {};
  }
}

export async function checkWorkers({ root = ROOT, cluster = readCluster(root), ask = asker() } = {}) {
  const units = (cluster.units || []).filter((unit) => unit.hosts?.length);
  let shallow = false;
  try {
    shallow = gitIn(root)(['rev-parse', '--is-shallow-repository']).trim() === 'true';
  } catch {
    // Not a repository: each unit says so below.
  }
  const results = await mapLimit(units, HOSTS_AT_ONCE, (unit) => checkUnit(unit, { root, ask }).catch((error) => ({
    worker: unit.id, host: unit.hosts[0], error: String(error.message).split('\n')[0], walked: 0, serves: null,
    toShip: [], unseen: [], unmatched: [], unread: false, asTree: null, render: [], tree: { served: [], carried: [] },
  })));
  const { pending, unseen } = noticeRows(results);
  return {
    schema: 'workers-receipt.v1',
    ok: true,
    failures: [],
    pending,
    unseen,
    unprobed: results.filter((result) => statusOf(result) === 'unprobed').map((result) => result.worker).sort(),
    history: { shallow, depth: WALK_DEPTH },
    units: results,
  };
}

async function main() {
  const args = process.argv.slice(2);
  const at = args.indexOf('--receipt');
  const summary = args.includes('--summary');
  const receipt = await checkWorkers();
  const body = `${JSON.stringify(receipt, null, 2)}\n`;
  if (at !== -1 && args[at + 1]) writeFileSync(args[at + 1], body);
  else if (!summary) process.stdout.write(body);
  const shown = receipt.units.filter((result) => !summary || statusOf(result) !== 'current' || result.tree.served.length || result.tree.carried.length);
  const shallow = receipt.history.shallow ? ' (shallow history: a walk may end before the commit its host serves)' : '';
  process.stderr.write([...shown.map(lineOf), `${closingLine(receipt.units)}${shallow}`].map((line) => `[worker-drift] ${line}\n`).join(''));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    process.stderr.write(`[worker-drift] ${error.message}\n`);
    process.exitCode = 0;
  });
}
