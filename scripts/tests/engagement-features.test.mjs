import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { clampIndex, getWeekIndex } from '../../public/js/typed/feed-utils.js';
import {
  buildDismissKey,
  buildVisibleNotices,
  getDateKeys,
  getRuntimeRewardPolicy,
  normalizeNotice,
  resolveNoticePresentation,
  restingSeatDecision,
  selectIntentNotice,
  shouldSuppressScheduledNotices,
  selectScheduleItems,
  slugify,
  shouldSuppressNotice,
} from '../../public/js/interface/discovery-notices.js';
import {
  dailyCadenceForDate,
  feedLocale,
  pickDaily,
  pickWeekly,
  reconcilePromoGrid,
  releaseCycleForDate,
  upcomingReleaseForecasts,
} from '../../public/js/typed/promo-wonder-cycle.js';
import { createModuleLoader } from '../../public/js/runtime/orchestration/loader.js';
import { MODULE_LAYERS, MOUNT_WHEN } from '../../public/js/runtime/catalog/constants.js';
import {
  SPW_FEATURE_DISCOVERY_CONTRACT,
  initFeatureDiscovery,
  normalizeFeatureTrigger,
} from '../../public/js/runtime/discovery/feature-discovery.js';
import { createRegistry } from '../../public/js/kernel/module-registry.js';
import { readRuntimePolicy } from '../../public/js/runtime/orchestration/policy.js';
import {
  resolvePackFillFromCount,
  resolvePackLayoutForWidth,
  resolvePackRegionItemCount,
} from '../../public/js/runtime/regions/composition-box-model.js';
import {
  buildVariantEdge,
  resolveVariantChoice,
  resolveMeasureTierVariant,
  selectMode,
  selectProfileBiasedVariant,
  initVariantSelection,
  VARIANT_EVENT,
  SPW_MODULE_EXPORT as variantSelectionExport,
  spwModule as variantSelectionModule,
} from '../../public/js/runtime/regions/variant-selection.js';
import { parseSpwDefinition, serializeElementToSpw } from '../../public/js/semantic/spw-block-association.js';
import {
  SPW_MODULE_EXPORT as compositionBoxModelExport,
  spwModule as compositionBoxModelModule,
  initSpwCompositionBoxModel,
} from '../../public/js/runtime/regions/composition-box-model.js';

test('component packing resolves width and fill on independent axes', () => {
  assert.equal(resolvePackLayoutForWidth(415), 'stack');
  assert.equal(resolvePackLayoutForWidth(416), 'split');
  assert.equal(resolvePackLayoutForWidth(703), 'split');
  assert.equal(resolvePackLayoutForWidth(704), 'feature');
  assert.equal(resolvePackLayoutForWidth(704, 2), 'split');
  assert.equal(resolvePackLayoutForWidth(704, 1), 'stack');
  assert.equal(resolvePackLayoutForWidth(704, ['body', 'actions']), 'split');
  assert.equal(resolvePackLayoutForWidth(704, ['media', 'body', 'actions']), 'feature');
  assert.equal(resolvePackLayoutForWidth(704, ['body', 'body', 'actions']), 'split');
  assert.equal(resolvePackLayoutForWidth(831, ['context', 'body', 'actions']), 'stack');
  assert.equal(resolvePackLayoutForWidth(832, ['context', 'body', 'actions']), 'split');
  assert.equal(resolvePackLayoutForWidth(415, 3), 'stack');
  assert.equal(resolvePackFillFromCount(2), 'sparse');
  assert.equal(resolvePackFillFromCount(5), 'balanced');
  assert.equal(resolvePackFillFromCount(6), 'full');
  assert.equal(resolvePackRegionItemCount([{ children: [] }, { children: [] }]), 2);
  assert.equal(resolvePackRegionItemCount([{ children: [1, 2] }, { children: [1, 2, 3] }]), 5);
});

test('variant choice honors explicit intent and names its traversed edge', () => {
  assert.equal(resolveVariantChoice({ requested: 'inspect', pressed: 'read' }), 'inspect');
  assert.equal(resolveVariantChoice({ pressed: 'read', visible: 'compare' }), 'read');
  assert.equal(resolveVariantChoice({ visible: 'compare', fallback: 'build' }), 'compare');
  assert.equal(resolveVariantChoice({ fallback: 'build' }), 'build');
  assert.deepEqual(buildVariantEdge('read', 'inspect'), {
    from: 'read',
    to: 'inspect',
    changed: true,
    label: 'read → inspect',
  });
  assert.equal(buildVariantEdge('inspect', 'inspect').changed, false);
});

test('resolveMeasureTierVariant resolves variants from measure bands or tiers', () => {
  const map = { compact: 'simple', balanced: 'standard', wide: 'expanded' };
  assert.equal(resolveMeasureTierVariant('compact', map), 'simple');
  assert.equal(resolveMeasureTierVariant('wide', map), 'expanded');
  assert.equal(resolveMeasureTierVariant('maximal', map, 'fallback-variant'), 'fallback-variant');
  assert.equal(resolveMeasureTierVariant('', map, 'fallback-variant'), 'fallback-variant');
  assert.equal(resolveMeasureTierVariant('compact', null, 'fallback-variant'), 'fallback-variant');
});

test('variant selection marks the panel a lens change reveals and reports the edge', () => {
  const createMockButton = (mode, pressed = false) => {
    const attrs = new Map([
      ['data-mode-group', 'test-group'],
      ['data-set-mode', mode],
      ['aria-pressed', pressed ? 'true' : 'false'],
    ]);
    const listeners = new Map();
    const btn = Object.create(HTMLElement.prototype);
    Object.assign(btn, {
      nodeType: 1,
      tagName: 'BUTTON',
      dataset: { modeGroup: 'test-group', setMode: mode },
      getAttribute(name) { return attrs.get(name) ?? null; },
      hasAttribute(name) { return attrs.has(name); },
      setAttribute(name, val) {
        attrs.set(name, String(val));
        if (name.startsWith('data-')) {
          const camel = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          btn.dataset[camel] = String(val);
        }
      },
      removeAttribute(name) {
        attrs.delete(name);
        if (name.startsWith('data-')) {
          const camel = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
          delete btn.dataset[camel];
        }
      },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, []);
        listeners.get(type).push(fn);
      },
      removeEventListener(type, fn) {
        const list = listeners.get(type) || [];
        listeners.set(type, list.filter((l) => l !== fn));
      },
      dispatchEvent(event) {
        const list = listeners.get(event.type) || [];
        list.forEach((fn) => fn(event));
        return true;
      },
      focus() {
        btn.isFocused = true;
      },
      closest() {
        return null;
      },
      matches() {
        return false;
      },
    });
    return btn;
  };

  const createMockPanel = (mode, hidden = false) => {
    const attrs = new Map([
      ['data-mode-group', 'test-group'],
      ['data-mode-panel', mode],
    ]);
    return {
      nodeType: 1,
      tagName: 'DIV',
      dataset: { modeGroup: 'test-group', modePanel: mode },
      hidden,
      getAttribute(name) { return attrs.get(name) ?? null; },
      hasAttribute(name) { return attrs.has(name); },
      setAttribute(name, val) { attrs.set(name, String(val)); },
      removeAttribute(name) { attrs.delete(name); },
      closest() { return null; },
      matches() { return false; },
      querySelectorAll() { return []; },
    };
  };

  const btnAlpha = createMockButton('alpha', true);
  const btnBeta = createMockButton('beta', false);
  const btnGamma = createMockButton('gamma', false);
  const panelAlpha = createMockPanel('alpha', false);
  const panelBeta = createMockPanel('beta', true);
  const panelGamma = createMockPanel('gamma', true);

  const buttons = [btnAlpha, btnBeta, btnGamma];
  const panels = [panelAlpha, panelBeta, panelGamma];

  const mockRoot = {
    querySelectorAll(selector) {
      if (selector.includes('data-set-mode')) return buttons;
      if (selector.includes('data-mode-panel')) return panels;
      return [];
    },
    querySelector(selector) {
      if (selector.includes('data-mode-panel')) {
        return panels.find((p) => selector.includes(p.getAttribute('data-mode-panel'))) || null;
      }
      return null;
    },
    documentElement: { dataset: {} },
    body: { dataset: {} },
  };

  const emittedEvents = [];
  const onVariantSelected = (e) => emittedEvents.push(e.detail);
  document.addEventListener(VARIANT_EVENT, onVariantSelected);
  const requests = [];
  const onRequest = (e) => requests.push(e.detail);
  document.addEventListener('spw:lens:request', onRequest);

  try {
    const cleanup = initVariantSelection(mockRoot);

    // Authored state is marked; the control itself is never written here.
    assert.equal(panelAlpha.dataset.spwVariantSelected, 'true');
    assert.equal(btnAlpha.getAttribute('tabindex'), null);
    assert.equal(emittedEvents.length, 0);

    // The lens owner's change arrives: marks move and the edge is reported once.
    panelAlpha.hidden = true;
    panelBeta.hidden = false;
    btnAlpha.setAttribute('aria-pressed', 'false');
    btnBeta.setAttribute('aria-pressed', 'true');
    document.dispatchEvent({ type: 'spw:mode-change', detail: { group: 'test-group', mode: 'beta', previousMode: 'alpha', source: 'mode-switch' } });
    assert.equal(panelBeta.dataset.spwVariantSelected, 'true');
    assert.equal(panelAlpha.dataset.spwVariantSelected, undefined);
    assert.equal(emittedEvents.length, 1);
    assert.equal(emittedEvents[0].variant, 'beta');
    assert.equal(emittedEvents[0].edge.from, 'alpha');
    assert.equal(emittedEvents[0].edge.to, 'beta');
    assert.equal(emittedEvents[0].source, 'mode-switch');

    // The boot restatement marks without reporting a selection.
    document.dispatchEvent({ type: 'spw:mode-change', detail: { group: 'test-group', mode: 'beta', source: 'initial' } });
    assert.equal(emittedEvents.length, 1);

    // A mode the group does not have leaves marks and the event stream alone.
    document.dispatchEvent({ type: 'spw:mode-change', detail: { group: 'test-group', mode: 'missing', source: 'mode-switch' } });
    assert.equal(panelBeta.dataset.spwVariantSelected, 'true');
    assert.equal(emittedEvents.length, 1);

    // selectMode asks the owner, names the edge, and writes nothing itself.
    const edge = selectMode(btnGamma, mockRoot, 'api');
    assert.equal(edge.from, 'beta');
    assert.equal(edge.to, 'gamma');
    assert.equal(requests.length, 1);
    assert.equal(requests[0].group, 'test-group');
    assert.equal(requests[0].mode, 'gamma');
    assert.equal(requests[0].source, 'api');
    assert.equal(btnGamma.getAttribute('aria-pressed'), 'false');
    assert.equal(selectMode(createMockButton('missing', false), mockRoot, 'api'), null);
    assert.equal(requests.length, 1);

    cleanup();
  } finally {
    document.removeEventListener(VARIANT_EVENT, onVariantSelected);
    document.removeEventListener('spw:lens:request', onRequest);
  }
});

test('variant selection and composition box model export standard SPW_MODULE_EXPORT shapes', () => {
  assert.equal(variantSelectionExport.id, 'variant-selection');
  assert.equal(typeof variantSelectionExport.mount, 'function');
  assert.equal(variantSelectionModule, variantSelectionExport);
  assert.ok(Array.isArray(variantSelectionExport.updates));
  assert.ok(variantSelectionExport.updates.includes('structural:data-spw-variant-selected'));

  assert.equal(compositionBoxModelExport.id, 'composition-box-model');
  assert.equal(typeof compositionBoxModelExport.mount, 'function');
  assert.equal(compositionBoxModelModule, compositionBoxModelExport);
});

test('composition box model binds and unbinds spw:variant-selected listener', () => {
  const registeredListeners = new Map();
  const origAddEventListener = document.addEventListener;
  const origRemoveEventListener = document.removeEventListener;

  document.addEventListener = (type, fn) => {
    registeredListeners.set(type, fn);
  };
  document.removeEventListener = (type, fn) => {
    if (registeredListeners.get(type) === fn) {
      registeredListeners.delete(type);
    }
  };

  try {
    const handle = initSpwCompositionBoxModel({ root: { querySelectorAll: () => [] } });
    assert.ok(registeredListeners.has(VARIANT_EVENT), 'composition box model must listen to spw:variant-selected');
    handle.cleanup();
    assert.equal(registeredListeners.has(VARIANT_EVENT), false, 'cleanup must unbind spw:variant-selected');
  } finally {
    document.addEventListener = origAddEventListener;
    document.removeEventListener = origRemoveEventListener;
  }
});

test('feature discovery keeps regional attention opt-in and bounded', () => {
  assert.equal(normalizeFeatureTrigger('attention-settle'), 'attention-settle');
  assert.equal(normalizeFeatureTrigger('manual'), 'manual');
  assert.equal(normalizeFeatureTrigger('unknown'), 'view');
  assert.deepEqual(
    SPW_FEATURE_DISCOVERY_CONTRACT.triggerModels,
    ['view', 'attention-settle', 'manual'],
  );

  const runtime = initFeatureDiscovery({ html: document.documentElement });
  assert.doesNotThrow(() => runtime.cleanup(), 'feature discovery teardown must reset WeakSet memory safely');
  assert.equal(document.documentElement.dataset.spwFeatureDiscoveryInit, undefined);
});

test('feature discovery waits for settled regional attention before recording an encounter', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'], now: 0 });
  t.after(() => t.mock.timers.reset());
  const originalQuerySelectorAll = document.querySelectorAll;
  const originalGetElementById = document.getElementById;
  const originalAddEventListener = document.addEventListener;
  const originalRemoveEventListener = document.removeEventListener;
  let sectionListener = null;

  const attributes = new Map([
    ['data-spw-feature', 'regional-surprise'],
    ['data-spw-feature-trigger', 'attention-settle'],
    ['data-spw-feature-traits', 'regional-memory'],
  ]);
  const element = {
    nodeType: 1,
    dataset: { spwFeature: 'regional-surprise' },
    isConnected: true,
    getAttribute(name) { return attributes.get(name) ?? null; },
    hasAttribute(name) { return attributes.has(name); },
    setAttribute(name, value) { attributes.set(name, String(value)); },
    removeAttribute(name) { attributes.delete(name); },
    matches(selector) { return selector.includes('data-spw-feature-trigger="attention-settle"'); },
    closest() { return null; },
    querySelectorAll() { return []; },
  };

  document.querySelectorAll = () => [element];
  document.getElementById = (id) => (id === 'regional-surprise-section' ? element : null);
  document.addEventListener = (type, listener) => {
    if (type === 'spw:section-locomotion-state') sectionListener = listener;
  };
  document.removeEventListener = (type, listener) => {
    if (type === 'spw:section-locomotion-state' && sectionListener === listener) sectionListener = null;
  };

  const html = {
    dataset: {
      spwPageSectionCurrent: 'regional-surprise-section',
      spwPageSectionPhase: 'settled',
    },
  };
  let runtime;
  try {
    runtime = initFeatureDiscovery({ html });
    assert.ok(sectionListener, 'attention-settle listener is installed only with feature discovery');
    assert.equal(attributes.has('data-spw-feature-encounter'), false);

    sectionListener({
      detail: {
        currentId: 'regional-surprise-section',
        phase: 'settled',
      },
    });
    assert.equal(attributes.has('data-spw-feature-encounter'), false, 'the region is not recorded immediately');

    t.mock.timers.tick(900);
    assert.equal(attributes.get('data-spw-feature-encounter'), 'novel');
    assert.equal(
      window.spwFeatureDiscovery.get().species['regional-surprise'],
      undefined,
      'attention-settle encounters default to session memory rather than persistent storage',
    );
    assert.equal(
      window.spwFeatureDiscovery.get().traits['regional-memory'],
      undefined,
      'bounded attention traits do not leak into the persistent convergence ledger',
    );
  } finally {
    runtime?.cleanup();
    document.querySelectorAll = originalQuerySelectorAll;
    document.getElementById = originalGetElementById;
    document.addEventListener = originalAddEventListener;
    document.removeEventListener = originalRemoveEventListener;
  }
});

const noticeFeed = {
  sourceLocale: 'en',
  daily: [
    {
      promo: {
        label: 'Daily promo',
        title: 'Help the next release land',
        summary: 'Releases are scheduled for the 13th and 26th of each month.',
        href: '/services/#support',
        cta: 'Open support',
        why: 'A direct contribution keeps the monthly cadence steady.',
      },
    },
    {
      promo: {
        label: 'Daily promo',
        title: 'Keep the release rhythm steady',
        summary: 'Development costs are around $250 per month.',
        href: '/now/',
        cta: 'Review funding',
      },
    },
  ],
  weekly: [
    {
      promo: {
        label: 'Weekly promo',
        title: 'Keep the release rhythm steady',
        summary: 'Development costs are around $250 per month.',
        href: '/now/',
        cta: 'Review funding',
        why: 'One steady contribution helps keep releases on the 13th and 26th.',
      },
    },
    {
      promo: {
        label: 'Weekly promo',
        title: 'Support the next release',
        summary: 'Direct support keeps the public cadence open.',
        href: '/services/#support',
        cta: 'Open support',
      },
    },
  ],
};

const promoFeed = {
  sourceLocale: '  fr ',
  daily: [
    {
      promo: {
        title: 'Monday promo',
        summary: 'First daily option.',
        href: '/alpha/',
      },
      wonder: {
        title: 'Monday wonder',
        summary: 'First daily wonder.',
        href: '/wonder-alpha/',
      },
    },
    {
      promo: {
        title: 'Tuesday promo',
        summary: 'Second daily option.',
        href: '/beta/',
      },
      wonder: {
        title: 'Tuesday wonder',
        summary: 'Second daily wonder.',
        href: '/wonder-beta/',
      },
    },
  ],
  weekly: [
    {
      promo: {
        title: 'Week one promo',
        summary: 'First weekly option.',
        href: '/week-one/',
      },
      wonder: {
        title: 'Week one wonder',
        summary: 'First weekly wonder.',
        href: '/wonder-week-one/',
      },
    },
    {
      promo: {
        title: 'Week two promo',
        summary: 'Second weekly option.',
        href: '/week-two/',
      },
      wonder: {
        title: 'Week two wonder',
        summary: 'Second weekly wonder.',
        href: '/wonder-week-two/',
      },
    },
  ],
};

const date = new Date('2026-04-13T12:00:00-05:00');

test('runtime resource probes are bounded while resource hints keep catalog order', async () => {
  const definitions = Array.from({ length: 7 }, (_, index) => ({
    id: `probe-${index}`,
    layer: MODULE_LAYERS.ENHANCEMENT,
    when: MOUNT_WHEN.VISIBLE,
    specifier: `/public/js/probe-${index}.js`,
  }));
  const hinted = [];
  let active = 0;
  let maxActive = 0;

  const loader = createModuleLoader({
    moduleDefs: definitions,
    html: document.documentElement,
    body: document.body,
    resourceProbeConcurrency: 3,
    matchesRoute: () => true,
    matchesFeatures: () => true,
    hasSelector: () => true,
    getRoots: () => [],
    hasDebugOrQAMode: () => false,
    readConnectionPosture: () => 'fast',
    shouldPrefetchRuntimeResources: () => true,
    extractDynamicImportSpecifier: (definition) => definition.specifier,
    moduleSpecifierToUrl: (specifier) => specifier,
    ensureResourceHint: (href) => {
      hinted.push(href);
      return true;
    },
    isRuntimeResourceCached: async (href) => {
      const index = Number.parseInt(href.match(/probe-(\d+)/)?.[1] || '0', 10);
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, (7 - index) * 2));
      active -= 1;
      return false;
    },
    requestServiceWorkerPrefetch: () => false,
    requestServiceWorkerCacheSummary: () => false,
    refreshRegionProfiles: () => {},
    setPageState: () => {},
  });
  const emitted = [];
  const ctx = {
    route: '/',
    features: new Set(),
    runtimePolicy: {
      timing: 'normal',
      timingByModule: new Map(),
      only: new Set(),
      skip: new Set(),
      audit: false,
    },
    moduleSkipAuditKeys: new Set(),
    resourceReadiness: new Map(),
    bus: { emit: (event, detail) => emitted.push({ event, detail }) },
  };

  const resources = await loader.prefetchRuntimeResources(
    ctx,
    definitions,
    MOUNT_WHEN.VISIBLE,
    'modulepreload',
  );
  const expectedOrder = definitions.map((definition) => definition.specifier);

  assert.equal(maxActive, 3);
  assert.deepEqual(hinted, expectedOrder);
  assert.deepEqual(resources.map((entry) => entry.href), expectedOrder);
  assert.deepEqual([...ctx.resourceReadiness.values()].map((entry) => entry.href), expectedOrder);
  assert.equal(emitted.at(-1)?.detail?.probeConcurrency, 3);
});

test('runtime resource hints stop at the requested limit in catalog order', async () => {
  const definitions = Array.from({ length: 5 }, (_, index) => ({
    id: `limit-${index}`,
    layer: MODULE_LAYERS.ENHANCEMENT,
    when: MOUNT_WHEN.VISIBLE,
    specifier: `/public/js/limit-${index}.js`,
  }));
  const hinted = [];
  const loader = createModuleLoader({
    moduleDefs: definitions,
    html: document.documentElement,
    body: document.body,
    matchesRoute: () => true,
    matchesFeatures: () => true,
    hasSelector: () => true,
    getRoots: () => [],
    hasDebugOrQAMode: () => false,
    readConnectionPosture: () => 'fast',
    shouldPrefetchRuntimeResources: () => true,
    extractDynamicImportSpecifier: (definition) => definition.specifier,
    moduleSpecifierToUrl: (specifier) => specifier,
    ensureResourceHint: (href) => {
      hinted.push(href);
      return true;
    },
    isRuntimeResourceCached: async () => false,
    requestServiceWorkerPrefetch: () => false,
    requestServiceWorkerCacheSummary: () => false,
    refreshRegionProfiles: () => {},
    setPageState: () => {},
  });
  const ctx = {
    route: '/',
    features: new Set(),
    runtimePolicy: {
      timing: 'normal',
      timingByModule: new Map(),
      only: new Set(),
      skip: new Set(),
      audit: false,
    },
    moduleSkipAuditKeys: new Set(),
    resourceReadiness: new Map(),
    bus: { emit() {} },
  };

  const resources = await loader.prefetchRuntimeResources(
    ctx,
    definitions,
    MOUNT_WHEN.VISIBLE,
    'modulepreload',
    { limit: 2 },
  );

  assert.deepEqual(hinted, ['/public/js/limit-0.js', '/public/js/limit-1.js']);
  assert.equal(resources.length, 2);
  assert.equal(ctx.resourceReadiness.size, 2);
});

test('a wave probes the selector only of a def that passed its cheap gates', async () => {
  const definitions = [
    { id: 'visible-hit', when: MOUNT_WHEN.VISIBLE, selector: '.hit' },
    { id: 'visible-miss', when: MOUNT_WHEN.VISIBLE, selector: '.miss' },
    { id: 'idle-hit', when: MOUNT_WHEN.IDLE, selector: '.hit' },
    { id: 'visible-skipped', when: MOUNT_WHEN.VISIBLE, selector: '.hit' },
  ].map((def) => ({ ...def, layer: MODULE_LAYERS.ENHANCEMENT, specifier: `/public/js/${def.id}.js` }));
  const probed = [];
  const loader = createModuleLoader({
    moduleDefs: definitions,
    html: document.documentElement,
    body: document.body,
    matchesRoute: () => true,
    matchesFeatures: () => true,
    hasSelector: (def) => {
      probed.push(def.id);
      return def.selector === '.hit';
    },
    getRoots: () => [],
    hasDebugOrQAMode: () => false,
    readConnectionPosture: () => 'fast',
    shouldPrefetchRuntimeResources: () => false,
    extractDynamicImportSpecifier: (definition) => definition.specifier,
    moduleSpecifierToUrl: (specifier) => specifier,
    ensureResourceHint: () => false,
    isRuntimeResourceCached: async () => false,
    requestServiceWorkerPrefetch: () => false,
    requestServiceWorkerCacheSummary: () => false,
    refreshRegionProfiles: () => {},
    setPageState: () => {},
  });
  const makeCtx = (audit) => ({
    route: '/',
    features: new Set(),
    runtimePolicy: {
      timing: 'normal',
      timingByModule: new Map(),
      only: new Set(),
      skip: new Set(['visible-skipped']),
      audit,
    },
    moduleAudit: [],
    moduleSkipAuditKeys: new Set(),
    resourceReadiness: new Map(),
    bus: { emit() {} },
  });

  const resources = await loader.prefetchRuntimeResources(makeCtx(false), definitions, MOUNT_WHEN.VISIBLE, 'modulepreload');
  assert.deepEqual(resources.map((entry) => entry.id), ['visible-hit']);
  assert.deepEqual(probed, ['visible-hit', 'visible-miss']);

  probed.length = 0;
  // The audit logs each skip through console.info; the probe list is the assertion.
  const info = console.info;
  console.info = () => {};
  try {
    await loader.prefetchRuntimeResources(makeCtx(true), definitions, MOUNT_WHEN.VISIBLE, 'modulepreload');
  } finally {
    console.info = info;
  }
  assert.deepEqual(probed, definitions.map((def) => def.id), 'the audit still asks every def why it was skipped');
});

test('discovery notice selection stays deterministic', () => {
  const keys = getDateKeys(date);
  const selected = selectScheduleItems(noticeFeed, date);
  const weeklyIndex = clampIndex(getWeekIndex(date), noticeFeed.weekly.length);

  assert.equal(keys.isoDay, '2026-04-13');
  assert.equal(selected.length, 2);
  assert.equal(selected[0].cadence, 'daily');
  assert.equal(selected[0].label, 'monday promo');
  assert.equal(selected[0].source.title, 'Keep the release rhythm steady');
  assert.equal(selected[1].cadence, 'weekly');
  assert.equal(selected[1].scheduleKey, keys.isoWeek);
  assert.equal(selected[1].source.title, noticeFeed.weekly[weeklyIndex].promo.title);
});

test('discovery notices normalize a flat payload that carries its own string source', () => {
  // Regression: state-inspector.js, query-link-composer.js, and this file's
  // own handleFeatureLearningToast all dispatch a flat payload with a plain
  // source: '<string>' provenance field. normalizeNotice() used to treat
  // any truthy raw.source as a nested object to unwrap (real for
  // selectScheduleItems()'s feed rows, see the next test) — reading
  // title/href/summary off a String primitive instead, which is always
  // undefined, silently returning null. All three callers' toasts never
  // rendered until this was fixed.
  const normalized = normalizeNotice(
    {
      label: 'Gesture noticed',
      title: 'Pinch-to-resize text is off',
      summary: 'That two-finger pinch would step the text size, but the setting is off right now.',
      href: '/settings/dials/#typography-settings',
      cta: 'Open Settings',
      why: 'attention[pinch-scale] recognized the gesture instead of doing nothing.',
      presentation: 'toast',
      source: 'pinch-scale-hint',
    },
    'learning',
    'pinch-scale-hint',
    0,
    'en',
  );

  assert.ok(normalized, 'a flat payload with a string source field must still normalize');
  assert.equal(normalized.title, 'Pinch-to-resize text is off');
  assert.equal(normalized.href, '/settings/dials/#typography-settings');
});

test('discovery notices still unwrap a feed row whose source is the real promo object', () => {
  // selectScheduleItems() wraps a feed row as { source: dailyRow.promo, ... }
  // — that raw.source IS the object carrying title/href/summary, and this
  // unwrap is load-bearing (see "discovery notice selection stays
  // deterministic" above, which exercises the same shape end to end).
  const normalized = normalizeNotice(
    {
      cadence: 'daily',
      scheduleKey: '2026-04-13',
      label: 'monday promo',
      source: {
        title: 'Feed-wrapped promo',
        summary: 'This lives under raw.source, not at the top level.',
        href: '/services/#support',
      },
      index: 0,
    },
    'daily',
    '2026-04-13',
    0,
    'en',
  );

  assert.ok(normalized, 'a feed row wrapping its fields under source must still normalize');
  assert.equal(normalized.title, 'Feed-wrapped promo');
  assert.equal(normalized.href, '/services/#support');
});

test('discovery notices keep dismiss keys and suppression rules stable', () => {
  const normalized = normalizeNotice(
    {
      title: 'Help the next release land',
      summary: 'Releases are scheduled for the 13th and 26th of each month.',
      href: '/services/#support',
      cta: 'Open support',
      why: 'A direct contribution keeps the monthly cadence steady.',
    },
    'daily',
    '2026-04-13',
    1,
    'en',
  );

  assert.ok(normalized);
  assert.equal(normalized.why, 'A direct contribution keeps the monthly cadence steady.');
  assert.equal(normalized.dismissKey, buildDismissKey('daily', normalized, '2026-04-13', 1));
  assert.equal(slugify('  Help the next release land  '), 'help-the-next-release-land');
  assert.equal(shouldSuppressNotice(normalized, '2026-04-13', {}, '/services/'), true);
  assert.equal(shouldSuppressNotice(normalized, '2026-04-13', { [normalized.dismissKey]: '2026-04-13' }, '/other/'), true);
  assert.equal(shouldSuppressNotice(normalized, '2026-04-14', {}, '/other/'), false);
});

test('an intent picks the promo that serves it, and no intent says nothing', () => {
  const feed = {
    daily: [
      { promo: { operator: '@', intents: ['@'], title: 'Ask for a folio', summary: 'Request by card.', href: '/design/folios/#folio-request' },
        wonder: { operator: '?', intents: ['?', '~'], title: 'What would you trade for one?', summary: 'A question.', href: '/play/' } },
    ],
    weekly: [
      { promo: { operator: '@', intents: ['^'], title: 'Tune the site', summary: 'Presets.', href: '/settings/' } },
    ],
  };
  const play = { operator: 'potential', sigil: '~', verb: 'play' };
  const build = { operator: 'integration', sigil: '^', verb: 'build' };

  const forPlay = selectIntentNotice(feed, date, play);
  assert.equal(forPlay.length, 1);
  assert.equal(forPlay[0].source.href, '/play/');
  assert.equal(forPlay[0].presentation, 'toast');
  assert.equal(forPlay[0].label, 'Along your ~ play');
  assert.equal(selectIntentNotice(feed, date, build)[0].source.href, '/settings/');
  assert.deepEqual(selectIntentNotice(feed, date, { sigil: '#>', verb: 'reference' }), []);
  assert.deepEqual(selectIntentNotice(feed, date, null), []);

  const silent = buildVisibleNotices(feed, date, {}, '/other/', { intent: null });
  assert.equal(silent.visible.length, 0);
  const met = buildVisibleNotices(feed, date, {}, '/other/', { intent: play });
  assert.equal(met.visible.length, 1);
  assert.equal(met.visible[0].presentation, 'toast');
  assert.equal(met.visible[0].label, 'Along your ~ play');

  const multiFeed = {
    daily: [
      {
        promo: { operator: '@', intents: ['~'], title: 'Print folios', summary: 'Scans.', href: '/design/folios/', promotion: { handles: ['folios', 'art'] } },
        wonder: { operator: '?', intents: ['~'], title: 'Portable modules', summary: 'Runtime.', href: '/projects/', promotion: { handles: ['modules', 'runtime', 'portable'] } },
      },
    ],
  };
  const matched = selectIntentNotice(multiFeed, date, play, { contextTerms: ['portable', 'modules'], requireContextMatch: true });
  assert.equal(matched[0].source.href, '/projects/');
  assert.deepEqual(
    selectIntentNotice(multiFeed, date, play, { contextTerms: ['nutrition', 'recipes'], requireContextMatch: true }),
    [],
  );
  assert.equal(
    selectIntentNotice(multiFeed, date, play, { currentPath: '/projects/' })[0].source.href,
    '/design/folios/',
  );
});

test('a promo waits for a resting seat', () => {
  const rest = { atEnd: true, sinceScrollMs: 2000, dwellMs: 20000, blocked: false };
  assert.equal(restingSeatDecision(rest), 'speak');
  assert.equal(restingSeatDecision({ ...rest, atEnd: false }), 'wait');
  assert.equal(restingSeatDecision({ ...rest, blocked: true }), 'hold');
  assert.equal(restingSeatDecision({ ...rest, sinceScrollMs: 300 }), 'hold');
  assert.equal(restingSeatDecision({ ...rest, dwellMs: 3000 }), 'hold');
});

test('discovery notices suppress duplicate visible routes', () => {
  const { visible } = buildVisibleNotices(noticeFeed, date, {}, '/other/');
  const sameRoute = buildVisibleNotices(noticeFeed, date, {}, '/now/');

  assert.equal(visible.length, 1);
  assert.equal(visible[0].href, '/now/');
  assert.equal(sameRoute.visible.length, 0);
});

test('discovery notices downgrade modal promos on reading-quiet chrome', () => {
  assert.equal(resolveNoticePresentation('modal', { readingQuiet: true }), 'toast');
  assert.equal(resolveNoticePresentation('modal', { inspectLab: true }), 'toast');
  assert.equal(resolveNoticePresentation('modal', { readingQuiet: false, inspectLab: false }), 'modal');
  assert.equal(resolveNoticePresentation('modal', { forceModal: true, readingQuiet: true }), 'modal');
  assert.equal(resolveNoticePresentation('popup', { readingQuiet: true }), 'popup');

  const normalized = normalizeNotice(
    {
      title: 'Open the culinary route into play',
      summary: 'Recipes now carry cuisine taxonomy and software metaphors.',
      href: '/recipes/',
      cta: 'Open recipes',
      presentation: 'modal',
      promotion: { presentation: 'modal' },
    },
    'daily',
    '2026-06-14',
    0,
    'en',
  );

  document.documentElement.dataset.spwDebugMode = 'off';
  document.documentElement.dataset.spwCognitiveHandles = 'off';
  document.body.dataset.spwSurface = 'topics';

  assert.ok(normalized);
  assert.equal(normalized.presentation, 'toast');

  document.documentElement.dataset.spwDebugMode = 'on';
  const debugNotice = normalizeNotice(
    {
      title: 'Open the culinary route into play',
      summary: 'Recipes now carry cuisine taxonomy and software metaphors.',
      href: '/recipes/',
      cta: 'Open recipes',
      presentation: 'modal',
      promotion: { presentation: 'modal' },
    },
    'daily',
    '2026-06-14',
    0,
    'en',
  );
  assert.equal(debugNotice.presentation, 'modal');

  delete document.documentElement.dataset.spwDebugMode;
  delete document.documentElement.dataset.spwCognitiveHandles;
  delete document.body.dataset.spwSurface;
});

test('discovery notices suppress scheduled promos on inspect-lab surfaces', () => {
  document.body.dataset.spwSurface = 'settings';
  assert.equal(shouldSuppressScheduledNotices(), true);

  const suppressed = buildVisibleNotices(noticeFeed, date, {}, '/settings/');
  assert.equal(suppressed.visible.length, 0);

  document.body.dataset.spwSurface = 'tools-spw-parser';
  assert.equal(shouldSuppressScheduledNotices(), true);

  document.body.dataset.spwSurface = 'topics';
  assert.equal(shouldSuppressScheduledNotices(), false);

  document.body.dataset.spwSurface = 'now';
  document.body.dataset.spwPageRole = 'current-sprint';
  assert.equal(shouldSuppressScheduledNotices(), true);
  const sprint = buildVisibleNotices(noticeFeed, date, {}, '/now/');
  assert.equal(sprint.visible.length, 0);

  delete document.body.dataset.spwSurface;
  delete document.body.dataset.spwPageRole;
});

test('discovery notices accept image reward popup presentation', () => {
  const normalized = normalizeNotice(
    {
      title: 'Golden spiral discovered',
      summary: 'A visual invariant can become a prompt seed.',
      href: '/public/images/renders/2026-05-B-rhythms/rhythms-prompt-pack.md',
      presentation: 'popup',
      cadenceMotion: 'compare.orbit',
      rewardKind: 'math-prompt',
      productionSeed: 'symmetry-motion-card',
      promotion: {
        handles: ['image', 'spiral', 'reward'],
      },
    },
    'reward',
    'runtime-test',
    0,
    'en',
  );

  assert.ok(normalized);
  assert.equal(normalized.presentation, 'popup');
  assert.deepEqual(normalized.handles, ['image', 'spiral', 'reward']);
  assert.equal(normalized.cadenceMotion, 'compare.orbit');
  assert.equal(normalized.rewardKind, 'math-prompt');
  assert.equal(normalized.productionSeed, 'symmetry-motion-card');
});

test('runtime reward policy keeps credits transient and deduplicated', () => {
  const policy = getRuntimeRewardPolicy({
    cadence: 'reward',
    presentation: 'credits',
    rewardKind: 'spell-cauldron-literacy',
    title: 'Spell cast',
    href: '/design/palettes/#spell-cauldron-hooks',
  });
  const custom = getRuntimeRewardPolicy({
    presentation: 'toast',
    linger: 250,
    rewardKey: 'custom-key',
  });

  assert.equal(policy.presentation, 'credits');
  assert.equal(policy.cadence, 'reward');
  assert.equal(policy.autoDismissMs, 5600);
  assert.equal(policy.maxVisible, 2);
  assert.equal(policy.rewardKey, 'reward:spell-cauldron-literacy:Spell cast:/design/palettes/#spell-cauldron-hooks');
  assert.equal(custom.autoDismissMs, 800);
  assert.equal(custom.rewardKey, 'custom-key');
});

test('promo wonder selection remains data driven', () => {
  const daily = pickDaily(promoFeed, date);
  const weekly = pickWeekly(promoFeed, date);
  const weeklyIndex = clampIndex(getWeekIndex(date), promoFeed.weekly.length);

  assert.equal(feedLocale(promoFeed), 'fr');
  assert.equal(daily.promo.title, 'Tuesday promo');
  assert.equal(weekly.promo.title, promoFeed.weekly[weeklyIndex].promo.title);
});

test('promo wonder cadence marks the 13th and 26th as release closes', () => {
  assert.equal(releaseCycleForDate(new Date(2026, 8, 13, 12)), 'A-cycle');
  assert.equal(releaseCycleForDate(new Date(2026, 8, 26, 12)), 'B-cycle');
  assert.equal(releaseCycleForDate(new Date(2026, 8, 14, 12)), '');
  assert.equal(dailyCadenceForDate(new Date(2026, 8, 13, 12)), 'cycle');
  assert.equal(dailyCadenceForDate(new Date(2026, 8, 14, 12)), 'daily');
});

test('promo wonder forecast carries the next two closes across a month boundary', () => {
  const forecasts = upcomingReleaseForecasts(new Date(2026, 8, 14, 12));

  assert.deepEqual(
    forecasts.map(({ date, cycle, daysAway }) => [date.getMonth(), date.getDate(), cycle, daysAway]),
    [[8, 26, 'B-cycle', 12], [9, 13, 'A-cycle', 29]],
  );
});

test('cycle cards keep the same content before and after the feed loads', () => {
  const repo = join(dirname(fileURLToPath(import.meta.url)), '../..');
  const feed = JSON.parse(readFileSync(join(repo, 'public/data/promo-wonder-cycle.json'), 'utf8'));
  const html = readFileSync(join(repo, 'index.html'), 'utf8');
  const fallback = readFileSync(join(repo, 'public/ts/promo-wonder-cycle.ts'), 'utf8');

  for (const kind of ['promo', 'wonder']) {
    const card = html.match(new RegExp(`<article id="home-promo-wonder-cycle-cycle-${kind}"[\\s\\S]*?</article>`))?.[0];
    assert.ok(card, `static ${kind} card exists`);
    for (const field of ['title', 'summary', 'href', 'cta', 'why']) {
      assert.ok(card.includes(feed.cycle[kind][field]), `static ${kind} ${field} matches the feed`);
      assert.ok(fallback.includes(feed.cycle[kind][field]), `fallback ${kind} ${field} matches the feed`);
    }
  }
});

test('what Home says about closes with scripts off is the rule, never a date', () => {
  const home = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../index.html'), 'utf8');
  const cycle = home.match(/<section[^>]*id="promo-wonder-cycle"[\s\S]*?<\/section>\s*<details[\s\S]*?<\/section>/)[0];
  assert.match(cycle, /Closes land on the 13th and the 26th/);
  assert.doesNotMatch(cycle, /<time|\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d/, 'a date here is wrong the day after it');
});

test('promo hydration retains matching cards and replaces a changed destination', () => {
  const makeCard = (href, id = '') => {
    const attributes = new Map([['data-spw-locale', 'en']]);
    const link = { firstChild: { textContent: 'Start a character ' }, getAttribute: () => href };
    return {
      id,
      attributes: [...attributes].map(([name, value]) => ({ name, value })),
      classList: { toggle() {}, contains: () => false },
      querySelector: (selector) => selector === '.promo-wonder-cycle__cta'
        ? link : { textContent: selector, getAttribute: () => null },
      getAttribute: (name) => attributes.get(name) ?? null,
      setAttribute: (name, value) => attributes.set(name, value),
      hasAttribute: (name) => attributes.has(name),
      removeAttribute: (name) => attributes.delete(name),
      replaceWith(next) { this.replacement = next; },
    };
  };
  const oldPromo = makeCard('/folios/', 'promo');
  const oldWonder = makeCard('/character/', 'wonder');
  const newPromo = makeCard('/folios/');
  const newWonder = makeCard('/new-character/');
  const grid = (promo, wonder) => ({ querySelector: (selector) =>
    selector.endsWith('--promo') ? promo : wonder });

  reconcilePromoGrid(grid(oldPromo, oldWonder), grid(newPromo, newWonder));
  assert.equal(oldPromo.replacement, undefined, 'matching card stays in place');
  assert.equal(oldWonder.replacement, newWonder, 'changed destination updates');
  assert.equal(newWonder.id, 'wonder', 'the stable anchor survives replacement');
});

test('live promo feed can pick the folio stack on a known weekday', () => {
  const liveFeed = JSON.parse(readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../public/data/promo-wonder-cycle.json'),
    'utf8',
  ));
  const thursday = new Date(2026, 8, 3, 12, 0, 0);
  assert.equal(thursday.getDay(), 4);

  const monday = new Date(2026, 8, 7, 12, 0, 0);
  assert.equal(monday.getDay(), 1);
  const settingsDay = pickDaily(liveFeed, monday);
  assert.match(settingsDay.promo.href, /\/settings\//);
  assert.match(settingsDay.wonder.href, /\/settings\//);

  const daily = pickDaily(liveFeed, thursday);
  assert.match(daily.promo.title, /laminated folio/i);
  assert.equal(daily.promo.href, '/design/folios/#collect-a-folio');
  assert.match(daily.promo.summary, /\$8–\$14/);
  assert.equal(daily.promo.promotion?.kind, 'release');
  assert.match(daily.wonder.href, /lore\.land/);

  const weeklyFolio = liveFeed.weekly.find((entry) => /RPG Wednesday/i.test(entry.promo.title));
  assert.ok(weeklyFolio, 'weekly feed should keep the recurring RPG Wednesday invitation');
  assert.equal(weeklyFolio.promo.href, '/play/rpg-wednesday/');
  assert.equal(weeklyFolio.promo.promotion?.kind, 'event');
  assert.equal(weeklyFolio.wonder.href, '/design/folios/#studio-practice');

  const studioDaily = pickDaily(liveFeed, new Date(2026, 8, 2, 12, 0, 0));
  assert.equal(studioDaily.promo.href, '/services/creator/#pfp-drops');
  assert.equal(studioDaily.wonder.href, '/tools/character-sheet/#character-style-blanks');

  const renderer = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../public/js/typed/promo-wonder-cycle.js'),
    'utf8',
  );
  assert.doesNotMatch(renderer, /\bsite-frame\b/);
  assert.doesNotMatch(renderer, /\boperator-chip\b/);
  assert.match(renderer, /spw-chip promo-wonder-cycle__cta/);
  assert.match(renderer, /data-spw-static-for/);
});

test('module loader unmount and remount round-trips correctly', async () => {
  let cleanups = 0;
  let mounts = 0;

  const testDef = {
    id: 'test-unmount-remount',
    layer: MODULE_LAYERS.FEATURE,
    when: MOUNT_WHEN.IMMEDIATE,
    load: async () => ({
      default: {
        mount: () => {
          mounts += 1;
          return () => {
            cleanups += 1;
          };
        },
      },
    }),
  };

  const loader = createModuleLoader({
    moduleDefs: [testDef],
    html: document.documentElement,
    body: document.body,
    matchesRoute: () => true,
    matchesFeatures: () => true,
    hasSelector: () => true,
    getRoots: () => [],
    hasDebugOrQAMode: () => false,
    readConnectionPosture: () => 'fast',
    shouldPrefetchRuntimeResources: () => true,
    extractDynamicImportSpecifier: (def) => def.specifier,
    moduleSpecifierToUrl: (spec) => spec,
    ensureResourceHint: () => true,
    isRuntimeResourceCached: async () => false,
    requestServiceWorkerPrefetch: () => false,
    requestServiceWorkerCacheSummary: () => false,
    refreshRegionProfiles: () => {},
    setPageState: () => {},
  });

  const ctx = {
    registry: createRegistry(),
    runtimePolicy: readRuntimePolicy(),
    moduleAudit: [],
    bus: { emit() {} },
    html: document.documentElement,
    body: document.body,
    now: () => performance.now(),
  };

  const mountedRecord = await loader.mountModuleById('test-unmount-remount', ctx);
  assert.equal(mountedRecord.status, 'mounted');
  assert.equal(mounts, 1);

  const unmounted = await loader.unmountModuleById('test-unmount-remount', ctx);
  assert.equal(unmounted, true);
  assert.equal(cleanups, 1);

  const remountedRecord = await loader.mountModuleById('test-unmount-remount', ctx);
  assert.equal(remountedRecord.status, 'mounted');
  assert.equal(mounts, 2);
  await new Promise((r) => setTimeout(r, 10));
});

/* Regression: shell-disclosure's cleanup() reached for bindShellScrollLockTouchGuard,
   which is private to shell/scroll-lock.js, so unmounting the shell threw a
   ReferenceError. Teardown must go through the exported releaseShellLock(). */
test('shell scroll lock round-trips and unbinds its touch guard on release', async () => {
  const { releaseShellLock, syncShellLock } = await import('../../public/js/runtime/shell/scroll-lock.js');

  const makeEl = () => ({
    dataset: {},
    style: {
      _props: {},
      setProperty(k, v) { this._props[k] = v; },
      getPropertyValue(k) { return this._props[k] || ''; },
      removeProperty(k) { delete this._props[k]; },
    },
  });

  const previousDocument = globalThis.document;
  const previousAdd = globalThis.addEventListener;
  const previousRemove = globalThis.removeEventListener;
  const previousScrollTo = globalThis.scrollTo;

  const html = makeEl();
  const body = makeEl();
  const bound = [];

  globalThis.document = { documentElement: html, body };
  globalThis.addEventListener = (type, fn) => { bound.push([type, fn]); };
  globalThis.removeEventListener = (type, fn) => {
    const i = bound.findIndex(([t, f]) => t === type && f === fn);
    if (i >= 0) bound.splice(i, 1);
  };
  globalThis.scrollTo = () => {};

  try {
    syncShellLock({ open: true, topology: 'drawer-field' });
    assert.equal(body.dataset.spwShellScrollLock, 'true', 'body locks while the drawer is open');
    assert.equal(html.dataset.spwShellScrollLock, 'true', 'root mirrors the lock');
    assert.equal(bound.length, 1, 'touchmove guard is bound while locked');
    assert.equal(bound[0][0], 'touchmove');

    releaseShellLock();
    assert.equal(body.dataset.spwShellScrollLock, undefined, 'lock is cleared on release');
    assert.equal(body.dataset.spwShellScrollY, undefined, 'stored scroll offset is cleared');
    assert.equal(bound.length, 0, 'touchmove guard is unbound after release');

    // Releasing twice must stay a no-op rather than throw.
    releaseShellLock();
    assert.equal(bound.length, 0);
  } finally {
    globalThis.document = previousDocument;
    globalThis.addEventListener = previousAdd;
    globalThis.removeEventListener = previousRemove;
    globalThis.scrollTo = previousScrollTo;
  }
});


test('overlapping component releases share cleanup and remount waits for disposal', async () => {
  for (const rejectCleanup of [false, true]) {
    let release;
    let started;
    const cleanupStarted = new Promise((resolve) => { started = resolve; });
    const cleanupGate = new Promise((resolve) => { release = resolve; });
    let cleanups = 0;
    let mounts = 0;
    const testDef = {
      id: 'test-release-ownership',
      layer: MODULE_LAYERS.FEATURE,
      when: MOUNT_WHEN.IMMEDIATE,
      load: async () => ({ SPW_MODULE_EXPORT: {
        mount() {
          mounts += 1;
          return async () => {
            cleanups += 1;
            started();
            await cleanupGate;
            if (rejectCleanup) throw new Error('disposal failure');
          };
        },
      } }),
    };
    const loader = createModuleLoader({
      moduleDefs: [testDef],
      html: document.documentElement,
      body: document.body,
      matchesRoute: () => true,
      matchesFeatures: () => true,
      hasSelector: () => true,
      getRoots: () => [],
      hasDebugOrQAMode: () => false,
      readConnectionPosture: () => 'fast',
      shouldPrefetchRuntimeResources: () => true,
      extractDynamicImportSpecifier: (def) => def.specifier,
      moduleSpecifierToUrl: (spec) => spec,
      ensureResourceHint: () => true,
      isRuntimeResourceCached: async () => false,
      requestServiceWorkerPrefetch: () => false,
      requestServiceWorkerCacheSummary: () => false,
      refreshRegionProfiles: () => {},
      setPageState: () => {},
    });

    const ctx = {
      registry: createRegistry(),
      runtimePolicy: readRuntimePolicy(),
      moduleAudit: [],
      bus: { emit() {} },
      html: document.documentElement,
      body: document.body,
      now: () => performance.now(),
    };

    const initial = await loader.mountModuleById(testDef.id, ctx);
    const first = loader.unmountModuleById(testDef.id, ctx);
    await cleanupStarted;
    const second = loader.unmountModuleById(testDef.id, ctx);
    const all = loader.unmountAllModules(ctx);
    let remountFinished = false;
    const remount = loader.mountModuleById(testDef.id, ctx).then((record) => {
      remountFinished = true;
      return record;
    });
    // Give every caller a chance to enter the pending cleanup before releasing it.
    await new Promise((resolve) => setImmediate(resolve));
    const duringRelease = { cleanups, mounts, remountFinished, status: initial.status };
    release();
    const [firstResult, secondResult, allResult, replacement] = await Promise.all([first, second, all, remount]);
    assert.deepEqual(duringRelease, { cleanups: 1, mounts: 1, remountFinished: false, status: 'unmounting' });
    assert.equal(firstResult, true);
    assert.equal(secondResult, true);
    assert.equal(allResult, 1);
    assert.notEqual(replacement, initial);
    assert.equal(initial.status, 'unmounted');
    assert.equal(replacement.status, 'mounted');
    assert.equal(mounts, 2);
    assert.equal(ctx.registry.get(testDef.id), replacement);
    assert.equal(await loader.unmountModuleById(testDef.id, ctx), true);
    assert.equal(cleanups, 2, 'a fresh instance owns its own cleanup');
    assert.equal(await loader.unmountModuleById(testDef.id, ctx), false);
  }
});

test('module-loader batches root dataset mutations during mount batch', async () => {
  const fakeElement = {
    dataset: {},
    style: {
      setProperty() {},
      removeProperty() {},
    },
    setAttribute() {},
    getAttribute() { return null; },
  };
  const trackedHtml = new Proxy(fakeElement, {
    set(target, prop, val) {
      if (prop === 'dataset') {
        target.dataset = val;
        return true;
      }
      return Reflect.set(target, prop, val);
    },
  });

  const writeCalls = [];
  const trackedDataset = new Proxy({}, {
    set(target, prop, val) {
      writeCalls.push({ prop, val });
      target[prop] = val;
      return true;
    },
  });
  trackedHtml.dataset = trackedDataset;

  const def1 = {
    id: 'batch-test-1',
    layer: MODULE_LAYERS.FEATURE,
    when: MOUNT_WHEN.IMMEDIATE,
    load: async () => ({ SPW_MODULE_EXPORT: { mount() {} } }),
  };
  const def2 = {
    id: 'batch-test-2',
    layer: MODULE_LAYERS.FEATURE,
    when: MOUNT_WHEN.IMMEDIATE,
    load: async () => ({ SPW_MODULE_EXPORT: { mount() {} } }),
  };

  const loader = createModuleLoader({
    moduleDefs: [def1, def2],
    html: trackedHtml,
    body: trackedHtml,
    matchesRoute: () => true,
    matchesFeatures: () => true,
    hasSelector: () => true,
    getRoots: () => [],
    hasDebugOrQAMode: () => false,
    readConnectionPosture: () => 'fast',
    shouldPrefetchRuntimeResources: () => true,
    extractDynamicImportSpecifier: (def) => def.specifier,
    moduleSpecifierToUrl: (spec) => spec,
    ensureResourceHint: () => true,
    isRuntimeResourceCached: async () => false,
    requestServiceWorkerPrefetch: () => false,
    requestServiceWorkerCacheSummary: () => false,
    refreshRegionProfiles: () => {},
    setPageState: () => {},
  });

  const ctx = {
    registry: createRegistry(),
    runtimePolicy: readRuntimePolicy(),
    moduleAudit: [],
    bus: { emit() {}, on() { return () => {}; } },
    html: trackedHtml,
    body: trackedHtml,
    now: () => performance.now(),
  };

  // Mount immediate layer which wraps in beginMountBatch() / endMountBatch()
  await loader.mountImmediateLayer([def1, def2], ctx, { label: 'batch-test' });

  // In a batch of 2 modules, dataset writes should only occur once at the end of the batch
  const lastModuleWrites = writeCalls.filter((call) => call.prop === 'spwRuntimeLastModule');
  assert.equal(lastModuleWrites.length, 1);
  assert.equal(trackedDataset.spwRuntimeModuleCount, '2');
});

test('mountVisibleFeatures deduplicates visible single-root definitions across multiple elements', async () => {
  let mountCount = 0;
  const singleDef = {
    id: 'visible-single-test',
    layer: MODULE_LAYERS.FEATURE,
    when: MOUNT_WHEN.VISIBLE,
    rootMode: 'single',
    selector: '.test-host',
    load: async () => ({
      SPW_MODULE_EXPORT: {
        mount() {
          mountCount += 1;
        },
      },
    }),
  };

  let observerCallback = null;
  const observed = [];
  const unobserved = [];
  class FakeObserver {
    constructor(cb) {
      observerCallback = cb;
    }
    observe(el) {
      observed.push(el);
    }
    unobserve(el) {
      unobserved.push(el);
    }
    disconnect() {}
  }
  const originalObserver = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = FakeObserver;

  try {
    const el1 = { matches: (sel) => sel === '.test-host' };
    const el2 = { matches: (sel) => sel === '.test-host' };
    const el3 = { matches: (sel) => sel === '.test-host' };

    const loader = createModuleLoader({
      moduleDefs: [singleDef],
      html: document.documentElement,
      body: document.body,
      matchesRoute: () => true,
      matchesFeatures: () => true,
      hasSelector: () => true,
      getRoots: () => [el1, el2, el3],
      hasDebugOrQAMode: () => false,
      readConnectionPosture: () => 'fast',
      shouldPrefetchRuntimeResources: () => true,
      extractDynamicImportSpecifier: (def) => def.specifier,
      moduleSpecifierToUrl: (spec) => spec,
      ensureResourceHint: () => true,
      isRuntimeResourceCached: async () => false,
      requestServiceWorkerPrefetch: () => false,
      requestServiceWorkerCacheSummary: () => false,
      refreshRegionProfiles: () => {},
      setPageState: () => {},
    });

    const ctx = {
      registry: createRegistry(),
      runtimePolicy: readRuntimePolicy(),
      moduleAudit: [],
      bus: { emit() {}, on() { return () => {}; } },
      addObserver() {},
      html: document.documentElement,
      body: document.body,
      now: () => performance.now(),
    };

    await loader.mountVisibleFeatures([singleDef], ctx);

    // Simulate all 3 elements intersecting in one wave
    assert.ok(typeof observerCallback === 'function');
    observerCallback([
      { target: el1, isIntersecting: true },
      { target: el2, isIntersecting: true },
      { target: el3, isIntersecting: true },
    ]);

    // Wait a tick for the queue drain to complete
    await new Promise((resolve) => setTimeout(resolve, 50));

    // Mount should only be called once because rootMode is single
    assert.equal(mountCount, 1);
  } finally {
    globalThis.IntersectionObserver = originalObserver;
  }
});

test('selectProfileBiasedVariant picks matching panel for active theme and lens profile', () => {
  const candidates = [
    { variant: 'reading', expression: 'about[reading]{prose}<craft>', lensPass: 'reading' },
    { variant: 'systems', expression: 'workbench[console](systems){seed.tokenSpans}<workbench>', lensPass: 'systems workbench' },
    { variant: 'studio', expression: 'studio[art.craft]{canvas}<loom>', lensPass: 'studio' },
  ];

  const match = selectProfileBiasedVariant(candidates, {
    themePack: 'glass-console',
    posture: 'workshop',
  });
  assert.ok(match);
  assert.equal(match.variant, 'systems');
  assert.ok(match.score > 0);
  assert.equal(selectProfileBiasedVariant(candidates, {}), null);
});

test('serializeElementToSpw and parseSpwDefinition round-trip without wrapping handles around expressions', () => {
  const BaseEl = globalThis.HTMLElement;
  class FakeSection extends BaseEl {
    constructor() {
      super();
      this.id = 'bench-panel';
      this.tagName = 'SECTION';
      this.dataset = {
        spwSemanticExpression: 'maya@[picture]{pacing}<cut>',
        spwKind: 'frame',
        spwRole: 'perspective',
        spwCopyUnit: 'workbench.bench',
      };
      this.textContent = 'Picture lock beat for director review.';
    }
    getAttribute() { return null; }
  }
  const fakeEl = new FakeSection();

  const spwText = serializeElementToSpw(fakeEl);
  assert.ok(spwText.startsWith('#>bench_panel\n'));
  assert.ok(spwText.includes('maya@[picture]{pacing}<cut>'));
  assert.equal(spwText.includes('bench_panel[maya@'), false);

  const reparsed = parseSpwDefinition(spwText);
  assert.equal(reparsed.handle, 'bench_panel');
  assert.equal(reparsed.claims.kind, 'frame');
  assert.equal(reparsed.claims.role, 'perspective');
  assert.equal(reparsed.aspects.copy_unit, 'workbench.bench');
  assert.equal(reparsed.expression, 'maya@[picture]{pacing}<cut>');
});
