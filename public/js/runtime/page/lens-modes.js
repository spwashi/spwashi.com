import {
  isCoarsePointerEnvironment,
  supportsHoverEnvironment,
  FRAME_SELECTOR,
  prefersReducedMotion,
} from '/public/js/kernel/dom-contracts.js';
import { getOperatorDefinition } from '/public/js/kernel/operator-detection.js';
import { composeModeSeatExpression } from '/public/js/semantic/spw-compose.js';
import { ensureViewTransitionTap } from '/public/js/kernel/view-transition-tap.js';
import { readSustainedLens, writeSustainedLens } from '/public/js/kernel/visit-intent.js';
import { matchesActiveProfile } from '/public/js/semantic/expression-query.js';
import './lens-term-note-row.js';
import {
  applyProfileLensField,
  describeLensReachSummary,
  pageTakesLensReach,
  chosenProfile,
  readActiveProfile,
} from './lens-reach.js';

const LENS_MODE_QUERY_KEYS = Object.freeze(['spw-lens', 'lens', 'mode']);
const DOCUMENT_NODE = 9;
const FALLBACK_LOCATION = Object.freeze({ hash: '', pathname: '', search: '' });

const LENS_MODE_IMPACTS = Object.freeze({
  surface: 'reader-orientation',
  syntax: 'structure-inspection',
  artifacts: 'output-proof',
  website: 'runtime-contract',
  systems: 'system-relationships',
  learning: 'practice-sequence',
  making: 'buildable-work',
  current: 'active-work',
  source: 'source-shape',
  library: 'reusable-api',
  memory: 'retention-state',
  operators: 'operator-vocabulary',
  principles: 'design-rules',
  workbench: 'implementation-context',
  reading: 'narrative-flow',
  play: 'table-lore',
  studio: 'client-systems',
  kernel: 'identity-invariants',
  lattice: 'medium-crossing',
  hospitality: 'community-horizon',
  cook: 'recipe-craft',
  theory: 'flavor-grammar',
  garden: 'botanical-soil',
  tactile: 'hand-material',
  fragments: 'code-specimens',
  collaboration: 'partner-loop',
  table: 'session-consequence',
});

const getDocument = (root = document) => {
  if (root?.nodeType === DOCUMENT_NODE) return root;
  return root?.ownerDocument || document;
};

const getLocationRef = (doc) => doc?.defaultView?.location || globalThis.location || FALLBACK_LOCATION;

const queryModePanels = (group, root = document) =>
  [...getDocument(root).querySelectorAll(`[data-mode-group="${CSS.escape(group)}"][data-mode-panel]`)];

export const LENS_MODE_SETTLE_MS = 720;

/* The filter is a choice to hide, said in the words the button shows.
   The seat itself only leans the page. The accessible name keeps the
   visible label inside it. */
export function lensFilterToggleCopy(filtered) {
  if (filtered) {
    return {
      state: 'matched',
      label: 'Show every card',
      title: 'Show every card again.',
    };
  }
  return {
    state: 'all',
    label: 'Hide other cards',
    title: 'Hide other cards that do not match this lens. The choice stays with you.',
  };
}

/* One writer. A click, an arrow key, the console, a brace edge, a probe sigil,
   and a query all ask for a lens through this request; the core owner
   (site-core-minimal) answers by writing. Nothing else sets aria-pressed,
   hidden, tabindex, or the live seat expression on a lens. */
export const LENS_MODE_REQUEST_EVENT = 'lens:request';

export function requestLensMode(bus, { group, mode, source = 'request' } = {}) {
  if (!group || !mode || typeof bus?.emit !== 'function') return false;
  bus.emit(LENS_MODE_REQUEST_EVENT, { group, mode, source });
  return true;
}

export function hasLensMode(buttons = [], mode = '') {
  return buttons.some((button) => button?.getAttribute?.('data-set-mode') === mode);
}

/* Roving tabindex: arrows move within the group and wrap, Home and End jump.
   Returns -1 when the key is not a roving key or there is nowhere to go. */
export function resolveLensRovingIndex(count, currentIndex, key) {
  if (!(count > 1) || currentIndex < 0 || currentIndex >= count) return -1;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (currentIndex + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (currentIndex - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return -1;
  }
}

/* The seat expression keeps the authored subject (`about` in
   `about[reading]{sit[open]}`) and swaps the seat; a switch with no authored
   expression takes its frame's id. */
export function resolveLensSeatSubject(expression = '', fallback = 'lens') {
  return String(expression || '').trim().match(/^([A-Za-z_][\w-]*)/)?.[1] || fallback || 'lens';
}

export function shouldUseLensViewTransition({
  source = 'mode-switch',
  supportsTransition = false,
  reduceMotion = false,
  coarsePointer = false,
  hoverNone = false,
} = {}) {
  return supportsTransition
    && !reduceMotion
    && !coarsePointer
    && !hoverNone
    && source !== 'initial'
    && source !== 'query';
}

export function findLensModeSwitches(buttons = []) {
  const switches = new Set();
  for (const button of buttons) {
    const switchEl = button.closest?.('.mode-switch');
    if (switchEl instanceof HTMLElement) switches.add(switchEl);
  }
  return [...switches];
}

export function findLensModeHosts(group, buttons = [], panels = []) {
  const hosts = new Set();
  const selector = `[data-spw-inspect-mode-group="${CSS.escape(group)}"]`;
  for (const node of [...buttons, ...panels]) {
    const host = node.closest?.(selector)
      || node.closest?.('.spw-frame, [data-spw-feature], [data-spw-kind]');
    if (host instanceof HTMLElement) hosts.add(host);
  }
  return [...hosts];
}

export function resolveLensMode(buttons = [], mode = '') {
  const activeIndex = Math.max(
    0,
    buttons.findIndex((button) => button.getAttribute('data-set-mode') === mode)
  );
  const activeButton = buttons[activeIndex] || buttons[0] || null;
  const resolvedMode = activeButton?.getAttribute('data-set-mode') || mode;
  return { activeButton, activeIndex, resolvedMode };
}

function humanizeLensToken(value = '') {
  return String(value || '')
    .trim()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');
}

// Where a seat lands, when the page reads its reach (lens-reach.js); otherwise
// the panel's own role and kind stand in.
function describeLensTopography(panel, host, reach = '') {
  if (reach) return reach;
  const source = panel instanceof HTMLElement ? panel : host;
  if (!(source instanceof HTMLElement)) return '';
  const kind = humanizeLensToken(source.dataset.spwKind || source.dataset.spwComponentKind || '');
  const role = humanizeLensToken(source.dataset.spwRole || '');
  const feature = humanizeLensToken(source.dataset.spwFeature || host?.dataset?.spwFeature || '');
  const parts = [role, kind, feature].filter(Boolean);
  return [...new Set(parts)].slice(0, 2).join(' / ');
}

function describeLensFeedback({ mode, impact, panel, host, reach = '' }) {
  const topography = describeLensTopography(panel, host, reach);
  const readableImpact = humanizeLensToken(impact || mode);
  if (topography && readableImpact) return `${readableImpact} · ${topography}`;
  return readableImpact || topography || humanizeLensToken(mode);
}

// A seat travels as ?spw-lens=<group>:<mode>. Bare ?lens= is a settings key
// (the legible channel, site-settings-engine.js), and the settings sync drops
// any value it cannot read as one, so a seat written there never arrived.
export function buildLensModeDeepLink(group, mode, host, locationRef = globalThis.location || FALLBACK_LOCATION) {
  const params = new URLSearchParams(locationRef.search || '');
  params.set('spw-lens', `${group}:${mode}`);
  const search = params.toString();
  const hash = host?.id ? `#${host.id}` : locationRef.hash;
  return `${locationRef.pathname}${search ? `?${search}` : ''}${hash || ''}`;
}

/**
 * A seat the reader picked, by pointer or by arrow key. The seat a page opens
 * on (initial), one a link carried (query), and one another tool asked for
 * (request) are not the reader's hand on this switch: they show their panel,
 * but they do not buzz, and they are not written back into the address.
 */
const READER_LENS_SOURCES = Object.freeze(new Set(['mode-switch', 'keyboard']));
export function isReaderLensSource(source) {
  return READER_LENS_SOURCES.has(String(source || ''));
}

/**
 * The address that keeps a reader's seat across a reload or a shared link:
 * the current path and hash with ?spw-lens=<group>:<mode>. Unlike the deep link,
 * it keeps whatever hash the reader is on rather than jumping to the host.
 */
export function buildLensModeLocation(group, mode, locationRef = globalThis.location || FALLBACK_LOCATION) {
  // `lens` and `mode` stay: the first is the reader's legible-channel setting,
  // and a page may use the second for its own state.
  const params = new URLSearchParams(locationRef.search || '');
  params.set('spw-lens', `${group}:${mode}`);
  return `${locationRef.pathname}?${params.toString()}${locationRef.hash || ''}`;
}

export function clearLensModeLocation(locationRef = globalThis.location || FALLBACK_LOCATION) {
  const params = new URLSearchParams(locationRef.search || '');
  params.delete('spw-lens');
  const search = params.toString();
  return `${locationRef.pathname}${search ? `?${search}` : ''}${locationRef.hash || ''}`;
}

function rememberLensMode(group, mode, view) {
  const history = view?.history;
  if (typeof history?.replaceState !== 'function' || !view.location) return;
  try {
    history.replaceState(history.state, '', buildLensModeLocation(group, mode, view.location));
  } catch {
    /* an address that cannot be rewritten keeps the seat for this visit only */
  }
}

function forgetLensMode(view) {
  const history = view?.history;
  if (typeof history?.replaceState !== 'function' || !view.location) return;
  try {
    history.replaceState(history.state, '', clearLensModeLocation(view.location));
  } catch {
    /* ignore non-writable location history */
  }
}

export function parseLensModeQuery(grouped, search = getLocationRef().search) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  const rawValues = LENS_MODE_QUERY_KEYS.flatMap((key) => params.getAll(key)).filter(Boolean);

  for (const rawValue of rawValues) {
    const normalized = String(rawValue || '').trim();
    if (!normalized) continue;
    const [rawGroup, rawMode] = normalized.split(/[:=\/]/, 2).map((item) => item?.trim());
    if (rawGroup && rawMode && grouped.has(rawGroup)) {
      const match = grouped.get(rawGroup).find((button) => button.getAttribute('data-set-mode') === rawMode);
      if (match) return { group: rawGroup, mode: rawMode };
    }
    for (const [group, buttons] of grouped.entries()) {
      const match = buttons.find((button) => button.getAttribute('data-set-mode') === normalized);
      if (match) return { group, mode: normalized };
    }
  }

  return null;
}

/** Resolve a sustained lens (across navigations) or profile-biased seat when no query overrides. */
export function resolveSustainedLensChoice(grouped, doc = globalThis.document) {
  if (!(grouped instanceof Map) || !grouped.size) return null;

  const sustained = readSustainedLens();
  if (sustained?.mode) {
    if (sustained.group && grouped.has(sustained.group) && hasLensMode(grouped.get(sustained.group), sustained.mode)) {
      return { group: sustained.group, mode: sustained.mode, source: 'sustained' };
    }
    for (const [group, buttons] of grouped.entries()) {
      if (hasLensMode(buttons, sustained.mode)) {
        return { group, mode: sustained.mode, source: 'sustained' };
      }
    }
  }

  const profile = chosenProfile(readActiveProfile(doc, { sustained }));
  const hasSustainedSignal = Boolean(sustained?.mode || sustained?.operator);
  if (!profile.isCustom && !hasSustainedSignal) return null;

  const sustainedOp = getOperatorDefinition(sustained?.operator || profile.operator || '')?.type || '';
  const minScore = hasSustainedSignal ? 2 : 4;
  const resolvedSource = hasSustainedSignal ? 'sustained' : 'profile';

  let best = null;
  for (const [group, buttons] of grouped.entries()) {
    const opCounts = new Map();
    for (const button of buttons) {
      const btnOp = getOperatorDefinition(button.getAttribute?.('data-spw-operator') || button.dataset?.spwOperator || '')?.type || '';
      if (btnOp) opCounts.set(btnOp, (opCounts.get(btnOp) || 0) + 1);
    }

    for (const button of buttons) {
      const mode = button.getAttribute('data-set-mode');
      if (!mode) continue;
      const btnOp = getOperatorDefinition(button.getAttribute?.('data-spw-operator') || button.dataset?.spwOperator || '')?.type || '';
      const match = matchesActiveProfile({
        lensPass: mode,
        expression: button.dataset?.spwSemanticExpression || '',
      }, profile);
      const uniqueOpBonus = (sustainedOp && btnOp && btnOp === sustainedOp && opCounts.get(btnOp) === 1) ? 3 : 0;
      const totalScore = match.score + uniqueOpBonus;
      if (totalScore >= minScore && (!best || totalScore > best.score)) {
        best = { group, mode, score: totalScore, source: resolvedSource };
      }
    }
  }

  return best ? { group: best.group, mode: best.mode, source: best.source } : null;
}

export function writeLensModeState({
  group,
  mode,
  buttons = [],
  panels = null,
  root = document,
  source = 'mode-switch',
  release = false,
  setTransientState = null,
} = {}) {
  if (!group || !mode) return null;

  const doc = getDocument(root);
  const resolvedPanels = Array.isArray(panels) ? panels : queryModePanels(group, doc);
  const { activeButton, activeIndex, resolvedMode } = resolveLensMode(buttons, mode);
  const previousMode = buttons
    .find((button) => button.getAttribute('aria-pressed') === 'true')
    ?.getAttribute('data-set-mode') || null;

  const applyDomUpdates = () => {
    for (const button of buttons) {
      const isActive = button.getAttribute('data-set-mode') === resolvedMode;
      button.setAttribute('aria-pressed', String(isActive));
      button.setAttribute('tabindex', isActive ? '0' : '-1');
      button.dataset.spwLensOptionState = isActive ? 'active' : 'idle';
    }

    for (const panel of resolvedPanels) {
      const show = panel.getAttribute('data-mode-panel') === resolvedMode;
      panel.hidden = !show;
      panel.dataset.spwLensPanelState = show ? 'active' : 'idle';
      panel.dataset.spwLensGroup = group;
      panel.dataset.spwLensMode = resolvedMode;
    }
  };

  const supportsTransition = typeof doc.startViewTransition === 'function';
  const view = doc.defaultView || globalThis;
  const reduceMotion = prefersReducedMotion(doc);
  const coarsePointer = isCoarsePointerEnvironment(view);
  const hoverNone = supportsHoverEnvironment(view) === false;
  if (shouldUseLensViewTransition({
    source,
    supportsTransition,
    reduceMotion,
    coarsePointer,
    hoverNone,
  })) {
    try {
      ensureViewTransitionTap(doc);
      const transition = doc.startViewTransition(applyDomUpdates);
      // Browsers reject one or more lifecycle promises when another transition
      // supersedes this one. The DOM update is still authoritative; cancellation
      // is a progressive-enhancement outcome, not an application error.
      ['ready', 'updateCallbackDone', 'finished'].forEach((phase) => {
        transition?.[phase]?.catch?.(() => {});
      });
    } catch {
      applyDomUpdates();
    }
  } else {
    applyDomUpdates();
  }

  const readerChose = isReaderLensSource(source);
  if (readerChose && typeof globalThis.navigator?.vibrate === 'function' && !prefersReducedMotion()) {
    try {
      globalThis.navigator.vibrate(8);
    } catch {
      /* optional native haptic */
    }
  }

  const hosts = findLensModeHosts(group, buttons, resolvedPanels);
  const primaryHost = hosts[0] || activeButton?.closest?.('.spw-frame, [data-spw-feature], [data-spw-kind]') || null;
  const activePanel = resolvedPanels.find((panel) => panel.getAttribute('data-mode-panel') === resolvedMode) || null;
  const deepLink = buildLensModeDeepLink(group, resolvedMode, primaryHost, getLocationRef(doc));
  const lensImpact = activeButton?.dataset?.spwLensImpact
    || LENS_MODE_IMPACTS[resolvedMode] || `${group}-emphasis`;

  const rootDataset = doc.documentElement?.dataset || {};
  const preserveEngagedRoot = source === 'initial'
    && !release
    && Boolean(rootDataset.spwActiveLensSource)
    && rootDataset.spwActiveLensSource !== 'initial'
    && Boolean(rootDataset.spwActiveLensGroup)
    && rootDataset.spwActiveLensGroup !== group;

  const activeOperator = activeButton?.dataset?.spwOperator
    || activeButton?.getAttribute?.('data-spw-operator')
    || (source !== 'initial' ? readSustainedLens()?.operator : '')
    || '';

  let fieldResult = null;
  if (!preserveEngagedRoot) {
    // Commit document lens state and sustained session memory before evaluating
    // profile reach so syncProfileCopySelections and matchesActiveProfile score
    // the newly selected seat rather than the previous one.
    rootDataset.spwActiveLensGroup = group;
    rootDataset.spwActiveLensMode = resolvedMode;
    rootDataset.spwActiveLensImpact = lensImpact;
    // Route CSS reads the source to tell the seat a page opens on from one a
    // reader or a link chose: the opening seat reweights nothing.
    rootDataset.spwActiveLensSource = source;

    if (release) {
      forgetLensMode(view);
      writeSustainedLens(null);
    } else if (readerChose) {
      rememberLensMode(group, resolvedMode, view);
      const current = readSustainedLens();
      writeSustainedLens({
        mode: resolvedMode,
        group,
        operator: activeOperator,
        filterMode: rootDataset.spwLensFilter || current?.filterMode || '',
      });
    }

    // The page's two readings of the seat, declared and parsed, plus profile reach
    // across cards/frames/copy layers when a reader or active profile drives the seat.
    fieldResult = applyProfileLensField(doc, {
      mode: resolvedMode,
      operator: activeOperator,
      exclude: activeButton?.closest?.('section.spw-frame') || null,
      source,
    });
  }
  const reach = pageTakesLensReach(doc) && fieldResult?.reachSummary
    ? describeLensReachSummary(fieldResult.reachSummary)
    : (fieldResult?.profileMatched ? `${fieldResult.profileMatched} profile match${fieldResult.profileMatched === 1 ? '' : 'es'}` : '');
  const lensFeedback = describeLensFeedback({
    mode: resolvedMode,
    impact: lensImpact,
    panel: activePanel,
    host: primaryHost,
    reach,
  });
  if (!preserveEngagedRoot) {
    rootDataset.spwActiveLensFeedback = lensFeedback;
  }

  for (const switchEl of findLensModeSwitches(buttons)) {
    switchEl.dataset.spwLensGroup = group;
    switchEl.dataset.spwLensMode = resolvedMode;
    switchEl.dataset.spwLensImpact = lensImpact;
    switchEl.dataset.spwLensFeedback = lensFeedback;
    switchEl.dataset.spwLensDeepLink = deepLink;
    switchEl.title = lensFeedback ? `Lens: ${lensFeedback}` : switchEl.title;
    switchEl.style.setProperty('--spw-lens-count', String(Math.max(1, buttons.length)));
    switchEl.style.setProperty('--spw-lens-index', String(activeIndex));
    const subject = resolveLensSeatSubject(
      switchEl.dataset.spwSemanticExpression,
      switchEl.closest?.(FRAME_SELECTOR)?.id || 'lens',
    );
    switchEl.dataset.spwSemanticExpression = composeModeSeatExpression({ subject, seat: resolvedMode });
    setTransientState?.(switchEl);
  }

  for (const host of hosts) {
    host.dataset.spwLensGroup = group;
    host.dataset.spwLensMode = resolvedMode;
    host.dataset.spwLensImpact = lensImpact;
    host.dataset.spwLensFeedback = lensFeedback;
    host.dataset.spwDeepLinkState = `lens:${group}:${resolvedMode}`;
    host.dataset.spwLensDeepLink = deepLink;
    setTransientState?.(host);
  }

  return {
    group,
    groupName: group,
    mode: resolvedMode,
    previousMode,
    label: activeButton?.textContent?.trim() || resolvedMode,
    index: activeIndex,
    count: buttons.length,
    source,
    deepLink,
    impact: lensImpact,
    feedback: lensFeedback,
    hostId: primaryHost?.id || null,
  };
}
