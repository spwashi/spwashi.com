/**
 * Content stamp for the route manifest and the committed search index.
 *
 * The gitignored agent cache is a shared local shortcut. The committed stamp
 * is what fails a clean checkout. It lives beside the index, in
 * public/data/site-search-index.stamp.json, so a change that moves the stamp
 * without changing the index commits a few bytes, not a new 1.5 MB line; an
 * index older than the sidecar carries its stamp inside, and readers fall back
 * to it. A matching stamp younger than one hour reuses the cache.
 *
 * The stamp hashes what the generator reads: route pages, the partials that
 * templates and living terms read, the catalog families it reads as text, and
 * every repo module it imports, found by walking its static imports. A hand
 * list drifted both ways (a 2,600-line capture library for one function, and
 * none of the fixture data, partials or site contracts).
 *
 * Two readings of the same inputs: the working tree (check-site, the
 * generators, the local cache) and the git index (the pre-commit check).
 * Several sessions share this working tree, so a commit is checked against
 * what it stages, never against pages another session has not committed.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promises as fs, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { shouldIgnoreValidationPath, toPosixPath } from './shared/build-topology.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SEARCH_INDEX_PATH = path.join(ROOT, 'public/data/site-search-index.json');
export const ROUTE_MANIFEST_CACHE = path.join(ROOT, '.agents/state/runtime/route-runtime-manifest.json');
export const MANIFEST_STAMP_PATH = path.join(ROOT, '.agents/state/runtime/route-runtime-manifest.stamp.json');
export const MANIFEST_CACHE_WINDOW_MS = Number(process.env.SPW_MANIFEST_CACHE_WINDOW_MS) || 60 * 60 * 1000;
export const SEARCH_INDEX_RELATIVE = 'public/data/site-search-index.json';
export const SEARCH_INDEX_STAMP_RELATIVE = 'public/data/site-search-index.stamp.json';
export const SEARCH_INDEX_STAMP_PATH = path.join(ROOT, SEARCH_INDEX_STAMP_RELATIVE);
export const SEARCH_INDEX_GENERATOR = 'scripts/generate-site-search-index.mjs';

/** Files the generator reads as data, not imports: the catalog families, read as text by the site contracts. */
const DATA_INPUTS = Object.freeze([
  'public/js/runtime/catalog/core.js',
  'public/js/runtime/catalog/feature.js',
  'public/js/runtime/catalog/region.js',
  'public/js/runtime/catalog/enhancement.js',
]);

/** Partials: templates render them into pages, and living terms read them. */
export function isPartialInput(relativePath: string): boolean {
  return relativePath.startsWith('_partials/') && relativePath.endsWith('.html');
}

const IMPORT_SPECIFIER = /(?:^|[\s;])(?:import|export)\s+(?:[^'"`;]*?\s+from\s+)?['"](\.{1,2}\/[^'"]+)['"]/g;

/** The relative specifiers of a module's static imports and re-exports. Dynamic import() is not followed. */
export function relativeImports(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(IMPORT_SPECIFIER)) found.push(match[1]);
  return found;
}

/**
 * Every repo module the generator imports, directly or not, read through
 * `readMany` (the working tree, or the git index for a commit). Walks level by
 * level so a staged reading costs one batch per level.
 */
export function moduleGraph(
  readMany: (relativePaths: string[]) => Map<string, string>,
  entry = SEARCH_INDEX_GENERATOR,
): string[] {
  const seen = new Set<string>();
  let frontier = [entry];
  while (frontier.length) {
    const sources = readMany(frontier.filter((relativePath) => !seen.has(relativePath)));
    const next = new Set<string>();
    for (const [relativePath, source] of sources) {
      seen.add(relativePath);
      for (const specifier of relativeImports(source)) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(relativePath), specifier));
        if (target.startsWith('../') || target.includes('node_modules/') || seen.has(target)) continue;
        next.add(target);
      }
    }
    frontier = [...next];
  }
  return [...seen].sort();
}

function readWorktreeMany(relativePaths: string[]): Map<string, string> {
  const sources = new Map<string, string>();
  for (const relativePath of relativePaths) {
    try {
      sources.set(relativePath, readFileSync(path.join(ROOT, relativePath), 'utf8'));
    } catch {
      // Not a file in this tree (a specifier that resolves elsewhere); not an input.
    }
  }
  return sources;
}

function readStagedMany(relativePaths: string[]): Map<string, string> {
  const blobs = readStagedBlobs(relativePaths);
  return new Map([...blobs].map(([relativePath, blob]) => [relativePath, blob.toString('utf8')]));
}

type StampEntry = { path: string; content: string | Buffer };
type IndexStatus = 'fresh' | 'stale' | 'unstamped';

export function stampFromEntries(entries: StampEntry[]): string {
  const hash = createHash('sha256');
  const ordered = [...entries].sort((left, right) => left.path.localeCompare(right.path));
  for (const entry of ordered) {
    hash.update(entry.path);
    hash.update('\0');
    hash.update(entry.content);
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function evaluateManifestFreshness({
  liveStamp,
  committedStamp = null,
  cacheStamp = null,
  verifiedAt = null,
  now = Date.now(),
  windowMs = MANIFEST_CACHE_WINDOW_MS,
}: {
  liveStamp: string;
  committedStamp?: string | null;
  cacheStamp?: string | null;
  verifiedAt?: string | null;
  now?: number;
  windowMs?: number;
} = { liveStamp: '' }): { ageMs: number | null; indexStatus: IndexStatus; withinWindow: boolean } {
  let indexStatus: IndexStatus = 'unstamped';
  if (committedStamp && committedStamp === liveStamp) indexStatus = 'fresh';
  else if (committedStamp) indexStatus = 'stale';

  const verifiedMs = verifiedAt ? Date.parse(verifiedAt) : Number.NaN;
  const ageMs = Number.isFinite(verifiedMs) ? now - verifiedMs : null;
  const withinWindow = indexStatus === 'fresh'
    && cacheStamp === liveStamp
    && ageMs != null
    && ageMs >= 0
    && ageMs < windowMs;

  return { ageMs, indexStatus, withinWindow };
}

async function walkIndexHtml(directory: string, results: string[] = []): Promise<string[]> {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    const relative = toPosixPath(path.relative(ROOT, absolute));
    if (isPartialInput(relative) && entry.isFile()) {
      results.push(relative);
      continue;
    }
    if (shouldIgnoreValidationPath(relative)) continue;
    if (entry.isDirectory()) {
      await walkIndexHtml(absolute, results);
      continue;
    }
    if (entry.isFile() && entry.name === 'index.html') results.push(relative);
  }
  return results;
}

/** The working tree's inputs: routes, partials, data files and the generator's module graph. */
export async function listManifestStampInputs(): Promise<string[]> {
  const pages = await walkIndexHtml(ROOT);
  return [...new Set([...pages, ...DATA_INPUTS, ...moduleGraph(readWorktreeMany)])].sort();
}

export const EXPRESSION_MANIFEST_RELATIVE = 'public/js/generated/spw-expressions.js';

/** Directories the expression harvest never reads (scripts/build-expression-manifest.mjs SKIP). */
const EXPRESSION_ROUTE_SKIP = new Set([
  'node_modules', 'dist', 'dist-vite', '.git', '.spw', '.agents', '.references', '.tmp',
  'coverage', 'tmp', 'scripts', 'src',
]);
const EXPRESSION_EXTRA_INPUTS = Object.freeze([
  'scripts/build-expression-manifest.mjs',
  'public/js/semantic/expression-query.js',
  'scripts/ts/manifest-stamp.mts',
]);

/** Whether a repo path feeds the expression manifest: a route or its harvester. The .spw canon does not (see the harvester's header). */
export function isExpressionStampInput(relativePath: string): boolean {
  if ((EXPRESSION_EXTRA_INPUTS as readonly string[]).includes(relativePath)) return true;
  const parts = relativePath.split('/');
  return parts[parts.length - 1] === 'index.html' && !parts.some((part) => part.startsWith('.') || EXPRESSION_ROUTE_SKIP.has(part));
}

async function walkFiles(directory: string, results: string[] = []): Promise<string[]> {
  let entries;
  try {
    entries = await fs.readdir(directory, { withFileTypes: true });
  } catch (error) {
    if (isEnoent(error)) return results;
    throw error;
  }
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    const relative = toPosixPath(path.relative(ROOT, absolute));
    if (entry.isDirectory()) {
      if (entry.name.startsWith('.') || EXPRESSION_ROUTE_SKIP.has(entry.name)) continue;
      await walkFiles(absolute, results);
    } else if (entry.isFile()) {
      results.push(relative);
    }
  }
  return results;
}

/** Working-tree stamp of everything the expression harvest reads. */
export async function computeExpressionSourceStamp(): Promise<string> {
  const inputs = (await walkFiles(ROOT)).filter(isExpressionStampInput);
  for (const extra of EXPRESSION_EXTRA_INPUTS) if (!inputs.includes(extra)) inputs.push(extra);
  const entries: StampEntry[] = [];
  for (const relativePath of [...new Set(inputs)].sort()) {
    try {
      entries.push({ path: relativePath, content: await readWorktree(relativePath) });
    } catch (error) {
      if (!isEnoent(error)) throw error;
    }
  }
  return stampFromEntries(entries);
}

/** The same stamp, read from the git index. */
export function computeStagedExpressionSourceStamp(): string {
  const inputs = listIndexPaths().filter(isExpressionStampInput).sort();
  const blobs = readStagedBlobs(inputs);
  return stampFromEntries(inputs.filter((relativePath) => blobs.has(relativePath))
    .map((relativePath) => ({ path: relativePath, content: blobs.get(relativePath) as Buffer })));
}

export function expressionStampFromText(text: string | null | undefined): string | null {
  return text?.match(/sourceStamp:\s*'([a-f0-9]{64})'/)?.[1] || null;
}

/**
 * Inputs as the git index holds them: tracked routes and partials, the data
 * files, and `codeInputs` (the generator's module graph read from the index).
 */
export function listStagedManifestStampInputs(indexPaths: readonly string[], codeInputs: readonly string[] = []): string[] {
  const named = new Set<string>([...DATA_INPUTS, ...codeInputs]);
  return [...new Set(indexPaths.filter((relativePath) => {
    if (named.has(relativePath)) return true;
    if (isPartialInput(relativePath)) return true;
    if (shouldIgnoreValidationPath(relativePath)) return false;
    return relativePath === 'index.html' || relativePath.endsWith('/index.html');
  }))].sort();
}

/** The staged input list, with the module graph walked through the git index. */
function stagedInputs(indexPaths: readonly string[]): string[] {
  return listStagedManifestStampInputs(indexPaths, moduleGraph(readStagedMany));
}

/** path → staged blob, read in one `git cat-file --batch` pass. */
function readStagedBlobs(relativePaths: readonly string[]): Map<string, Buffer> {
  const wanted = new Set(relativePaths);
  const listing = spawnSync('git', ['ls-files', '-s', '-z'], { cwd: ROOT, encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  if (listing.status !== 0) return new Map();
  const shaByPath = new Map<string, string>();
  for (const record of listing.stdout.toString('utf8').split('\0')) {
    const tab = record.indexOf('\t');
    if (tab < 0) continue;
    const [, sha, stage] = record.slice(0, tab).split(' ');
    const relativePath = record.slice(tab + 1);
    if (stage === '0' && wanted.has(relativePath)) shaByPath.set(relativePath, sha);
  }
  const order = [...shaByPath.keys()];
  const batch = spawnSync('git', ['cat-file', '--batch'], {
    cwd: ROOT,
    input: order.map((relativePath) => shaByPath.get(relativePath)).join('\n') + '\n',
    maxBuffer: 256 * 1024 * 1024,
  });
  const blobs = new Map<string, Buffer>();
  if (batch.status !== 0 || !batch.stdout) return blobs;
  let cursor = 0;
  for (const relativePath of order) {
    const headerEnd = batch.stdout.indexOf(0x0a, cursor);
    if (headerEnd < 0) break;
    const size = Number(batch.stdout.subarray(cursor, headerEnd).toString('utf8').split(' ')[2]);
    if (!Number.isFinite(size)) break;
    blobs.set(relativePath, batch.stdout.subarray(headerEnd + 1, headerEnd + 1 + size));
    cursor = headerEnd + 1 + size + 1;
  }
  return blobs;
}

function listIndexPaths(): string[] {
  const result = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) return [];
  return result.stdout.split('\0').filter(Boolean);
}

/** The stamp of the routes a commit would record, read from the git index. */
export function computeStagedManifestSourceStamp(inputs = stagedInputs(listIndexPaths())): string {
  const blobs = readStagedBlobs(inputs);
  return stampFromEntries(inputs.filter((relativePath) => blobs.has(relativePath))
    .map((relativePath) => ({ path: relativePath, content: blobs.get(relativePath) as Buffer })));
}

/**
 * The pre-commit decision, pure. A commit passes when the search index it
 * records was built from the routes it records, whether or not this commit is
 * the one that stages the index: an index an earlier commit already made
 * correct needs no restaging.
 */
export function evaluateStagedManifest({
  touchesInputs,
  touchesIndex,
  stagedStamp,
  indexStamp,
  movedBy = [],
}: {
  touchesInputs: boolean;
  touchesIndex: boolean;
  stagedStamp: string;
  indexStamp: string | null;
  movedBy?: readonly string[];
}): { ok: boolean; reason: string } {
  if (!touchesInputs && !touchesIndex) return { ok: true, reason: 'no manifest inputs staged' };
  if (indexStamp && indexStamp === stagedStamp) {
    return { ok: true, reason: 'the search index this commit records matches the routes it records' };
  }
  const shown = movedBy.slice(0, 4);
  const more = movedBy.length - shown.length;
  const moved = shown.length ? ` (staged inputs that move it: ${shown.join(', ')}${more > 0 ? ` and ${more} more` : ''})` : '';
  return {
    ok: false,
    reason: `the search index this commit records was not built from the routes it records${moved}; run npm run manifest:staged, which builds from what is staged and leaves other sessions' unstaged pages out, then commit again`,
  };
}

/** A stamp from the sidecar's text, else from an older index that carried it inside. */
export function recordedStamp(sidecarText: string | null | undefined, indexText: string | null | undefined): string | null {
  if (sidecarText) {
    try {
      const parsed = JSON.parse(sidecarText) as { sourceStamp?: unknown };
      if (typeof parsed.sourceStamp === 'string' && parsed.sourceStamp) return parsed.sourceStamp;
    } catch {
      // Unreadable sidecar: fall through to the index.
    }
  }
  return sourceStampFromIndexText(indexText);
}

/** The stamp the git index records for the search index. */
function stagedRecordedStamp(): string | null {
  const sidecar = gitShow(`:${SEARCH_INDEX_STAMP_RELATIVE}`);
  if (sidecar) return recordedStamp(sidecar.toString('utf8'), null);
  const index = gitShow(`:${SEARCH_INDEX_RELATIVE}`);
  return recordedStamp(null, index ? index.toString('utf8') : null);
}

/**
 * When the working tree disagrees with the committed index, say whose drift it
 * is. If the index in the git index still matches the routes in the git index,
 * the disagreement is only unstaged work (often another session's), and the
 * names are the pages it is in; their commit will be checked on its own.
 */
export async function explainManifestDrift(): Promise<{ stagedConsistent: boolean; unstaged: string[] }> {
  const indexPaths = listIndexPaths();
  const tracked = new Set(indexPaths);
  const indexStamp = stagedRecordedStamp();
  const stagedConsistent = Boolean(indexStamp) && indexStamp === computeStagedManifestSourceStamp(stagedInputs(indexPaths));
  const inputs = await listManifestStampInputs();
  const changed = spawnSync('git', ['diff', '--name-only', '-z', '--', ...inputs], { cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
  const unstaged = new Set(changed.status === 0 ? changed.stdout.split('\0').filter(Boolean) : []);
  for (const relativePath of inputs) if (!tracked.has(relativePath)) unstaged.add(relativePath);
  return { stagedConsistent, unstaged: [...unstaged].sort() };
}

async function readWorktree(relativePath: string): Promise<Buffer> {
  return fs.readFile(path.join(ROOT, relativePath));
}

function gitShow(spec: string): Buffer | null {
  const result = spawnSync('git', ['show', spec], {
    cwd: ROOT,
    encoding: 'buffer',
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0 || !result.stdout) return null;
  return result.stdout;
}

function isEnoent(error: unknown): boolean {
  return Boolean(error) && typeof error === 'object' && (error as { code?: string }).code === 'ENOENT';
}

export async function computeManifestSourceStamp({
  readFile = readWorktree,
}: { readFile?: (relativePath: string) => Promise<string | Buffer> } = {}): Promise<string> {
  const inputs = await listManifestStampInputs();
  const entries: StampEntry[] = [];
  for (const relativePath of inputs) {
    try {
      entries.push({ path: relativePath, content: await readFile(relativePath) });
    } catch (error) {
      if (isEnoent(error)) continue;
      throw error;
    }
  }
  return stampFromEntries(entries);
}

export function sourceStampFromIndexText(text: string | null | undefined): string | null {
  if (!text) return null;
  try {
    const parsed = JSON.parse(text) as { sourceStamp?: unknown };
    return typeof parsed.sourceStamp === 'string' && parsed.sourceStamp ? parsed.sourceStamp : null;
  } catch {
    return null;
  }
}

export async function readCommittedSourceStamp(): Promise<string | null> {
  const read = async (file: string): Promise<string | null> => {
    try {
      return await fs.readFile(file, 'utf8');
    } catch (error) {
      if (isEnoent(error)) return null;
      throw error;
    }
  };
  const sidecar = await read(SEARCH_INDEX_STAMP_PATH);
  return recordedStamp(sidecar, sidecar ? null : await read(SEARCH_INDEX_PATH));
}

export async function readManifestCacheStamp(): Promise<{ sourceStamp: string | null; verifiedAt: string | null }> {
  try {
    const parsed = JSON.parse(await fs.readFile(MANIFEST_STAMP_PATH, 'utf8')) as {
      sourceStamp?: unknown;
      verifiedAt?: unknown;
    };
    return {
      sourceStamp: typeof parsed.sourceStamp === 'string' ? parsed.sourceStamp : null,
      verifiedAt: typeof parsed.verifiedAt === 'string' ? parsed.verifiedAt : null,
    };
  } catch {
    return { sourceStamp: null, verifiedAt: null };
  }
}

export async function writeManifestCacheStamp(sourceStamp: string, verifiedAt = new Date().toISOString()): Promise<void> {
  await fs.mkdir(path.dirname(MANIFEST_STAMP_PATH), { recursive: true });
  await fs.writeFile(MANIFEST_STAMP_PATH, `${JSON.stringify({ sourceStamp, verifiedAt })}\n`, 'utf8');
}

export async function inspectManifestStamp(now = Date.now()) {
  const liveStamp = await computeManifestSourceStamp();
  const committedStamp = await readCommittedSourceStamp();
  const cache = await readManifestCacheStamp();
  const freshness = evaluateManifestFreshness({
    liveStamp,
    committedStamp,
    cacheStamp: cache.sourceStamp,
    verifiedAt: cache.verifiedAt,
    now,
  });
  return { ...freshness, cacheStamp: cache.sourceStamp, committedStamp, liveStamp, verifiedAt: cache.verifiedAt };
}

function stagedNames(): string[] {
  const result = spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=ACMR'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (result.status !== 0) return [];
  return result.stdout.split('\n').map((line) => line.trim()).filter(Boolean);
}

/** Whether a staged path could be an input at all; most commits stage none and skip the walk. */
function mayBeInput(relativePath: string): boolean {
  return relativePath.endsWith('index.html')
    || isPartialInput(relativePath)
    || /\.(?:m?js|cjs)$/.test(relativePath);
}

export async function checkStagedManifestStamp(): Promise<{ ok: boolean; reason: string }> {
  const staged = new Set(stagedNames());
  const touchesIndex = staged.has(SEARCH_INDEX_RELATIVE) || staged.has(SEARCH_INDEX_STAMP_RELATIVE);
  let movedBy: string[] = [];
  let inputs: string[] = [];
  if (touchesIndex || [...staged].some(mayBeInput)) {
    inputs = stagedInputs(listIndexPaths());
    movedBy = inputs.filter((relativePath) => staged.has(relativePath));
  }
  const touchesInputs = movedBy.length > 0;
  let search: { ok: boolean; reason: string };
  if (!touchesInputs && !touchesIndex) {
    search = evaluateStagedManifest({ touchesInputs, touchesIndex, stagedStamp: '', indexStamp: null });
  } else {
    search = evaluateStagedManifest({
      touchesInputs,
      touchesIndex,
      stagedStamp: computeStagedManifestSourceStamp(inputs),
      indexStamp: stagedRecordedStamp(),
      movedBy,
    });
  }
  if (!search.ok) return search;

  // The expression manifest answers to the same rule, over routes, the .spw canon, and its harvester.
  const touchesExpressionInputs = [...staged].some(isExpressionStampInput);
  const touchesExpressions = staged.has(EXPRESSION_MANIFEST_RELATIVE);
  if (!touchesExpressionInputs && !touchesExpressions) return search;
  const recorded = expressionStampFromText(gitShow(`:${EXPRESSION_MANIFEST_RELATIVE}`)?.toString('utf8'));
  if (!recorded) return search; // unstamped until its first staged build; the index still answers.
  if (recorded === computeStagedExpressionSourceStamp()) {
    return { ok: true, reason: `${search.reason}; so does the expression manifest` };
  }
  return {
    ok: false,
    reason: 'the expression manifest this commit records was not built from the routes and .spw files it records; run npm run manifest:staged',
  };
}
