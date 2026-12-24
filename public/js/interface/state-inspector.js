import {
  annotateFloatingChromeElement,
  isMobileBottomLane,
  requestFloatingChromeSync,
  writeRuntimeDatasetValues,
} from '/public/js/kernel/dom-contracts.js';
import { bus } from '/public/js/kernel/bus.js';
import { collapseText as normalizeText } from '/public/js/kernel/text-normalization.js';
import {
  readJson,
  removeJson,
  STORAGE_KEYS,
  writeJson,
} from '/public/js/kernel/storage-utils.js';
import { readHeldCount } from '/public/js/semantic/cauldron/contract.js';
import { readRoom } from '/public/js/semantic/room-signal.js';
import { saveSiteSettings } from '/public/js/kernel/site-settings.js';
import { ensureDebugStyles } from '/public/js/kernel/deferred-styles.js';
import { ECOSYSTEM_JOBS, ecosystemLinks } from '/public/js/kernel/ecosystem-links.js';
import { readViewportBox } from '/public/js/kernel/viewport.js';

const ROOT_ATTR = 'data-spw-state-inspector-root';
const PANEL_ID = 'spw-state-inspector-panel';
const POSITION_STORAGE_KEY = STORAGE_KEYS.STATE_SATCHEL_POSITION;
const TOGGLES = [
  {
    key: 'debug',
    label: 'Inspect seams',
    datasetKey: 'spwDebugMode',
    settingKey: 'debugMode',
    on: 'on',
    off: null,
    dimension: 'accessibility inspectability layout',
  },
  {
    key: 'mounts',
    label: 'Show mounts',
    datasetKey: 'spwModuleVisuals',
    on: 'on',
    off: null,
    dimension: 'runtime feature-trigger layer',
  },
  {
    key: 'metadata',
    label: 'Show tags',
    datasetKey: 'spwShowSemanticMetadata',
    settingKey: 'showSemanticMetadata',
    on: 'on',
    off: null,
    dimension: 'semantic-density component-tags',
  },
  {
    key: 'learning',
    label: 'Learning toasts',
    datasetKey: 'spwFeatureLearning',
    on: 'on',
    off: null,
    dimension: 'feedback discovery learnability',
  },
];

// Which toggle actually earns its keep depends on the room: a lab/workshop
// page wants runtime mounts visible; a reading/field-guide page wants
// learning toasts; an atlas/reference page wants semantic tags. Coarse on
// purpose — a family-name substring check, not a lookup table to maintain
// in lockstep with page-template-authoring.spw's full personality set.
function relevantToggleKeyForFamily(family = '') {
  if (/lab|workshop|toolbench|studio/.test(family)) return 'mounts';
  if (/reading|field-guide|topic|glossary/.test(family)) return 'learning';
  if (/atlas|curriculum|operator|spec/.test(family)) return 'metadata';
  return '';
}

function writeSatchelState(satchelEl, entries, reason) {
  if (!(satchelEl instanceof HTMLElement)) return;
  writeRuntimeDatasetValues(satchelEl, entries, {
    source: 'state-inspector',
    reason,
  });
}

function getToggleState(config) {
  const value = document.documentElement.dataset[config.datasetKey];
  return config.inverted ? value !== config.off : value === config.on;
}

function syncSatchelMaterial(satchelEl, launch, panel) {
  const base = document.documentElement.dataset.spwBaseMetamaterial
    || document.documentElement.dataset.spwMetamaterial
    || 'glass';

  if (satchelEl) satchelEl.dataset.spwMetamaterial = base;
  if (panel) panel.dataset.spwMetamaterial = base;
  if (launch) launch.dataset.spwMetamaterial = base;

  satchelEl
    ?.querySelectorAll?.('[data-spw-floating-chrome]')
    .forEach((element) => {
      element.dataset.spwMetamaterial = base;
    });
}

// --- Lightweight satchel position persistence + drag support ---

function loadSavedPosition() {
  const pos = readJson(POSITION_STORAGE_KEY, null, { requireObject: true });
  if (typeof pos?.left === 'number' && typeof pos?.top === 'number') {
    return { left: pos.left, top: pos.top };
  }
  return null;
}

function savePosition(left, top) {
  return writeJson(POSITION_STORAGE_KEY, { left, top });
}

function clearSavedPosition() {
  return removeJson(POSITION_STORAGE_KEY);
}

function readRootRemPx(value, fallbackRem = 0) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return fallbackRem * 16;
  const rootSize = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  if (trimmed.endsWith('rem')) return parseFloat(trimmed) * rootSize;
  if (trimmed.endsWith('px')) return parseFloat(trimmed);
  const numeric = Number.parseFloat(trimmed);
  return Number.isFinite(numeric) ? numeric : fallbackRem * rootSize;
}

function getViewportBox() {
  const viewport = readViewportBox();
  return {
    width: Math.max(1, Math.min(
      viewport.width || Number.POSITIVE_INFINITY,
      viewport.innerWidth || Number.POSITIVE_INFINITY,
      document.documentElement?.clientWidth || Number.POSITIVE_INFINITY
    )),
    height: Math.max(1, Math.min(
      viewport.height || Number.POSITIVE_INFINITY,
      viewport.innerHeight || Number.POSITIVE_INFINITY,
      document.documentElement?.clientHeight || Number.POSITIVE_INFINITY
    )),
  };
}

function isVisibleChromeElement(element) {
  if (!(element instanceof HTMLElement)) return false;
  if (element.closest?.(`[${ROOT_ATTR}]`)) return false;
  if (element.hidden || element.getAttribute('aria-hidden') === 'true') return false;
  if (element.dataset.spwHandleState === 'hidden') return false;

  const style = getComputedStyle(element);
  if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;

  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function getExternalBottomChromeReserve() {
  const { height } = getViewportBox();
  const selectors = [
    '.spw-console',
    '.spw-section-handle[data-spw-handle-state="visible"]',
    '.spw-section-handle-shell[data-spw-handle-state="visible"]',
    '.spw-cauldron-chip:not([hidden])',
    '[data-pwa-toast="install"]',
    '[data-spw-discovery-notice-stack]',
    '[data-spw-discovery-credits]',
    '[data-spw-state-inspector-root][data-spw-state-inspector="open"]',
  ];

  return selectors
    .flatMap((selector) => Array.from(document.querySelectorAll(selector)))
    .filter(isVisibleChromeElement)
    .reduce((reserve, element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= height) return reserve;
      return Math.max(reserve, height - rect.top + 12);
    }, 0);
}

function getFloatingChromeTopReserve() {
  const candidates = Array.from(document.querySelectorAll('.site-header, body > header'));
  return candidates
    .filter(isVisibleChromeElement)
    .reduce((reserve, element) => {
      const rect = element.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top > 12) return reserve;
      return Math.max(reserve, rect.bottom + 8);
    }, 8);
}

function getFloatingChromeBottomReserve() {
  const externalReserve = getExternalBottomChromeReserve();
  if (!window.matchMedia('(max-width: 720px)').matches) {
    return externalReserve;
  }
  const style = getComputedStyle(document.documentElement);
  const handle = readRootRemPx(style.getPropertyValue('--touch-target-compact'), 2.15);
  const handleOffset = readRootRemPx(style.getPropertyValue('--attention-handle-offset'), 1);
  return Math.max(externalReserve, handle + handleOffset + 12);
}

function shouldSnapSatchelOnRelease() {
  return isMobileBottomLane();
}

function isMobileSatchelViewport() {
  return isMobileBottomLane();
}

function clearSatchelInlinePosition(satchelEl) {
  if (!(satchelEl instanceof HTMLElement)) return;
  satchelEl.style.position = '';
  satchelEl.style.left = '';
  satchelEl.style.top = '';
  satchelEl.style.right = '';
  satchelEl.style.bottom = '';
  satchelEl.style.transform = '';
  satchelEl.style.inlineSize = '';
  satchelEl.style.maxBlockSize = '';
  delete satchelEl.dataset.spwSatchelRail;
}

function syncInspectorBottomLane(reason = 'state-inspector') {
  requestFloatingChromeSync({
    source: 'state-inspector',
    reason,
  });
}

function anchorSatchelToChromeRail(root, { open = false } = {}) {
  const launch = root.querySelector('.spw-state-inspector__launch');
  if (!(launch instanceof HTMLElement)) return;

  if (open) {
    clearSatchelInlinePosition(root);
    writeSatchelState(root, {
      spwSatchelAnchor: 'chrome-rail',
      spwSatchelSnap: isMobileSatchelViewport() ? 'bottom-rail' : 'bottom-right-rail',
    }, 'satchel-anchor-open');
    syncInspectorBottomLane('satchel-anchor-open');
    return;
  }

  if (!isMobileSatchelViewport()) {
    writeSatchelState(root, {
      spwSatchelAnchor: null,
      spwSatchelSnap: null,
    }, 'satchel-anchor-desktop');
    return;
  }

  if (root.dataset.spwSatchelPositioned !== 'user') {
    clearSatchelInlinePosition(root);
    writeSatchelState(root, {
      spwSatchelAnchor: 'chrome-rail-closed',
      spwSatchelSnap: 'bottom-right',
    }, 'satchel-anchor-closed');
    syncInspectorBottomLane('satchel-anchor-closed');
    return;
  }

  writeSatchelState(root, { spwSatchelAnchor: null }, 'satchel-anchor-user');
  const rect = launch.getBoundingClientRect();
  const snapped = snapSatchelPosition(launch, rect.left, rect.top);
  applyPositionToLaunch(launch, snapped.left, snapped.top, false);
  syncInspectorBottomLane('satchel-anchor-user');
}

function mountDefaultMobileSatchel(root) {
  const launch = root.querySelector('.spw-state-inspector__launch');
  if (!(launch instanceof HTMLElement)) return;
  if (!isMobileSatchelViewport()) return;
  if (root.dataset.spwSatchelPositioned === 'user') return;

  clearSatchelInlinePosition(root);
  writeSatchelState(root, {
    spwSatchelAnchor: 'chrome-rail-closed',
    spwSatchelSnap: 'bottom-right',
  }, 'satchel-default-mobile');
  syncInspectorBottomLane('satchel-default-mobile');
}

function formatPageStateLabel() {
  const html = document.documentElement;
  const pageState = html.dataset.spwPageState || 'booting';
  const sectionToken = html.dataset.spwPageSectionCurrent || '';
  const sectionPhase = html.dataset.spwPageSectionPhase || '';
  const bits = [pageState];
  if (sectionToken) bits.push(sectionToken.replace(/\s+/g, '_'));
  if (sectionPhase && sectionPhase !== 'settled') bits.push(sectionPhase);
  return bits.join(' · ');
}

function syncSatchelRoom(satchelEl) {
  if (!(satchelEl instanceof HTMLElement)) return;

  const room = readRoom(satchelEl);
  if (room.family) satchelEl.dataset.spwRoomFamily = room.family;
  else delete satchelEl.dataset.spwRoomFamily;
  if (room.region) satchelEl.dataset.spwRoomRegion = room.region;
  else delete satchelEl.dataset.spwRoomRegion;
  if (room.accent) satchelEl.style.setProperty('--spw-room-accent', room.accent);
  else satchelEl.style.removeProperty('--spw-room-accent');

  const relevantKey = relevantToggleKeyForFamily(room.family);
  satchelEl.querySelectorAll('[data-spw-state-toggle]').forEach((node) => {
    const key = node.getAttribute('data-spw-state-toggle');
    node.dataset.spwRoomRelevant = key && key === relevantKey ? 'true' : 'false';
  });

  // The region's authored expression is the most specific true statement about
  // what this part of the page is. Carrying subject/register/payload lets the
  // satchel say where it is standing in the author's own words rather than
  // repeating identical chrome on every route. Attributes only — the panel
  // stays inspectable and CSS can spend them; no generated copy.
  const expr = room.expression;
  if (expr?.subject) satchelEl.dataset.spwRoomSubject = expr.subject;
  else delete satchelEl.dataset.spwRoomSubject;
  if (expr?.register) satchelEl.dataset.spwRoomRegister = expr.register;
  else delete satchelEl.dataset.spwRoomRegister;
  if (expr?.payload?.length) satchelEl.dataset.spwRoomAffords = expr.payload.join(' ');
  else delete satchelEl.dataset.spwRoomAffords;
  if (expr?.geometry?.formSignature) satchelEl.dataset.spwRoomForm = expr.geometry.formSignature;
  else delete satchelEl.dataset.spwRoomForm;
}

function syncPageStateAwareness(satchelEl) {
  if (!(satchelEl instanceof HTMLElement)) return;
  const launch = satchelEl.querySelector('.spw-state-inspector__launch');
  const status = satchelEl.querySelector('[data-spw-state-inspector-status]');
  const label = formatPageStateLabel();
  satchelEl.dataset.spwPageStateMirror = label;
  syncSatchelRoom(satchelEl);
  if (launch instanceof HTMLElement) {
    launch.dataset.spwPageStateMirror = label;
    launch.setAttribute(
      'aria-description',
      `Page state ${label}. Drag to reposition on coarse pointers; double-tap area near edges to snap.`
    );
  }
  if (status instanceof HTMLElement && satchelEl.dataset.spwStateInspector !== 'open') {
    status.textContent = label;
  }
}

function snapSatchelPosition(launch, left, top) {
  if (!shouldSnapSatchelOnRelease()) {
    return { left, top };
  }

  const satchelEl = launch.closest?.(`[${ROOT_ATTR}]`);
  if (!(satchelEl instanceof HTMLElement)) {
    return { left, top };
  }

  const { width: vw, height: vh } = getViewportBox();
  const rect = launch.getBoundingClientRect();
  const w = rect.width || 120;
  const h = rect.height || 36;
  const margin = 12;
  const bottomReserve = getFloatingChromeBottomReserve();
  const topReserve = getFloatingChromeTopReserve();

  const candidates = shouldSnapSatchelOnRelease()
    ? [
      { left: margin, top: vh - h - margin - bottomReserve, edge: 'bottom-left' },
      { left: vw - w - margin, top: vh - h - margin - bottomReserve, edge: 'bottom-right' },
    ]
    : [
      { left: margin, top: topReserve, edge: 'top-left' },
      { left: vw - w - margin, top: topReserve, edge: 'top-right' },
      { left: margin, top: vh - h - margin - bottomReserve, edge: 'bottom-left' },
      { left: vw - w - margin, top: vh - h - margin - bottomReserve, edge: 'bottom-right' },
    ];

  const centerX = left + w / 2;
  const centerY = top + h / 2;
  let nearest = candidates[0];
  let nearestDistance = Number.POSITIVE_INFINITY;

  candidates.forEach((candidate) => {
    const distance = Math.hypot(
      centerX - (candidate.left + w / 2),
      centerY - (candidate.top + h / 2)
    );
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = candidate;
    }
  });

  satchelEl.dataset.spwSatchelSnap = nearest.edge;
  return { left: nearest.left, top: nearest.top };
}

function getSatchelSnapPosition(launch, edge = 'bottom-right') {
  const { width: vw, height: vh } = getViewportBox();
  const rect = launch.getBoundingClientRect();
  const w = rect.width || 120;
  const h = rect.height || 36;
  const margin = 12;
  const topReserve = getFloatingChromeTopReserve();
  const bottomTop = vh - h - margin - getFloatingChromeBottomReserve();

  const positions = {
    'top-left': { left: margin, top: topReserve },
    'top-right': { left: vw - w - margin, top: topReserve },
    'bottom-left': { left: margin, top: bottomTop },
    'bottom-right': { left: vw - w - margin, top: bottomTop },
  };

  return positions[edge] || positions['bottom-right'];
}

function sanitizeRestoredPosition(left, top, width, height, viewportWidth, viewportHeight) {
  const margin = 12;
  const topReserve = getFloatingChromeTopReserve();
  const bottomReserve = getFloatingChromeBottomReserve();
  const bottomRailTop = viewportHeight - height - margin - bottomReserve;
  const main = document.querySelector('main');
  const mainRect = main instanceof HTMLElement ? main.getBoundingClientRect() : null;
  const overlapsMain = mainRect
    ? left + width > mainRect.left + 12
      && left < mainRect.right - 12
      && top + height > mainRect.top + 48
      && top < mainRect.bottom - 72
    : false;
  const sitsAboveBottomRail = isMobileSatchelViewport() && top < bottomRailTop - height;

  if (!overlapsMain && !sitsAboveBottomRail) {
    return { left, top };
  }

  return {
    left: viewportWidth - width - margin,
    top: Math.max(topReserve, bottomRailTop),
  };
}

function applyPositionToLaunch(launch, left, top, fallback = false) {
  if (!launch) return;
  const satchelEl = launch.closest?.(`[${ROOT_ATTR}]`);
  if (!(satchelEl instanceof HTMLElement)) return;

  if (satchelEl.dataset.spwSatchelAnchor === 'chrome-rail' || satchelEl.dataset.spwStateInspector === 'open') {
    if (isMobileSatchelViewport()) return;
  }

  const { width: vw, height: vh } = getViewportBox();
  const rect = launch.getBoundingClientRect();
  const rootRect = satchelEl.getBoundingClientRect();
  const w = rect.width || 120;
  const h = rect.height || 36;
  // The root can never be narrower than the control it holds.
  //
  // The right-rail branch below places the root by subtracting rootW, so it
  // trusts rootW to describe the box the launch button actually occupies.
  // A collapsed satchel measures a few pixels wide while the button inside it
  // is still ~120px, and that gap became the offset: at a 1433px viewport the
  // root landed flush against the right margin and the button ran 106px past
  // it, leaving a ~13px sliver of "state satchel" to aim at. Taking the wider
  // of the two keeps the clamp honest whichever way the root is measured.
  const rootW = Math.min(Math.max(rootRect.width || 400, w), Math.max(1, vw - 16));

  const margin = 8;
  const bottomReserve = getFloatingChromeBottomReserve();
  const topReserve = getFloatingChromeTopReserve();
  let nextLeft = left;
  let nextTop = top;
  if (fallback) {
    const sanitized = sanitizeRestoredPosition(left, top, w, h, vw, vh);
    if (sanitized.left !== left || sanitized.top !== top) {
      savePosition(sanitized.left, sanitized.top);
    }
    nextLeft = sanitized.left;
    nextTop = sanitized.top;
  }
  const clampedLeft = Math.max(margin, Math.min(nextLeft, vw - w - margin));
  const clampedTop = Math.max(topReserve, Math.min(nextTop, vh - h - margin - bottomReserve));
  const rail = clampedLeft + w / 2 < vw / 2 ? 'left' : 'right';
  const rootLeft = rail === 'left'
    ? clampedLeft
    : Math.max(margin, Math.min(clampedLeft + w - rootW, vw - rootW - margin));

  satchelEl.style.position = 'fixed';
  satchelEl.style.left = `${rootLeft}px`;
  satchelEl.style.top = `${clampedTop}px`;
  satchelEl.style.right = 'auto';
  satchelEl.style.bottom = 'auto';
  satchelEl.style.transform = 'none';
  satchelEl.style.inlineSize = '';
  satchelEl.dataset.spwSatchelRail = rail;

  launch.style.position = '';
  launch.style.left = '';
  launch.style.top = '';
  launch.style.right = '';
  launch.style.bottom = '';
  launch.style.transform = '';

  if (fallback) {
    // Mark that we're using a user-dragged or restored position
    satchelEl.dataset.spwSatchelPositioned = 'user';
    launch.dataset.spwSatchelPositioned = 'user';
  }
}

function snapLaunchToEdge(satchelEl, edge = 'bottom-right') {
  const launch = satchelEl?.querySelector?.('.spw-state-inspector__launch');
  if (!(satchelEl instanceof HTMLElement) || !(launch instanceof HTMLElement)) return;

  delete satchelEl.dataset.spwSatchelAnchor;
  satchelEl.dataset.spwSatchelRail = edge.includes('left') ? 'left' : 'right';
  const position = getSatchelSnapPosition(launch, edge);
  applyPositionToLaunch(launch, position.left, position.top, true);
  const settled = launch.getBoundingClientRect();
  savePosition(settled.left, settled.top);
  satchelEl.dataset.spwSatchelSnap = edge;
  satchelEl.dataset.spwSatchelPositioned = 'user';
  launch.dataset.spwSatchelPositioned = 'user';
}

function resetLaunchToDefault(launch) {
  if (!launch) return;
  const satchelEl = launch.closest?.(`[${ROOT_ATTR}]`);
  if (satchelEl instanceof HTMLElement) {
    clearSatchelInlinePosition(satchelEl);
    delete satchelEl.dataset.spwSatchelPositioned;
    delete satchelEl.dataset.spwSatchelSnap;
    delete satchelEl.dataset.spwSatchelAnchor;
    delete satchelEl.dataset.spwSatchelRail;
  }
  launch.style.position = '';
  launch.style.left = '';
  launch.style.top = '';
  launch.style.right = '';
  launch.style.bottom = '';
  launch.style.transform = '';
  delete launch.dataset.spwSatchelPositioned;
  clearSavedPosition();
}

function restoreSavedLaunchPosition(satchelEl) {
  if (!(satchelEl instanceof HTMLElement)) return false;
  if (satchelEl.dataset.spwSatchelPositioned !== 'user') return false;

  const launch = satchelEl.querySelector('.spw-state-inspector__launch');
  const saved = loadSavedPosition();
  if (!(launch instanceof HTMLElement) || !saved) return false;

  delete satchelEl.dataset.spwSatchelAnchor;
  applyPositionToLaunch(launch, saved.left, saved.top, true);
  return true;
}

function setToggleState(config, enabled) {
  const value = config.inverted
    ? (enabled ? null : config.off)
    : (enabled ? config.on : config.off);
  const bookkeeping = {
    spwStateInspectorChanged: config.key,
    spwStateSerializationDimensions: TOGGLES.map((entry) => entry.dimension).join(' | '),
  };
  if (config.settingKey) {
    // Seams and tags are settings. The engine owns their root attributes, so
    // the settings page, presets, and recipes see the same value and a later
    // settings apply cannot silently undo the satchel. The satchel asks.
    saveSiteSettings({ [config.settingKey]: enabled ? 'on' : 'off' });
    writeRuntimeDatasetValues(document.documentElement, bookkeeping, {
      source: 'state-inspector',
      reason: 'state-toggle',
    });
  } else {
    writeRuntimeDatasetValues(document.documentElement, {
      [config.datasetKey]: value,
      ...bookkeeping,
    }, {
      source: 'state-inspector',
      reason: 'state-toggle',
    });
  }

  // Seam overlays live outside the core bundle; fetch them the first time
  // someone actually inspects. The attribute is already written above, so the
  // rules apply the moment the sheet lands.
  if (config.datasetKey === 'spwDebugMode' && enabled) ensureDebugStyles(true);
}

function snapshotStateDimensions() {
  const root = document.documentElement;
  const body = document.body;
  const pickDataset = (dataset = {}, prefix = 'spw') => Object.fromEntries(
    Object.entries(dataset)
      .filter(([key]) => key.startsWith(prefix))
      .sort(([a], [b]) => a.localeCompare(b))
  );

  return {
    route: window.location.pathname,
    hash: window.location.hash || '',
    accessibility: {
      reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
      forcedColors: window.matchMedia?.('(forced-colors: active)').matches || false,
      activeElement: document.activeElement?.tagName?.toLowerCase() || '',
    },
    layering: {
      floatingChrome: [...document.querySelectorAll('[data-spw-floating-chrome="true"]')].map((el) => ({
        role: el.dataset.spwChromeRole || '',
        tier: el.dataset.spwChromeTier || '',
        z: getComputedStyle(el).zIndex,
      })),
    },
    runtime: {
      modules: window.__SPW_SITE__?.snapshotModules?.() || [],
      resources: window.__SPW_SITE__?.discoverRuntimeResources?.() || [],
      deepLinks: window.__SPW_SITE__?.discoverDeepLinks?.() || [],
      beats: window.__SPW_SITE__?.beats?.listActive?.() || (window.__SPW_SITE__?.beats?.snapshot?.() || null),
      // Rich positional/time context from latest beat artifacts (when available)
      positionContext: (window.__SPW_SITE__?.beats?.snapshot?.()?.lastContext || null),
    },
    pageAnatomy: {
      snapshot: window.__SPW_PAGE_ANATOMY__?.snapshot?.() || null,
      spw: window.__SPW_PAGE_ANATOMY__?.serialize?.() || '',
    },
    topicalPayload: {
      snapshot: window.__SPW_TOPICAL_PAYLOAD__?.snapshot?.() || null,
      spw: window.__SPW_TOPICAL_PAYLOAD__?.serialize?.() || '',
    },
    state: {
      html: pickDataset(root.dataset),
      body: pickDataset(body?.dataset || {}),
    },
    appearance: (window.spwSettings && typeof window.spwSettings.get === 'function')
      ? (() => {
          const s = window.spwSettings.get();
          // Reasonable default visual/appearance slice for satchel observability + templating convenience.
          return {
            colorMode: s.colorMode,
            themePack: s.themePack,
            baseMetamaterial: s.baseMetamaterial,
            highContrast: s.highContrast,
            fontSizeScale: s.fontSizeScale,
            physicsReason: s.physicsReason, // flexible interaction physics for gamified nav research + locality observability
            fontSize: s.fontSize,
            semanticDensity: s.semanticDensity,
            operatorSaturation: s.operatorSaturation,
            grainIntensity: s.grainIntensity,
            // etc; full settings available via get but this is the "shell utility" relevant subset
          };
        })()
      : null,
    // Cognitive and attentional physics models (minds attention-field, wonder-vocabulary, cognitive-navigation, material tunability).
    // Satchel and utilities must surface these so drag/tap/hold interactions are part of the field, not outside it.
    cognitive: {
      attention: root.dataset.spwAttention || '',
      wonderState: root.dataset.spwWonderState || root.dataset.spwWonderMemory || '',
      fieldResonance: root.dataset.spwFieldResonance || '',
      physicsReason: root.dataset.spwPhysicsReason || (window.spwSettings?.get?.()?.physicsReason || ''),
      semanticDensity: root.dataset.spwSemanticDensity || (window.spwSettings?.get?.()?.semanticDensity || ''),
      metamaterial: root.dataset.spwBaseMetamaterial || root.dataset.spwMetamaterial || 'glass',
      locality: root.dataset.spwLocality || '',
    },
  };
}

function emitFeedback(message, action = 'inspect') {
  bus.emit('state-inspector:feedback', {
    message,
    action,
    dimensions: TOGGLES.map((entry) => entry.dimension),
  });
  document.dispatchEvent(new CustomEvent('spw:discovery-reward', {
    detail: {
      label: 'Satchel',
      title: 'State changed',
      summary: message,
      href: `${window.location.pathname}${window.location.hash || ''}`,
      cta: 'Stay here',
      why: 'State changes are transient and visible in the document dataset.',
      presentation: 'toast',
      cadence: 'learning',
      source: 'state-inspector',
      promotion: {
        kind: 'learning',
        theme: 'glass',
        handles: ['state', action, 'feedback'],
        rewardKind: 'state-literacy',
        productionSeed: action,
      },
    },
  }));
}

function updateStatus(root, message) {
  const status = root.querySelector('[data-spw-state-inspector-status]');
  if (status) status.textContent = message;
}

function syncControls(root) {
  TOGGLES.forEach((config) => {
    const button = root.querySelector(`[data-spw-state-toggle="${config.key}"]`);
    if (!(button instanceof HTMLButtonElement)) return;
    const enabled = getToggleState(config);
    button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
    button.dataset.spwStateToggleState = enabled ? 'on' : 'off';
  });
}

function createToggleButton(config) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'spw-chip spw-state-inspector__toggle';
  button.dataset.spwStateToggle = config.key;
  button.dataset.spwStateDimension = config.dimension;
  button.textContent = config.label;
  return button;
}

function createInspector() {
  const satchelEl = document.createElement('aside');
  const launch = document.createElement('button');
  const panel = document.createElement('div');
  const title = document.createElement('h2');
  const place = document.createElement('p');
  const held = document.createElement('div');
  const tools = document.createElement('details');
  const toolsName = document.createElement('summary');
  const actions = document.createElement('div');
  const copy = document.createElement('button');
  const copySpw = document.createElement('button');
  const gatherSpw = document.createElement('button');
  const openCauldronBtn = document.createElement('button');
  const spwRow = document.createElement('div');
  const spwLine = document.createElement('code');
  const pivotLink = document.createElement('a');
  const buildLink = document.createElement('a');
  const canvasLink = document.createElement('a');
  const positionActions = document.createElement('div');
  const status = document.createElement('p');
  const close = document.createElement('button');

  satchelEl.className = 'spw-state-inspector';
  satchelEl.setAttribute(ROOT_ATTR, '');
  satchelEl.dataset.spwStateInspector = 'closed';
  satchelEl.dataset.spwStateSerialization = 'route runtime accessibility layering interaction';
  satchelEl.dataset.spwDismissible = 'panel';
  annotateFloatingChromeElement(satchelEl, {
    role: 'state-inspector',
    island: 'state-satchel',
    tier: 'drawer',
    mutator: 'state-inspector',
    reason: 'state-inspection-controls',
    stylingAxis: 'state-inspector',
  });
  satchelEl.dataset.spwSnap = 'corners';
  satchelEl.dataset.spwChromeFluid = 'springy';

  syncSatchelMaterial(satchelEl, launch, panel);

  launch.type = 'button';
  launch.className = 'spw-state-inspector__launch';
  launch.setAttribute('aria-expanded', 'false');
  launch.setAttribute('aria-controls', PANEL_ID);
  // The satchel is the $ substrate a page rests on; the mark is shown, the name is read.
  launch.innerHTML = '<span aria-hidden="true">$</span>satchel';
  launch.dataset.spwDragState = 'idle'; // explicit initial state

  panel.id = PANEL_ID;
  panel.className = 'spw-state-inspector__panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-labelledby', 'spw-state-inspector-title');
  panel.tabIndex = -1;
  panel.hidden = true;

  title.id = 'spw-state-inspector-title';
  title.innerHTML = '<span aria-hidden="true">$</span>satchel';

  place.className = 'spw-state-inspector__place';
  place.dataset.spwStateInspectorPlace = '';
  place.textContent = formatSatchelPlace({ route: window.location?.pathname || '/' });

  // What you are carrying comes first. It is drawn by the cauldron's own card.
  held.className = 'spw-state-inspector__held';
  held.dataset.spwStateInspectorHeld = '';
  held.innerHTML = HELD_EMPTY;

  // The page's tools are for looking under the page; they fold behind one word.
  tools.className = 'spw-state-inspector__tools';
  toolsName.textContent = 'page tools';

  actions.className = 'spw-state-inspector__actions';
  TOGGLES.forEach((config) => actions.append(createToggleButton(config)));

  copy.type = 'button';
  copy.className = 'spw-chip';
  copy.dataset.spwStateInspectorCopy = 'snapshot';
  copy.textContent = 'copy snapshot';

  copySpw.type = 'button';
  copySpw.className = 'spw-chip';
  copySpw.dataset.spwStateInspectorCopy = 'page-spw';
  copySpw.textContent = 'copy Spw';

  gatherSpw.type = 'button';
  gatherSpw.className = 'spw-chip';
  gatherSpw.dataset.spwStateInspectorGather = 'true';
  gatherSpw.dataset.spwOperator = 'potential';
  gatherSpw.textContent = '~ put this in';
  gatherSpw.title = "Put this section's line in the cauldron";
  gatherSpw.hidden = true;

  openCauldronBtn.type = 'button';
  openCauldronBtn.className = 'spw-chip';
  openCauldronBtn.dataset.spwStateInspectorCauldron = 'true';
  openCauldronBtn.dataset.spwOperator = 'integration';
  openCauldronBtn.setAttribute('aria-haspopup', 'dialog');
  openCauldronBtn.setAttribute('aria-controls', 'spw-cauldron-dialog');
  openCauldronBtn.textContent = '^ open cauldron';
  openCauldronBtn.title = 'See what you hold together, as one line';

  // First offer: the page's own Spw. A visitor rarely arrives holding a line,
  // so the satchel hands over the one nearest the middle of the screen, ready
  // to gather, open in the cauldron, copy, pivot or take apart on spw.quest,
  // or lay out on factshift.center's canvas; the addresses are ecosystem-links.js's.
  spwRow.className = 'spw-state-inspector__spw';
  spwRow.setAttribute('aria-label', "This page's Spw");
  spwLine.className = 'spw-state-inspector__spw-line';
  spwLine.dataset.spwStateInspectorLine = '';
  for (const [link, kind] of [[pivotLink, 'pivot'], [buildLink, 'build'], [canvasLink, 'canvas']]) {
    link.className = 'spw-chip';
    link.dataset.spwStateInspectorQuest = kind;
    link.textContent = ECOSYSTEM_JOBS[kind].label;
    link.title = ECOSYSTEM_JOBS[kind].title;
    link.target = '_blank';
    link.rel = 'noopener';
    link.hidden = true;
  }
  spwRow.append(spwLine, gatherSpw, copySpw, pivotLink, buildLink, canvasLink);

  close.type = 'button';
  close.className = 'spw-chip';
  close.dataset.spwStateInspectorClose = 'true';
  close.textContent = 'close';

  positionActions.className = 'spw-state-inspector__position-actions';
  positionActions.setAttribute('aria-label', 'Satchel position');

  ['bottom-left', 'bottom-right'].forEach((edge) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spw-chip spw-state-inspector__position';
    button.dataset.spwStateInspectorPosition = edge;
    button.textContent = edge === 'bottom-left' ? 'lower left' : 'lower right';
    positionActions.append(button);
  });

  const resetPos = document.createElement('button');
  resetPos.type = 'button';
  resetPos.className = 'spw-chip spw-state-inspector__reset-pos';
  resetPos.dataset.spwStateInspectorResetPosition = 'true';
  resetPos.textContent = 'reset rail';
  positionActions.append(resetPos);

  status.className = 'spw-state-inspector__status';
  status.dataset.spwStateInspectorStatus = '';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'Closed.';

  const shareHost = document.createElement('section');
  shareHost.className = 'spw-query-composer spw-query-composer--chrome spw-state-inspector__share';
  shareHost.setAttribute('data-spw-query-composer', '');
  shareHost.dataset.spwFeature = 'query-composer';
  shareHost.dataset.spwQueryComposerCompact = 'true';
  shareHost.dataset.spwQueryComposerExpanded = 'false';
  shareHost.setAttribute('data-spw-query-composer-label', 'satchel share setup');
  shareHost.setAttribute('data-spw-box-model', 'control-card');
  const shareKicker = document.createElement('p');
  shareKicker.className = 'spw-query-composer__kicker';
  shareKicker.textContent = 'Share setup · query';
  const shareNote = document.createElement('p');
  shareNote.className = 'spw-query-composer__note';
  shareNote.textContent = 'Expand to build a link. Offer to cauldron joins spells/collectibles.';
  shareHost.append(shareKicker, shareNote);

  tools.append(toolsName, place, actions, shareHost, positionActions, copy);
  panel.append(title, held, openCauldronBtn, spwRow, tools, close, status);
  satchelEl.append(launch, panel);
  return satchelEl;
}

function ensureSatchelQueryComposer(root) {
  const host = root.querySelector?.('[data-spw-query-composer]');
  if (!(host instanceof HTMLElement) || host.dataset.spwQueryComposerBound === 'true') return;

  import('/public/js/runtime/navigation/query-link-composer.js')
    .then((mod) => {
      mod.hydrateQueryComposer?.(host);
      mod.bindQueryComposers?.(root);
    })
    .catch(() => {
      /* composer optional if chunk fails */
    });
}

function setOpen(satchelEl, open) {
  const launch = satchelEl.querySelector('.spw-state-inspector__launch');
  const panel = satchelEl.querySelector('.spw-state-inspector__panel');
  if (!(launch instanceof HTMLButtonElement) || !(panel instanceof HTMLElement)) return;
  satchelEl.dataset.spwStateInspector = open ? 'open' : 'closed';
  // Mirror onto <html> so page CSS keys off a root attribute instead of a
  // page-wide :root:has([data-spw-state-inspector-root]...) query.
  writeRuntimeDatasetValues(document.documentElement, {
    spwStateInspectorOpen: open ? 'true' : null,
  }, {
    source: 'state-inspector',
    reason: open ? 'inspector-open' : 'inspector-closed',
  });
  launch.setAttribute('aria-expanded', open ? 'true' : 'false');
  panel.hidden = !open;
  updateStatus(satchelEl, open ? 'Satchel opened.' : formatPageStateLabel());
  if (open) {
    syncPageLine(satchelEl);
    anchorSatchelToChromeRail(satchelEl, { open: true });
    syncControls(satchelEl);
    syncPageStateAwareness(satchelEl);
    ensureSatchelQueryComposer(satchelEl);
    panel.focus({ preventScroll: true });
    syncInspectorBottomLane('inspector-open');
    return;
  }

  if (isMobileSatchelViewport()) {
    requestAnimationFrame(() => {
      if (restoreSavedLaunchPosition(satchelEl)) {
        syncPageStateAwareness(satchelEl);
        syncInspectorBottomLane('inspector-closed-saved');
        return;
      }
      anchorSatchelToChromeRail(satchelEl, { open: false });
      syncPageStateAwareness(satchelEl);
      syncInspectorBottomLane('inspector-closed-mobile');
    });
    return;
  }

  if (restoreSavedLaunchPosition(satchelEl)) {
    syncPageStateAwareness(satchelEl);
    syncInspectorBottomLane('inspector-closed-saved');
    return;
  }

  delete satchelEl.dataset.spwSatchelAnchor;
  syncPageStateAwareness(satchelEl);
  syncInspectorBottomLane('inspector-closed');
}

async function copySnapshot(root) {
  const snapshot = snapshotStateDimensions();
  const serialized = JSON.stringify(snapshot, null, 2);
  try {
    await navigator.clipboard?.writeText(serialized);
    updateStatus(root, 'Copied state snapshot.');
    emitFeedback('Copied a state snapshot with route, accessibility, layering, runtime (incl. beats), and dataset dimensions.', 'copy');
  } catch {
    updateStatus(root, 'Snapshot ready in console.');
    console.info('[state inspector snapshot]', snapshot);
    emitFeedback('Clipboard unavailable. Snapshot logged to console instead.', 'console');
  }
}

/** Concise location-subjective readout for the satchel header. */
export function formatSatchelPlace({ route = '/', section = '', lens = '', heldCount = 0 } = {}) {
  const parts = [];
  const cleanSection = String(section || '').trim();
  const cleanRoute = String(route || '/').trim() || '/';
  if (cleanSection) parts.push(`#${cleanSection}`);
  parts.push(cleanRoute);
  const cleanLens = String(lens || '').trim();
  if (cleanLens && cleanLens !== 'all') parts.push(`${cleanLens} lens`);
  const count = Number(heldCount) || 0;
  parts.push(count > 0 ? `${count} held` : 'cauldron empty');
  return parts.join(' · ');
}

/**
 * The expression at the middle of the screen, else the current section's first,
 * else the page's. The probe looks through the stack, because the open satchel
 * covers the point it asks about.
 */
function readPageLine() {
  const main = document.querySelector('main') || document.body;
  // nav[…] is link-copy.js naming where a link goes, not a line the section holds.
  const lined = '[data-spw-semantic-expression]:not([data-spw-semantic-expression^="nav["])';
  const under = document.elementsFromPoint?.(innerWidth / 2, innerHeight / 2).find((node) => main.contains(node));
  const near = under?.closest(lined);
  const section = document.getElementById(document.documentElement.dataset.spwPageSectionCurrent || '');
  const host = (near && main.contains(near) ? near : null)
    || (section?.matches(lined) ? section : section?.querySelector(lined))
    || main.querySelector(lined);
  // The host's id names the line where a door has room for a name (ecosystem-links.js).
  return {
    line: String(host?.getAttribute('data-spw-semantic-expression') || '').trim(),
    name: host?.id || '',
    host: host instanceof HTMLElement ? host : null,
  };
}

const HELD_EMPTY = '<p>Nothing held yet. Press and hold a marked word on any page and it comes with you.</p>';
const HELD_SHOWN = 4;

/** The newest things held, each a way back to where it was found. */
async function syncHeldShelf(root) {
  const shelf = root.querySelector('[data-spw-state-inspector-held]');
  if (!(shelf instanceof HTMLElement)) return;
  if (!readHeldCount()) {
    if (shelf.querySelector('.held-piece')) shelf.innerHTML = HELD_EMPTY;
    delete shelf.dataset.heldShown;
    return;
  }
  const [{ heldPiece }, { getCauldron }] = await Promise.all([
    import('/public/js/interface/cauldron/held-card.js'),
    import('/public/js/semantic/cauldron/storage.js'),
  ]).catch(() => [{}, {}]);
  if (!heldPiece) return;
  const markup = getCauldron().slice(-HELD_SHOWN).reverse().map((item) => heldPiece(item)).join('');
  if (shelf.dataset.heldShown === markup) return;
  shelf.dataset.heldShown = markup;
  shelf.innerHTML = markup;
}

function syncPageLine(root) {
  const { line, name } = readPageLine();
  const code = root.querySelector('[data-spw-state-inspector-line]');
  if (code instanceof HTMLElement) {
    if (code.textContent !== line) code.textContent = line;
    code.hidden = !line;
  }
  const gatherButton = root.querySelector('[data-spw-state-inspector-gather]');
  if (gatherButton instanceof HTMLButtonElement) {
    gatherButton.hidden = !line;
  }
  const heldCount = readHeldCount();
  const cauldronButton = root.querySelector('[data-spw-state-inspector-cauldron]');
  if (cauldronButton instanceof HTMLButtonElement) {
    cauldronButton.textContent = heldCount > 1 ? `^ see all ${heldCount} as one line` : '^ open cauldron';
  }
  syncHeldShelf(root);
  const placeNode = root.querySelector('[data-spw-state-inspector-place]');
  if (placeNode instanceof HTMLElement) {
    const htmlData = document.documentElement?.dataset || {};
    const section = htmlData.spwPageSectionCurrent || document.querySelector('.spw-section-handle-shell')?.dataset?.spwHandleCurrent || '';
    const lens = htmlData.spwActiveLensMode || '';
    placeNode.textContent = formatSatchelPlace({
      route: window.location?.pathname || '/',
      section,
      lens,
      heldCount,
    });
  }
  const doors = new Map(ecosystemLinks(line, { jobs: ['pivot', 'build', 'canvas'], name }).map((door) => [door.job, door.href]));
  for (const link of root.querySelectorAll('[data-spw-state-inspector-quest]')) {
    if (!(link instanceof HTMLAnchorElement)) continue;
    const job = link.dataset.spwStateInspectorQuest;
    const href = job === 'build' && doors.has('pivot') ? '' : (doors.get(job) || '');
    if (href && link.href !== href) link.href = href;
    link.hidden = !href;
  }
}

async function gatherLineToCauldron(root) {
  const { line, host } = readPageLine();
  if (!line) {
    updateStatus(root, 'No Spw expression found in this room.');
    return;
  }
  try {
    await window.__SPW_SITE__?.mountModule?.('cauldron');
  } catch {
    // Allow direct dispatch if cauldron already mounted.
  }
  const section = host?.closest?.('section[id], article[id]') || document.querySelector('main section[id]');
  const heading = section?.querySelector?.('h1, h2, h3')?.textContent?.trim() || '';
  const originLabel = heading || document.body?.dataset?.spwSurface || window.location?.pathname || 'page';
  // The cauldron listens on the bus (composition.js#onCapture), not the document.
  bus.emit('spell:capture', {
    expression: line,
    label: line,
    element: host,
    origin: document.body?.dataset?.spwSurface || window.location?.pathname || 'page',
    originLabel,
  });
  syncPageLine(root);
  updateStatus(root, readHeldCount() > 0 ? `Gathered ${line}.` : 'The cauldron is not ready yet, so nothing was gathered.');
}

async function openCauldronFromSatchel(root) {
  setOpen(root, false);
  // Closing the cauldron hands focus back, so name an opener that is on screen:
  // on a phone the launch button gives its place to the rail's $.
  const trigger = [
    root.querySelector('.spw-state-inspector__launch'),
    document.querySelector('[data-spw-handle-target="satchel"]'),
  ].find((node) => node?.getClientRects().length);
  try {
    await window.__SPW_SITE__?.mountModule?.('cauldron');
  } catch {
    // Direct chrome import fallback.
  }
  try {
    const mod = await import('/public/js/interface/cauldron/chrome.js');
    mod.openCauldronDialog?.(trigger);
  } catch {
    const anchor = document.getElementById('memory-garden-cauldron');
    anchor?.scrollIntoView?.({ block: 'center' });
  }
}

async function copyPageSpw(root) {
  const serialized = window.__SPW_PAGE_ANATOMY__?.serialize?.();
  if (!serialized) {
    updateStatus(root, 'Page Spw serializer is not available on this route.');
    emitFeedback('Page Spw serializer is not available on this route.', 'copy');
    return;
  }

  try {
    await navigator.clipboard?.writeText(serialized);
    updateStatus(root, 'Copied page Spw.');
    emitFeedback('Copied the page anatomy serialization as Spw.', 'copy');
  } catch {
    updateStatus(root, 'Page Spw ready in console.');
    console.info('[page anatomy spw]', serialized);
    emitFeedback('Clipboard unavailable. Page Spw logged to console instead.', 'console');
  }
}

function bindInspector(root) {
  const handleClick = (event) => {
    if (!(event.target instanceof Element)) return;

    // Satchel launch button click (only toggles panel if not currently dragging)
    if (event.target.closest('.spw-state-inspector__launch')) {
      const launch = event.target.closest('.spw-state-inspector__launch');
      if (launch && launch.dataset.spwDragging === 'true') return; // ignore click at end of drag
      setOpen(root, root.dataset.spwStateInspector !== 'open');
      return;
    }

    if (event.target.closest('[data-spw-state-inspector-close]')) {
      setOpen(root, false);
      return;
    }

    const toggle = event.target.closest('[data-spw-state-toggle]');
    if (toggle instanceof HTMLButtonElement) {
      const config = TOGGLES.find((entry) => entry.key === toggle.dataset.spwStateToggle);
      if (!config) return;
      const next = !getToggleState(config);
      setToggleState(config, next);
      syncControls(root);
      const message = `${config.label} ${next ? 'enabled' : 'disabled'}.`;
      updateStatus(root, message);
      emitFeedback(message, config.key);
      return;
    }

    const copyButton = event.target.closest('[data-spw-state-inspector-copy]');
    if (copyButton instanceof HTMLButtonElement) {
      if (copyButton.dataset.spwStateInspectorCopy === 'page-spw') {
        void copyPageSpw(root);
        return;
      }
      void copySnapshot(root);
      return;
    }

    if (event.target.closest('[data-spw-state-inspector-gather]')) {
      void gatherLineToCauldron(root);
      return;
    }

    const cauldronTrigger = event.target.closest('[data-spw-state-inspector-cauldron]');
    if (cauldronTrigger instanceof HTMLButtonElement) {
      void openCauldronFromSatchel(root);
      return;
    }

    const positionButton = event.target.closest('[data-spw-state-inspector-position]');
    if (positionButton instanceof HTMLButtonElement) {
      const edge = positionButton.dataset.spwStateInspectorPosition || 'bottom-right';
      setOpen(root, false);
      requestAnimationFrame(() => {
        snapLaunchToEdge(root, edge);
        syncPageStateAwareness(root);
      });
      updateStatus(root, `Satchel snapped to ${edge.replace('-', ' ')}.`);
      return;
    }

    if (event.target.closest('[data-spw-state-inspector-reset-position]')) {
      const launchBtn = root.querySelector('.spw-state-inspector__launch');
      resetLaunchToDefault(launchBtn);
      if (root.dataset.spwStateInspector === 'open') {
        anchorSatchelToChromeRail(root, { open: true });
      } else {
        requestAnimationFrame(() => {
          anchorSatchelToChromeRail(root, { open: false });
          syncPageStateAwareness(root);
        });
      }
      updateStatus(root, 'Satchel position reset.');
      return;
    }
  };

  const handleKeydown = (event) => {
    if (event.key === 'Escape' && root.dataset.spwStateInspector === 'open') {
      setOpen(root, false);
    }
  };

  root.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeydown);

  return () => {
    root.removeEventListener('click', handleClick);
    window.removeEventListener('keydown', handleKeydown);
  };
}

// --- Lightweight drag support for the satchel launch button ---

const SATCHEL_DRAG_SLOP_PX = 6;
const SATCHEL_FLING_PROJECTION_MS = 120;
const SATCHEL_FLING_MAX_PROJECTION_PX = 320;

function bindSatchelDrag(satchelEl) {
  const launch = satchelEl.querySelector('.spw-state-inspector__launch');
  if (!launch) return () => {};

  let pressed = false;
  let dragging = false;
  let activePointerId = null;
  let startX = 0, startY = 0;
  let startLeft = 0, startTop = 0;
  let lastX = 0, lastY = 0, lastT = 0;
  let velocityX = 0, velocityY = 0;
  let rafId = null;

  const updateDragPosition = (newLeft, newTop) => {
    applyPositionToLaunch(launch, newLeft, newTop, true);
  };

  const beginDrag = () => {
    dragging = true;
    launch.dataset.spwDragState = 'dragging';
    launch.dataset.spwDragging = 'true'; // the click handler reads this to swallow the post-drag click
    satchelEl.dataset.spwDragState = 'dragging'; // explicit state on container for broader styling
    // Mind attentional physics during drag (tap/hold/drag are gestures in the field model; drag here is
    // repositioning the satchel "mass" within the attention field). Use data attrs so CSS/inspect
    // (wonder, ornament) can respond; this makes satchel a first-class participant in cognitive physics.
    launch.dataset.spwGesture = 'drag';
    launch.dataset.spwAttention = 'sustained';
  };

  const onPointerDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    if (satchelEl.dataset.spwStateInspector === 'open') return;

    pressed = true;
    activePointerId = e.pointerId;
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    lastT = e.timeStamp;
    velocityX = 0;
    velocityY = 0;

    const rect = launch.getBoundingClientRect();
    startLeft = rect.left;
    startTop = rect.top;

    launch.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (!pressed || e.pointerId !== activePointerId) return;

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;

    // Slop gate: a press only becomes a drag after deliberate movement, so a
    // tap stays a tap and never gets charged as a drag gesture.
    if (!dragging) {
      if (Math.hypot(dx, dy) < SATCHEL_DRAG_SLOP_PX) return;
      beginDrag();
    }

    const dt = e.timeStamp - lastT;
    if (dt > 0) {
      velocityX = (e.clientX - lastX) / dt;
      velocityY = (e.clientY - lastY) / dt;
      lastX = e.clientX;
      lastY = e.clientY;
      lastT = e.timeStamp;
    }

    const newLeft = startLeft + dx;
    const newTop = startTop + dy;

    // Smooth updates via rAF
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      updateDragPosition(newLeft, newTop);
    });
  };

  const onPointerUp = (e) => {
    if (!pressed || e.pointerId !== activePointerId) return;
    pressed = false;
    activePointerId = null;

    try {
      launch.releasePointerCapture?.(e.pointerId);
    } catch {}

    if (!dragging) return; // plain tap: leave the click to the toggle handler

    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    dragging = false;
    launch.dataset.spwDragState = 'idle';
    delete satchelEl.dataset.spwDragState;
    // Clear attentional/gesture markers on release (field model decay; satchel no longer "charged" by the drag gesture).
    delete launch.dataset.spwGesture;
    delete launch.dataset.spwAttention;

    const rect = launch.getBoundingClientRect();
    // Honor the toss: project the release point a beat along the fling
    // velocity so a throw toward a corner snaps where the finger was headed,
    // not just where it let go.
    const project = (v) => Math.max(
      -SATCHEL_FLING_MAX_PROJECTION_PX,
      Math.min(SATCHEL_FLING_MAX_PROJECTION_PX, v * SATCHEL_FLING_PROJECTION_MS)
    );
    const snapped = snapSatchelPosition(launch, rect.left + project(velocityX), rect.top + project(velocityY));
    if (snapped.left !== rect.left || snapped.top !== rect.top) {
      applyPositionToLaunch(launch, snapped.left, snapped.top, true);
    }
    const settled = launch.getBoundingClientRect();
    savePosition(settled.left, settled.top);

    // The click for this pointerup dispatches synchronously after this handler,
    // so spwDragging must outlive it — clear on the next task, not inline.
    setTimeout(() => {
      delete launch.dataset.spwDragging;
      if (launch.dataset.spwDragState === 'idle') {
        delete launch.dataset.spwDragState;
      }
    }, 0);
  };

  launch.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });

  return () => {
    launch.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);
    if (rafId) cancelAnimationFrame(rafId);
  };
}

export function initStateInspector() {
  if (document.body?.dataset?.spwStateInspector === 'off') return () => {};
  if (document.querySelector(`[${ROOT_ATTR}]`)) return () => {};

  const root = createInspector();
  const host = document.body || document.documentElement;
  host.append(root);

  // Restore any previously dragged position for the satchel launch button
  const launch = root.querySelector('.spw-state-inspector__launch');
  const saved = loadSavedPosition();
  if (saved && launch) {
    requestAnimationFrame(() => {
      applyPositionToLaunch(launch, saved.left, saved.top, true);
      syncPageStateAwareness(root);
    });
  } else if (launch) {
    requestAnimationFrame(() => {
      if (isMobileSatchelViewport()) {
        mountDefaultMobileSatchel(root);
      } else {
        const r = launch.getBoundingClientRect();
        applyPositionToLaunch(launch, r.left, r.top, false);
      }
      syncPageStateAwareness(root);
    });
  }

  const cleanupBindings = bindInspector(root);
  const cleanupDrag = bindSatchelDrag(root);
  const handlePageStateAwareness = () => syncPageStateAwareness(root);
  document.addEventListener('spw:page-attention-state', handlePageStateAwareness);
  document.addEventListener('spw:page-transition-state', handlePageStateAwareness);
  document.addEventListener('spw:section-locomotion-state', handlePageStateAwareness);
  const pageStateObserver = new MutationObserver(handlePageStateAwareness);
  pageStateObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: [
      'data-spw-page-state',
      'data-spw-page-section-phase',
      'data-spw-page-section-current',
      'data-spw-page-section-index',
    ],
  });
  const clampSatchelPosition = () => {
    if (root.dataset.spwStateInspector === 'open') {
      anchorSatchelToChromeRail(root, { open: true });
      return;
    }
    if (root.dataset.spwSatchelPositioned !== 'user' && isMobileSatchelViewport()) {
      mountDefaultMobileSatchel(root);
      return;
    }
    const launchButton = root.querySelector('.spw-state-inspector__launch');
    if (!(launchButton instanceof HTMLElement)) return;
    const rect = launchButton.getBoundingClientRect();
    applyPositionToLaunch(
      launchButton,
      rect.left,
      rect.top,
      root.dataset.spwSatchelPositioned === 'user'
    );
    syncInspectorBottomLane('satchel-clamp');
  };
  window.addEventListener('resize', clampSatchelPosition, { passive: true });
  window.visualViewport?.addEventListener?.('resize', clampSatchelPosition, { passive: true });
  syncControls(root);
  requestAnimationFrame(() => {
    syncInspectorBottomLane('inspector-mounted');
  });
  writeRuntimeDatasetValues(document.documentElement, {
    spwStateInspector: 'available',
    spwStateSerializationDimensions: TOGGLES.map((entry) => entry.dimension).join(' | '),
  }, {
    source: 'state-inspector',
    reason: 'inspector-mounted',
  });

  // Re-mind material + cognitive models on changes (settings, bus, attr mutations) so satchel
  // chrome and its internal snapshot stay aligned with global tunability and attentional field.
  // This makes the satchel itself a participant in the physics models (drag moves attention mass,
  // open/inspect reads the current material/attention/wonder state).
  const l = root.querySelector('.spw-state-inspector__launch');
  const p = root.querySelector('#' + PANEL_ID);
  const reapply = () => {
    syncSatchelMaterial(root, l, p);
    // A settings change elsewhere (the settings page, a preset) moves the
    // seams and tags toggles too; the satchel mirrors, it does not remember.
    syncControls(root);
  };
  document.addEventListener('spw:settings:changed', reapply, { passive: true });
  const mo = new MutationObserver(reapply);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-spw-base-metamaterial','data-spw-metamaterial','data-spw-attention','data-spw-wonder-state','data-spw-physics-reason','data-spw-high-contrast'] });

  // Summoned from elsewhere (the travel rail's $, a swipe up on the rail): open
  // where it is, so its launcher need not stay on screen to be reachable.
  const offSummon = bus?.on?.('state-inspector:summon', () => setOpen(root, true)) || null;

  return () => {
    offSummon?.();
    cleanupBindings();
    cleanupDrag?.();
    document.removeEventListener('spw:page-attention-state', handlePageStateAwareness);
    document.removeEventListener('spw:page-transition-state', handlePageStateAwareness);
    document.removeEventListener('spw:section-locomotion-state', handlePageStateAwareness);
    pageStateObserver.disconnect();
    window.removeEventListener('resize', clampSatchelPosition);
    window.visualViewport?.removeEventListener?.('resize', clampSatchelPosition);
    mo.disconnect();
    root.remove();
    writeRuntimeDatasetValues(document.documentElement, {
      spwStateInspector: null,
      spwStateInspectorOpen: null,
    }, {
      source: 'state-inspector',
      reason: 'inspector-cleanup',
    });
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'state-inspector',
  mount: () => initStateInspector(),
});

export const spwModule = SPW_MODULE_EXPORT;
