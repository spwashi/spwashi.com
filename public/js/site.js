import {
  enrichRegionMetadata,
  normalizeDocumentMetadata,
} from '/public/js/semantic/page-metadata.js';
import {
  FEATURE_CLUSTER_CONTRACT,
  describeFeatureClusterElement,
  isCoarsePointerEnvironment,
  writeDatasetValue,
} from './kernel/dom-contracts.js';
import {
  announceSpwConsoleSurface,
  applySpwQueryDisposition,
  createSpwLogger,
  installSpwCompositionConsole,
  readConsoleLogBuffer,
  snapshotSpwQueryState,
  SPW_LOG_RELATIONSHIPS,
} from './kernel/instrumentation.js';
import { bus as sharedBus } from './kernel/bus.js';
import { STORAGE_KEYS, readStorageText } from './kernel/storage-utils.js';
import {
  PAGE_ARRIVAL,
  PAGE_ATTENTION_EVENT,
  PAGE_PRESENCE,
  PAGE_STATES,
  ATTENTION_ARCS,
  resolveImplicitAttentionArc,
  PAGE_TRANSITION_EVENT,
  SPW_PAGE_STATE_CONTRACT,
  annotateFloatingChrome,
  clearPageState,
  clearPageAttentionSequence,
  describePageStateSnapshot,
  initPageAttentionLifecycle,
  schedulePageArrival,
  setPageState,
  setPageAttentionState,
  snapshotPageState,
} from './runtime/page/page-state.js';
import {
  annotatePageHooks,
  describePageHook,
  focusPageHook,
  listPageHooks,
  pulsePageHook,
  resolvePageHook,
  snapshotPageHooks,
  PAGE_HOOK_STATES,
  SPW_PAGE_HOOK_CONTRACT,
} from './runtime/page/page-hooks.js';
import {
  applyDebugQaPostureToRoot,
  describeDebugQaPosture,
  hasDebugOrQAMode as hasDebugOrQAModeFromPosture,
  hasLayoutDebug,
  readDebugQaPosture,
  SPW_DEBUG_QA_CONTRACT,
  SPW_DEBUG_QA_PRESETS,
} from './runtime/diagnostics/debug-qa-posture.js';
import {
  cancelIdle,
  isFn,
  onIdle,
  safeQuery,
  safeQueryAll,
  whenDocumentReady,
  whenWindowLoaded,
} from './kernel/browser-primitives.js';
import { createRegistry } from './kernel/module-registry.js';
import { describeRuntimePolicy, inferRuntimePosture, readRuntimePolicy } from './runtime/orchestration/policy.js';
import { parseFeatureList } from './runtime/orchestration/features.js';
import {
  ensureFlourishStyles,
  ensureInspectStyles,
} from './kernel/deferred-styles.js';
import { applyFeatureLabToBody } from './runtime/discovery/feature-lab.js';
import {
  DISPLAY_LAYERS,
  HYDRATION_STATES,
  initHydration,
  progressHydration,
} from './kernel/hydration.js';
import { CORE_DEFS } from './runtime/catalog/core.js';
import { MOUNT_WHEN } from './runtime/catalog/constants.js';
import {
  filterEnhancementDefs,
  listModuleCatalogIndex,
  resolveRuntimeModuleSpecifier,
  summarizeModuleCatalogOptimization,
} from './runtime/catalog/normalize.js';
import {
  clearPageCascadeTiming,
  primeRegions,
  refreshRegionProfiles,
} from './runtime/regions/region-profiler.js';
import { createModuleLoader } from './runtime/orchestration/loader.js';
import { describePageCategory, readPageCategory } from './runtime/page/page-category.js';
import * as expressionGeometry from './semantic/spw-expression-geometry.js';
import * as moduleTimingContract from './kernel/module-timing-contract.js';
import { installDocumentLaunchConsumer } from './runtime/shell/spw-document-launch.js';

installDocumentLaunchConsumer();

function loadCompositionBox() {
  return import('./runtime/regions/composition-box-model.js');
}

function loadGestureContract() {
  return import('./runtime/interaction/gesture-contract.js');
}

function loadExpressionGeometry() {
  return Promise.resolve(expressionGeometry);
}
/**
 * site.js
 * --------------------------------------------------------------------------
 * Purpose
 * - Minimal staged runtime bootstrap for spwashi.com.
 * - Provide explicit lifecycle contracts for:
 *   core -> feature hydration -> region enhancement -> idle enhancement.
 * - Give CSS and JS a shared semantic vocabulary for discoverable harmony.
 * - Keep cleanup and refresh first-class so older modules can be reintroduced
 *   safely and incrementally.
 *
 * Design constraints
 * - Do not hijack scrolling.
 * - Do not continuously rank regions on scroll.
 * - Do not mount modules unless route/DOM proves they are needed.
 * - Expose region state and harmony hints to CSS.
 * - Keep core small and region work bounded.
 *
 * Page lifecycle
 * - booting
 * - interactive
 * - hydrated
 * - region-enhanced
 * - enhanced
 *
 * Region lifecycle
 * - queued
 * - primed
 * - hydrating
 * - interactive
 * - enhanced
 * - settling
 *
 * Module contract
 * A module definition should provide:
 * - id
 * - layer: "core" | "feature" | "region" | "enhancement"
 * - when: "immediate" | "visible" | "idle" | "interaction" | "region" | "settled"
 * - selector?: CSS selector
 * - route?: string | string[]
 * - features?: string | string[] — body[data-spw-features] tokens required before scheduling (aligns with CSS behavior bundles)
 * - reason?: human-readable load reason for audit surfaces
 * - describes?: catalog Spw dialect — one or more subject[mode]{direction}<capsule>
 *   clauses naming what the module is. Trailing English is gloss. Parsed by
 *   module-describes-contract.js; inspect chips and spellbook use the expression.
 * - updates?: string[] | { kind, name, scope? }[] — attrs, css vars, aria, classes, events,
 *   selectors, or properties the module writes. Flat strings are inferred (`data-spw-*`,
 *   `--token`, `aria-*`, `.class`, `spw:event`). Explicit kind prefixes (`attr:…`,
 *   `css-var:…`) and scope prefixes (`html:data-spw-*`, `root:--token`) are supported.
 *   Runtime normalizes these for inspection via module-updates-contract.js.
 * - rootMode?: "single" | "each"
 * - evaluates?: explicit dimensions (inferred if absent)
 * - load(): Promise<module>
 * - mount(mod, ctx, root?): cleanup fn | { cleanup?, refresh? } | void
 *   The loader owns returned handles. A module must not also add the same
 *   cleanup to ctx.addCleanup. Export-level refresh is used only when mount
 *   does not return an instance-local refresh.
 *
 * Route boundary
 * - Public routes use full-document navigation; browser teardown owns normal
 *   cross-route cleanup.
 * - Do not destroy on pagehide: BFCache can restore the same document.
 * - Modules that adopt dynamic roots should untrack removals and expose refresh
 *   for partial DOM replacement or explicit runtime inspection.
 *
 * The intent is a semantically meaningful lifecycle where module timing, load behavior, and effects are:
 * - Clearly described in terms of the Spw structures they touch.
 * - Observable and serializable as "runtime spells" for prompts, notes, recordings, screenshots, and cross-page replay.
 * - Integrated with attentional models, transitions, behavior profiles, and the broader spell/force system.
 *
 * Load instrumentation contract
 * - Phases and per-module costs are recorded with performance.mark/measure using the 'spw:' prefix
 *   (visible in DevTools Performance panel, getEntriesByType, and the timings() surfaces).
 * - Immediate core modules mount first; feature/region/enhancement catalogs then introduce
 *   themselves from their /public/js addresses (`spw:non-core-catalog`); independent
 *   feature/enhancement layers then mount together. Modules with strict ordering
 *   requirements should stay in core or move behind visible/idle scheduling.
 * - Key transitions and module events are also emitted via the 'spw-runtime' logger (LIFECYCLE relation)
 *   so they respect ?log=spw-runtime&log-level=debug and the shared instrumentation controls.
 * - Existing internal timings (loadMs, durationMs, registry records, moduleAudit, data-spw-runtime-* attrs)
 *   and bus events remain the primary machine-readable model; the Performance + logger surfaces
 *   are the external observability layer.
 *
 * Notes
 * - This file intentionally avoids importing heavier modules at top-level.
 * - Region enhancement is lightweight by default and mostly writes state.
 * - Reintroduce richer modules by adding them to FEATURE_DEFS, REGION_DEFS,
 *   or ENHANCEMENT_DEFS.
 * --------------------------------------------------------------------------
 */


const HTML = document.documentElement;
const BODY = document.body;
const ROOT_MAIN = document.querySelector('main');
let SITE_SURFACE = BODY?.dataset?.spwSurface || 'default';
let runtimeCtx = null;

function describeCurrentPageSampleForSite(root = document) {
  return loadGestureContract().then((m) => m.describeCurrentPageSample(root, SITE_SURFACE));
}

function describeComponentSampleForSite(target) {
  return loadGestureContract().then((m) => m.describeComponentSample(target, SITE_SURFACE));
}

// Runtime load instrumentation (Performance API + structured lifecycle logging)
// These are additive and zero-cost for normal visitors; they power DevTools timelines,
// ?log=spw-runtime diagnostics, and the exposed timings() surfaces.
performance.mark('spw:runtime-eval-start');
const runtimeLogger = createSpwLogger('spw-runtime', {
  role: 'lifecycle',
  metaphor: 'boot-sequence',
});

async function getModuleTimingContract() {
  return moduleTimingContract;
}
getModuleTimingContract.mod = moduleTimingContract;

function getSpwPerformanceTimings() {
  // Sync path for compose.controls.modules.timings(); prefers typed contract when already loaded.
  const contract = moduleTimingContract;
  if (contract?.collectSpwPerformanceTimings) {
    return contract.collectSpwPerformanceTimings(performance);
  }
  try {
    const marks = performance.getEntriesByType('mark')
      .filter((m) => m && typeof m.name === 'string' && m.name.startsWith('spw:'))
      .map((m) => ({ name: m.name, startTime: Math.round(m.startTime) }));
    const measures = performance.getEntriesByType('measure')
      .filter((m) => m && typeof m.name === 'string' && m.name.startsWith('spw:'))
      .map((m) => ({
        name: m.name,
        duration: Math.round(m.duration),
        startTime: Math.round(m.startTime),
      }));
    const pick = (...names) => {
      for (const n of names) {
        const hit = measures.find((m) => m.name === n);
        if (hit) return hit.duration;
      }
      return null;
    };
    const idleChunks = measures
      .filter((m) => m.name.startsWith('spw:idle-chunk:') && !m.name.includes(':start') && !m.name.includes(':end'))
      .map((m) => ({
        chunk: m.name.replace(/^spw:idle-chunk:/, ''),
        duration: m.duration,
      }));
    return {
      marks,
      measures,
      summary: {
        bootToInteractive: pick('spw:boot-to-interactive'),
        bootToReady: pick('spw:boot-to-ready'),
        immediateLayer: pick('spw:immediate-layer', 'spw:immediate-layer-parallel'),
        immediateCore: pick('spw:immediate-layer:core:parallel'),
        immediateNonCore: pick('spw:immediate-non-core-layers'),
        nonCoreCatalog: pick('spw:non-core-catalog'),
        settledLayer: pick('spw:settled-layer'),
        fullBoot: pick('spw:full-boot'),
        idleChunks,
        idleChunkTotal: idleChunks.reduce((s, r) => s + (r.duration || 0), 0),
        markCount: marks.length,
        measureCount: measures.length,
        moduleMeasures: {},
        layerMeasures: {},
      },
    };
  } catch {
    return { marks: [], measures: [], summary: null };
  }
}


annotateFloatingChrome(document);
annotatePageHooks(document);

/* ==========================================================================
   2. Small runtime helpers
   ========================================================================== */

function matchesRoute(def) {
  if (!def.route) return true;
  if (Array.isArray(def.route)) return def.route.includes(SITE_SURFACE);
  return def.route === SITE_SURFACE;
}

function hasSelector(def) {
  if (!def.selector) return true;
  return Boolean(safeQuery(def.selector));
}

function getRoots(def) {
  if (!def.selector) return [document.body];
  const matches = safeQueryAll(def.selector);
  return matches.length ? matches : [];
}

function readConnectionPosture() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  const effectiveType = String(connection?.effectiveType || '').toLowerCase();
  const saveData = Boolean(connection?.saveData);
  const online = navigator.onLine !== false;

  if (!online) return 'offline';
  if (saveData) return 'save-data';
  if (effectiveType === 'slow-2g' || effectiveType === '2g') return 'constrained';
  if (effectiveType === '3g') return 'measured';
  return 'open';
}

function shouldPrefetchRuntimeResources(ctx) {
  if (!ctx || !navigator.onLine) return false;
  if (ctx.runtimePolicy.timing === 'manual' || ctx.runtimePolicy.timing === 'quiet') return false;

  // Pocket and coarse-pointer devices should spend their first reading posture
  // on modules they actually mount. Speculatively probing and hinting the full
  // visible/idle catalog defeats the staged lifecycle on phones: the browser
  // still parses and transfers those modules even when their roots stay below
  // the fold. Explicit eager timing remains the QA/editor escape hatch.
  if (ctx.runtimePolicy.timing !== 'eager') {
    const pocket = window.matchMedia?.('(max-width: 45rem)').matches;
    if (pocket || isCoarsePointerEnvironment()) return false;
  }

  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
  if (connection?.saveData) return false;
  const effectiveType = String(connection?.effectiveType || '').toLowerCase();
  return effectiveType !== 'slow-2g' && effectiveType !== '2g' && effectiveType !== '3g';
}

// Desktop speculation caps (component-runtime-review crr-001). Catalog order
// decides which eligible modules are hinted first.
const VISIBLE_MODULEPRELOAD_LIMIT = 12;
const IDLE_PREFETCH_LIMIT = 8;

function extractDynamicImportSpecifier(def) {
  const source = String(def?.load || '');
  const match = source.match(/import\(\s*['"]([^'"]+)['"]\s*\)/);
  return match?.[1] || '';
}

function moduleSpecifierToUrl(specifier = '') {
  // Resolve against the origin that served this runtime, not the page: on
  // another origin, hints must still point at spwashi.com's modules.
  return resolveRuntimeModuleSpecifier(specifier, new URL(import.meta.url).origin, import.meta.url);
}

function ensureResourceHint(href, rel = 'modulepreload') {
  if (!href) {
    return false;
  }

  const existingHint = Array.from(document.head.querySelectorAll(`link[rel="${rel}"]`)).some(
    (link) => link instanceof HTMLLinkElement && link.href === href,
  );
  if (existingHint) {
    return false;
  }

  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  if (rel === 'prefetch') {
    link.as = 'script';
  }
  link.setAttribute('data-spw-runtime-prefetch', rel);
  document.head.append(link);
  return true;
}

async function isRuntimeResourceCached(href) {
  if (!href || !('caches' in window)) return false;
  try {
    return Boolean(await caches.match(href));
  } catch {
    return false;
  }
}

function requestServiceWorkerPrefetch(urls = []) {
  const controller = navigator.serviceWorker?.controller;
  if (!controller || !urls.length) return false;
  try {
    controller.postMessage({
      type: 'SPW_PREFETCH_URLS',
      urls: urls.slice(0, 12),
    });
    return true;
  } catch {
    return false;
  }
}

function requestServiceWorkerCacheSummary() {
  const controller = navigator.serviceWorker?.controller;
  if (!controller) return false;
  try {
    controller.postMessage({ type: 'SPW_CACHE_SUMMARY' });
    return true;
  } catch {
    return false;
  }
}

function shouldActivateLayoutDebugInstrumentation() {
  return hasLayoutDebug(readDebugQaPosture());
}

function hasDebugOrQAMode(ctx) {
  return hasDebugOrQAModeFromPosture(ctx, readDebugQaPosture());
}


/* ==========================================================================
   3. Bus facade
   ========================================================================== */

function normalizeBusEventName(type = '') {
  const name = String(type || '').trim();
  return name.startsWith('spw:') ? name.slice(4) : name;
}

function createBus() {
  return {
    on(type, handler, options = {}) {
      return sharedBus.on(normalizeBusEventName(type), handler, options);
    },
    hear(type, handler, options = {}) {
      return sharedBus.hear(normalizeBusEventName(type), handler, options);
    },
    latest(type) {
      return sharedBus.latest(type);
    },
    onAny(handler) {
      return sharedBus.onAny(handler);
    },
    recent(filter = null) {
      return sharedBus.recent(filter);
    },
    clearHistory() {
      sharedBus.clearHistory();
    },
    emit(type, detail = {}, options = {}) {
      const dispatchOptions = { ...options };
      if (!dispatchOptions.target) {
        dispatchOptions.target = document;
      }
      return sharedBus.emit(normalizeBusEventName(type), detail, {
        ...dispatchOptions,
      });
    },
    getDiagnostics() {
      return sharedBus.getDiagnostics();
    },
    setHistoryLimit(limit) {
      return sharedBus.setHistoryLimit(limit);
    },
    setMirrorToConsole(value) {
      return sharedBus.setMirrorToConsole(value);
    },
  };
}

/* ==========================================================================
   4. Runtime context
   ========================================================================== */

function createRuntimeContext() {
  const bus = createBus();
  const registry = createRegistry();

  // Session feature lab rewrites body features before gating catalog mounts.
  // Authored tokens stay on data-spw-features-authored for clear lab reverts.
  const featureLab = applyFeatureLabToBody(BODY);

  const ctx = {
    version: 'site-runtime-v0.2',
    bus,
    registry,
    html: HTML,
    body: BODY,
    main: ROOT_MAIN,
    route: SITE_SURFACE,
    now: () => performance.now(),
    featureLab,
    features: parseFeatureList(BODY?.dataset?.spwFeatures),
    routeFamily: parseFeatureList(BODY?.dataset?.spwRouteFamily),
    pageCategory: readPageCategory(BODY),
    debug: parseFeatureList(HTML?.dataset?.spwDebug || BODY?.dataset?.spwDebug),
    runtimePolicy: readRuntimePolicy(),
    moduleAudit: [],
    moduleSkipAuditKeys: new Set(),
    resourceHints: [],
    resourceReadiness: new Map(),
    observers: new Set(),
    timers: new Set(),
    pageAttentionTimers: new Set(),
    cleanupStack: [],
    regions: [],
  };

  writeDatasetValue(HTML, 'spwRuntimeTiming', ctx.runtimePolicy.timing);
  writeDatasetValue(HTML, 'spwRuntimePosture', inferRuntimePosture(ctx.runtimePolicy));
  writeDatasetValue(HTML, 'spwRuntimePolicy', describeRuntimePolicy(ctx.runtimePolicy));
  writeDatasetValue(HTML, 'spwModuleAudit', ctx.runtimePolicy.audit ? 'on' : null);
  writeDatasetValue(HTML, 'spwModuleVisuals', ctx.runtimePolicy.visuals ? 'on' : null);
  if (ctx.runtimePolicy.visuals) ensureInspectStyles(true);
  if (ctx.runtimePolicy.delay) {
    writeDatasetValue(HTML, 'spwModuleDelay', String(ctx.runtimePolicy.delay));
  }

  // Explicit load posture for CSS targeting and editor discovery (helps avoid
  // over-broad :where() selectors on many component types by giving a single
  // hook for "how the runtime decided to load this page").
  const loadPosture = inferRuntimePosture(ctx.runtimePolicy);
  writeDatasetValue(HTML, 'spwLoadPosture', loadPosture);
  writeDatasetValue(HTML, 'spwLoadTiming', ctx.runtimePolicy.timing);
  writeDatasetValue(HTML, 'spwLoadCategory', describePageCategory(ctx.pageCategory) || null);
  writeDatasetValue(HTML, 'spwConnectionPosture', readConnectionPosture());
  writeDatasetValue(HTML, 'spwPrefetchMode', shouldPrefetchRuntimeResources(ctx) ? 'eligible' : 'conservative');

  ctx.addCleanup = (fn) => {
    if (!isFn(fn)) return () => {};
    ctx.cleanupStack.push(fn);
    return () => {
      const idx = ctx.cleanupStack.indexOf(fn);
      if (idx >= 0) ctx.cleanupStack.splice(idx, 1);
    };
  };

  ctx.addTimer = (timerId) => {
    ctx.timers.add(timerId);
    return timerId;
  };

  ctx.clearTimers = () => {
    for (const timerId of ctx.timers) {
      window.clearTimeout(timerId);
      window.clearInterval(timerId);
      cancelIdle(timerId);
    }
    ctx.timers.clear();
  };

  ctx.addObserver = (observer) => {
    if (observer) ctx.observers.add(observer);
    return observer;
  };

  ctx.disconnectObservers = () => {
    for (const observer of ctx.observers) {
      try {
        observer.disconnect?.();
      } catch (error) {
        console.warn('[site.js] observer disconnect failed', error);
      }
    }
    ctx.observers.clear();
  };

  ctx.destroy = () => {
    ctx.registry.cleanupAll((record, stage) => {
      record.status = stage;
      record.stage = stage;
      record.stageAt = Math.round(performance.now());
      record.lifecycle ||= [];
      record.lifecycle.push({ stage, at: record.stageAt, note: 'runtime destroy' });
      ctx.bus.emit('spw:module-lifecycle', {
        id: record.id,
        baseId: record.baseId,
        layer: record.layer,
        stage,
        at: record.stageAt,
        note: 'runtime destroy',
        route: ctx.route,
        root: record.root || null,
      });
    });
    ctx.disconnectObservers();
    ctx.clearTimers();
    for (const fn of ctx.cleanupStack.splice(0)) {
      try {
        fn();
      } catch (error) {
        console.warn('[site.js] context cleanup failed', error);
      }
    }
    ctx.regions = [];
  };

  return ctx;
}

const MODULE_DEFS = [...CORE_DEFS];
const NON_CORE_DEFS = [];
let FEATURE_DEFS = [];
let REGION_DEFS = [];
let ENHANCEMENT_DEFS = [];

async function loadNonCoreCatalog() {
  if (NON_CORE_DEFS.length) return;
  performance.mark('spw:non-core-catalog-start');
  const [featureMod, regionMod, enhancementMod] = await Promise.all([
    import('./runtime/catalog/feature.js'),
    import('./runtime/catalog/region.js'),
    import('./runtime/catalog/enhancement.js'),
  ]);
  FEATURE_DEFS = featureMod.FEATURE_DEFS;
  REGION_DEFS = regionMod.REGION_DEFS;
  ENHANCEMENT_DEFS = filterEnhancementDefs(
    enhancementMod.ENHANCEMENT_DEFS,
    shouldActivateLayoutDebugInstrumentation(),
  );
  MODULE_DEFS.length = 0;
  MODULE_DEFS.push(...CORE_DEFS, ...FEATURE_DEFS, ...REGION_DEFS, ...ENHANCEMENT_DEFS);
  NON_CORE_DEFS.push(...FEATURE_DEFS, ...ENHANCEMENT_DEFS);
  performance.mark('spw:non-core-catalog-complete');
  performance.measure(
    'spw:non-core-catalog',
    'spw:non-core-catalog-start',
    'spw:non-core-catalog-complete',
  );
  runtimeLogger.info(
    'non-core catalog introduced',
    { families: ['feature', 'region', 'enhancement'], count: MODULE_DEFS.length },
    SPW_LOG_RELATIONSHIPS.LIFECYCLE,
  );
}

const moduleLoader = createModuleLoader({
  moduleDefs: MODULE_DEFS,
  html: HTML,
  logger: runtimeLogger,
  logRelationships: SPW_LOG_RELATIONSHIPS,
  logLabel: 'site.js',
  matchesRoute,
  hasSelector,
  getRoots,
  hasDebugOrQAMode,
  readConnectionPosture,
  shouldPrefetchRuntimeResources,
  extractDynamicImportSpecifier,
  moduleSpecifierToUrl,
  ensureResourceHint,
  isRuntimeResourceCached,
  requestServiceWorkerPrefetch,
  requestServiceWorkerCacheSummary,
  refreshRegionProfiles,
  setPageState,
  pageStates: PAGE_STATES,
});

const {
  snapshotModuleTimingStages,
  listModuleDefinitions,
  snapshotRuntimeModules,
  snapshotRuntimeAsSpellbook,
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
  refreshRuntime,
  wireRuntimeTokens,
  resetMountBatchState,
} = moduleLoader;

/* ==========================================================================
   5. Deep links and effect snapshots
   ========================================================================== */

function annotateDeepLinkTargets(root = document) {
  const targets = safeQueryAll('main :is(section, article, aside, div)[id], main :is(h1, h2, h3, h4)[id], [data-spw-feature][id]', root)
    .filter((el) => el instanceof HTMLElement && el.id && !el.closest('[hidden], template'));

  targets.forEach((el) => {
    const label = normalizeWhitespace(
      el.getAttribute('aria-label')
      || el.querySelector?.('h1, h2, h3, h4, .frame-sigil, .page-kicker')?.textContent
      || el.textContent
      || el.id
    ).slice(0, 80);
    writeDatasetValue(el, 'spwDeepLink', `#${el.id}`);
    writeDatasetValue(el, 'spwDeepLinkLabel', label || el.id);

    const sigil = el.querySelector?.(':scope > .frame-topline .frame-sigil[href^="#"], :scope > .frame-heading .frame-sigil[href^="#"]');
    if (sigil instanceof HTMLAnchorElement && !sigil.title) {
      sigil.title = sigil.hasAttribute('data-spw-swappable')
        ? `Deep link: #${el.id} • hold or ←/→: swap operator`
        : `Deep link: #${el.id}`;
    }
  });

  writeDatasetValue(HTML, 'spwDeepLinkCount', String(targets.length));
  return targets;
}

function snapshotDeepLinks(root = document) {
  return annotateDeepLinkTargets(root).map((el) => ({
    id: el.id,
    href: `#${el.id}`,
    label: el.dataset.spwDeepLinkLabel || el.id,
    feature: el.dataset.spwFeature || null,
    kind: el.dataset.spwKind || null,
    role: el.dataset.spwRole || null,
  }));
}

function snapshotEffectSummary() {
  const root = document.documentElement;
  return {
    route: runtimeCtx?.route || BODY?.dataset.spwSurface || 'unknown',
    timing: root.dataset.spwInteractionTuner || root.dataset.spwRuntimeTiming || 'balanced',
    lighting: root.dataset.spwColorTuner || root.dataset.spwColorMode || 'system',
    density: root.dataset.spwSemanticDensity || 'medium',
    flavor: root.dataset.spwPedagogicalFlavor || 'neutral',
    runtimePosture: root.dataset.spwRuntimePosture || 'minimal',
    moduleVisuals: root.dataset.spwModuleVisuals || 'off',
    moduleAudit: root.dataset.spwModuleAudit || 'off',
    modules: snapshotRuntimeModules(runtimeCtx),
    expressions: snapshotSemanticExpressions(),
    projections: snapshotProjectionEquations(),
  };
}

function snapshotSemanticExpressions() {
  return safeQueryAll('[data-spw-semantic-expression], [data-spw-vocab], [data-spw-topic], [data-spw-operator]')
    .map((el) => ({
      tag: el.tagName.toLowerCase(),
      text: normalizeWhitespace(el.textContent || '').slice(0, 120),
      expression: el.dataset.spwSemanticExpression || null,
      vocab: el.dataset.spwVocab || null,
      topic: el.dataset.spwTopic || null,
      operator: el.dataset.spwOperator || null,
      within: el.parentElement?.closest('[data-spw-semantic-expression]')?.dataset.spwSemanticExpression || null,
      href: el instanceof HTMLAnchorElement ? el.getAttribute('href') : null,
      route: window.location.pathname,
    }));
}

function snapshotProjectionEquations() {
  const expressions = snapshotSemanticExpressions()
    .map((entry) => entry.expression)
    .filter(Boolean);

  return loadExpressionGeometry().then((geometry) => expressions.map((expression) => {
    const described = geometry.describeSpwExpression(expression);
    const match = expression.match(/^([^\[\{\(]+)(?:\[([^\]]+)\])?(?:\{([^}]+)\})?(?:\(([^)]+)\))?/);
    return {
      expression,
      noun: described.root || match?.[1]?.trim() || expression,
      variant: match?.[2] || null,
      behavior: match?.[3] || null,
      scene: match?.[4] || null,
      forms: described.forms,
      operators: described.operators,
      balanced: described.balanced,
      formSignature: described.formSignature,
      wake: described.wake,
    };
  }));
}

function normalizeWhitespace(value = '') {
  return String(value).replace(/\s+/g, ' ').trim();
}

/**
 * Shared snapshot builder for load discovery (used by both the compose API
 * and the global __SPW_SITE__ surface). Keeps the "what is the runtime doing
 * right now and how can I change its timing/targeting" story in one place.
 */

function destroyRuntime() {
  if (!runtimeCtx) return;
  runtimeCtx.destroy();
  runtimeCtx = null;
  regionEnrichmentPromise = null;
  resetMountBatchState();
  clearPageCascadeTiming(HTML);
  clearPageState(HTML, BODY);
  delete HTML.dataset.spwLayoutShiftState;
  delete HTML.dataset.spwLayoutShiftCount;
  delete HTML.dataset.spwLayoutShiftTotal;
  delete HTML.dataset.spwLayoutShiftLast;
  delete HTML.dataset.spwLayoutShiftRecentInputCount;
  if (BODY?.dataset) {
    delete BODY.dataset.spwLayoutShiftState;
    delete BODY.dataset.spwLayoutShiftCount;
    delete BODY.dataset.spwLayoutShiftTotal;
    delete BODY.dataset.spwLayoutShiftLast;
    delete BODY.dataset.spwLayoutShiftRecentInputCount;
  }
}

let regionEnrichmentPromise = null;

function scheduleRegionEnrichment(pageMeta, ctx) {
  if (!pageMeta || !ctx) return Promise.resolve();
  if (regionEnrichmentPromise) return regionEnrichmentPromise;

  regionEnrichmentPromise = new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      enrichRegionMetadata(pageMeta, { body: ctx.body || BODY });
      if (!ctx.regions.length) {
        primeRegions(ctx);
      }
      refreshRegionProfiles(ctx, 'region-metadata-enrichment');
      resolve();
    };

    requestAnimationFrame(() => {
      requestAnimationFrame(finish);
    });

    // Fallback: if rAF never fires (headless Chrome, background tab, etc),
    // resolve after 200ms so the boot sequence completes.
    setTimeout(finish, 200);
  });

  return regionEnrichmentPromise;
}

async function bootSite() {
  await whenDocumentReady();
  performance.mark('spw:document-ready');
  initHydration({
    displayLayer: DISPLAY_LAYERS.READER,
    hydrationState: HYDRATION_STATES.STATIC,
  });
  document.body?.setAttribute('aria-busy', 'true');
  const normalized = normalizeDocumentMetadata({ deferRegions: true });
  SITE_SURFACE = normalized.surface || SITE_SURFACE;
  const queryDisposition = applySpwQueryDisposition(HTML, {
    source: 'site-runtime',
    scope: 'document',
  });
  if (/(?:^|[?&])(?:condense|precipitate|screenshot)=/.test(window.location.search)) {
    const { applyPrecipitationRequest } = await import('./runtime/expression/precipitation-request.js');
    applyPrecipitationRequest(document);
  }

  runtimeCtx = createRuntimeContext();
  runtimeCtx.queryDisposition = queryDisposition;
  // Subscribe before any module mounts, or the trace misses the arrivals it
  // exists to record. The module itself is a bus handler and an array; the
  // costly parts of the instrument are opt-in calls on __SPW_SITE__.loadTrace.
  import('./runtime/arrival/load-trace.js')
    .then((m) => m.initLoadTrace(runtimeCtx))
    .catch(() => {});
  // Same reason, same seat: arrival-shells decides whether a landing is
  // perceptible, so it must be listening before the first module lands. On the
  // 124 flat routes it surveys the page, finds no wall, and does nothing
  // further — the cost of being wired everywhere is one querySelectorAll pass.
  import('./runtime/arrival/arrival-shells.js')
    .then((m) => runtimeCtx.addCleanup(m.initArrivalShells(runtimeCtx)))
    .catch(() => {});
  // A recipe step left on the clock follows the reader. With nothing on the
  // stove this is one key lookup and no file.
  if (readStorageText(STORAGE_KEYS.RECIPE_STEP)) {
    import('./runtime/page/recipe-step.js').then((m) => m.showRecipeStep()).catch(() => {});
  }
  // Project debug/qa posture after query disposition so dataset + URL agree.
  runtimeCtx.debugQa = applyDebugQaPostureToRoot(HTML, readDebugQaPosture());
  // Refresh debug token set for catalog gates (may have been filled by posture).
  runtimeCtx.debug = parseFeatureList(HTML?.dataset?.spwDebug || BODY?.dataset?.spwDebug);
  runtimeCtx.addCleanup(wireRuntimeTokens(runtimeCtx));
  performance.mark('spw:boot-start');
  runtimeLogger.info('runtime boot started', { route: runtimeCtx.route }, SPW_LOG_RELATIONSHIPS.LIFECYCLE);
  setPageState(PAGE_STATES.BOOTING);
  writeDatasetValue(document.documentElement, 'spwRuntimeStage', 'boot');
  runtimeCtx.addCleanup(initPageAttentionLifecycle(runtimeCtx));
  runtimeCtx.addCleanup(initRuntimeResourceAwareness(runtimeCtx));
  runtimeCtx.bus.emit('spw:page-boot', { route: runtimeCtx.route });

  // Settings/shell first; compose console and frame bindings overlap with that
  // parse instead of blocking dataset apply.
  const orchestratorReady = import('./runtime/page/state-orchestrator.js');
  await mountImmediateLayer(CORE_DEFS, runtimeCtx, { label: 'core' });
  const { orchestrator: frameState, bindGlobalInteractions } = await orchestratorReady;

  // Arm the visit after core: navigation, settings, and shell are enough to
  // read. Operator annotation and later waves still run immediately, but they
  // no longer hold the first useful view.
  bindGlobalInteractions();
  annotateDeepLinkTargets(document);
  setPageState(PAGE_STATES.INTERACTIVE);
  performance.mark('spw:page-interactive');
  performance.measure('spw:boot-to-interactive', 'spw:boot-start', 'spw:page-interactive');
  runtimeCtx.bus.emit('spw:page-interactive', { route: runtimeCtx.route });
  // The document is readable and navigable here. Components still hydrating
  // carry their own local busy state; the page no longer claims to be busy.
  document.body?.setAttribute('aria-busy', 'false');
  schedulePageArrival(runtimeCtx, runtimeCtx.pageArrivalKind || PAGE_ARRIVAL.ENTERING, 'page-enter');
  onIdle(() => ensureFlourishStyles());

  await loadNonCoreCatalog();

  const composeApi = installSpwCompositionConsole(window, {
    namespace: 'site-runtime',
    role: 'runtime',
    metaphor: 'composition-console',
    owns: 'query disposition, runtime inspection, tuning hooks',
    controls: {
      pageState: {
        clearAttentionSequence: clearPageAttentionSequence,
        describe: describePageStateSnapshot,
        contract: SPW_PAGE_STATE_CONTRACT,
        states: PAGE_STATES,
        presence: PAGE_PRESENCE,
        arrival: PAGE_ARRIVAL,
        arcs: ATTENTION_ARCS,
        resolveArc: resolveImplicitAttentionArc,
        events: {
          attention: PAGE_ATTENTION_EVENT,
          transition: PAGE_TRANSITION_EVENT,
        },
        annotateFloatingChrome,
        clear: clearPageState,
        init: initPageAttentionLifecycle,
        scheduleArrival: schedulePageArrival,
        setPageState,
        setAttentionState: setPageAttentionState,
        snapshot: snapshotPageState,
      },
      pageHooks: {
        annotate: annotatePageHooks,
        describe: describePageHook,
        focus: focusPageHook,
        contract: SPW_PAGE_HOOK_CONTRACT,
        list: listPageHooks,
        pulse: pulsePageHook,
        resolve: resolvePageHook,
        snapshot: snapshotPageHooks,
        states: PAGE_HOOK_STATES,
      },
      frameState: {
        ...frameState,
        bindGlobalInteractions,
      },
      modules: {
        audit: () => [...(runtimeCtx?.moduleAudit || [])],
        definitions: () => listModuleDefinitions(runtimeCtx),
        mount: (id, options = {}) => mountModuleById(id, runtimeCtx, options),
        unmount: (id, options = {}) => unmountModuleById(id, runtimeCtx, options),
        unmountAll: () => unmountAllModules(runtimeCtx),
        policy: () => runtimeCtx?.runtimePolicy || null,
        records: () => snapshotRuntimeModules(runtimeCtx),
        resources: () => snapshotRuntimeResourceReadiness(runtimeCtx),
        timings: () => runtimeCtx
          ? {
              ...getSpwPerformanceTimings(),
              lifecycle: snapshotModuleTimingStages(runtimeCtx),
              modules: snapshotRuntimeModules(runtimeCtx),
            }
          : null,
        // Discovery + timing customization surface (makes "knowing about runtime load"
        // and adjusting targeting feel first-class for editors and power users).
        // Returns the canonical timing policies, current posture, and a lightweight
        // view of what was considered vs actually mounted (aids targeting/debug).
        discovery: () => runtimeCtx ? buildLoadDiscoverySnapshot(runtimeCtx) : null,
      },
      deepLinks: {
        annotate: (root = document) => annotateDeepLinkTargets(root),
        list: (root = document) => snapshotDeepLinks(root),
      },
      composition: {
        annotate: (root = document, options = {}) => loadCompositionBox().then((m) => m.annotateCompositionBoxes(root, options)),
        inspect: (target, options = {}) => loadCompositionBox().then((m) => m.snapshotCompositionBox(target, options)),
        snapshot: (root = document, options = {}) => loadCompositionBox().then((m) => m.snapshotCompositionBoxes(root, options)),
      },
      physics: {
        snapshot: (root = document) => import('./runtime/physics/physical-model.js').then((m) => m.snapshotPhysicalModel(root)),
        describe: (value) => import('./runtime/physics/physical-model.js').then((m) => (
          value && value.spatial
            ? m.describePhysicalModelSummary(value)
            : m.describePhysicalModelSummary()
        )),
        contract: () => import('./runtime/physics/physical-model.js').then((m) => m.SPW_PHYSICAL_MODEL_CONTRACT),
      },
      attention: {
        snapshot: (root = document) => import('./runtime/attention/attention-architecture.js').then((m) => m.describeAttentionArchitecture(root)),
        contract: () => import('./runtime/attention/attention-architecture.js').then((m) => m.SPW_ATTENTION_ARCHITECTURE_CONTRACT || m.ATTENTION_ARCHITECTURE_CONTRACT),
      },
      featureClusters: {
        inspect: (target) => describeFeatureClusterElement(target),
        list: (root = document) => loadGestureContract().then((m) => m.snapshotFeatureClusters(root)),
        contract: FEATURE_CLUSTER_CONTRACT,
      },
      gestures: {
        contract: () => loadGestureContract().then((m) => m.describeGestureContract()),
        inspect: (target) => loadGestureContract().then((m) => m.describeGestureTarget(target)),
        list: (root = document) => loadGestureContract().then((m) => m.snapshotGestureTargets(root)),
        seeds: () => loadGestureContract().then((m) => m.GESTURE_SPELL_SEEDS.slice()),
      },
      routes: {
        current: () => describeCurrentPageSampleForSite(document),
        list: (root = document) => loadGestureContract().then((m) => m.collectRelatedRouteSamples(root)),
        open: async (pathname = '') => {
          const href = (await loadGestureContract()).normalizeRoutePath(pathname);
          if (!href) return '';
          window.location.assign(href);
          return href;
        },
      },
      samples: {
        page: (root = document) => describeCurrentPageSampleForSite(root),
        component: (target) => describeComponentSampleForSite(target),
      },
      effects: {
        expressions: snapshotSemanticExpressions,
        projections: snapshotProjectionEquations,
        summary: snapshotEffectSummary,
      },
    },
  });
  runtimeCtx.compose = composeApi;

  performance.mark('spw:immediate-non-core-layers-start');
  await Promise.all([
    mountImmediateLayer(FEATURE_DEFS, runtimeCtx, { label: 'feature' }),
    mountImmediateLayer(ENHANCEMENT_DEFS, runtimeCtx, { label: 'enhancement' }),
  ]);
  performance.mark('spw:immediate-non-core-layers-complete');
  performance.measure(
    'spw:immediate-non-core-layers',
    'spw:immediate-non-core-layers-start',
    'spw:immediate-non-core-layers-complete',
  );
  progressHydration(HYDRATION_STATES.ACTIVATING);
  // Visible roots earn a bounded preload. Idle catalog eligibility is a weaker
  // signal, so its hints wait for idle time and never hold the visible wave.
  await prefetchRuntimeResources(runtimeCtx, NON_CORE_DEFS, MOUNT_WHEN.VISIBLE, 'modulepreload', {
    limit: VISIBLE_MODULEPRELOAD_LIMIT,
  });
  onIdle(() => {
    prefetchRuntimeResources(runtimeCtx, NON_CORE_DEFS, MOUNT_WHEN.IDLE, 'prefetch', {
      limit: IDLE_PREFETCH_LIMIT,
    }).catch(() => {});
  });
  performance.mark('spw:immediate-layer-complete');
  performance.measure('spw:immediate-layer', 'spw:boot-start', 'spw:immediate-layer-complete');
  runtimeLogger.info('immediate layers mounted', { route: runtimeCtx.route }, SPW_LOG_RELATIONSHIPS.LIFECYCLE);
  primeRegions(runtimeCtx);
  refreshRegionProfiles(runtimeCtx, 'immediate-enrichment');

  scheduleRegionEnrichment(normalized.pageMeta, runtimeCtx);

  await mountVisibleFeatures(NON_CORE_DEFS, runtimeCtx);
  await mountInteractionFeatures(NON_CORE_DEFS, runtimeCtx);
  // Invitations are written last so a root that is already mounting by another
  // timing is never also advertised as waiting.
  await mountInvitedFeatures(NON_CORE_DEFS, runtimeCtx);

  progressHydration(HYDRATION_STATES.READY);
  setPageState(PAGE_STATES.HYDRATED);
  performance.mark('spw:page-hydrated');
  runtimeCtx.bus.emit('spw:page-hydrated', { route: runtimeCtx.route });

  await scheduleRegionEnrichment(normalized.pageMeta, runtimeCtx);
  await mountRegionLayer(REGION_DEFS, runtimeCtx);

  setPageState(PAGE_STATES.REGION_ENHANCED);
  performance.mark('spw:region-enhanced');
  runtimeCtx.bus.emit('spw:page-region-enhanced', { route: runtimeCtx.route });

  queueIdleEnhancements(NON_CORE_DEFS, runtimeCtx);

  whenWindowLoaded().then(() => {
    if (!runtimeCtx) return;
    performance.mark('spw:window-loaded');
    performance.measure('spw:full-boot', 'spw:boot-start', 'spw:window-loaded');
    runtimeLogger.info('site ready (window load)', { route: runtimeCtx.route }, SPW_LOG_RELATIONSHIPS.LIFECYCLE);
    refreshRuntime(runtimeCtx);
  });

  // Final site-ready mark for traces that end before full window load
  writeDatasetValue(document.documentElement, 'spwRuntimeStage', 'ready');
  performance.mark('spw:site-ready');
  performance.measure('spw:boot-to-ready', 'spw:boot-start', 'spw:site-ready');
  runtimeLogger.info('site ready (post region)', { route: runtimeCtx.route }, SPW_LOG_RELATIONSHIPS.LIFECYCLE);

  announceSpwConsoleSurface(window, composeApi, {
    timings: runtimeCtx.compose?.controls?.modules?.timings?.() || null,
  });

  // When layout/agent debug is active, warm layout-qa and log a one-line summary.
  if (runtimeCtx.debugQa?.layoutDebug || runtimeCtx.debugQa?.agentQa) {
    void import('./runtime/diagnostics/layout-qa.js').then(async (m) => {
      try {
        const report = m.snapshotLayoutQa({ ctx: runtimeCtx });
        const summary = m.summarizeLayoutQa(report);
        writeDatasetValue(HTML, 'spwLayoutQaGrade', summary.grade);
        runtimeLogger.info(
          `layoutQa ${summary.grade}`,
          { line: summary.line, posture: runtimeCtx.debugQa?.posture },
          SPW_LOG_RELATIONSHIPS.LIFECYCLE,
        );
      } catch (error) {
        runtimeLogger.debug?.('layoutQa warm failed', { error: String(error) }, SPW_LOG_RELATIONSHIPS.LIFECYCLE);
      }
    });
  }

  return runtimeCtx;
}

/* ==========================================================================
   14. Dev / manual hooks
   ========================================================================== */

window.__SPW_SITE__ = {
  bootSite,
  destroyRuntime,
  get bus() {
    return runtimeCtx?.bus || sharedBus;
  },
  help: (topic, options = {}) => window.spwCompose?.help?.(topic, options),
  logs: (filter, limit) => window.spwCompose?.logs?.(filter, limit) || readConsoleLogBuffer(limit),
  snapshot: () => window.spwCompose?.snapshot?.() || null,
  auditModules: () => [...(runtimeCtx?.moduleAudit || [])],
  listModules: () => listModuleDefinitions(runtimeCtx),
  /** Static catalog index (when/layer/costClass) without mount state. */
  catalogIndex: () => listModuleCatalogIndex(MODULE_DEFS),
  /** BRP-oriented rollup: byCostClass, enhancementImmediate, reclassCandidates. */
  catalogOptimization: () => summarizeModuleCatalogOptimization(MODULE_DEFS),
  mountModule: (id, options = {}) => mountModuleById(id, runtimeCtx, options),
  /** Load without mounting; `npm run check:built` asks this of every id. */
  loadModule: (id) => loadModuleById(id),
  unmountModule: (id, options = {}) => unmountModuleById(id, runtimeCtx, options),
  unmountAllModules: () => unmountAllModules(runtimeCtx),
  snapshotModules: () => snapshotRuntimeModules(runtimeCtx),
  timings: () => runtimeCtx
    ? {
        ...getSpwPerformanceTimings(),
        lifecycle: snapshotModuleTimingStages(runtimeCtx),
        modules: snapshotRuntimeModules(runtimeCtx),
      }
    : getSpwPerformanceTimings(),
  getLoadTimings: () => runtimeCtx
    ? {
        ...getSpwPerformanceTimings(),
        lifecycle: snapshotModuleTimingStages(runtimeCtx),
        modules: snapshotRuntimeModules(runtimeCtx),
      }
    : getSpwPerformanceTimings(),
  // Same discovery surface as the compose API for direct console/global access.
  discoverRuntimeLoad: () => runtimeCtx ? buildLoadDiscoverySnapshot(runtimeCtx) : null,
  discoverRuntimeResources: () => snapshotRuntimeResourceReadiness(runtimeCtx),
  discoverQuery: () => snapshotSpwQueryState(HTML),
  discoverDeepLinks: (root = document) => snapshotDeepLinks(root),
  composition: {
    annotate: (root = document, options = {}) => loadCompositionBox().then((m) => m.annotateCompositionBoxes(root, options)),
    inspect: (target, options = {}) => loadCompositionBox().then((m) => m.snapshotCompositionBox(target, options)),
    snapshot: (root = document, options = {}) => loadCompositionBox().then((m) => m.snapshotCompositionBoxes(root, options)),
  },
  /**
   * Workbench parser plus site join reading. Lazy — boot does not load it.
   * parse(source) uses parse(), not parseExpression(). join(source) is the
   * site-owned reading of `.` `,` `;` `~>` and `{mill}.{laminate}.{cure}`.
   */
  parser: {
    parse: (source, options) => import('./semantic/spw-runtime-parser.js').then((m) => m.parseSpw(source, options)),
    join: (source) => import('./semantic/expression-query.js').then((m) => m.readJoinChain(source)),
    hydrate: (el) => import('./semantic/expression-query.js').then((m) => m.readSpwHydration(el)),
    block: (el) => import('./semantic/spw-block-association.js').then((m) => m.resolveElementSpwBlock(el)),
    challenge: (source, options) => import('./semantic/spw-block-association.js').then((m) => m.challengeSpwDefinition(source, options)),
    build: () => import('./semantic/spw-workbench-reader.js').then((m) => m.SPW_PARSER_BUILD),
    contract: () => import('./semantic/spw-runtime-parser.js').then((m) => m.SPW_RUNTIME_PARSER_CONTRACT),
  },
  /**
   * Layout / packing / reflow / page-sizing QA for humans + agents.
   * Lazy-loads layout-qa.js. Prefer ?debug=layout for full CLS history.
   */
  /**
   * Step through this page's arrival and see what each step cost.
   * loadTrace.summary() for the rollup, .steps() for the sequence,
   * .highlight(n) to mark what step n touched, .stepTo(n) to wind back.
   * Recording is ambient and trivial; everything here is opt-in.
   */
  loadTrace: {
    steps: () => import('./runtime/arrival/load-trace.js').then((m) => m.getLoadSteps()),
    summary: () => import('./runtime/arrival/load-trace.js').then((m) => m.summarizeLoadTrace()),
    highlight: (index, options) => import('./runtime/arrival/load-trace.js').then((m) => m.highlightStep(index, options)),
    clear: () => import('./runtime/arrival/load-trace.js').then((m) => m.clearLoadTraceHighlight()),
    stepTo: (count) => import('./runtime/arrival/load-trace.js').then((m) => m.stepTo(count, window.__SPW_SITE__)),
  },
  /**
   * Why this page's arrivals were or were not perceptible.
   * field() reports shells, walls, dielectrics and whether the page can
   * conduct at all; reset() forgets grounding so a discharge can be seen
   * again on the next load. Pairs with `npm run reasons` for the static half.
   */
  arrivalField: {
    field: () => import('./runtime/arrival/arrival-shells.js').then((m) => m.describeArrivalField()),
    survey: () => import('./runtime/arrival/arrival-shells.js').then((m) => m.surveyArrivalField()),
    reset: (surface) => import('./runtime/arrival/arrival-shells.js').then((m) => m.resetArrivalGrounding(surface)),
  },
  layoutQa: {
    snapshot: (options = {}) => import('./runtime/diagnostics/layout-qa.js').then((m) => m.snapshotLayoutQa({
      ...options,
      ctx: runtimeCtx,
    })),
    summary: (options = {}) => import('./runtime/diagnostics/layout-qa.js').then(async (m) => {
      const report = await m.snapshotLayoutQa({ ...options, ctx: runtimeCtx });
      return m.summarizeLayoutQa(report);
    }),
    page: () => import('./runtime/diagnostics/layout-qa.js').then((m) => m.snapshotPageSizing()),
    packing: (root = document, options = {}) => import('./runtime/diagnostics/layout-qa.js').then((m) => m.snapshotPacking(root, options)),
    inspect: (target, options = {}) => import('./runtime/diagnostics/layout-qa.js').then((m) => m.inspectLayoutTarget(target, options)),
    recipes: () => import('./runtime/diagnostics/layout-qa.js').then((m) => m.layoutQaRecipes()),
    contract: () => import('./runtime/diagnostics/layout-qa.js').then((m) => m.SPW_LAYOUT_QA_CONTRACT),
  },
  /** Shared ?debug / ?qa / ?log posture (layout-shift, debugOnly modules, agents). */
  debugQa: {
    posture: () => describeDebugQaPosture(runtimeCtx?.debugQa || readDebugQaPosture()),
    read: () => readDebugQaPosture(),
    apply: () => {
      const posture = applyDebugQaPostureToRoot(HTML, readDebugQaPosture());
      if (runtimeCtx) {
        runtimeCtx.debugQa = posture;
        runtimeCtx.debug = parseFeatureList(HTML?.dataset?.spwDebug || BODY?.dataset?.spwDebug);
      }
      return describeDebugQaPosture(posture);
    },
    presets: SPW_DEBUG_QA_PRESETS,
    contract: SPW_DEBUG_QA_CONTRACT,
    isLayout: () => hasLayoutDebug(runtimeCtx?.debugQa || readDebugQaPosture()),
    isAgent: () => hasDebugOrQAModeFromPosture(runtimeCtx, runtimeCtx?.debugQa || readDebugQaPosture()),
  },
  featureClusters: {
    inspect: (target) => describeFeatureClusterElement(target),
    list: (root = document) => loadGestureContract().then((m) => m.snapshotFeatureClusters(root)),
    contract: FEATURE_CLUSTER_CONTRACT,
  },
  gestures: {
    contract: () => loadGestureContract().then((m) => m.describeGestureContract()),
    inspect: (target) => loadGestureContract().then((m) => m.describeGestureTarget(target)),
    list: (root = document) => loadGestureContract().then((m) => m.snapshotGestureTargets(root)),
    seeds: () => loadGestureContract().then((m) => m.GESTURE_SPELL_SEEDS.slice()),
  },
  beats: {
    snapshot: () => {
      try {
        // Lazy to keep surface small when not debug-gated
        return import('./runtime/diagnostics/observation-beats.js').then(m => m.snapshotObservationBeats?.() || { active: [], contract: null });
      } catch {
        return { active: [], contract: null };
      }
    },
    listActive: () => {
      // Fallback sync view via DOM when module not fully loaded
      const root = document.documentElement;
      return root.dataset.spwActiveBeat ? [{
        id: root.dataset.spwActiveBeat,
        state: root.dataset.spwActiveBeatState || 'gathering',
        reason: root.dataset.spwActiveBeatReason || 'qa',
      }] : [];
    },
  },
  routes: {
    current: () => describeCurrentPageSampleForSite(document),
    list: (root = document) => loadGestureContract().then((m) => m.collectRelatedRouteSamples(root)),
    open: async (pathname = '') => {
      const href = (await loadGestureContract()).normalizeRoutePath(pathname);
      if (!href) return '';
      window.location.assign(href);
      return href;
    },
  },
  samples: {
    page: (root = document) => describeCurrentPageSampleForSite(root),
    component: (target) => describeComponentSampleForSite(target),
  },
  effects: snapshotEffectSummary,
  expressions: snapshotSemanticExpressions,
  projections: snapshotProjectionEquations,
  refreshRuntime: () => runtimeCtx && refreshRuntime(runtimeCtx),
  getContext: () => runtimeCtx,
  // Runtime state + token utilities (high-value for external tools, serialization, and CSS consumers)
  runtimeTokens: {
    update: () => runtimeCtx && updateRuntimeStateTokens(runtimeCtx),
    snapshot: () => runtimeCtx && snapshotRuntimeAsSpellbook(runtimeCtx),
    getCurrent: () => ({
      activeLayers: HTML?.dataset?.spwActiveLayers || '',
      enhancementIntensity: parseFloat(HTML?.style.getPropertyValue('--spw-runtime-enhancement-intensity') || '0'),
      featureIntensity: parseFloat(HTML?.style.getPropertyValue('--spw-runtime-feature-intensity') || '0'),
      layerCount: parseInt(HTML?.style.getPropertyValue('--spw-runtime-layer-count') || '0', 10),
    }),
  },
};

if (window.spwRuntimeAudit) {
  window.spwRuntimeAudit = Object.freeze({
    ...window.spwRuntimeAudit,
    gestures: (root = document) => loadGestureContract().then((m) => m.snapshotGestureTargets(root)),
    gestureContract: () => loadGestureContract().then((m) => m.describeGestureContract()),
  });
}

/* ==========================================================================
   15. Start
   ========================================================================== */

void bootSite();
