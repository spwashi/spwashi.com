import path from 'node:path';
import process from 'node:process';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { promises as fs } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build as rolldownBuild, type OutputChunk } from 'rolldown';
import { minifySync } from 'rolldown/utils';
import { resolvePublicSpecifier } from '../../lib/resolve-public-specifier.mjs';
import { cssForDelivery } from '../css-delivery.mjs';

import {
  assertPwaContract,
  collectOfflineDocumentDependencies,
  formatPwaContractSummary,
  injectBuildPrecacheAssets,
} from '../pwa-contracts.mjs';
import {
  assertSafeOutputDir,
  checkImageRedundancy,
  copyRepo,
  countFiles,
  createLogger,
  DEFAULT_OUT_DIR,
  listFilesRecursive,
  listSourceRepoPaths,
  logDuplicateImages,
  parseArgs,
  parsePositiveInteger,
  printHelp,
  relRepo,
  rmrf,
  runNodeScript,
  writeNoJekyll,
  ROOT_DIR,
} from './ops.mjs';
import { isErrnoCode, toPosixPath } from '../shared/build-topology.mjs';
import type { BuildLogger } from './types.mjs';

/** Folding a cycle can close another; a few passes settle the graphs this site makes. */
const MAX_FOLD_ROUNDS = 4;

function fingerprint(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex').slice(0, 10);
}

type AssetRewrite = {
  source: string;
  original: string;
  targetDir: string;
  targetBase: string;
  extension: string;
  chunk: string;
};

type AssetManifest = {
  fingerprinted: boolean;
  assets: Record<string, string>;
  chunks: Record<string, string[]>;
  boot: RuntimeBootManifest;
  modulePacks: Record<string, ModulePackManifest>;
  /** Chunk groups that still import each other after folding. Empty is the contract. */
  chunkCycles: string[][];
};

type CatalogDefinitionForBuild = {
  id: string;
  when?: string;
  timingChunk?: string;
  timingArc?: string;
  debugOnly?: boolean;
  describes?: string;
  updates?: unknown;
  load?: () => Promise<unknown>;
};

type SemanticPackPlan = {
  id: string;
  chunkName: string;
  when: string;
  timingChunk: string | null;
  moduleIds: string[];
  describes: string[];
  updates: string[];
  entryPaths: string[];
};

type SemanticModulePlan = {
  packs: SemanticPackPlan[];
  chunkNameByEntryPath: Map<string, string>;
};

type ModulePackManifest = {
  href: string;
  when: string;
  timingChunk: string | null;
  modules: string[];
  describes: string[];
  updates: string[];
  imports: string[];
  dynamicImports: string[];
  bytes: number;
  gzipBytes: number;
  /** The pack whose chunk carries this one, when a chunk cycle folded them together. */
  foldedInto?: string;
};

type RuntimeBootManifest = {
  hrefs: string[];
  bytes: number;
  gzipBytes: number;
};

type RuntimeBundleResult = {
  boot: RuntimeBootManifest;
  emittedHrefs: string[];
  modulePacks: Record<string, ModulePackManifest>;
  chunkCycles: string[][];
  bytes: number;
  ms: number;
};

async function prepareServiceWorkerPrecache(outDir: string): Promise<string[]> {
  const offlinePath = path.join(outDir, 'offline', 'index.html');
  const workerPath = path.join(outDir, 'sw.js');
  const offlineHtml = await fs.readFile(offlinePath, 'utf8');
  const workerSource = await fs.readFile(workerPath, 'utf8');
  const dependencies = collectOfflineDocumentDependencies(offlineHtml);
  const output = injectBuildPrecacheAssets(workerSource, dependencies);
  await fs.writeFile(workerPath, output, 'utf8');
  return dependencies;
}

function toPublicHref(outDir: string, filePath: string): string {
  return `/public/${toPosixPath(path.relative(path.join(outDir, 'public'), filePath))}`;
}

function slugifyChunkName(value: string): string {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'module';
}

function normalizeModuleId(moduleId: string): string {
  return path.resolve(String(moduleId || '').split('?')[0].split('#')[0]);
}

function extractCatalogLoadSpecifier(load: CatalogDefinitionForBuild['load']): string {
  if (typeof load !== 'function') return '';
  const source = Function.prototype.toString.call(load);
  return source.match(/import\s*\(\s*(['"`])([^'"`]+)\1\s*\)/)?.[2] || '';
}

function resolveCatalogEntryPath(outDir: string, specifier: string): string {
  return resolvePublicSpecifier(specifier, outDir)
    || path.resolve(path.join(outDir, 'public/js/runtime/catalog'), specifier);
}

/**
 * Transport names follow the catalog's existing arrival vocabulary. Broad
 * demand lanes stay module-addressed so one visible feature cannot pull every
 * other visible feature into the same response. Immediate, idle, and settled
 * definitions intentionally share packs because their schedule already spends
 * them together.
 */
export function semanticPackIdForDefinition(definition: CatalogDefinitionForBuild): string {
  const when = String(definition.when || 'immediate');
  // A module that mounts only under a debug posture is addressed by itself,
  // so the packs every reader downloads do not carry it.
  if (definition.debugOnly || definition.timingArc === 'enhance-debug') {
    return `debug-${slugifyChunkName(definition.id)}`;
  }
  if (when === 'immediate') return 'foundation';
  if (when === 'idle') return definition.timingChunk ? String(definition.timingChunk) : 'idle-default';
  if (when === 'settled') return 'settled';
  return `${slugifyChunkName(when)}-${slugifyChunkName(definition.id)}`;
}

export function createSemanticModulePlan(
  definitions: CatalogDefinitionForBuild[],
  outDir: string,
): SemanticModulePlan {
  const entriesByPath = new Map<string, CatalogDefinitionForBuild[]>();

  for (const definition of definitions) {
    if (!definition?.id) continue;
    const specifier = extractCatalogLoadSpecifier(definition.load);
    if (!specifier) continue;
    const entryPath = normalizeModuleId(resolveCatalogEntryPath(outDir, specifier));
    const entries = entriesByPath.get(entryPath) || [];
    entries.push(definition);
    entriesByPath.set(entryPath, entries);
  }

  const packsById = new Map<string, SemanticPackPlan>();
  const chunkNameByEntryPath = new Map<string, string>();

  for (const [entryPath, entries] of entriesByPath) {
    const proposed = [...new Set(entries.map(semanticPackIdForDefinition))];
    const whens = [...new Set(entries.map((entry) => String(entry.when || 'immediate')))];
    const packId = proposed.length === 1
      ? proposed[0]
      : `${slugifyChunkName(whens.join('-'))}-${entries.map((entry) => slugifyChunkName(entry.id)).join('-')}`;
    const chunkName = `spw-${slugifyChunkName(packId)}`;
    const existing = packsById.get(packId) || {
      id: packId,
      chunkName,
      when: whens.length === 1 ? whens[0] : whens.join('|'),
      timingChunk: entries.every((entry) => entry.timingChunk === entries[0]?.timingChunk)
        ? (entries[0]?.timingChunk || null)
        : null,
      moduleIds: [],
      describes: [],
      updates: [],
      entryPaths: [],
    };

    existing.entryPaths.push(entryPath);
    for (const entry of entries) {
      existing.moduleIds.push(entry.id);
      if (entry.describes) existing.describes.push(String(entry.describes));
      const updates = Array.isArray(entry.updates) ? entry.updates : (entry.updates ? [entry.updates] : []);
      existing.updates.push(...updates.map((value) => String(value)));
    }

    packsById.set(packId, existing);
    chunkNameByEntryPath.set(entryPath, chunkName);
  }

  const packs = [...packsById.values()]
    .map((pack) => ({
      ...pack,
      moduleIds: [...new Set(pack.moduleIds)].sort(),
      describes: [...new Set(pack.describes)].sort(),
      updates: [...new Set(pack.updates)].sort(),
      entryPaths: [...new Set(pack.entryPaths)].sort(),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  return { packs, chunkNameByEntryPath };
}

/**
 * A pack that takes only its entry leaves the entry's private dependencies in
 * the chunk rolldown makes for the dynamic import. Pack and chunk then import
 * each other, and whichever runs first reads the other before it exists.
 * Discovery already groups an entry with the modules that travel only with
 * it, so those modules join the entry's pack. A discovery chunk whose entries
 * belong to two packs is left to rolldown.
 */
export function assignPackCompanions(
  chunkNameByEntryPath: Map<string, string>,
  discoveryChunks: Array<{ moduleIds: string[] }>,
): Map<string, string> {
  const assigned = new Map(chunkNameByEntryPath);
  for (const chunk of discoveryChunks) {
    const moduleIds = chunk.moduleIds.map(normalizeModuleId);
    const packs = new Set<string>();
    for (const moduleId of moduleIds) {
      const pack = chunkNameByEntryPath.get(moduleId);
      if (pack) packs.add(pack);
    }
    if (packs.size !== 1) continue;
    const [pack] = [...packs];
    for (const moduleId of moduleIds) {
      if (!assigned.has(moduleId)) assigned.set(moduleId, pack);
    }
  }
  return assigned;
}

/**
 * Groups of chunks that import each other, by static import. An acyclic
 * module graph can still be cut into a cyclic chunk graph, and a cycle makes
 * load order decide whether a module reads an initialised binding.
 */
export function findChunkCycles(
  chunks: Array<{ fileName: string; imports: string[] }>,
): string[][] {
  const edges = new Map(chunks.map((chunk) => [chunk.fileName, chunk.imports]));
  const index = new Map<string, number>();
  const low = new Map<string, number>();
  const stack: string[] = [];
  const onStack = new Set<string>();
  const cycles: string[][] = [];
  let next = 0;

  const visit = (fileName: string) => {
    index.set(fileName, next);
    low.set(fileName, next);
    next += 1;
    stack.push(fileName);
    onStack.add(fileName);
    for (const target of edges.get(fileName) || []) {
      if (!edges.has(target)) continue;
      if (!index.has(target)) {
        visit(target);
        low.set(fileName, Math.min(low.get(fileName)!, low.get(target)!));
      } else if (onStack.has(target)) {
        low.set(fileName, Math.min(low.get(fileName)!, index.get(target)!));
      }
    }
    if (low.get(fileName) !== index.get(fileName)) return;
    const group: string[] = [];
    let member = '';
    do {
      member = stack.pop()!;
      onStack.delete(member);
      group.push(member);
    } while (member !== fileName);
    if (group.length > 1 || (edges.get(fileName) || []).includes(fileName)) cycles.push(group.sort());
  };

  for (const fileName of edges.keys()) {
    if (!index.has(fileName)) visit(fileName);
  }
  return cycles.sort((left, right) => left[0].localeCompare(right[0]));
}

/** Earlier arrivals host a fold: the pack a page already spends first carries the rest. */
function packArrivalRank(pack: Pick<SemanticPackPlan, 'when'>): number {
  if (pack.when === 'immediate') return 0;
  if (pack.when === 'idle') return 1;
  if (pack.when === 'settled') return 2;
  return 3;
}

/**
 * Chunks that import each other always load together, so one chunk can carry
 * them at no cost in transport. Each cycle folds into the pack in it that
 * arrives first. A cycle that touches the boot closure, or holds no pack, is
 * left alone and stays a warning: folding it would move boot code into a
 * deferred pack or the reverse.
 */
export function foldChunkCycles(
  cycles: string[][],
  chunks: Array<{ fileName: string; name: string; moduleIds: string[] }>,
  packs: Array<Pick<SemanticPackPlan, 'chunkName' | 'when'>>,
  packNameByModuleId: Map<string, string>,
  bootFileNames: Set<string> = new Set(),
): { packNameByModuleId: Map<string, string>; folds: Array<{ host: string; members: string[] }> } {
  const chunkByFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const packByChunkName = new Map(packs.map((pack) => [pack.chunkName, pack]));
  const next = new Map(packNameByModuleId);
  const folds: Array<{ host: string; members: string[] }> = [];

  for (const cycle of cycles) {
    if (cycle.some((fileName) => bootFileNames.has(fileName))) continue;
    const members = cycle.map((fileName) => chunkByFile.get(fileName)).filter((chunk) => chunk != null);
    const hosts = members
      .filter((chunk) => packByChunkName.has(chunk.name))
      .sort((left, right) => (
        packArrivalRank(packByChunkName.get(left.name)!) - packArrivalRank(packByChunkName.get(right.name)!)
        || left.name.localeCompare(right.name)
      ));
    if (!hosts.length) continue;
    const host = hosts[0].name;
    for (const chunk of members) {
      for (const moduleId of chunk.moduleIds) next.set(normalizeModuleId(moduleId), host);
    }
    folds.push({ host, members: members.map((chunk) => chunk.name).filter((name) => name !== host).sort() });
  }

  return { packNameByModuleId: next, folds };
}

/** The module imports that hold a chunk cycle together, so a warning names what to move. */
export function describeCycleEdges(
  cycle: string[],
  chunkByModuleId: Map<string, string>,
  importsByModuleId: Map<string, string[]>,
): Array<{ from: string; fromChunk: string; to: string; toChunk: string }> {
  const members = new Set(cycle);
  const edges: Array<{ from: string; fromChunk: string; to: string; toChunk: string }> = [];
  for (const [from, imports] of importsByModuleId) {
    const fromChunk = chunkByModuleId.get(from);
    if (!fromChunk || !members.has(fromChunk)) continue;
    for (const to of imports) {
      const toChunk = chunkByModuleId.get(to);
      if (!toChunk || toChunk === fromChunk || !members.has(toChunk)) continue;
      edges.push({ from, fromChunk, to, toChunk });
    }
  }
  return edges.sort((left, right) => left.from.localeCompare(right.from) || left.to.localeCompare(right.to));
}

let publicImportHookReady: Promise<void> | null = null;

/**
 * Catalog/runtime modules use browser-absolute `/public/…` specifiers.
 * Tests already register scripts/lib/public-import-hooks.mjs; the site
 * bundler must too, or Node resolves those to file:///public/….
 */
function ensurePublicImportHook(): Promise<void> {
  if (!publicImportHookReady) {
    publicImportHookReady = import(
      pathToFileURL(path.join(ROOT_DIR, 'scripts/lib/register-public-imports.mjs')).href
    ).then(() => undefined);
  }
  return publicImportHookReady;
}

async function loadCatalogDefinitionsForBuild(): Promise<CatalogDefinitionForBuild[]> {
  await ensurePublicImportHook();
  const catalogUrl = pathToFileURL(path.join(ROOT_DIR, 'public/js/runtime/catalog/index.js')).href;
  try {
    const catalog = await import(catalogUrl) as { MODULE_DEFS?: CatalogDefinitionForBuild[] };
    return catalog.MODULE_DEFS || [];
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
    const url = error && typeof error === 'object' && 'url' in error
      ? String((error as { url?: unknown }).url)
      : '';
    if (code === 'ERR_MODULE_NOT_FOUND' && url.includes('/public/')) {
      throw new Error(
        `[build] catalog import failed (${url}). Node must register scripts/lib/register-public-imports.mjs before loading public/js — npm run build:site:run already does.`,
        { cause: error },
      );
    }
    throw error;
  }
}

type DiscoveryChunkSnapshot = {
  fileName: string;
  isEntry: boolean;
  imports: string[];
  moduleIds: string[];
};

type BundledChunkSnapshot = {
  fileName: string;
  name: string;
  isEntry: boolean;
  imports: string[];
  dynamicImports: string[];
  moduleIds: string[];
  code: string;
};

async function runPool<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<void>,
): Promise<void> {
  if (!items.length) return;
  const concurrency = Math.max(1, Math.min(limit, items.length));
  let cursor = 0;
  async function runWorker(): Promise<void> {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      const item = items[index];
      if (item !== undefined) await worker(item, index);
    }
  }
  await Promise.all(Array.from({ length: concurrency }, () => runWorker()));
}

export function collectStaticChunkClosure<
  T extends { fileName: string; isEntry: boolean; imports: string[] },
>(chunks: T[]): T[] {
  const chunksByFile = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const entry = chunks.find((chunk) => chunk.isEntry);
  if (!entry) return [];

  const closure: T[] = [];
  const visited = new Set<string>();
  const visit = (fileName: string) => {
    if (visited.has(fileName)) return;
    visited.add(fileName);
    const chunk = chunksByFile.get(fileName);
    if (!chunk) return;
    closure.push(chunk);
    chunk.imports.forEach(visit);
  };

  visit(entry.fileName);
  return closure;
}

function createPublicJsResolvePlugin(outDir: string) {
  return {
    name: 'public-js-root',
    resolveId(id: string) {
      return resolvePublicSpecifier(id, outDir);
    },
  };
}

const RELATIVE_ASSET_URL = /new URL\(\s*(['"`])(\.{1,2}\/[^'"`]+)\1\s*,\s*import\.meta\.url\s*\)/g;

/**
 * A module may name its data from where it stands, `new URL('../../../data/x.json',
 * import.meta.url)`, so it works on another origin too. A pack stands
 * somewhere else, and the same steps up lead out of the site. Before a module
 * goes into a pack its address is written from the root; the origin still
 * comes from the running script.
 */
export function rootAssetUrls(code: string, modulePath: string, outDir: string): string {
  return code.replace(RELATIVE_ASSET_URL, (_, quote: string, relative: string) => {
    const target = path.posix.join('/', path.relative(outDir, path.dirname(modulePath)).split(path.sep).join('/'), relative);
    return `new URL(${quote}${target}${quote}, import.meta.url)`;
  });
}

function createAssetUrlPlugin(outDir: string) {
  return {
    name: 'asset-urls-from-root',
    transform(code: string, id: string) {
      if (!code.includes('import.meta.url')) return null;
      const rooted = rootAssetUrls(code, id.split('?')[0], outDir);
      return rooted === code ? null : { code: rooted, map: null };
    },
  };
}

/**
 * Bundle the static site.js graph. Catalog import() targets stay external as
 * /public/js/… specifiers so extractDynamicImportSpecifier and leftover
 * per-file minify keep working.
 */
async function bundleSiteRuntimeGraph(
  outDir: string,
  logger: BuildLogger,
): Promise<RuntimeBundleResult> {
  const jsRoot = path.join(outDir, 'public/js');
  const entry = path.join(jsRoot, 'site.js');
  const startedAt = Date.now();
  const definitions = await loadCatalogDefinitionsForBuild();
  const sharedOptions = {
    input: entry,
    cwd: outDir,
    makeAbsoluteExternalsRelative: false,
    preserveEntrySignatures: 'allow-extension' as const,
    plugins: [createPublicJsResolvePlugin(outDir), createAssetUrlPlugin(outDir)],
  };
  const sharedOutput = {
    format: 'es' as const,
    minify: true,
    sourcemap: false,
    // Off deliberately. Strict order wraps every module in a lazy `init_x()`
    // held in a `var`, and the semantic groups below once handed rolldown
    // chunk graphs with cycles in them even though the module graph has none.
    // A `var` binding is not hoisted like a function declaration, so the first
    // chunk into a cycle called an initializer that was still undefined and
    // every module mount after it died on `is not a function`. Native ESM
    // ordering is already correct for an acyclic module graph, which this
    // one is; the wrappers were buying nothing and costing the runtime. The
    // cut into packs is now folded until it has no cycles either (below).
    strictExecutionOrder: false,
    entryFileNames: 'site.js',
    chunkFileNames: '[name]-[hash].js',
  };

  // First discover the static closure without manual groups. A catalog target
  // that is already resident through a static import cannot truthfully be a
  // deferred pack; assigning it to one would pull that whole pack into boot.
  // Copy plain JS metadata. Rolldown 1.4 reports its native output's memory to
  // the garbage collector itself, so the output is freed once nothing holds it.
  let discoveryChunks: DiscoveryChunkSnapshot[] = [];
  {
    const discovery = await rolldownBuild({
      ...sharedOptions,
      write: false,
      output: {
        ...sharedOutput,
        minify: false,
      },
    });
    discoveryChunks = discovery.output
      .filter((output): output is OutputChunk => output.type === 'chunk')
      .map((chunk) => ({
        fileName: chunk.fileName,
        isEntry: chunk.isEntry,
        imports: [...chunk.imports],
        moduleIds: [...chunk.moduleIds],
      }));
  }
  const residentModuleIds = new Set(
    collectStaticChunkClosure(discoveryChunks)
      .flatMap((chunk) => chunk.moduleIds)
      .map(normalizeModuleId),
  );
  const deferredDefinitions = definitions.filter((definition) => {
    const specifier = extractCatalogLoadSpecifier(definition.load);
    if (!specifier) return false;
    return !residentModuleIds.has(normalizeModuleId(resolveCatalogEntryPath(outDir, specifier)));
  });
  const semanticPlan = createSemanticModulePlan(deferredDefinitions, outDir);
  let packNameByModuleId = assignPackCompanions(semanticPlan.chunkNameByEntryPath, discoveryChunks);
  discoveryChunks = [];
  const importsByModuleId = new Map<string, string[]>();
  const bundleWithPacks = async (packNames: Map<string, string>): Promise<BundledChunkSnapshot[]> => {
    const result = await rolldownBuild({
      ...sharedOptions,
      plugins: [
        ...sharedOptions.plugins,
        {
          name: 'static-import-ledger',
          moduleParsed(info: { id: string; importedIds: readonly string[] }) {
            importsByModuleId.set(normalizeModuleId(info.id), info.importedIds.map(normalizeModuleId));
          },
        },
      ],
      write: false,
      output: {
        ...sharedOutput,
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [{
            name(moduleId) {
              return packNames.get(normalizeModuleId(moduleId)) || null;
            },
            entriesAware: false,
          }],
        },
      },
    });
    return result.output
      .filter((output): output is OutputChunk => output.type === 'chunk')
      .map((chunk) => ({
        fileName: chunk.fileName,
        name: chunk.name,
        isEntry: chunk.isEntry,
        imports: [...chunk.imports],
        dynamicImports: [...chunk.dynamicImports],
        moduleIds: [...chunk.moduleIds],
        code: chunk.code,
      }));
  };

  // The module graph has no cycles; a cut of it into packs can. Fold each
  // cycle into one pack and cut again, until the chunk graph is a DAG too.
  let chunks = await bundleWithPacks(packNameByModuleId);
  let chunkCycles = findChunkCycles(chunks);
  const folds: Array<{ host: string; members: string[] }> = [];
  for (let round = 0; chunkCycles.length && round < MAX_FOLD_ROUNDS; round += 1) {
    const bootFileNames = new Set(collectStaticChunkClosure(chunks).map((chunk) => chunk.fileName));
    const folded = foldChunkCycles(chunkCycles, chunks, semanticPlan.packs, packNameByModuleId, bootFileNames);
    if (!folded.folds.length) break;
    folds.push(...folded.folds);
    packNameByModuleId = folded.packNameByModuleId;
    chunks = await bundleWithPacks(packNameByModuleId);
    chunkCycles = findChunkCycles(chunks);
  }
  for (const fold of folds) {
    logger.info(`[build] folded ${fold.members.join(', ')} into ${fold.host}: they import each other and load together`);
  }
  const emittedHrefs: string[] = [];
  let bytes = 0;
  for (const chunk of chunks) {
    const target = path.join(jsRoot, path.basename(chunk.fileName));
    const content = Buffer.from(chunk.code);
    bytes += content.length;
    await fs.writeFile(target, content);
    emittedHrefs.push(toPublicHref(outDir, target));
  }

  emittedHrefs.sort();
  const bootChunks = collectStaticChunkClosure(chunks);
  const boot: RuntimeBootManifest = {
    hrefs: bootChunks.map((chunk) => `/public/js/${path.basename(chunk.fileName)}`).sort(),
    bytes: bootChunks.reduce((total, chunk) => total + Buffer.byteLength(chunk.code), 0),
    gzipBytes: bootChunks.reduce((total, chunk) => total + gzipSync(chunk.code).length, 0),
  };

  const chunksByName = new Map(chunks.map((chunk) => [chunk.name, chunk]));
  const chunkByModuleId = new Map<string, BundledChunkSnapshot>();
  for (const chunk of chunks) {
    for (const moduleId of chunk.moduleIds) chunkByModuleId.set(normalizeModuleId(moduleId), chunk);
  }
  const packIdByChunkName = new Map(semanticPlan.packs.map((pack) => [pack.chunkName, pack.id]));
  const modulePacks: Record<string, ModulePackManifest> = {};
  for (const pack of semanticPlan.packs) {
    // A folded pack has no chunk of its own name; its entry says where it went.
    const chunk = chunksByName.get(pack.chunkName) || chunkByModuleId.get(pack.entryPaths[0]);
    if (!chunk) continue;
    const foldedInto = chunk.name === pack.chunkName ? null : packIdByChunkName.get(chunk.name) || null;
    modulePacks[pack.id] = {
      ...(foldedInto ? { foldedInto } : {}),
      href: `/public/js/${path.basename(chunk.fileName)}`,
      when: pack.when,
      timingChunk: pack.timingChunk,
      modules: pack.moduleIds,
      describes: pack.describes,
      updates: pack.updates,
      imports: chunk.imports.map((value) => `/public/js/${path.basename(value)}`).sort(),
      dynamicImports: chunk.dynamicImports.map((value) => `/public/js/${path.basename(value)}`).sort(),
      bytes: Buffer.byteLength(chunk.code),
      gzipBytes: gzipSync(chunk.code).length,
    };
  }

  for (const cycle of chunkCycles) {
    logger.warn(`[build] chunk cycle: ${cycle.map((fileName) => path.basename(fileName)).join(' <-> ')}`);
    const fileByModuleId = new Map([...chunkByModuleId].map(([moduleId, chunk]) => [moduleId, chunk.fileName]));
    for (const edge of describeCycleEdges(cycle, fileByModuleId, importsByModuleId)) {
      logger.warn(`[build]   ${path.relative(jsRoot, edge.from)} (${path.basename(edge.fromChunk)}) imports ${path.relative(jsRoot, edge.to)} (${path.basename(edge.toChunk)})`);
    }
  }

  const ms = Date.now() - startedAt;
  logger.info(
    `[build] bundled site runtime graph: boot=${boot.hrefs.join(', ') || '(none)'} `
    + `packs=${Object.keys(modulePacks).length} chunks=${chunks.length} cycles=${chunkCycles.length} `
    + `(${bytes} bytes total, ${boot.bytes} boot, ${ms}ms)`,
  );
  return {
    boot,
    emittedHrefs,
    modulePacks,
    chunkCycles: chunkCycles.map((cycle) => cycle.map((fileName) => path.basename(fileName))),
    bytes,
    ms,
  };
}

const SITE_SCRIPT_RE = /(<script\b[^>]*\bsrc=["']\/public\/js\/site\.js["'][^>]*>\s*<\/script>)/i;

async function injectBootModulePreloads(outDir: string, hrefs: string[]): Promise<number> {
  const extra = hrefs.filter((href) => href !== '/public/js/site.js');
  if (!extra.length) return 0;

  const links = extra
    .map((href) => `    <link href="${href}" rel="modulepreload" data-spw-boot-chunk="true" />`)
    .join('\n');
  const files = (await listFilesRecursive(outDir)).filter((file) => file.endsWith('.html'));
  let changed = 0;
  await runPool(files, 16, async (file) => {
    const source = await fs.readFile(file, 'utf8');
    if (!SITE_SCRIPT_RE.test(source) || source.includes('data-spw-boot-chunk="true"')) return;
    const output = source.replace(SITE_SCRIPT_RE, `${links}\n    $1`);
    if (output === source) return;
    await fs.writeFile(file, output, 'utf8');
    changed += 1;
  });
  return changed;
}

/**
 * Delivery form of every dist/public/css sheet: comments and indentation out,
 * rules untouched. Committed CSS keeps its prose; see css-delivery.mts.
 */
async function stripPublicCssComments(
  outDir: string,
  logger: BuildLogger,
): Promise<{ files: number; beforeBytes: number; afterBytes: number }> {
  const cssFiles = (await listFilesRecursive(path.join(outDir, 'public/css'))).filter((file) => file.endsWith('.css'));
  let beforeBytes = 0;
  let afterBytes = 0;

  await runPool(cssFiles, 16, async (file) => {
    const source = await fs.readFile(file, 'utf8');
    const output = cssForDelivery(source);
    beforeBytes += Buffer.byteLength(source, 'utf8');
    afterBytes += Buffer.byteLength(output, 'utf8');
    if (output !== source) await fs.writeFile(file, output, 'utf8');
  });

  logger.info(
    `[build] stripped comments from ${cssFiles.length} css files: ${beforeBytes} → ${afterBytes} bytes `
    + `(${beforeBytes ? ((afterBytes / beforeBytes) * 100).toFixed(1) : '0'}%)`,
  );
  return { files: cssFiles.length, beforeBytes, afterBytes };
}

/**
 * Minify one browser ES module in-memory via Oxc without instantiating a full
 * Rolldown bundler, module graph, or native chunk handle per file. Relative
 * and /public/ import specifiers pass through untouched.
 */
export function minifyPublicJsModuleSource(filePath: string, sourceText: string): string {
  const result = minifySync(filePath, sourceText, {
    module: true,
    sourcemap: false,
  });
  if (result.errors.length) {
    const detail = result.errors.map((error) => error.message).join('; ');
    throw new Error(`[build] failed to minify ${filePath}: ${detail}`);
  }
  return result.code;
}

/**
 * Per-file minify of leftover dist/public/js modules (catalog import()
 * targets and other non-boot files). The static site.js graph is bundled
 * separately and skipped here.
 */
async function minifyPublicJsModules(
  outDir: string,
  logger: BuildLogger,
  skipFiles: Iterable<string> = [],
): Promise<{ files: number; beforeBytes: number; afterBytes: number; ms: number }> {
  const jsRoot = path.join(outDir, 'public/js');
  const skip = new Set(
    [...skipFiles].map((value) => resolvePublicSpecifier(value, outDir) || value),
  );
  const allFiles = await listFilesRecursive(jsRoot);
  const jsFiles = allFiles.filter((file) => file.endsWith('.js') && !skip.has(file));
  const startedAt = Date.now();
  let beforeBytes = 0;
  let afterBytes = 0;

  await runPool(jsFiles, 8, async (filePath) => {
    const source = await fs.readFile(filePath, 'utf8');
    beforeBytes += Buffer.byteLength(source, 'utf8');
    const minified = Buffer.from(minifyPublicJsModuleSource(filePath, source), 'utf8');
    afterBytes += minified.length;
    await fs.writeFile(filePath, minified);
  });

  const ms = Date.now() - startedAt;
  logger.info(
    `[build] minified ${jsFiles.length} leftover js modules: ${beforeBytes} → ${afterBytes} bytes `
    + `(${beforeBytes ? ((afterBytes / beforeBytes) * 100).toFixed(1) : '0'}%) in ${ms}ms`,
  );
  return { files: jsFiles.length, beforeBytes, afterBytes, ms };
}

/**
 * Which pieces are about to stop holding the bytes they were named for.
 *
 * The bundler names each piece by its contents, and the site script is renamed
 * after that. A piece that imports it is then edited under a name that still
 * vouches for the old bytes, so a cache can pair yesterday's piece with
 * today's page, and the page runs the whole site twice. Whatever imports such
 * a piece has to move with it.
 */
export function piecesToRename(pieces: ReadonlyMap<string, string>, renamed: Iterable<string>): string[] {
  const moving = new Set(renamed);
  const found = new Set<string>();
  for (let grew = true; grew;) {
    grew = false;
    for (const [name, code] of pieces) {
      if (moving.has(name) || ![...moving].some((other) => code.includes(`./${other}`))) continue;
      moving.add(name);
      found.add(name);
      grew = true;
    }
  }
  return [...found].sort();
}

/** Any mention of a script that sits in public/js: from the root, or beside it. */
const SCRIPT_MENTION_RE = /(\/public\/js\/|\.\/)([\w.-]+\.js)/g;

async function hashAndRewritePublicAssets(
  outDir: string,
  options: { fingerprintAssets: boolean },
  runtimeBundle: Pick<RuntimeBundleResult, 'boot' | 'emittedHrefs' | 'modulePacks' | 'chunkCycles'>,
): Promise<AssetManifest> {
  const assetMap: Record<string, string> = {};
  const chunkMap = new Map<string, string[]>();
  const rewrites: AssetRewrite[] = [
    {
      source: path.join(outDir, 'public/css/style.css'),
      original: '/public/css/style.css',
      targetDir: path.join(outDir, 'public/css'),
      targetBase: 'style',
      extension: '.css',
      chunk: 'shell-css',
    },
    {
      source: path.join(outDir, 'public/js/site.js'),
      original: '/public/js/site.js',
      targetDir: path.join(outDir, 'public/js'),
      targetBase: 'site',
      extension: '.js',
      chunk: 'site-runtime',
    },
  ];

  const jsRoot = path.join(outDir, 'public/js');
  try {
    const bootFiles = (await fs.readdir(jsRoot)).filter((name) => /^boot-.+\.js$/.test(name));
    for (const name of bootFiles) {
      rewrites.push({
        source: path.join(jsRoot, name),
        original: `/public/js/${name}`,
        targetDir: jsRoot,
        targetBase: name.replace(/\.js$/i, ''),
        extension: '.js',
        chunk: 'site-runtime',
      });
    }
  } catch (error) {
    if (!isErrnoCode(error, 'ENOENT')) throw error;
  }

  for (const rewrite of rewrites) {
    const chunkEntries = chunkMap.get(rewrite.chunk) || [];
    chunkEntries.push(rewrite.original);
    chunkMap.set(rewrite.chunk, chunkEntries);

    try {
      const content = await fs.readFile(rewrite.source);
      if (!options.fingerprintAssets) {
        assetMap[rewrite.original] = rewrite.original;
        continue;
      }

      const hash = fingerprint(content);
      const hashedName = `${rewrite.targetBase}.${hash}${rewrite.extension}`;
      const target = path.join(rewrite.targetDir, hashedName);

      await fs.rename(rewrite.source, target);
      assetMap[rewrite.original] = `/public/${path.relative(path.join(outDir, 'public'), target).split(path.sep).join('/')}`;
    } catch (error) {
      if (isErrnoCode(error, 'ENOENT')) continue;
      throw error;
    }
  }

  const activeRewrites = Object.entries(assetMap).filter(([original, hashed]) => original !== hashed);

  // The pieces that name the site script take its stamp, so a name still means
  // one set of bytes: lab-C3M_Avpl.js becomes lab-C3M_Avpl.6c81ce88fd.js.
  const pieces = new Map<string, string>();
  const movedPieces = new Map<string, string>();
  const siteScript = path.posix.basename(assetMap['/public/js/site.js'] || 'site.js');
  if (siteScript !== 'site.js') {
    const stamp = siteScript.replace(/^site\.|\.js$/g, '');
    for (const href of runtimeBundle.emittedHrefs) {
      const name = path.posix.basename(href);
      if (name !== 'site.js') pieces.set(name, await fs.readFile(path.join(jsRoot, name), 'utf8'));
    }
    for (const name of piecesToRename(pieces, ['site.js'])) {
      const next = name.replace(/\.js$/, `.${stamp}.js`);
      await fs.rename(path.join(jsRoot, name), path.join(jsRoot, next));
      movedPieces.set(name, next);
      assetMap[`/public/js/${name}`] = `/public/js/${next}`;
    }
  }

  if (activeRewrites.length > 0) {
    const workerPath = path.join(outDir, 'sw.js');
    const rewriteTargets = (await listFilesRecursive(outDir)).filter(
      (file) => (
        file.endsWith('.html')
        || file.endsWith('.js')
        || path.resolve(file) === path.resolve(workerPath)
      ),
    );
    const rewritePoolLimit = 16;
    let cursor = 0;
    async function rewriteWorker(): Promise<void> {
      while (cursor < rewriteTargets.length) {
        const index = cursor;
        cursor += 1;
        const file = rewriteTargets[index];
        if (!file) return;
        const source = await fs.readFile(file, 'utf8');
        let output = source;
        for (const [original, hashed] of activeRewrites) {
          output = output.replaceAll(original, hashed);
          const originalBase = path.posix.basename(original);
          const hashedBase = path.posix.basename(hashed);
          if (originalBase !== hashedBase) {
            output = output.replaceAll(`./${originalBase}`, `./${hashedBase}`);
          }
        }
        if (movedPieces.size) {
          output = output.replace(SCRIPT_MENTION_RE, (mention, lead, name) => (
            movedPieces.has(name) ? `${lead}${movedPieces.get(name)}` : mention
          ));
        }
        if (output !== source) {
          if (pieces.has(path.basename(file)) && path.dirname(file) === jsRoot) {
            throw new Error(`[build] ${path.basename(file)} was edited after it was named for its contents; a cache would keep the old one`);
          }
          await fs.writeFile(file, output, 'utf8');
        }
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(rewritePoolLimit, rewriteTargets.length) }, () => rewriteWorker()),
    );
  }

  const resolveAssetHref = (href: string) => assetMap[href] || href;
  const modulePacks = Object.fromEntries(
    Object.entries(runtimeBundle.modulePacks).map(([id, pack]) => [id, {
      ...pack,
      href: resolveAssetHref(pack.href),
      imports: pack.imports.map(resolveAssetHref),
      dynamicImports: pack.dynamicImports.map(resolveAssetHref),
    }]),
  );
  const manifest: AssetManifest = {
    fingerprinted: options.fingerprintAssets,
    assets: assetMap,
    chunks: Object.fromEntries([...chunkMap.entries()].map(([chunk, assets]) => [chunk, assets.sort()])),
    boot: {
      ...runtimeBundle.boot,
      hrefs: runtimeBundle.boot.hrefs.map(resolveAssetHref),
    },
    modulePacks,
    chunkCycles: runtimeBundle.chunkCycles,
  };

  await fs.writeFile(path.join(outDir, 'asset-manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  return manifest;
}

export async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  options.outDir = assertSafeOutputDir(options.outDir);

  const logger = createLogger(options);
  const startedAt = Date.now();
  const sourcePaths = listSourceRepoPaths(options);

  if (options.local) {
    logger.info('[build] local mode: skipping image checks, sitemap, catalog, and fingerprinting');
  }

  if (options.clean) {
    logger.info(`[build] cleaning ${relRepo(options.outDir)}/`);
    await rmrf(options.outDir);
  } else {
    logger.info(`[build] preserving existing ${relRepo(options.outDir)}/`);
  }

  await fs.mkdir(options.outDir, { recursive: true });

  if (options.imageCheck) {
    logger.info('[build] checking image redundancy');
    logDuplicateImages(await checkImageRedundancy(sourcePaths), logger);
  } else {
    logger.info('[build] skipping image redundancy check');
  }

  logger.info(`[build] copying ${sourcePaths.length} source files to ${relRepo(options.outDir)}/`);
  const copyStats = await copyRepo(sourcePaths, options, logger);

  await writeNoJekyll(options.outDir);

  // The sitemap and the catalog write outputs nothing else in this build writes
  // (sitemap.xml, design/catalog/), and both read the repo, not the out dir, so
  // they run beside the JS bundle and minify. Cap concurrent child processes so
  // sitemap, catalog, atlas, and portable-audit do not stack four Node/TS heaps
  // on top of Rolldown at once. They must land before the passes that rewrite
  // every .html (boot preloads, asset fingerprints).
  const generatorTasks: Array<{ label: string; script: string; args: string[] }> = [];
  const queueGenerator = (label: string, script: string, args: string[]) => {
    generatorTasks.push({ label, script, args });
  };

  if (options.sitemap) {
    queueGenerator('generating sitemap.xml', 'scripts/generate-sitemap.mjs', ['--out', path.join(options.outDir, 'sitemap.xml')]);
  } else {
    logger.info('[build] skipping sitemap generation');
  }

  if (options.catalog) {
    queueGenerator('regenerating design catalog', 'scripts/generate-design-catalog.mjs', ['--out', path.join(options.outDir, 'design', 'catalog')]);
    // The committed atlas is the version history; the deployed one is always current.
    queueGenerator('regenerating runtime atlas', 'scripts/generate-runtime-atlas.mjs', [`--out=${path.join(options.outDir, 'public', 'data', 'runtime-atlas.json')}`]);
    // What another origin may mount with runtime/orchestration/host.js, and which stylesheets travel with it.
    queueGenerator('writing portable module manifest', 'scripts/portable-audit.mjs', [`--out=${path.join(options.outDir, 'public', 'data', 'portable-modules.json')}`]);
  } else {
    logger.info('[build] skipping design catalog generation');
  }
  const generatorConcurrency = parsePositiveInteger(process.env.SPW_BUILD_GENERATOR_CONCURRENCY, 2);
  const generatorErrors: unknown[] = [];
  // Reject together below, not as an unhandled rejection mid-bundle.
  const generatorsSettled = runPool(generatorTasks, generatorConcurrency, async (task) => {
    logger.info(`[build] ${task.label} (in parallel)`);
    try {
      const output = await runNodeScript(task.script, task.args);
      if (output) logger.info(output);
    } catch (error) {
      generatorErrors.push(error);
    }
  });

  let runtimeBundle: RuntimeBundleResult = {
    boot: {
      hrefs: ['/public/js/site.js'],
      bytes: 0,
      gzipBytes: 0,
    },
    emittedHrefs: ['/public/js/site.js'],
    modulePacks: {},
    chunkCycles: [],
    bytes: 0,
    ms: 0,
  };
  if (options.minifyJs) {
    logger.info('[build] bundling site.js static graph');
    runtimeBundle = await bundleSiteRuntimeGraph(options.outDir, logger);
    logger.info('[build] minifying leftover public/js modules (per-file, path-preserving)');
    await minifyPublicJsModules(options.outDir, logger, runtimeBundle.emittedHrefs);
  } else {
    logger.info('[build] skipping public/js bundle and minify');
  }

  if (options.minifyCss) {
    await stripPublicCssComments(options.outDir, logger);
  } else {
    logger.info('[build] skipping public/css comment strip');
  }

  await generatorsSettled;
  if (generatorErrors.length > 0) throw generatorErrors[0];

  const injected = await injectBootModulePreloads(options.outDir, runtimeBundle.boot.hrefs);
  if (injected) {
    logger.info(`[build] injected boot modulepreload into ${injected} html file(s)`);
  }

  logger.info('[build] preparing service-worker precache from rendered offline dependencies');
  const offlineDependencies = await prepareServiceWorkerPrecache(options.outDir);
  logger.info(`[build] service-worker offline dependencies=${offlineDependencies.length}`);

  const assetManifest = await hashAndRewritePublicAssets(options.outDir, options, runtimeBundle);
  if (assetManifest.fingerprinted) {
    logger.info(`[build] fingerprinted ${Object.keys(assetManifest.assets).length} core asset(s)`);
  } else {
    logger.info(`[build] preserved ${Object.keys(assetManifest.assets).length} core asset(s) for local caching`);
  }

  const pwaReport = await assertPwaContract({
    mode: 'dist',
    rootDir: options.outDir,
  });
  logger.info(formatPwaContractSummary(pwaReport));

  const fileCount = await countFiles(options.outDir);
  const ms = Date.now() - startedAt;

  logger.info(
    `[build] copied=${copyStats.copied} rendered=${copyStats.rendered} symlinked=${copyStats.symlinked} skipped=${copyStats.skipped}`
    + (copyStats.templateMs != null
      ? ` templateMs=${copyStats.templateMs} partialHits=${copyStats.templatePartialHits ?? 0}`
      : '')
  );
  logger.info(`[build] wrote ${fileCount} files to ${relRepo(options.outDir)}/ in ${ms}ms`);
}

const __filename = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  await main();
}
