/**
 * Composable module loader for the staged site runtime.
 */

import { createModuleScheduler } from './scheduler.js';
import {
  MODULE_TIMING_STAGES,
  createModuleDisposal,
  mountModuleDefinition,
  normalizeMountHandle,
  normalizeModuleTimingStage,
  pushModuleLifecycleStage,
  emitModuleLifecycle,
  summarizeModuleLifecycle,
} from './lifecycle.js';
export { MODULE_TIMING_STAGES } from './lifecycle.js';

import {
  PROJECTION_TIERS,
  writeDatasetValue,
  writeProjectionTier,
  writeStyleProperty,
} from '../../kernel/dom-contracts.js';
import { MODULE_LAYERS, MOUNT_WHEN } from '../catalog/constants.js';
import { describeModuleOrchestration } from '../catalog/normalize.js';
import { formatModuleContractSpwLines } from '../catalog/contract-spw.js';
import {
  annotateModuleDescribesTarget,
  parseModuleDescribes,
} from '../catalog/describes-contract.js';
import {
  annotateModuleUpdatesTarget,
  describeModuleUpdates,
  findModuleUpdateConflicts,
  formatModuleUpdatesSpell,
  normalizeModuleUpdates,
  summarizeModuleUpdates,
} from '../catalog/updates-contract.js';
import { describeModuleExport } from '../catalog/export-contract.js';
import { REGION_STATES, setRegionState } from '../regions/region-profiler.js';
import { applyFamiliarityGate } from '../memory/familiarity-gate.js';
import { matchesFeatures, normalizeFeatureRequirements } from './features.js';
import { normalizeRuntimeToken, SPW_RUNTIME_HELPERS_CONTRACT } from './policy.js';
import { safeQuery, safeQueryAll } from '/public/js/kernel/browser-primitives.js';
import {
  describePageCategory,
  isLiteracyPage,
  isOrientationOnlyPage,
  matchesPageCategory,
  readPageCategory,
} from '../page/page-category.js';

const DEFAULT_RESOURCE_PROBE_CONCURRENCY = 4;

export const SPW_MODULE_LOADER_CONTRACT = Object.freeze({
  timingStages: MODULE_TIMING_STAGES,
  portableUse:
    'Use createModuleLoader() when a page shell needs staged module mounting without inlining the bootstrap.',
  featureGating:
    'shouldScheduleDefinition() honors module def.features against ctx.features (body[data-spw-features]). Gates may be CSS BEHAVIOR_SCOPES or presence-only tokens (operators, navigator, …).',
  pageCategory:
    'Optional def.pageFamily / pageRole / pageModes / pageContext / pageSurface match authored body data-spw-* category. Absent fields do not filter. Modes match any listed token. getEffectiveMountWhen may defer broad IMMEDIATE enhancements on orientation-only atlases and promote literacy modules on teaching pages.',
  immediateScheduling:
    'Immediate definitions within a layer mount concurrently after any site-settings core seed; call sites may run independent non-core layers together.',
  resourceDiscovery:
    'Eligible visible and idle CacheStorage probes share a bounded pool; conservative devices record deferred resources without paying probe or hint cost before page-interactive.',
  timingArc:
    'Module definitions may name timingArc to explain the intended scheduling posture beyond raw mount timing.',
  timingChunk:
    'Optional timingChunk (idle-residue|idle-collectible|idle-chrome|idle-lab|idle-default) staggers IDLE mounts so residue/ledger land before collectible flourishes.',
  effectScope:
    'Module definitions may name effectScope tokens to make global state, storage, observer, media, or local DOM side effects auditable.',
  orchestrationView:
    'Normalized definitions expose one derived orchestration view: schedule, gates, capabilities, effects, lifecycle, and cost. Flat catalog fields remain the authored source of truth.',
  cost:
    'Optional cost { commitment, spend, copy? }. enter=when, act=spend, leave=cleanup, remain=commitment. costClass remains a derived alias. Schedule still uses when/features/selector.',
  updatesContract:
    'Module updates accept flat strings or scope:role:kind:name tokens; roles (structural|flourish|inspect|residue|measure|diagnostic) power flourish topology inspection.',
  moduleExportFallback:
    'Definitions may keep explicit mount adapters; definitions without one fall back to SPW_MODULE_EXPORT, spwModule, default.mount, or init* exports.',
  cleanupOwnership:
    'A catalog unmount(record) adapter owns teardown when declared; it may delegate to record.cleanup. Otherwise the returned cleanup or destroy handle owns teardown. Concurrent releases share one promise and remount waits for teardown.',
  lifecycleEvent:
    'spw:module-lifecycle emits scheduled, loading, mounted, observed, settled, unmounting, unmounted, and failed so modules can respond through ctx.bus without polling registry state.',
  projectionTiers:
    'Module target and root runtime indicators write through writeProjectionTier (inspection for diagnostics, transient for active loading/batches) preserving author semantic attributes.',
});

export function createModuleLoader(config = {}) {
  const moduleDefs = config.moduleDefs || [];
  const moduleLayers = config.moduleLayers || MODULE_LAYERS;
  const mountWhen = config.mountWhen || MOUNT_WHEN;
  const regionStates = config.regionStates || REGION_STATES;
  const html = config.html || document.documentElement;
  const logLabel = config.logLabel || 'module-loader';
  const logger = config.logger || null;
  const logRelationships = config.logRelationships || null;
  const timingPolicies = config.timingPolicies || SPW_RUNTIME_HELPERS_CONTRACT.timingPolicies;
  const resourceProbeConcurrency = Math.max(
    1,
    Math.min(8, Number.parseInt(config.resourceProbeConcurrency, 10) || DEFAULT_RESOURCE_PROBE_CONCURRENCY),
  );

  const matchesRoute = config.matchesRoute;
  const resolveFeatureMatch = config.matchesFeatures || ((def, ctx) => matchesFeatures(def, ctx?.features));
  const hasSelector = config.hasSelector;
  const getRoots = config.getRoots;
  const hasDebugOrQAMode = config.hasDebugOrQAMode;
  const readConnectionPosture = config.readConnectionPosture;
  const shouldPrefetchRuntimeResources = config.shouldPrefetchRuntimeResources;
  const extractDynamicImportSpecifier = config.extractDynamicImportSpecifier;
  const moduleSpecifierToUrl = config.moduleSpecifierToUrl;
  const ensureResourceHint = config.ensureResourceHint;
  const isRuntimeResourceCached = config.isRuntimeResourceCached;
  const requestServiceWorkerPrefetch = config.requestServiceWorkerPrefetch;
  const requestServiceWorkerCacheSummary = config.requestServiceWorkerCacheSummary;
  const refreshRegionProfiles = config.refreshRegionProfiles;
  const setPageState = config.setPageState;
  const pageStates = config.pageStates || {};

  if (!matchesRoute || !hasSelector || !getRoots || !hasDebugOrQAMode || !readConnectionPosture
    || !shouldPrefetchRuntimeResources || !extractDynamicImportSpecifier || !moduleSpecifierToUrl
    || !ensureResourceHint || !isRuntimeResourceCached || !requestServiceWorkerPrefetch
    || !requestServiceWorkerCacheSummary || !refreshRegionProfiles || !setPageState) {
    throw new Error('[module-loader] createModuleLoader requires site scheduling and refresh hooks.');
  }

  const { mountImmediateLayer, mountVisibleFeatures, mountInteractionFeatures, mountInvitedFeatures, mountRegionLayer, queueIdleEnhancements, queueSettledEnhancements } = createModuleScheduler({
    mountWhen, regionStates, html, setPageState, pageStates, getRoots, shouldScheduleDefinition, mountDefinition, beginMountBatch, endMountBatch, annotateModuleTrigger,
  });

  let mountBatchDepth = 0;
  let tokenFlushScheduled = false;
  let pendingSummaryRecord = null;
  let summaryFlushScheduled = false;
  // The batch hold and the per-batch root writes coalesce the arrival cascade.
  // After hydration, lazy mounts land while a reader scrolls: toggling the root
  // restyled the whole page twice per arrival, eased five inherited root tokens
  // back over 200ms (a full-page pass per frame), and wrote the module summary
  // mid-flick. Past arrival, skip the hold and write once the scroll rests.
  let rootHeld = false;
  let restFlushTimer = 0;
  let lastScrollAt = 0;
  const SCROLL_REST_MS = 220;
  const pastArrival = () => !['booting', 'interactive', ''].includes(html?.dataset?.spwPageState || '');
  const noteScroll = () => { lastScrollAt = performance.now(); };
  if (typeof window !== 'undefined') {
    window.addEventListener('scroll', noteScroll, { passive: true, capture: true });
  }
  let activeResourceProbes = 0;
  const queuedResourceProbes = [];
  const { pendingUnmounts, unmountModuleRecord, unmountModuleById, unmountAllModules } = createModuleDisposal({
    logger, logRelationships, annotateModuleTarget, scheduleRuntimeTokenUpdate,
  });

  function drainResourceProbeQueue() {
    while (activeResourceProbes < resourceProbeConcurrency && queuedResourceProbes.length) {
      const job = queuedResourceProbes.shift();
      activeResourceProbes += 1;
      Promise.resolve()
        .then(job.run)
        .then(job.resolve, job.reject)
        .finally(() => {
          activeResourceProbes -= 1;
          drainResourceProbeQueue();
        });
    }
  }

  function withResourceProbeSlot(run) {
    return new Promise((resolve, reject) => {
      queuedResourceProbes.push({ run, resolve, reject });
      drainResourceProbeQueue();
    });
  }

  function beginMountBatch() {
    mountBatchDepth += 1;
    if (mountBatchDepth === 1 && !pastArrival()) {
      rootHeld = true;
      writeDatasetValue(html, 'spwRuntimeMountBatch', 'active');
    }
  }

  function endMountBatch(ctx) {
    if (mountBatchDepth <= 0) return;
    mountBatchDepth -= 1;
    if (mountBatchDepth === 0) {
      if (!rootHeld) {
        flushAtRest(ctx);
        return;
      }
      rootHeld = false;
      writeDatasetValue(html, 'spwRuntimeMountBatch', null);
      flushRuntimeModuleSummary(ctx);
      flushRuntimeTokenUpdate(ctx);
    }
  }

  function flushAtRest(ctx) {
    if (!ctx || restFlushTimer) return;
    const settle = () => {
      if (performance.now() - lastScrollAt < SCROLL_REST_MS) {
        restFlushTimer = window.setTimeout(settle, SCROLL_REST_MS);
        return;
      }
      restFlushTimer = 0;
      if (mountBatchDepth > 0) return;
      flushRuntimeModuleSummary(ctx);
      flushRuntimeTokenUpdate(ctx);
    };
    restFlushTimer = window.setTimeout(settle, SCROLL_REST_MS);
  }

  function resetMountBatchState() {
    mountBatchDepth = 0;
    rootHeld = false;
    if (restFlushTimer) window.clearTimeout(restFlushTimer);
    restFlushTimer = 0;
    tokenFlushScheduled = false;
    summaryFlushScheduled = false;
    pendingSummaryRecord = null;
    writeDatasetValue(html, 'spwRuntimeMountBatch', null);
  }

  function flushRuntimeTokenUpdate(ctx) {
    tokenFlushScheduled = false;
    if (!ctx) return;
    updateRuntimeStateTokens(ctx);
  }

  function scheduleRuntimeTokenUpdate(ctx) {
    if (!ctx) return;
    if (mountBatchDepth > 0) return;
    if (tokenFlushScheduled) return;
    if (pastArrival()) {
      flushAtRest(ctx);
      return;
    }
    tokenFlushScheduled = true;
    queueMicrotask(() => flushRuntimeTokenUpdate(ctx));
  }

  function flushRuntimeModuleSummary(ctx) {
    summaryFlushScheduled = false;
    const record = pendingSummaryRecord;
    pendingSummaryRecord = null;
    if (!ctx || !record) return;
    syncRuntimeModuleSummary(ctx, record);
  }

  function scheduleRuntimeModuleSummary(ctx, record) {
    if (!ctx || !record) return;
    pendingSummaryRecord = record;
    if (mountBatchDepth > 0) return;
    if (summaryFlushScheduled) return;
    if (pastArrival()) {
      flushAtRest(ctx);
      return;
    }
    summaryFlushScheduled = true;
    queueMicrotask(() => flushRuntimeModuleSummary(ctx));
  }

function normalizeModuleIntentValue(value) {
  if (value == null) return [];
  const values = Array.isArray(value) ? value : String(value).split(/[\s,]+/);
  return values.map(normalizeRuntimeToken).filter(Boolean);
}

function summarizeModuleIntentValue(value, separator = '|') {
  return normalizeModuleIntentValue(value).join(separator);
}

function snapshotModuleTimingStages(ctx) {
  if (!ctx) {
    return {
      stages: [],
      counts: {},
      latest: null,
      records: [],
      generatedAt: Date.now(),
    };
  }

  const records = snapshotRuntimeModules(ctx).map((record) => ({
    ...record,
    lifecycle: Array.isArray(ctx.registry.get(record.id)?.lifecycle)
      ? ctx.registry.get(record.id).lifecycle.map((entry) => ({ ...entry }))
      : [],
    stage: ctx.registry.get(record.id)?.stage || (record.status === 'mounted'
      ? 'observed'
      : record.status === 'failed'
        ? 'failed'
        : record.status === 'loading'
          ? 'loading'
          : 'scheduled'),
  }));

  const counts = MODULE_TIMING_STAGES.reduce((acc, stage) => {
    acc[stage] = 0;
    return acc;
  }, {});

  for (const record of records) {
    const stage = normalizeModuleTimingStage(record.stage);
    counts[stage] = (counts[stage] || 0) + 1;
  }

  const latest = records.at(-1) || null;

  return {
    stages: MODULE_TIMING_STAGES.map((stage) => ({
      stage,
      count: counts[stage] || 0,
    })),
    counts,
    latest: latest ? {
      id: latest.id,
      baseId: latest.baseId,
      status: latest.status,
      stage: latest.stage,
      lifecycle: latest.lifecycle,
      loadMs: latest.loadMs,
      mountMs: latest.mountMs,
      durationMs: latest.durationMs,
      timingArc: latest.timingArc || null,
      effectScope: latest.effectScope || null,
      reason: latest.reason,
    } : null,
    records,
    generatedAt: Date.now(),
  };
}

function findModuleDefinition(id) {
  const key = normalizeRuntimeToken(id);
  return moduleDefs.find((def) => normalizeRuntimeToken(def.id) === key) || null;
}

function getModuleRoots(def, options = {}) {
  if (options.root instanceof HTMLElement) return [options.root];
  if (typeof options.root === 'string') {
    const root = safeQuery(options.root);
    return root ? [root] : [];
  }
  return getRoots(def);
}

function listModuleDefinitions(ctx) {
  return moduleDefs.map((def) => {
    const effectiveWhen = ctx ? getEffectiveMountWhen(def, ctx) : (def.when || mountWhen.IMMEDIATE);
    const record = ctx?.registry?.get(def.id);
    const orchestration = def.orchestration || describeModuleOrchestration(def);
    return {
      id: def.id,
      layer: def.layer,
      requestedWhen: def.when || mountWhen.IMMEDIATE,
      effectiveWhen,
      route: def.route || null,
      features: normalizeFeatureRequirements(def.features),
      selector: def.selector || '',
      rootMode: def.rootMode || 'single',
      evaluates: inferModuleDimensions(def),
      timingArc: def.timingArc || null,
      effectScope: normalizeModuleIntentValue(def.effectScope),
      describes: def.describes || null,
      describesContract: parseModuleDescribes(def.describes),
      updates: normalizeModuleUpdates(def.updates),
      updatesSummary: summarizeModuleUpdates(def.updates),
      updatesDescribe: describeModuleUpdates(def.updates),
      reason: ctx ? describeMountReason(def, ctx, null, effectiveWhen) : (def.reason || ''),
      status: record?.status || 'defined',
      orchestration,
      // The contract as one Spw sentence (catalog/contract-spw.js), for the console and the atlas.
      spw: formatModuleContractSpwLines(def),
    };
  });
}

function snapshotRuntimeModules(ctx) {
  if (!ctx) return [];
  return ctx.registry.values().map((record) => ({
    id: record.id,
    baseId: record.baseId || record.id,
    layer: record.layer,
    evaluates: record.evaluates,
    requestedWhen: record.requestedWhen,
    effectiveWhen: record.effectiveWhen,
    status: record.status,
    reason: record.reason,
    describes: record.describes || null,
    describesContract: parseModuleDescribes(record.describes),
    updates: normalizeModuleUpdates(record.updates),
    updatesSummary: summarizeModuleUpdates(record.updates),
    updatesDescribe: describeModuleUpdates(record.updates),
    timingArc: record.timingArc || null,
    effectScope: normalizeModuleIntentValue(record.effectScope),
    orchestration: record.orchestration || null,
    exportContract: record.exportContract || null,
    stage: record.stage || record.status || 'scheduled',
    stageAt: record.stageAt || null,
    lifecycle: Array.isArray(record.lifecycle)
      ? record.lifecycle.map((entry) => ({ ...entry }))
      : [],
    mountedAt: record.mountedAt,
    loadMs: record.loadMs,
    mountMs: record.mountMs,
    durationMs: record.durationMs,
    root: record.root instanceof HTMLElement
      ? record.root.id || record.root.dataset.spwRegionKey || record.root.tagName.toLowerCase()
      : 'document',
    error: record.error?.message || null,
  }));
}

/**
 * Turns a module record into a portable "runtime spell" expression.
 * This gives modules cross-page, serializable, prompt-friendly value
 * consistent with the existing spell / grounded interaction model.
 */
function moduleRecordToSpellExpression(record) {
  if (!record) return null;
  const described = parseModuleDescribes(record.describes);
  const head = described.expression
    || `#>${record.layer || 'module'}:${record.baseId || record.id}`;
  const updatesPart = formatModuleUpdatesSpell(record.updates);
  const effectScope = normalizeModuleIntentValue(record.effectScope);
  const effectPart = effectScope.length
    ? `{effects:${effectScope.join('+')}}`
    : '';
  const arcPart = record.timingArc ? `{arc:${record.timingArc}}` : '';
  const lifecyclePart = record.stage ? `{stage:${record.stage}}` : '';
  const timingPart = record.durationMs
    ? `[${Math.round(record.durationMs)}ms]`
    : '';
  const statusPart = record.status ? `:${record.status}` : '';

  return `${head}${updatesPart}${effectPart}${arcPart}${lifecyclePart}${timingPart}${statusPart}`.trim();
}

/**
 * Lightweight snapshot of the current runtime as a "module spellbook".
 * Useful for serialization into notes, prompts, recordings, or cross-page restoration.
 */
function snapshotRuntimeAsSpellbook(ctx) {
  if (!ctx) return { modules: [], activeLayers: '', generatedAt: Date.now() };

  const modules = snapshotRuntimeModules(ctx).map((rec) => ({
    ...rec,
    spell: moduleRecordToSpellExpression(rec),
  }));

  // Capture live token state for rich serialization (prompts, recordings, notes)
  const tokenSnapshot = {
    enhancementIntensity: parseFloat(html?.style.getPropertyValue('--spw-runtime-enhancement-intensity') || '0'),
    featureIntensity: parseFloat(html?.style.getPropertyValue('--spw-runtime-feature-intensity') || '0'),
    layerCount: parseInt(html?.style.getPropertyValue('--spw-runtime-layer-count') || '0', 10),
    avgModuleMs: parseInt(html?.style.getPropertyValue('--spw-runtime-avg-module-ms') || '0', 10),
  };

  return {
    modules,
    activeLayers: html?.dataset?.spwActiveLayers || '',
    tokens: tokenSnapshot,
    generatedAt: Date.now(),
    route: ctx.route,
  };
}

/**
 * Load a catalog module through its own loader and mount nothing.
 * The built-site check calls this for every id: a chunk that cannot evaluate
 * rejects here, where a mount would hide the cause behind a missing host.
 */
async function loadModuleById(id) {
  const def = findModuleDefinition(id);
  if (!def) return null;
  const startedAt = performance.now();
  try {
    await def.load();
    return { id: def.id, ok: true, ms: performance.now() - startedAt, error: null };
  } catch (error) {
    return { id: def.id, ok: false, ms: performance.now() - startedAt, error: error?.message || String(error) };
  }
}

async function mountModuleById(id, ctx, options = {}) {
  if (!ctx) return null;
  const def = findModuleDefinition(id);
  if (!def) return null;
  const roots = getModuleRoots(def, options);

  if (!roots.length || def.rootMode === 'single') {
    return mountDefinition(def, ctx, roots[0] || null, 0);
  }

  const records = [];
  for (const [index, root] of roots.entries()) {
    records.push(await mountDefinition(def, ctx, root, index));
  }
  return records;
}

function makeRecordId(def, root = null, index = 0) {
  if (!root || root === document.body) return def.id;
  const rootId = root.id || root.getAttribute('data-spw-region-key') || root.getAttribute('data-spw-id') || root.getAttribute('data-spw-kind') || index;
  return `${def.id}::${String(rootId)}`;
}

function resolvePageCategory(ctx) {
  return ctx?.pageCategory || readPageCategory(ctx?.body);
}

function getEffectiveMountWhen(def, ctx) {
  const baseWhen = def.when || mountWhen.IMMEDIATE;
  const moduleOverride = ctx.runtimePolicy.timingByModule.get(def.id);
  if (moduleOverride) return moduleOverride;

  // Arming by engagement: a def that names the reader intents it answers waits
  // for one on one of its hosts, and the scheduler hands it the engagement.
  if (ctx.runtimePolicy.arming === 'engage' && Array.isArray(def.engages) && def.engages.length) {
    return applyTimingPolicy(def, ctx, mountWhen.INTERACTION);
  }

  const category = resolvePageCategory(ctx);
  const categoryWhen = resolveCategoryMountWhen(def, baseWhen, category, ctx);
  const staged = categoryWhen || baseWhen;

  // Familiarity may defer an expert surface off a newcomer's first paint. It
  // only ever demotes, so it is safe to apply before the timing policy - an
  // eager policy can still pull the module back forward if the reader asked
  // for eager.
  const surface = ctx.body?.dataset?.spwSurface || ctx.route || '';
  const familiarWhen = applyFamiliarityGate(def, mountWhen, staged, surface);

  return applyTimingPolicy(def, ctx, familiarWhen || staged);
}

function resolveCategoryMountWhen(def, baseWhen, category, ctx) {
  if (isOrientationOnlyPage(category) && def.layer === moduleLayers.ENHANCEMENT && baseWhen === mountWhen.IMMEDIATE) {
    const selector = String(def.selector || '');
    const broad = !selector || /html|body|\.frame-sigil|\.spw-chip|\.spw-delimiter/.test(selector);
    if (broad && def.id !== 'sigil-anatomy') return mountWhen.VISIBLE;
  }
  if (isLiteracyPage(category) && def.id === 'pronunciation-hints' && baseWhen === mountWhen.IDLE) {
    const arc = ctx?.html?.dataset?.spwAttentionArc || '';
    if (arc === 'dwell' || arc === 'echo' || arc === 'return') return mountWhen.VISIBLE;
  }
  return null;
}

function applyTimingPolicy(def, ctx, baseWhen) {
  switch (ctx.runtimePolicy.timing) {
    case 'eager':
      if (baseWhen === mountWhen.IDLE || baseWhen === mountWhen.VISIBLE || baseWhen === mountWhen.INTERACTION) {
        return mountWhen.IMMEDIATE;
      }
      return baseWhen;
    case 'defer':
      if (def.layer === moduleLayers.CORE || baseWhen === mountWhen.REGION) return baseWhen;
      if (baseWhen === mountWhen.IMMEDIATE) return def.selector ? mountWhen.VISIBLE : mountWhen.IDLE;
      return baseWhen;
    case 'quiet':
      if (def.layer === moduleLayers.CORE || baseWhen === mountWhen.REGION) return baseWhen;
      return mountWhen.IDLE;
    case 'manual':
      return def.layer === moduleLayers.CORE ? baseWhen : 'manual';
    default:
      return baseWhen;
  }
}

function describeMountConsequence(def) {
  const cost = def.cost || {};
  const commitment = cost.commitment || 'project';
  const spend = cost.spend || 'none';
  const updatesSummary = summarizeModuleUpdates(def.updates);
  const remain = commitment === 'authored'
    ? 'geometry-stays-authored'
    : commitment === 'residue'
      ? 'leaves-residue'
      : commitment === 'listen'
        ? 'handlers-only'
        : 'projects-state';
  const visual = def.visual ? ` visual:${def.visual}` : '';
  return `${remain} spend:${spend}${updatesSummary ? ` updates:{${updatesSummary}}` : ''}${visual}`;
}

function describeMountReason(def, ctx, root = null, effectiveWhen = getEffectiveMountWhen(def, ctx)) {
  const category = describePageCategory(resolvePageCategory(ctx));
  const arc = ctx?.html?.dataset?.spwAttentionArc || '';
  const cost = def.cost ? `${def.cost.commitment || 'project'}/${def.cost.spend || 'none'}` : '';
  // Prefer explicit, semantically meaningful description when provided by the module author.
  if (def.describes) {
    const base = def.reason || `${effectiveWhen} ${def.layer}`;
    const updatesSummary = summarizeModuleUpdates(def.updates);
    const updates = updatesSummary ? ` updates:{${updatesSummary}}` : '';
    const timing = def.timingArc ? ` timing:${def.timingArc}` : '';
    const effects = def.effectScope
      ? ` effects:[${summarizeModuleIntentValue(def.effectScope)}]`
      : '';
    const page = category ? ` page:{${category}}` : '';
    const attention = arc ? ` arc:${arc}` : '';
    const budget = cost ? ` cost:${cost}` : '';
    return `${base} ${def.describes}${updates}${timing}${effects}${page}${attention}${budget}`;
  }

  const routeReason = def.route
    ? `route:${Array.isArray(def.route) ? def.route.join('|') : def.route}`
    : 'route:any';
  const selectorReason = def.selector ? `selector:${def.selector}` : 'selector:document';
  const rootReason =
    root instanceof HTMLElement
      ? `root:${root.id || root.dataset.spwRegionKey || root.dataset.spwKind || root.tagName.toLowerCase()}`
      : 'root:document';
  return def.reason || `${effectiveWhen} ${def.layer} ${routeReason} ${selectorReason} ${rootReason}`;
}

/**
 * Rail dimensions for data-spw-module-evaluates: the layer plus the authored
 * `evaluates` tokens (catalog MODULE_DIMENSION). The catalog is the one source;
 * components/foundation.css tints module rails by these tokens.
 */
function inferModuleDimensions(def) {
  return [def.layer, ...normalizeModuleIntentValue(def.evaluates)]
    .filter((token, index, list) => token && list.indexOf(token) === index)
    .join(' ');
}

function shouldScheduleDefinition(def, ctx, expectedWhen = null) {
  const id = normalizeRuntimeToken(def.id);
  const effectiveWhen = getEffectiveMountWhen(def, ctx);
  const routeMatch = matchesRoute(def);
  const featureMatch = resolveFeatureMatch(def, ctx);
  const categoryMatch = matchesPageCategory(def, resolvePageCategory(ctx));
  const onlyMatch = !ctx.runtimePolicy.only.size || ctx.runtimePolicy.only.has(id);
  const skipMatch = ctx.runtimePolicy.skip.has(id);
  const whenMatch = expectedWhen ? effectiveWhen === expectedWhen : effectiveWhen !== 'manual';

  // Enhanced debug/QA module gating (supports observation-beats, layout-shift-audit, future agent surfaces)
  const debugOnly = !!def.debugOnly;
  const debugActive = hasDebugOrQAMode(ctx);
  const debugMatch = !debugOnly || debugActive;

  // Every wave filters the whole catalog, so the selector probe (a document
  // query) is asked last: only of a def that passed its cheap gates, or when
  // the audit wants every reason a def was skipped.
  const gatesMatch = routeMatch && featureMatch && categoryMatch && onlyMatch && !skipMatch && whenMatch && debugMatch;
  const selectorMatch = gatesMatch || ctx.runtimePolicy.audit ? hasSelector(def) : false;
  const allowed = gatesMatch && selectorMatch;

  if (!allowed && ctx.runtimePolicy.audit) {
    const reason = [
      routeMatch ? '' : 'route-mismatch',
      selectorMatch ? '' : 'selector-missing',
      featureMatch ? '' : 'feature-mismatch',
      categoryMatch ? '' : 'page-category-mismatch',
      onlyMatch ? '' : 'outside-module-only',
      skipMatch ? 'module-skip' : '',
      whenMatch ? '' : `waiting-for-${effectiveWhen}`,
      debugOnly && !debugActive ? 'debug-only-gated' : '',
    ].filter(Boolean).join(' ') || 'not-scheduled';
    const auditKey = `${id}:${expectedWhen || 'any'}:${reason}`;
    if (ctx.moduleSkipAuditKeys.has(auditKey)) return allowed;
    ctx.moduleSkipAuditKeys.add(auditKey);
    recordModuleAudit(ctx, {
      id: def.id,
      layer: def.layer,
      requestedWhen: def.when || mountWhen.IMMEDIATE,
      effectiveWhen,
      status: 'skipped',
      reason,
      timingArc: def.timingArc || null,
      effectScope: normalizeModuleIntentValue(def.effectScope),
    });
  }

  return allowed;
}

// A module hosted on <html> or <body> keeps its state in the registry, not on
// the root: host marks there (rail, region state, invitation) restyle the
// whole page, and rules written for hosts on the page match the page itself.
const isPageRoot = (el) => el === document.documentElement || el === document.body;

// One root can host several modules: an invited one, and others its selectors
// share. Each keeps its own trigger record here, and the root shows one of
// them, so the status and the timing it is drawn with always belong to the
// same module. A pending invitation (waiting, or accepted and arriving) is
// what a reader can act on, so it outranks the latest record.
const triggerRecordsByRoot = new WeakMap();

const isInvitationRecord = (entry) => entry.status === 'waiting'
  || (entry.status === 'triggered' && entry.when === mountWhen.INVITED);

function settleTriggerRecord(target, id, entry) {
  let records = triggerRecordsByRoot.get(target);
  if (!records) {
    records = new Map();
    triggerRecordsByRoot.set(target, records);
  }
  // Re-inserting keeps the Map in write order, so the last entry is the latest.
  records.delete(id);
  records.set(id, { ...entry, id });

  const entries = [...records.values()];
  const invitations = entries.filter(isInvitationRecord);
  const shown = (invitations.length ? invitations : entries).at(-1);
  writeProjectionTier(target, PROJECTION_TIERS.TRANSIENT, {
    // A trigger host names the module it shows; a root no trigger ever
    // annotated stays unmarked.
    ...(target.dataset.spwModuleTrigger ? { spwModuleTrigger: shown.id } : {}),
    spwModuleTriggerStatus: shown.status,
    spwModuleTriggerWhen: shown.when || null,
  });
}

function annotateModuleTarget(target, record) {
  if (!(target instanceof HTMLElement) || isPageRoot(target)) return;
  writeProjectionTier(target, PROJECTION_TIERS.INSPECTION, {
    spwModule: record.baseId,
    spwModuleId: record.id,
    spwModuleLayer: record.layer,
    spwModuleWhen: record.effectiveWhen,
    spwModuleStatus: record.status,
    spwModuleLifecycleStage: record.stage || record.status,
    spwModuleReason: record.reason,
    spwModuleEvaluates: record.evaluates,
    spwModuleTimingArc: record.timingArc || null,
    spwModuleEffectScope: record.effectScope || null,
    spwModuleLifecycle: summarizeModuleLifecycle(record),
    spwModuleHydration: record.status === 'mounted' ? 'ready' : record.status,
    spwModuleDurationMs: Number.isFinite(record.durationMs) ? String(Math.round(record.durationMs)) : null,
  });
  settleTriggerRecord(target, record.baseId || record.id, { status: record.status, when: record.effectiveWhen });

  annotateModuleDescribesTarget(target, record.describes);
  annotateModuleUpdatesTarget(target, record.updates);
}

function annotateModuleTrigger(target, def, ctx, effectiveWhen, status = 'queued') {
  if (!(target instanceof HTMLElement) || isPageRoot(target)) return;
  const reason = describeMountReason(def, ctx, target, effectiveWhen);
  writeProjectionTier(target, PROJECTION_TIERS.INSPECTION, {
    spwModuleTrigger: def.id,
    spwModuleTriggerLayer: def.layer,
    spwModuleTriggerReason: reason,
    spwModuleTriggerTimingArc: def.timingArc || null,
    spwModuleTriggerEffectScope: normalizeModuleIntentValue(def.effectScope),
    spwFeatureMountTrigger: `${def.id}:${effectiveWhen}`,
    spwModuleTriggerSelector: def.selector || null,
  });
  settleTriggerRecord(target, def.id, { status, when: effectiveWhen });
}

function updateRuntimeStateTokens(ctx) {
  if (!ctx || !html) return;

  const records = Array.from(ctx.registry.values());
  const activeLayers = new Set();
  let hasEnhancement = false;
  let hasFeature = false;
  let totalDuration = 0;
  let count = 0;

  for (const r of records) {
    if (r.status === 'mounted' || r.status === 'loading') {
      activeLayers.add(r.layer);
      if (r.layer === moduleLayers.ENHANCEMENT) hasEnhancement = true;
      if (r.layer === moduleLayers.FEATURE) hasFeature = true;
    }
    if (Number.isFinite(r.durationMs)) {
      totalDuration += r.durationMs;
      count++;
    }
  }

  const layersList = [...activeLayers].sort();
  if (!layersList.length) layersList.push('core');
  const layersValue = layersList.join(' ');
  writeProjectionTier(html, PROJECTION_TIERS.TRANSIENT, {
    spwActiveLayers: layersList,
    spwSiteRhythm: activeLayers.size > 0 ? 'active' : 'quiet',
  });

  const enhancementIntensity = hasEnhancement ? 0.92 : 0.32;
  const featureIntensity = hasFeature ? 0.78 : 0.22;
  const layerCount = activeLayers.size || 1;
  const avgModuleTime = count > 0 ? Math.round(totalDuration / count) : 0;

  writeStyleProperty(html, '--spw-runtime-enhancement-intensity', enhancementIntensity.toFixed(2));
  writeStyleProperty(html, '--spw-runtime-feature-intensity', featureIntensity.toFixed(2));
  writeStyleProperty(html, '--spw-runtime-layer-count', String(layerCount));
  if (avgModuleTime > 0) {
    writeStyleProperty(html, '--spw-runtime-avg-module-ms', String(avgModuleTime));
  }

  // Site rhythm tokens for the visual ornament (derived from the same load + layer data).
  // Tempo is livelier when recent module work is fast / frequent; density tracks active surface complexity.
  const rhythmBase = avgModuleTime > 0 ? avgModuleTime : 180;
  const rhythmTempo = Math.max(0.35, Math.min(3.2, 1400 / rhythmBase));
  const rhythmDensity = Math.max(0.25, Math.min(1.6, 0.28 + layerCount * 0.19));
  /* A tempo source, not the tempo: the reader's rhythm authority setting picks
     between this, the interaction tuner, and the authored baseline. */
  writeStyleProperty(html, '--spw-runtime-rhythm-tempo', rhythmTempo.toFixed(2));
  writeStyleProperty(html, '--spw-site-rhythm-density', rhythmDensity.toFixed(2));

  ctx.bus.emit('spw:runtime-tokens-updated', {
    activeLayers: layersValue,
    enhancementIntensity,
    featureIntensity,
    layerCount,
    avgModuleTime,
  });
}

function syncActiveModuleLayers(ctx) {
  scheduleRuntimeTokenUpdate(ctx);
}

function syncRuntimeModuleSummary(ctx, record) {
  if (!ctx || !record) return;
  const records = ctx.registry.values();
  const mounted = records.filter((entry) => entry.status === 'mounted').map((entry) => entry.baseId || entry.id);
  const failed = records.filter((entry) => entry.status === 'failed').map((entry) => entry.baseId || entry.id);
  const timingSnapshot = snapshotModuleTimingStages(ctx);
  const stageSummary = timingSnapshot.stages
    .map(({ stage, count }) => `${stage}:${count}`)
    .join(' ');

  writeDatasetValue(html, 'spwRuntimeLastModule', record.baseId || record.id);
  writeDatasetValue(html, 'spwRuntimeLastModuleStatus', record.status);
  writeDatasetValue(html, 'spwRuntimeLastModuleStage', record.stage || record.status);
  writeDatasetValue(html, 'spwRuntimeLastModuleWhen', record.effectiveWhen);
  writeDatasetValue(html, 'spwRuntimeLastModuleReason', record.reason);
  writeDatasetValue(html, 'spwRuntimeLastModuleEvaluates', record.evaluates);
  writeDatasetValue(html, 'spwRuntimeLastModuleDescribes', record.describes || null);
  writeDatasetValue(html, 'spwRuntimeLastModuleTimingArc', record.timingArc || null);
  writeDatasetValue(html, 'spwRuntimeLastModuleEffectScope', record.effectScope || null);
  writeDatasetValue(html, 'spwRuntimeMountedModules', new Set(mounted));
  writeDatasetValue(html, 'spwRuntimeFailedModules', new Set(failed));
  writeDatasetValue(html, 'spwRuntimeModuleCount', String(mounted.length));
  writeDatasetValue(html, 'spwRuntimeModuleLifecycleStages', stageSummary);
  writeDatasetValue(html, 'spwRuntimeModuleLifecycleSummary', timingSnapshot.latest
    ? `${timingSnapshot.latest.baseId || timingSnapshot.latest.id}:${timingSnapshot.latest.stage}`
    : null);
  writeDatasetValue(html, 'spwRuntimeModuleLifecycleLatest', timingSnapshot.latest?.lifecycle
    ? timingSnapshot.latest.lifecycle.map((entry) => entry.stage).join(' > ')
    : null);
}

function recordModuleAudit(ctx, entry) {
  const record = {
    at: Math.round(performance.now()),
    route: ctx.route,
    ...entry,
  };
  ctx.moduleAudit.push(record);
  if (ctx.moduleAudit.length > 160) ctx.moduleAudit.shift();
  if (ctx.runtimePolicy.audit) {
  const summary = [
    record.status || 'audit',
    record.stage ? `stage=${record.stage}` : '',
    record.baseId || record.id,
    record.layer ? `layer=${record.layer}` : '',
    record.effectiveWhen ? `when=${record.effectiveWhen}` : '',
      record.durationMs != null ? `duration=${record.durationMs}ms` : '',
      record.reason ? `reason=${record.reason}` : '',
    ].filter(Boolean).join(' | ');
    console.info(`[${logLabel}] module audit | ${summary}`, record);
  }
  return record;
}

function buildLoadDiscoverySnapshot(ctx) {
  if (!ctx) return null;
  const timingStages = snapshotModuleTimingStages(ctx);
  return {
    policies: [...timingPolicies],
    current: ctx.runtimePolicy,
    connectionPosture: html?.dataset?.spwConnectionPosture || readConnectionPosture(),
    prefetchMode: html?.dataset?.spwPrefetchMode || 'unknown',
    resources: snapshotRuntimeResourceReadiness(ctx),
    considered: listModuleDefinitions(ctx),
    mounted: snapshotRuntimeModules(ctx),
    updateConflicts: findModuleUpdateConflicts(listModuleDefinitions(ctx)),
    lifecycle: timingStages,
    skipped: [...(ctx.moduleSkipAuditKeys || [])],
  };
}

function snapshotRuntimeResourceReadiness(ctx) {
  if (!ctx) return [];
  return [...ctx.resourceReadiness.values()].map((entry) => ({ ...entry }));
}

function buildRuntimeResourceEntry(def, effectiveWhen, rel) {
  const specifier = extractDynamicImportSpecifier(def);
  const href = moduleSpecifierToUrl(specifier);
  if (!href) return null;
  return {
    id: def.id,
    layer: def.layer,
    effectiveWhen,
    timingArc: def.timingArc || null,
    effectScope: normalizeModuleIntentValue(def.effectScope),
    rel,
    href,
    status: 'discovered',
    cached: false,
  };
}

async function syncRuntimeResourceEntry(ctx, entry) {
  if (!ctx || !entry?.href) return null;
  const cached = await withResourceProbeSlot(() => isRuntimeResourceCached(entry.href));
  return {
    ...entry,
    cached,
    status: cached ? 'cached' : entry.status,
  };
}

async function prefetchRuntimeResources(ctx, defs, expectedWhen, rel, { limit = Infinity } = {}) {
  if (!ctx) return [];
  // Eligibility is not confidence: a desktop catalog can match dozens of
  // modules. The limit keeps speculation to the first entries in catalog order.
  const candidates = defs
    .filter((def) => shouldScheduleDefinition(def, ctx, expectedWhen))
    .map((def) => buildRuntimeResourceEntry(def, expectedWhen, rel))
    .filter(Boolean)
    .slice(0, limit);

  if (!candidates.length) return [];

  const canPrefetch = shouldPrefetchRuntimeResources(ctx);
  const measureName = `spw:runtime-resource-prefetch:${expectedWhen}`;
  performance.mark(`${measureName}:start`);
  // A conservative posture means no speculative work, including CacheStorage
  // inspection. caches.match() across the catalog was still a long async boot
  // barrier on phones even though no resource hints were emitted afterwards.
  const inspected = canPrefetch
    ? await Promise.all(candidates.map((entry) => syncRuntimeResourceEntry(ctx, entry)))
    : candidates.map((entry) => ({ ...entry, status: 'deferred' }));
  const warmed = [];

  for (const current of inspected) {
    if (!current) continue;
    if (canPrefetch && !current.cached) {
      const hinted = ensureResourceHint(current.href, rel);
      current.status = hinted ? 'prefetched' : 'hint-present';
    } else if (!canPrefetch) {
      current.status = 'deferred';
    }
    ctx.resourceReadiness.set(current.id, current);
    warmed.push(current);
  }

  performance.mark(`${measureName}:complete`);
  performance.measure(measureName, `${measureName}:start`, `${measureName}:complete`);

  writeDatasetValue(html, 'spwConnectionPosture', readConnectionPosture());
  writeDatasetValue(html, 'spwPrefetchMode', canPrefetch ? 'selective' : 'deferred');
  writeDatasetValue(html, 'spwPrefetchCount', String(warmed.filter((entry) => entry.status === 'prefetched').length));
  writeDatasetValue(html, 'spwCachedModuleCount', String(warmed.filter((entry) => entry.cached).length));
  if (canPrefetch) {
    const sentToServiceWorker = requestServiceWorkerPrefetch(
      warmed
        .filter((entry) => !entry.cached)
        .map((entry) => entry.href)
    );
    writeDatasetValue(html, 'spwServiceWorkerPrefetch', sentToServiceWorker ? 'requested' : 'unavailable');
  }

  ctx.bus.emit('spw:runtime-resources-profiled', {
    route: ctx.route,
    expectedWhen,
    rel,
    connectionPosture: readConnectionPosture(),
    prefetchMode: html?.dataset?.spwPrefetchMode || 'unknown',
    probeConcurrency: resourceProbeConcurrency,
    resources: warmed,
  });

  return warmed;
}

function initRuntimeResourceAwareness(ctx) {
  if (!ctx) return () => {};

  const handleServiceWorkerMessage = (event) => {
    if (event.data?.type === 'SPW_CACHE_SUMMARY_RESULT') {
      const caches = Array.isArray(event.data.caches) ? event.data.caches : [];
      const entryCount = caches.reduce((sum, entry) => sum + (Number.parseInt(entry.count, 10) || 0), 0);
      writeDatasetValue(html, 'spwServiceWorkerCacheCount', String(caches.length));
      writeDatasetValue(html, 'spwServiceWorkerCacheEntries', String(entryCount));
      writeDatasetValue(html, 'spwServiceWorkerCacheVersion', event.data.version || null);
      writeDatasetValue(html, 'spwServiceWorkerCacheState', event.data.error ? 'error' : 'reported');
    }

    if (event.data?.type === 'SPW_PREFETCH_URLS_RESULT') {
      const summary = event.data.summary || {};
      writeDatasetValue(html, 'spwServiceWorkerPrefetchState', 'reported');
      writeDatasetValue(html, 'spwServiceWorkerPrefetchRequested', String(summary.requested || 0));
      writeDatasetValue(html, 'spwServiceWorkerPrefetchCached', String(summary.cached || 0));
    }
  };

  const syncConnection = () => {
    writeDatasetValue(html, 'spwConnectionPosture', readConnectionPosture());
    writeDatasetValue(html, 'spwPrefetchMode', shouldPrefetchRuntimeResources(ctx) ? 'eligible' : 'conservative');
    ctx.bus.emit('spw:runtime-connection', {
      route: ctx.route,
      connectionPosture: html?.dataset?.spwConnectionPosture || 'unknown',
      prefetchMode: html?.dataset?.spwPrefetchMode || 'unknown',
    });
  };

  syncConnection();
  requestServiceWorkerCacheSummary();
  navigator.serviceWorker?.addEventListener?.('message', handleServiceWorkerMessage);
  window.addEventListener('online', syncConnection);
  window.addEventListener('offline', syncConnection);
  navigator.connection?.addEventListener?.('change', syncConnection);

  return () => {
    navigator.serviceWorker?.removeEventListener?.('message', handleServiceWorkerMessage);
    window.removeEventListener('online', syncConnection);
    window.removeEventListener('offline', syncConnection);
    navigator.connection?.removeEventListener?.('change', syncConnection);
  };
}

async function mountDefinition(def, ctx, root = null, index = 0) {
  const recordId = makeRecordId(def, root, index);
  // A retiring instance cannot serve a new mount request. Wait for its owner
  // to release resources, then let the registry deduplicate the fresh mount.
  const retiring = ctx.registry.get(recordId);
  if (pendingUnmounts.has(retiring)) await pendingUnmounts.get(retiring);
  const effectiveWhen = getEffectiveMountWhen(def, ctx);
  const reason = describeMountReason(def, ctx, root, effectiveWhen);
  const evaluates = inferModuleDimensions(def);
  const effectScope = normalizeModuleIntentValue(def.effectScope);
  const orchestration = def.orchestration || describeModuleOrchestration(def);
  const transportHref = moduleSpecifierToUrl(extractDynamicImportSpecifier(def)) || null;
  const scheduledAt = Math.round(performance.now());

  if (ctx.registry.has(recordId)) return ctx.registry.get(recordId);

  const record = ctx.registry.set(recordId, {
    id: recordId,
    baseId: def.id,
    layer: def.layer,
    evaluates,
    requestedWhen: def.when || mountWhen.IMMEDIATE,
    effectiveWhen,
    reason,
    consequence: describeMountConsequence(def),
    describes: def.describes || null,
    describesContract: parseModuleDescribes(def.describes),
    updates: normalizeModuleUpdates(def.updates),
    updatesSummary: summarizeModuleUpdates(def.updates),
    updatesDescribe: describeModuleUpdates(def.updates),
    timingArc: def.timingArc || null,
    transportHref,
    effectScope: effectScope.length ? effectScope : null,
    orchestration,
    exportContract: null,
    status: 'idle',
    stage: 'scheduled',
    stageAt: scheduledAt,
    lifecycle: [{
      stage: 'scheduled',
      at: scheduledAt,
      note: effectiveWhen,
    }],
    cleanup: null,
    unmount: typeof def.unmount === 'function' ? def.unmount : null,
    // Registry-wide destruction and explicit unmount share the same owner.
    dispose: () => unmountModuleRecord(record, ctx),
    refresh: null,
    root,
    mountedAt: null,
    observedAt: null,
    settledAt: null,
    loadMs: null,
    mountMs: null,
    durationMs: null,
    error: null,
  });
  emitModuleLifecycle(ctx, record, 'scheduled', { at: scheduledAt, note: effectiveWhen });
  performance.mark(`spw:module:${def.id}:scheduled`);

  try {
    if (root instanceof HTMLElement && !isPageRoot(root)) setRegionState(root, regionStates.HYDRATING);

    const startedAt = performance.now();
    performance.mark(`spw:module:${def.id}:start`);
    const loadStartedAt = performance.now();
    annotateModuleTarget(root, {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates,
      effectiveWhen,
      reason,
      timingArc: def.timingArc || null,
      effectScope,
      status: 'loading',
    });
    emitModuleLifecycle(ctx, record, 'loading', { at: loadStartedAt, note: reason });
    recordModuleAudit(ctx, {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates,
      requestedWhen: def.when || mountWhen.IMMEDIATE,
      effectiveWhen,
      status: 'loading',
      reason,
      timingArc: record.timingArc,
      transportHref: record.transportHref,
      effectScope: record.effectScope,
    });
    performance.mark(`spw:module:${def.id}:load-start`);
    const mod = await def.load();
    record.exportContract = describeModuleExport(mod, def).orchestration;
    const loadEndedAt = performance.now();
    performance.mark(`spw:module:${def.id}:load-end`);
    performance.measure(
      `spw:module:${def.id}:load`,
      `spw:module:${def.id}:load-start`,
      `spw:module:${def.id}:load-end`,
    );
    logger?.debug(
      `module load complete: ${def.id}`,
      { ms: Math.round(loadEndedAt - loadStartedAt) },
      logRelationships.LIFECYCLE,
    );

    const mountStartedAt = performance.now();
    const result = await mountModuleDefinition(def, mod, ctx, root);
    const mountEndedAt = performance.now();
    performance.mark(`spw:module:${def.id}:mount-end`);
    performance.measure(
      `spw:module:${def.id}:mount`,
      `spw:module:${def.id}:load-end`,
      `spw:module:${def.id}:mount-end`,
    );
    const handle = normalizeMountHandle(result);
    if (record.exportContract) {
      record.exportContract = {
        ...record.exportContract,
        cleanup: typeof handle.cleanup === 'function' ? 'handle' : 'none',
        refreshReturned: Boolean(handle.refresh),
      };
    }

    Object.assign(record, {
      status: 'mounted',
      cleanup: handle.cleanup,
      refresh: handle.refresh,
      root,
      mountedAt: mountEndedAt,
      observedAt: null,
      settledAt: null,
      loadMs: loadEndedAt - loadStartedAt,
      mountMs: mountEndedAt - mountStartedAt,
      durationMs: mountEndedAt - startedAt,
      error: null,
    });
    emitModuleLifecycle(ctx, record, 'mounted', {
      at: mountEndedAt,
      note: `${Math.round(record.loadMs)}ms load / ${Math.round(record.mountMs)}ms mount`,
    });
    emitModuleLifecycle(ctx, record, 'observed', {
      at: Math.round(performance.now()),
      note: 'runtime summary written',
    });
    performance.mark(`spw:module:${def.id}:observed`);
    annotateModuleTarget(root, record);
    scheduleRuntimeModuleSummary(ctx, record);
    syncActiveModuleLayers(ctx); // for CSS transitions and attentional timing keyed off active runtime layers

    performance.mark(`spw:module:${def.id}:end`);
    performance.measure(
      `spw:module:${def.id}`,
      `spw:module:${def.id}:start`,
      `spw:module:${def.id}:end`,
    );
    logger?.info(
      `module mounted: ${def.id}`,
      {
        loadMs: Math.round(record.loadMs),
        mountMs: Math.round(record.mountMs),
        durationMs: Math.round(record.durationMs),
      },
      logRelationships.LIFECYCLE,
    );

    recordModuleAudit(ctx, {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates: record.evaluates,
      requestedWhen: record.requestedWhen,
      effectiveWhen,
      status: 'mounted',
      reason,
      describes: record.describes,
      updates: record.updates,
      timingArc: record.timingArc,
      transportHref: record.transportHref,
      effectScope: record.effectScope,
      orchestration: record.orchestration,
      exportContract: record.exportContract,
      loadMs: Math.round(record.loadMs),
      mountMs: Math.round(record.mountMs),
      durationMs: Math.round(record.durationMs),
    });

    if (root instanceof HTMLElement && !isPageRoot(root)) {
      const state =
        def.layer === moduleLayers.ENHANCEMENT || def.layer === moduleLayers.REGION
          ? regionStates.ENHANCED
          : regionStates.INTERACTIVE;
      setRegionState(root, state);
    }

    ctx.bus.emit('spw:module-mounted', {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates: record.evaluates,
      requestedWhen: def.when || mountWhen.IMMEDIATE,
      effectiveWhen,
      reason,
      describes: record.describes,
      updates: record.updates,
      timingArc: record.timingArc,
      transportHref: record.transportHref,
      effectScope: record.effectScope,
      orchestration: record.orchestration,
      exportContract: record.exportContract,
      route: ctx.route,
      root,
      loadMs: record.loadMs,
      mountMs: record.mountMs,
      durationMs: record.durationMs,
    });

    return record;
  } catch (error) {
    logger?.error(
      `module mount failed: ${def.id}`,
      { message: error?.message || String(error) },
      logRelationships.LIFECYCLE,
    );
    // error, not warn: a module that cannot mount is a broken page, and the
    // nav smoke's --fail-on-console-error is the only gate that sees it. As a
    // warning, a build that killed every mount on the site still passed CI.
    console.error(`[${logLabel}] module mount failed: ${def.id}`, error);

    const failedAt = Math.round(performance.now());
    Object.assign(record, {
      status: 'failed',
      cleanup: null,
      refresh: null,
      root,
      mountedAt: null,
      loadMs: null,
      mountMs: null,
      durationMs: null,
      error,
    });
    emitModuleLifecycle(ctx, record, 'failed', {
      at: failedAt,
      note: error?.message || String(error),
    });
    performance.mark(`spw:module:${record.id}:failed`);
    annotateModuleTarget(root, record);
    scheduleRuntimeModuleSummary(ctx, record);
    recordModuleAudit(ctx, {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates: record.evaluates,
      requestedWhen: record.requestedWhen,
      effectiveWhen,
      status: 'failed',
      reason,
      describes: record.describes,
      updates: record.updates,
      timingArc: record.timingArc,
      effectScope: record.effectScope,
      error: error?.message || String(error),
    });

    if (root instanceof HTMLElement && !isPageRoot(root)) setRegionState(root, regionStates.QUEUED);

    ctx.bus.emit('spw:module-failed', {
      id: recordId,
      baseId: def.id,
      layer: def.layer,
      evaluates: record.evaluates,
      requestedWhen: def.when || mountWhen.IMMEDIATE,
      effectiveWhen,
      reason,
      timingArc: record.timingArc,
      effectScope: record.effectScope,
      route: ctx.route,
      root,
      error,
    });

    return record;
  }
}

function refreshRuntime(ctx) {
  refreshRegionProfiles(ctx, 'runtime-refresh');
  const settledAt = Math.round(performance.now());

  for (const record of ctx.registry.values()) {
    try {
      if (record.status === 'mounted' && record.stage !== 'settled') {
        emitModuleLifecycle(ctx, record, 'settled', {
          at: settledAt,
          note: 'runtime refresh completed',
        });
        performance.mark(`spw:module:${record.id}:settled`);
        scheduleRuntimeModuleSummary(ctx, record);
      }
      record.refresh?.(ctx);
    } catch (error) {
      console.warn(`[${logLabel}] refresh failed for ${record.id}`, error);
    }
  }

  flushRuntimeModuleSummary(ctx);
  ctx.bus.emit('spw:runtime-refresh', { route: ctx.route });
}

  function wireRuntimeTokens(ctx) {
    if (!ctx) return () => {};
    if (ctx.runtimeTokensCleanup) return ctx.runtimeTokensCleanup;

    const onMounted = () => scheduleRuntimeTokenUpdate(ctx);
    const onFailed = () => scheduleRuntimeTokenUpdate(ctx);
    const onSyncShiftMounts = (detail = {}) => {
      if (typeof detail?.record !== 'function' || !ctx.registry) return;
      for (const rec of ctx.registry.values()) {
        detail.record(rec);
      }
    };
    const onLayoutShift = (detail = {}) => {
      const targetId = detail?.attributedTo?.id;
      const batchValue = Number(detail?.batchValue) || 0;
      if (!targetId || batchValue <= 0 || !ctx.registry?.get) return;
      const record = ctx.registry.get(targetId);
      if (!record) return;
      record.reflowValue = Math.round(((record.reflowValue || 0) + batchValue) * 10000) / 10000;
      record.reflowClass = detail.reflowClass;
      record.reflowWithinMs = detail.attributedWithinMs;
      record.reflowAttributedBy = detail.attributedBy;
      if (record.settledAt == null) record.settledAt = Math.round(detail.timestamp ?? ctx.now?.() ?? performance.now());
    };
    const unsubscribeMounted = ctx.bus.on('spw:module-mounted', onMounted);
    const unsubscribeFailed = ctx.bus.on('spw:module-failed', onFailed);
    const unsubscribeShiftSync = ctx.bus.on('spw:layout-shift-sync-mounts', onSyncShiftMounts);
    const unsubscribeShift = ctx.bus.on('spw:layout-shift', onLayoutShift);
    updateRuntimeStateTokens(ctx);

    const cleanup = () => {
      unsubscribeMounted?.();
      unsubscribeFailed?.();
      unsubscribeShiftSync?.();
      unsubscribeShift?.();
      delete ctx.runtimeTokensCleanup;
      resetMountBatchState();
      if (typeof window !== 'undefined') window.removeEventListener('scroll', noteScroll, { capture: true });
      html?.style?.removeProperty('--spw-runtime-enhancement-intensity');
      html?.style?.removeProperty('--spw-runtime-feature-intensity');
      html?.style?.removeProperty('--spw-runtime-layer-count');
      html?.style?.removeProperty('--spw-runtime-avg-module-ms');
      html?.style?.removeProperty('--spw-runtime-rhythm-tempo');
      html?.style?.removeProperty('--spw-site-rhythm-density');
      writeDatasetValue(html, 'spwActiveLayers', null);
      writeDatasetValue(html, 'spwSiteRhythm', null);
    };

    ctx.runtimeTokensCleanup = cleanup;
    return cleanup;
  }

  return {
    normalizeModuleTimingStage,
    pushModuleLifecycleStage,
    emitModuleLifecycle,
    summarizeModuleLifecycle,
    snapshotModuleTimingStages,
    findModuleDefinition,
    listModuleDefinitions,
    snapshotRuntimeModules,
    moduleRecordToSpellExpression,
    snapshotRuntimeAsSpellbook,
    describeModuleUpdates,
    findModuleUpdateConflicts,
    normalizeModuleUpdates,
    summarizeModuleUpdates,
    mountModuleById,
    loadModuleById,
    unmountModuleById,
    unmountAllModules,
    buildLoadDiscoverySnapshot,
    snapshotRuntimeResourceReadiness,
    prefetchRuntimeResources,
    initRuntimeResourceAwareness,
    updateRuntimeStateTokens,
    mountImmediateLayer,
    mountVisibleFeatures,
    mountInteractionFeatures,
    mountInvitedFeatures,
    mountRegionLayer,
    queueIdleEnhancements,
    queueSettledEnhancements,
    refreshRuntime,
    wireRuntimeTokens,
    resetMountBatchState,
  };
}
