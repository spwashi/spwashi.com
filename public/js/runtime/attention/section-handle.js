/**
 * Section handle: a floating place-keeper for long pages.
 *
 * Once a reader scrolls past the opening, a small handle names the section
 * they are in and offers the ways on: tap to travel (previous, next, top,
 * bottom), hold to preview, swipe to cycle rooms on a phone or nearby kin on
 * a wide screen, and jump to the regions the page-region rail calls similar,
 * contrasting or resonant. Its rail reads the position as one Spw form at a
 * layer the reader picks and keeps: the region's frame address (#>), the
 * dotted path to it (.), the component being read (&), or what they last
 * engaged (!). The satchel button mounts the state inspector on demand.
 *
 * Scroll and resize only measure. Each reading folds into a signature, and a
 * passive reading that matches the last one writes nothing, so scrolling
 * within a section costs no style work. Explicit travel is announced through
 * a live region; passive scrolling is not. Root state
 * (data-spw-page-section-*) tells CSS and other chrome where the reader is.
 * Catalog: attention-section-handle in runtime/catalog/enhancement.js lists
 * every write.
 */

import { GESTURE_MEASURE } from '/public/js/kernel/gesture-measure.js';
import {
  annotateFloatingChromeElement,
  requestFloatingChromeSync,
  writeTextContent,
} from '/public/js/kernel/dom-contracts.js';
import { appendToDocument } from '/public/js/kernel/dom-render.js';
import { createMeasuredLane } from '/public/js/kernel/measured-frame.js';
import { readViewportBox } from '/public/js/kernel/viewport.js';
import { computeLocomotionFieldBalance } from '/public/js/runtime/memory/wonder-memory.js';
import { describeSpwExpression } from '/public/js/semantic/spw-expression-geometry.js';
import { describeWrapScan, sanitizeHandle } from '/public/js/semantic/spw-compose.js';
import { kinIds, nextKinRelation, pickRegionKin, prevKinRelation } from '/public/js/runtime/regions/region-kin.js';
import {
  AUTO_HANDLE_MIN_SECTIONS,
  APPROACH_ATTR,
  CAULDRON_RESONANCE_ATTR,
  NESTED_HOOK_SECTION_SELECTOR,
  HANDLE_AVAILABILITY_ATTR,
  HANDLE_CADENCE_ATTR,
  HANDLE_CADENCE_MOTION_ATTR,
  HANDLE_COMPACT_QUERY,
  HANDLE_ENHANCED_ATTR,
  HANDLE_LABEL_ATTR,
  HANDLE_OP_ATTR,
  HANDLE_PHASE_ATTR,
  HANDLE_SELECTOR,
  HANDLE_SHELL_CLASS,
  HANDLE_SHELL_STATE_ATTR,
  HANDLE_STATE_ATTR,
  HANDLE_TRAVEL_SETTLE_MS,
  HANDLE_VISIBILITY_SCROLL,
  OPERATOR_SECTION_SELECTOR,
  PAGE_SECTION_COUNT_ATTR,
  PAGE_SECTION_CURRENT_ATTR,
  PAGE_SECTION_DIRECTION_ATTR,
  PAGE_SECTION_EDGE_ATTR,
  PAGE_SECTION_EVENT,
  PAGE_SECTION_INDEX_ATTR,
  PAGE_SECTION_PHASE_ATTR,
  PROBE_ATTR,
  SECTION_INDEX_ATTR,
  SECTION_STATE_ATTR,
  SECTION_TIER_ATTR,
  SPW_LOG_RELATIONSHIPS,
  SUBVOCAL_REHEARSAL_ATTR,
  WONDER_ENTRY_ATTR,
  clearAttributes,
  logger,
  readCadenceAnnotation,
  resolveAttentionDocument,
  writeAttributes,
  writeSectionProgressStyle,
  READING_BEAT_CURRENT_ATTR,
} from './shared.js';
import { applyAttentionCapturePins } from './capture-pins.js';
import { PHASE_EVENT, readInteractionStory } from '/public/js/runtime/interaction/story.js';
import { applyRailCrumb, crumbLabel, crumbPlace, isRailCrumb, mountCrumbExpression, readLensChoices, readRailCrumb, readRouteChoices, syncCrumbExpression, syncRailCrumbExpanded } from './rail-crumb.js';
import { landOn } from '/public/js/kernel/landing.js';
import { readHeldCount } from '/public/js/semantic/cauldron/contract.js';

let lastSectionLogKey = '';
let lastSectionIndex = 0;
const EXPLICIT_SECTION_TRAVEL_SOURCES = new Set([
  'prev',
  'next',
  'top',
  'bottom',
  'arrow-prev',
  'arrow-next',
  'home',
  'end',
  'similar',
  'contrast',
  'resonate',
  'expression',
]);

export const SECTION_HANDLE_CONTRACTS = Object.freeze({
  rooms: 'tap:travel hold:preview swipe:cycle',
  nearby: 'tap:travel hold:preview swipe:cycle-nearby',
});

export function resolveSectionHandleSwipeContract({ compact = false } = {}) {
  return compact ? SECTION_HANDLE_CONTRACTS.rooms : SECTION_HANDLE_CONTRACTS.nearby;
}

export function describeSectionHandleSwipe({ compact = false } = {}) {
  return compact ? 'swipe to cycle rooms' : 'swipe to cycle nearby kin';
}

/* A reflected boolean re-sets its attribute on every assignment, so a reading
   that changes nothing still queues a record. Assign only on change. */
function writeFlag(node, prop, value) {
  if (node[prop] !== value) node[prop] = value;
}

function setHandleState(handle, state) {
  if (!handle) return;
  if (handle.getAttribute(HANDLE_STATE_ATTR) === state) return;
  handle.setAttribute(HANDLE_STATE_ATTR, state);
}

function setHandlePhase(handle, phase) {
  if (!handle) return;
  if (handle.getAttribute(HANDLE_PHASE_ATTR) === phase) return;
  handle.setAttribute(HANDLE_PHASE_ATTR, phase);
}

function getSectionLifecycleState(index, activeIndex) {
  if (index === activeIndex) return 'active';
  if (index === activeIndex - 1) return 'previous';
  if (index === activeIndex + 1) return 'next';
  return 'rest';
}

function getPageSectionEdge(currentIndex, sectionCount) {
  if (currentIndex <= 0) return 'top';
  if (currentIndex >= sectionCount - 1) return 'bottom';
  return 'middle';
}

function buildSectionSnapshot(section, index, activeIndex, phase, source, origin, sectionCount) {
  const info = describeSection(section, index);
  if (!info) return null;

  return {
    currentId: info.id,
    currentIndex: activeIndex,
    currentLabel: info.label,
    currentToken: info.token,
    currentCadence: info.cadence,
    currentCadenceMotion: info.cadenceMotion,
    sectionCount,
    availability: describeAvailability(activeIndex, sectionCount),
    phase,
    source,
    origin,
  };
}

function getSectionProgress(currentIndex, sectionCount) {
  if (sectionCount <= 1) return 1;
  return currentIndex / (sectionCount - 1);
}

function getSectionDirection(currentIndex) {
  if (currentIndex > lastSectionIndex) return 'forward';
  if (currentIndex < lastSectionIndex) return 'back';
  return 'steady';
}

function readCurrentModeSeat() {
  const pressed = document.querySelector('.mode-switch [data-set-mode][aria-pressed="true"]');
  return pressed?.getAttribute('data-set-mode') || 'mode';
}

function resolveHandleScan(info) {
  const context = document.documentElement?.dataset?.spwInteractionContext || 'reading';
  return describeWrapScan({
    context,
    seat: readCurrentModeSeat(),
    nextLabel: info?.nextLabel || '',
    token: info?.token || '#>',
    label: info?.label || 'section',
  });
}

function syncHandleContent(parts, info, activeIndex, sectionCount, storyOverlay = '') {
  const {
    opNode,
    labelNode,
    currentToken,
    currentLabel,
    currentForm,
    currentCadence,
    progressNode,
    currentLink,
    prevButton,
    nextButton,
    cauldronNode,
    cauldronSigil,
    cauldronCount,
  } = parts;

  const scan = resolveHandleScan({ ...info, ...summarizePosition(info) });

  writeTextContent(opNode, scan.token || '#>');
  writeTextContent(labelNode, scan.label || 'section');
  writeTextContent(currentToken, scan.token || '#>');
  writeTextContent(currentLabel, scan.label || 'section');
  if (currentForm instanceof HTMLElement) {
    const form = storyOverlay || info.syntaxWake || '';
    writeTextContent(currentForm, form);
    writeAttributes(currentForm, {
      title: storyOverlay || (info.syntaxDescription ? `Spw geometry: ${info.syntaxDescription}` : ''),
    });
    writeFlag(currentForm, 'hidden', !form);
  }
  if (currentCadence instanceof HTMLElement) {
    writeTextContent(currentCadence, info.cadence || '');
    writeAttributes(currentCadence, {
      title: info.cadenceMotion ? `Cadence motion: ${info.cadenceMotion}` : '',
    });
    writeFlag(currentCadence, 'hidden', !info.cadence);
  }
  if (cauldronNode instanceof HTMLElement) {
    const heldCount = readHeldCount();
    const roomCount = info.ingredientsCount || 0;
    const show = heldCount > 0 || roomCount > 0;
    writeFlag(cauldronNode, 'hidden', !show);
    if (show) {
      const showingHeld = heldCount > 0;
      const sigil = showingHeld ? '*' : '~';
      const count = showingHeld ? heldCount : roomCount;
      const operator = showingHeld ? 'value' : 'potential';
      const roomNote = roomCount > 0
        ? `${roomCount} gatherable here${info.ingredientNames ? `: ${info.ingredientNames}` : ''}`
        : '';
      const title = showingHeld
        ? `${heldCount} held in cauldron${roomNote ? ` · ${roomNote}` : ''} — open cauldron`
        : `${roomNote} — open cauldron`;
      const ariaLabel = showingHeld
        ? `Open cauldron: ${heldCount} held${roomCount > 0 ? `, ${roomCount} in this room` : ''}`
        : `Open cauldron: ${roomCount} gatherable in this room`;
      writeTextContent(cauldronSigil, sigil);
      writeTextContent(cauldronCount, String(count));
      writeAttributes(cauldronNode, {
        'data-spw-operator': operator,
        // What is held stays on the collapsed rail; what is only nearby waits for the expanded one.
        'data-spw-handle-advanced': showingHeld ? 'false' : 'true',
        'aria-label': ariaLabel,
        title,
      });
    }
  }
  // The progress label also carries the swipe hint, so
  // syncSectionHandleSwipeHint writes it right after this, once.
  writeTextContent(progressNode, `${activeIndex + 1}/${sectionCount}`);
  if (currentLink instanceof HTMLAnchorElement) {
    const locationTitle = info.consequence
      ? `${info.label} · ${info.consequence}`
      : info.label;
    writeAttributes(currentLink, {
      href: `#${info.id}`,
      'aria-label': `Jump to ${info.label}`,
      title: locationTitle,
    });
  }
  // Breadcrumb form (?spw-rail=crumb, rail-crumb.js): the section's own sigil holds its heading.
  if (isRailCrumb(currentLink)) {
    const heading = document.getElementById(info.id)?.querySelector('h1, h2, h3')?.textContent || '';
    const place = crumbPlace(info, routeHandle(), railHandle, heading);
    const compact = currentLink.closest(`[${HANDLE_SHELL_STATE_ATTR}]`)?.getAttribute(HANDLE_SHELL_STATE_ATTR) !== 'expanded';
    writeTextContent(currentToken, place.token);
    writeTextContent(currentLabel, place.label);
    writeTextContent(currentLink.querySelector('.spw-rail-crumb-route'), `${place.route} ›`);
    writeAttributes(currentLink, { 'aria-label': crumbLabel(place, activeIndex, sectionCount, compact), title: `${place.token}{ ${place.label} }` });
    syncCrumbExpression(currentLink.closest(`[${HANDLE_SHELL_STATE_ATTR}]`), { section: railHandle(info.id || '') });
  }

  // ARIA hygiene: dynamic prev/next labels using the section that will be targeted
  if (prevButton instanceof HTMLButtonElement) {
    writeAttributes(prevButton, { 'aria-label': `Jump to previous: ${info.prevLabel || 'previous section'}` });
  }
  if (nextButton instanceof HTMLButtonElement) {
    writeAttributes(nextButton, { 'aria-label': `Jump to next: ${info.nextLabel || 'next section'}` });
  }
}

/** Announce only for explicit button-driven travel (not passive scroll). */
function announceSectionTravel(liveRegion, label) {
  if (!liveRegion || !label) return;
  liveRegion.textContent = `Now at ${label}`;
  // Clear after a short window so future announcements can fire
  window.setTimeout(() => {
    if (liveRegion.textContent.includes(label)) liveRegion.textContent = '';
  }, 1200);
}

function getSectionHeading(section) {
  if (!(section instanceof HTMLElement)) return null;
  return (
    section.querySelector(':scope > h1, :scope > h2, :scope > h3, :scope > h4')
    || section.querySelector(':scope > header :is(h1, h2, h3, h4)')
    || section.querySelector(':scope > .frame-heading :is(h1, h2, h3)')
    || section.querySelector(':scope > .section-title')
    || section.querySelector(':scope > .frame-topline .frame-sigil')
    || section.querySelector(':scope > .page-kicker')
    || section.querySelector(':scope > [data-spw-label]')
  );
}

function getSectionToken(section) {
  if (!(section instanceof HTMLElement)) return '#>';
  const sigil =
    section.querySelector(':scope > .frame-topline .frame-sigil')
    || section.querySelector(':scope > .frame-heading .frame-sigil')
    || section.querySelector(':scope > .section-label')
    || null;
  const sigilText = sigil?.textContent?.trim().replace(/\s+/g, ' ') || '';
  if (sigilText) {
    return sigilText.slice(0, 18);
  }

  const hookKind = section.dataset.spwKind === 'hook' || section.dataset.spwComponentKind === 'hook';
  const operatorName = section.getAttribute('data-spw-operator') || '';
  if (hookKind && operatorName) {
    const prefix = operatorName === 'probe' ? '?'
      : operatorName === 'frame' ? '#>'
      : operatorName === 'action' ? '@'
      : operatorName === 'ref' ? '~'
      : operatorName === 'object' ? '^'
      : '';
    return `${prefix}${operatorName}`.slice(0, 18);
  }

  const operator =
    operatorName
    || section.getAttribute('data-spw-role')
    || section.getAttribute('data-spw-kind')
    || '';
  return operator ? operator.slice(0, 14) : '#>';
}

function getSectionTier(section) {
  if (!(section instanceof HTMLElement)) return 'nested';
  if (section.matches('main > section, main > article, main > aside, main > [data-spw-svg-host]')) {
    return 'primary';
  }
  if (section.matches('main > article > section, main > article > aside, main > article > [data-spw-svg-host]')) {
    return 'article';
  }
  if (section.matches('[data-spw-kind="hook"], [data-spw-component-kind="hook"]')) {
    return 'hook';
  }
  return 'nested';
}

function ensureSectionId(section, index) {
  if (!(section instanceof HTMLElement)) return '';
  if (section.id) return section.id;

  const svgHostId = section.getAttribute('data-spw-svg-host');
  const headingText = getSectionHeading(section)?.textContent || '';
  const base =
    svgHostId
    || headingText
    || section.getAttribute('aria-label')
    || section.getAttribute('data-spw-label')
    || `section-${index + 1}`;
  const normalized = base
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || `section-${index + 1}`;

  let id = normalized;
  let suffix = 2;
  while (document.getElementById(id)) {
    id = `${normalized}-${suffix}`;
    suffix += 1;
  }
  section.id = id;
  return id;
}

function getSectionLabel(section, index = 0) {
  if (!section) return '';
  const svgHostId = section.getAttribute('data-spw-svg-host');
  const heading = getSectionHeading(section);
  const svgLabel = svgHostId
    ? section.querySelector(':scope > svg > title')?.textContent
      || svgHostId.replace(/[-_]+/g, ' ')
    : '';
  const labelSource =
    svgLabel ||
    (heading && heading.textContent) ||
    section.getAttribute('aria-label') ||
    section.getAttribute('data-spw-label') ||
    ensureSectionId(section, index) ||
    '';
  return labelSource.trim().replace(/\s+/g, ' ').slice(0, 80);
}

function getSectionExpression(section) {
  if (!(section instanceof HTMLElement)) return '';
  if (section.dataset.spwSemanticExpression) return section.dataset.spwSemanticExpression;
  const expressionHost = (
    section.querySelector(':scope > [data-spw-semantic-expression]')
    || section.querySelector(':scope > header [data-spw-semantic-expression]')
    || section.querySelector(':scope > .frame-heading [data-spw-semantic-expression]')
    || section.querySelector(':scope > .frame-topline [data-spw-semantic-expression]')
    || section.querySelector('[data-spw-semantic-expression]')
  );
  return expressionHost?.getAttribute('data-spw-semantic-expression') || '';
}

function describeSection(section, index = 0, sections = []) {
  if (!section) return null;
  const id = ensureSectionId(section, index);
  const token = getSectionToken(section);
  const label = getSectionLabel(section, index);
  const expression = getSectionExpression(section);
  const cadence = readCadenceAnnotation(section);
  const syntax = expression ? describeSpwExpression(expression, { maxRootLength: 16 }) : null;
  const prevLabel = index > 0 ? getSectionLabel(sections[index - 1], index - 1) : '';
  const nextLabel = index < sections.length - 1 ? getSectionLabel(sections[index + 1], index + 1) : '';
  const consequence = section.getAttribute('data-spw-consequence') || section.getAttribute('data-spw-role') || '';
  const operator = section.getAttribute('data-spw-operator')
    || section.querySelector('.frame-sigil, [data-spw-operator]')?.getAttribute('data-spw-operator')
    || '';
  const wonder = section.getAttribute('data-spw-wonder') || '';
  const ingredients = section.querySelectorAll('[data-spw-ingredient], [data-spw-concept], [data-spw-living-term]');
  const ingredientsCount = ingredients.length;
  const ingredientNames = [...new Set(Array.from(ingredients).map((el) => el.getAttribute('data-spw-concept') || el.getAttribute('data-spw-ingredient') || el.textContent.trim()))].filter(Boolean).slice(0, 3).join(', ');

  return {
    id,
    token,
    label,
    prevLabel,
    nextLabel,
    consequence,
    operator,
    wonder,
    seat: section.getAttribute('data-spw-region') || '',
    expression: expression || '',
    cadence: cadence.cadence,
    cadenceMotion: cadence.motion,
    ingredientsCount,
    ingredientNames,
    syntaxWake: syntax?.wake || '',
    syntaxDescription: syntax?.description || '',
  };
}

function collectSections(doc = document) {
  const sections = Array.from(doc.querySelectorAll(OPERATOR_SECTION_SELECTOR));
  const sectionSet = new Set(sections);
  return sections.filter((section) => {
    if (!(section instanceof HTMLElement)) return false;
    if (!section.closest('main')) return false;
    if (section.hidden || section.getAttribute('aria-hidden') === 'true') return false;

    /* A nested hook is a fallback section only when no authored section host
       already contains it. Otherwise one visual region gets two addresses. */
    if (section.matches(NESTED_HOOK_SECTION_SELECTOR)) {
      const owningSection = section.parentElement?.closest('section, article, aside');
      if (owningSection && sectionSet.has(owningSection)) return false;
    }

    const info = describeSection(section);
    return !!info?.label;
  });
}

function ensureHandle(root, sections) {
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument || document;
  const existing = (root.nodeType === 9 ? root : doc).querySelector(HANDLE_SELECTOR);
  if (existing instanceof HTMLElement) {
    annotateFloatingChromeElement(existing, {
      role: 'section-handle',
      tier: 'floating',
      mutator: 'attention-architecture',
      reason: 'existing-section-handle',
      stylingAxis: 'page-locomotion',
    });
    return { handle: existing, generated: false };
  }

  if (sections.length < AUTO_HANDLE_MIN_SECTIONS) {
    return { handle: null, generated: false };
  }

  const handle = doc.createElement('a');
  handle.className = 'spw-section-handle spw-section-handle--generated';
  handle.href = '#main-content';
  handle.setAttribute('aria-label', 'Jump to current section');
  annotateFloatingChromeElement(handle, {
    role: 'section-handle',
    tier: 'floating',
    mutator: 'attention-architecture',
    reason: 'generated-section-handle',
    stylingAxis: 'page-locomotion',
  });
  handle.innerHTML = `
    <span class="spw-section-handle__op" aria-hidden="true">#&gt;</span>
    <span class="spw-section-handle__label">section</span>
  `;

  const header = doc.querySelector('body > header, .site-header');
  if (header?.after) {
    header.after(handle);
  } else {
    appendToDocument(handle);
  }

  return { handle, generated: true };
}

function createHandleShell(origin, doc = document) {
  const shell = doc.createElement('nav');
  shell.className = HANDLE_SHELL_CLASS;
  shell.setAttribute('aria-label', 'Page locomotion. Swipe to cycle rooms');
  shell.setAttribute(HANDLE_ENHANCED_ATTR, 'true');
  shell.setAttribute('data-spw-gesture-contract', SECTION_HANDLE_CONTRACTS.rooms);
  annotateFloatingChromeElement(shell, {
    role: 'section-handle-shell',
    tier: 'floating',
    mutator: 'attention-architecture',
    reason: 'section-handle-shell',
    stylingAxis: 'page-locomotion',
  });
  // These carry structural handle identity (which section, from where, how
  // many) rather than visual state, so no CSS selector targets them — per
  // attention-field.spw#operational_semantics ("observable... without
  // reverse-engineering CSS"), that identity belongs in the state inspector
  // instead. Opts into interface/state-inspector.js's generic dataset reader.
  shell.dataset.spwInspectDatasets = [
    'handleAvailability',
    'handleOrigin',
    'handleCurrent',
    'handleIndex',
    'handleCount',
    'handleSource',
    'sectionHandleLabel',
    'sectionHandleOp',
    'handleCadence',
    'handleCadenceMotion',
  ].join(',');
  shell.dataset.spwHandleOrigin = origin;
  shell.innerHTML = `
    <button type="button" class="spw-section-handle-toggle" data-spw-handle-target="toggle" aria-expanded="false" aria-label="Expand page travel rail">
      <span aria-hidden="true">moves</span>
    </button>
    <button type="button" class="spw-section-handle-step" data-spw-handle-target="top" data-spw-handle-advanced="true" aria-label="Jump to top of page">
      <span aria-hidden="true">↑</span>
    </button>
    <button type="button" class="spw-section-handle-step" data-spw-handle-target="prev" aria-label="Jump to previous section">
      <span aria-hidden="true">‹</span>
    </button>
    <button type="button" class="spw-section-handle-step spw-section-handle-layer" data-spw-handle-target="layer" aria-label="Summary layer: region. Show path">
      <span aria-hidden="true">#&gt;</span>
    </button>
    <a class="spw-section-handle-current" href="#main-content">
      <span class="spw-section-handle-current-token" aria-hidden="true">#&gt;</span>
      <span class="spw-section-handle-current-copy">
        <span class="spw-section-handle-current-label">section</span>
        <span class="spw-section-handle-current-form" aria-hidden="true" hidden></span>
        <span class="spw-section-handle-current-cadence" aria-hidden="true" hidden></span>
        <span class="spw-section-handle-progress">1 / 1</span>
      </span>
    </a>
    <button type="button" class="spw-section-handle-step spw-section-handle-cauldron" data-spw-handle-target="cauldron" aria-haspopup="dialog" aria-controls="spw-cauldron-dialog" aria-label="Open cauldron" hidden>
      <span class="spw-section-handle-cauldron-sigil" aria-hidden="true">~</span>
      <span class="spw-section-handle-cauldron-count">0</span>
    </button>
    <button type="button" class="spw-section-handle-step" data-spw-handle-target="next" aria-label="Jump to next section">
      <span aria-hidden="true">›</span>
    </button>
    <button type="button" class="spw-section-handle-step spw-section-handle-satchel" data-spw-handle-target="satchel" aria-label="Open the satchel" title="$satchel: this page as Spw (or swipe up on the rail)" hidden>
      <span aria-hidden="true">$</span>
    </button>
    <button type="button" class="spw-section-handle-step" data-spw-handle-target="bottom" data-spw-handle-advanced="true" aria-label="Jump to bottom of page">
      <span aria-hidden="true">↓</span>
    </button>
    <button type="button" class="spw-section-handle-step spw-region-kin-particle" data-spw-handle-target="similar" data-spw-handle-advanced="true" data-spw-region-relation="similar" data-spw-operator="potential" data-spw-gesture-contract="tap:travel hold:preview" aria-label="Explore a similar region">
      <span class="spw-region-kin-label" data-spw-kin-rung="compact" aria-hidden="true">~</span>
      <span class="spw-region-kin-label" data-spw-kin-rung="balanced" aria-hidden="true">~similar</span>
    </button>
    <button type="button" class="spw-section-handle-step spw-region-kin-particle" data-spw-handle-target="contrast" data-spw-handle-advanced="true" data-spw-region-relation="contrast" data-spw-operator="subject" data-spw-gesture-contract="tap:travel hold:preview" aria-label="Compare a contrasting region">
      <span class="spw-region-kin-label" data-spw-kin-rung="compact" aria-hidden="true">&amp;</span>
      <span class="spw-region-kin-label" data-spw-kin-rung="balanced" aria-hidden="true">&amp;contrast</span>
    </button>
    <button type="button" class="spw-section-handle-step spw-region-kin-particle" data-spw-handle-target="resonate" data-spw-handle-advanced="true" data-spw-region-relation="resonate" data-spw-operator="vibration" data-spw-gesture-contract="tap:travel hold:preview" aria-label="Anchor a resonant region">
      <span class="spw-region-kin-label" data-spw-kin-rung="compact" aria-hidden="true">#</span>
      <span class="spw-region-kin-label" data-spw-kin-rung="balanced" aria-hidden="true">#resonate</span>
    </button>
    <!-- Polite live region for button-driven section travel only (gesture-aria-hygiene/FIX.md) -->
    <span class="spw-section-handle-live" aria-live="polite" aria-atomic="true"></span>
  `;
  return shell;
}

function createSectionHandleState() {
  return {
    activeIndex: 0,
    phase: 'settled',
    lastReading: '',
    travelTimer: 0,
    travelTargetId: '',
    compact: window.matchMedia(HANDLE_COMPACT_QUERY).matches,
    manualCompact: false,
    satchelSummon: false,
    storyOverlay: '',
    storyTimer: 0,
  };
}

function getSectionHandleRefs(handle, shell) {
  return {
    handle,
    shell,
    opNode: handle.querySelector('.spw-section-handle__op'),
    labelNode: handle.querySelector('.spw-section-handle__label'),
    currentLink: shell.querySelector('.spw-section-handle-current'),
    currentToken: shell.querySelector('.spw-section-handle-current-token'),
    currentLabel: shell.querySelector('.spw-section-handle-current-label'),
    currentForm: shell.querySelector('.spw-section-handle-current-form'),
    currentCadence: shell.querySelector('.spw-section-handle-current-cadence'),
    cauldronNode: shell.querySelector('.spw-section-handle-cauldron'),
    cauldronSigil: shell.querySelector('.spw-section-handle-cauldron-sigil'),
    cauldronCount: shell.querySelector('.spw-section-handle-cauldron-count'),
    progressNode: shell.querySelector('.spw-section-handle-progress'),
    toggleButton: shell.querySelector('[data-spw-handle-target="toggle"]'),
    layerButton: shell.querySelector('[data-spw-handle-target="layer"]'),
    satchelButton: shell.querySelector('[data-spw-handle-target="satchel"]'),
    topButton: shell.querySelector('[data-spw-handle-target="top"]'),
    prevButton: shell.querySelector('[data-spw-handle-target="prev"]'),
    nextButton: shell.querySelector('[data-spw-handle-target="next"]'),
    bottomButton: shell.querySelector('[data-spw-handle-target="bottom"]'),
    similarButton: shell.querySelector('[data-spw-handle-target="similar"]'),
    contrastButton: shell.querySelector('[data-spw-handle-target="contrast"]'),
    resonateButton: shell.querySelector('[data-spw-handle-target="resonate"]'),
    liveRegion: shell.querySelector('.spw-section-handle-live'),
  };
}

function syncSectionHandleSwipeHint(shell, compact, activeIndex = 0, sectionCount = 0) {
  if (!(shell instanceof HTMLElement)) return;
  const hint = describeSectionHandleSwipe({ compact });
  writeAttributes(shell, {
    'data-spw-gesture-contract': resolveSectionHandleSwipeContract({ compact }),
    'aria-label': compact ? 'Page locomotion. Swipe to cycle rooms' : 'Page locomotion. Swipe to cycle nearby kin',
  });
  const progressNode = shell.querySelector('.spw-section-handle-progress');
  if (!(progressNode instanceof HTMLElement)) return;
  const count = sectionCount > 0
    ? `Section ${activeIndex + 1} of ${sectionCount}`
    : (progressNode.getAttribute('aria-label') || '').split('.')[0].trim() || 'Section progress';
  writeAttributes(progressNode, { title: hint, 'aria-label': `${count}. ${hint}` });
}

function syncSectionHandleShellState(shell, toggleButton, compact) {
  writeAttributes(shell, { [HANDLE_SHELL_STATE_ATTR]: compact ? 'collapsed' : 'expanded' });
  syncSectionHandleSwipeHint(shell, compact);
  if (!(toggleButton instanceof HTMLButtonElement)) return;
  writeAttributes(toggleButton, {
    'aria-expanded': compact ? 'false' : 'true',
    'aria-label': compact ? 'Expand page travel rail' : 'Collapse page travel rail',
    title: compact ? 'Open page travel rail' : 'Compact page travel rail',
  });
  writeTextContent(toggleButton, compact ? 'moves' : 'less');
  syncRailCrumbExpanded(shell, compact);
}

function syncSectionHandlePhase(shell, handle, phase) {
  setHandlePhase(shell, phase);
  setHandlePhase(handle, phase);
}

function syncSectionHandleVisibility(handle, shell, visible, satchelSummon = false) {
  setHandleState(handle, visible ? 'visible' : 'hidden');
  setHandleState(shell, visible ? 'visible' : 'hidden');
  syncSatchelSummonFlag(satchelSummon, visible);
  requestFloatingChromeSync({
    source: 'attention-architecture',
    reason: visible ? 'section-handle-visible' : 'section-handle-hidden',
  });
}

function syncSectionHandleAvailability(refs, activeIndex, sectionCount) {
  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex < sectionCount - 1;
  [
    [refs.topButton, hasPrev],
    [refs.prevButton, hasPrev],
    [refs.nextButton, hasNext],
    [refs.bottomButton, hasNext],
  ].forEach(([button, enabled]) => {
    if (!(button instanceof HTMLButtonElement)) return;
    writeFlag(button, 'disabled', !enabled);
    writeAttributes(button, { 'aria-disabled': enabled ? 'false' : 'true' });
  });
}

function regionKinRecords(sections) {
  return sections.map((section, index) => {
    const info = describeSection(section, index, sections);
    return {
      id: info?.id || section.id,
      seat: info?.seat || section.getAttribute('data-spw-region') || '',
      operator: info?.operator || '',
      wonder: info?.wonder || '',
      expression: info?.expression || getSectionExpression(section) || '',
    };
  });
}

/**
 * A nearby-section button names where it goes. The glyph is the button's own
 * compact label, so the breadcrumb rail can write a different one.
 */
export function formatKinChipLabel(glyph, targetLabel = '', maxLen = 16) {
  const cleaned = String(targetLabel || '')
    .trim()
    .replace(/^[#>~&?!@^$%*.\s]+/, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return glyph;
  if (cleaned.length <= maxLen) return `${glyph} ${cleaned}`;
  const slice = cleaned.slice(0, maxLen);
  const boundary = slice.lastIndexOf(' ');
  const shortened = boundary >= Math.floor(maxLen * 0.55) ? slice.slice(0, boundary) : slice.trimEnd();
  return `${glyph} ${shortened}…`;
}

function syncRegionKinTravel(refs, sections, activeIndex) {
  const records = regionKinRecords(sections);
  const active = records[activeIndex];
  const ids = kinIds(pickRegionKin(active, records));
  const buttons = [
    [refs.similarButton, ids.similar, 'similar'],
    [refs.contrastButton, ids.contrast, 'contrast'],
    [refs.resonateButton, ids.resonate, 'resonate'],
  ];
  buttons.forEach(([button, id, relation]) => {
    if (!(button instanceof HTMLButtonElement)) return;
    const enabled = Boolean(id);
    writeFlag(button, 'disabled', !enabled);
    writeAttributes(button, {
      'aria-disabled': enabled ? 'false' : 'true',
      'data-spw-region-target': id || '',
      'data-spw-region-relation': relation,
    });
    const balancedLabel = button.querySelector('.spw-region-kin-label[data-spw-kin-rung="balanced"]');
    const glyph = button.querySelector('.spw-region-kin-label[data-spw-kin-rung="compact"]')?.textContent || '~';
    if (enabled) {
      const target = sections.find((section, index) => (
        (section.id || ensureSectionId(section, index)) === id
      ));
      const label = target ? getSectionLabel(target) : relation;
      const aria = `Jump to ${relation} region: ${label}`;
      writeAttributes(button, { 'aria-label': aria, title: aria });
      writeTextContent(balancedLabel, formatKinChipLabel(glyph, label));
    } else {
      writeTextContent(balancedLabel, `${glyph}${relation}`);
      button.removeAttribute('title');
    }
  });
  writeAttributes(refs.shell, {
    'data-spw-region-similar': ids.similar || '',
    'data-spw-region-contrast': ids.contrast || '',
    'data-spw-region-resonate': ids.resonate || '',
  });
}

function syncSectionHandleAttributes(handle, shell, info, activeIndex, sectionCount, snapshot, source) {
  const progress = getSectionProgress(activeIndex, sectionCount);
  const step = sectionCount > 0 ? (activeIndex + 1) / sectionCount : 1;

  writeAttributes(handle, {
    href: `#${info.id}`,
    'aria-label': `Jump to ${info.label}${info.cadence ? `; ${info.cadence} cadence` : ''}`,
    [HANDLE_OP_ATTR]: info.token || '',
    [HANDLE_LABEL_ATTR]: info.label || '',
  });

  writeAttributes(shell, {
    [HANDLE_LABEL_ATTR]: info.label || '',
    [HANDLE_OP_ATTR]: info.token || '',
    [HANDLE_AVAILABILITY_ATTR]: snapshot.availability.join(' '),
  });

  [handle, shell].forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    if (info.cadence) writeAttributes(node, { [HANDLE_CADENCE_ATTR]: info.cadence });
    else node.removeAttribute(HANDLE_CADENCE_ATTR);
    if (info.cadenceMotion) writeAttributes(node, { [HANDLE_CADENCE_MOTION_ATTR]: info.cadenceMotion });
    else node.removeAttribute(HANDLE_CADENCE_MOTION_ATTR);
  });

  if (info.consequence) {
    writeAttributes(handle, { 'data-spw-consequence': info.consequence });
    writeAttributes(shell, { 'data-spw-consequence': info.consequence });
  } else {
    handle.removeAttribute('data-spw-consequence');
    shell.removeAttribute('data-spw-consequence');
  }

  if (info.operator) {
    writeAttributes(handle, { 'data-spw-operator': info.operator });
    writeAttributes(shell, { 'data-spw-operator': info.operator });
  }

  writeAttributes(shell, {
    'data-spw-handle-current': info.id,
    'data-spw-handle-index': String(activeIndex + 1),
    'data-spw-handle-count': String(sectionCount),
    'data-spw-handle-source': source,
  });
  writeSectionProgressStyle(shell, progress, step);
}

function syncSectionHandleSections(sections, activeIndex, approach = '') {
  const locomotionApproach = approach === 'approaching' || approach === 'arrival';
  sections.forEach((section, index) => {
    writeAttributes(section, {
      [SECTION_STATE_ATTR]: getSectionLifecycleState(index, activeIndex),
      [SECTION_TIER_ATTR]: getSectionTier(section),
    });
    const current = index === activeIndex && locomotionApproach;
    const existing = section.getAttribute(APPROACH_ATTR);
    if (current) {
      writeAttributes(section, { [APPROACH_ATTR]: approach });
    } else if (!current && (existing === 'approaching' || existing === 'arrival' || existing === 'distant')) {
      section.removeAttribute(APPROACH_ATTR);
    }
  });
}

/* UX enhancement for floating chrome (section handle): context-sensitive vocabulary resonance.
   When the active section contains primable vocabulary terms, the handle gets a hint
   so it can visually "invite" wonder priming and feel more alive with the page content.
   This ties the floating chrome directly to interactive vocabulary development and
   page-specific attentional rhythm without new heavy logic. */
function resolveHandleApproach(visible, phase, sectionCount) {
  if (!visible || sectionCount <= 1) return 'distant';
  if (phase === 'traveling') return 'approaching';
  return 'arrival';
}

/** Wonder invitation + expressive approach on the handle and the current room.
    Registers already spend data-spw-approach; electrostatics reads it as edge magnetism.
    Reach/return copy still use page_locomotion_handle datasets — no parallel root attrs. */
function syncRootFieldBalance(visible, activeIndex, sectionCount) {
  const root = document.documentElement;
  if (root.dataset.spwWonderMemoryState === 'active') return;

  if (visible && sectionCount > 1) {
    const progress = getSectionProgress(activeIndex, sectionCount);
    root.style.setProperty('--field-balance', computeLocomotionFieldBalance(progress));
    return;
  }

  root.style.removeProperty('--field-balance');
}

function syncChromeLocomotionExpression(snapshot, visible, phase, handle, shell) {
  const activeTrail = visible && snapshot.sectionCount > 1;
  const approach = resolveHandleApproach(visible, phase, snapshot.sectionCount);

  [handle, shell].forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    if (activeTrail) {
      writeAttributes(node, { [WONDER_ENTRY_ATTR]: 'section-locomotion', [APPROACH_ATTR]: approach });
    } else {
      node.removeAttribute(WONDER_ENTRY_ATTR);
      node.removeAttribute(APPROACH_ATTR);
    }
  });
}

function syncSectionVocabularyHint(sections, activeIndex, handle, shell) {
  if (!handle || !shell) return;
  const active = sections[activeIndex];
  if (!active) {
    handle.removeAttribute('data-spw-section-has-vocabulary');
    shell.removeAttribute('data-spw-section-has-vocabulary');
    return;
  }
  const hasVocab = !!active.querySelector('[data-spw-vocabulary-term]');
  const attr = 'data-spw-section-has-vocabulary';
  if (hasVocab) {
    handle.setAttribute(attr, 'true');
    shell.setAttribute(attr, 'true');
  } else {
    handle.removeAttribute(attr);
    shell.removeAttribute(attr);
  }
}

/* Scroll and resize drive this update every frame, and a frame during a plain
   scroll usually changes nothing the handle shows. The reading gathers every
   layout-dependent value first (the section rects, the viewport, scroll depth)
   so no write sits between two reads, and a passive source whose reading
   matches the last applied one ends before any attribute, text, or root style
   is touched. Explicit sources (travel, story, toggle) always apply. */
/* The rail summarizes where the reader is as one Spw form, at a layer they
   choose: the region they are in (#> its frame address), the path to it (a
   dot-joined breadcrumb), the component being read (&), or what they last
   engaged (!). The section heading stays in the link's name and title. */
const RAIL_LAYERS = Object.freeze([
  Object.freeze({ id: 'region', token: '#>', name: 'region' }),
  Object.freeze({ id: 'path', token: '.', name: 'path' }),
  Object.freeze({ id: 'component', token: '&', name: 'component' }),
  Object.freeze({ id: 'activation', token: '!', name: 'recent activation' }),
]);
const RAIL_LAYER_KEY = 'spw-rail-layer';
const RAIL_HANDLE_MAX = 28;
const ACTIVATION_SELECTOR = '[data-spw-concept], [data-spw-semantic-expression], .spw-chip, .spw-delimiter, .frame-sigil, [data-spw-operator]';

let railLayer = readRailLayer();
let lastActivation = '';

function readRailLayer() {
  try {
    const stored = globalThis.localStorage?.getItem(RAIL_LAYER_KEY) || '';
    return RAIL_LAYERS.some((layer) => layer.id === stored) ? stored : 'region';
  } catch {
    return 'region';
  }
}

function writeRailLayer(id) {
  railLayer = id;
  try {
    globalThis.localStorage?.setItem(RAIL_LAYER_KEY, id);
  } catch {
    // Private windows keep the choice for this page only.
  }
}

function railHandle(value = '') {
  const handle = sanitizeHandle(value, '').replace(/-/g, '_');
  if (handle.length <= RAIL_HANDLE_MAX) return handle;
  const cut = handle.slice(0, RAIL_HANDLE_MAX);
  const joint = cut.lastIndexOf('_');
  return joint > RAIL_HANDLE_MAX / 2 ? cut.slice(0, joint) : cut;
}

function routeHandle() {
  const segments = String(globalThis.location?.pathname || '/').split('/').filter(Boolean);
  return railHandle(segments[segments.length - 1] || 'home') || 'home';
}

const COMPONENT_SELECTOR = '[data-spw-kind="card"], [data-spw-kind="panel"], [data-spw-kind="lens"], [data-spw-kind="note"], .frame-card, .spw-card';

/* The component being read: the card, panel, lens, or note around the reading
   groove's lead beat (no layout read of its own), else the section's first
   named component. Its heading is the title; its kind stands in without one. */
function readingLead() {
  return document.querySelector(`[${READING_BEAT_CURRENT_ATTR}="true"]`);
}

const EXPRESSION_COMPONENT_RE = /^(?:[#.^~?@*&=$%!:<>]{1,2})?(?:[a-z0-9/_-]*\/)?([a-z0-9_-]+(?:\[[a-z0-9_-]+\])?)/i;

/**
 * Extract a concise Spw component handle (`subject[mode]` or `subject`) from an
 * authored `data-spw-semantic-expression` so the `&` rail layer teaches the
 * expression the page already carries instead of falling back to generic `lens`.
 */
export function expressionComponentName(expression = '') {
  const raw = String(expression || '').trim();
  if (!raw) return '';
  const match = raw.match(EXPRESSION_COMPONENT_RE);
  if (!match) return '';
  return match[1].replace(/-/g, '_');
}

function nearestSemanticExpression(root) {
  if (!(root instanceof HTMLElement)) return '';
  return root.getAttribute('data-spw-semantic-expression')
    || root.querySelector('[data-spw-semantic-expression]')?.getAttribute('data-spw-semantic-expression')
    || '';
}

function componentOf(section) {
  if (!(section instanceof HTMLElement)) return '';
  const lead = readingLead();
  const host = (lead && section.contains(lead) ? lead.closest(COMPONENT_SELECTOR) : null)
    || section.querySelector(COMPONENT_SELECTOR);
  if (!(host instanceof HTMLElement)) {
    return expressionComponentName(nearestSemanticExpression(section)) || section.dataset.spwKind || '';
  }
  const title = host.querySelector('h2, h3, h4, figcaption, .frame-card-title')?.textContent || '';
  const heading = title.trim().split(/\s+/).slice(0, 4).join(' ');
  if (heading) return heading;
  return expressionComponentName(nearestSemanticExpression(host)) || host.dataset.spwKind || '';
}

function summarizePosition(info) {
  const region = railHandle(info?.id || info?.label || '') || 'section';
  switch (railLayer) {
    case 'path':
      return { token: '.', label: `${routeHandle()}.${region}` };
    case 'component': {
      const section = info?.id ? document.getElementById(info.id) : null;
      const name = componentOf(section);
      const label = /^[a-z0-9_]+\[[a-z0-9_]+\]$/i.test(name) ? name : (railHandle(name) || 'frame');
      return { token: '&', label };
    }
    case 'activation':
      return lastActivation ? { token: '!', label: lastActivation } : { token: '#>', label: region };
    default:
      return { token: '#>', label: region };
  }
}

function syncRailLayerButton(button, shell) {
  const index = RAIL_LAYERS.findIndex((layer) => layer.id === railLayer);
  const layer = RAIL_LAYERS[Math.max(0, index)];
  const next = RAIL_LAYERS[(Math.max(0, index) + 1) % RAIL_LAYERS.length];
  if (shell instanceof HTMLElement && shell.dataset.spwHandleLayer !== layer.id) shell.dataset.spwHandleLayer = layer.id;
  if (!(button instanceof HTMLButtonElement)) return;
  const glyph = button.querySelector('span') || button;
  if (glyph.textContent !== layer.token) glyph.textContent = layer.token;
  const label = `Summary layer: ${layer.name}. Show ${next.name}`;
  if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
  if (button.title !== label) button.title = label;
}

function noteActivation(target) {
  const el = target?.closest?.(ACTIVATION_SELECTOR);
  if (!el || el.closest('[data-spw-floating-chrome="true"]')) return false;
  const source = el.getAttribute('data-spw-concept') || el.getAttribute('aria-label') || el.textContent || '';
  const handle = railHandle(source.trim().split(/\s+/).slice(0, 4).join(' '));
  if (!handle || handle === lastActivation) return false;
  lastActivation = handle;
  return true;
}

/* Summoned satchel: the rail carries a small $ (substrate, where the page's
   state is kept) and a swipe up on the rail asks for the satchel, so the
   satchel's own launcher can leave the screen. On a phone this is the default,
   because a launcher stacked over the rail covers the text it floats over.
   ?spw-satchel=rail turns it on at any width; ?spw-satchel=launcher keeps the
   separate launcher. Only the URL is an override: the phone default is read
   again whenever the viewport crosses the compact width, so a rotated phone
   gets the answer for its new width. */
function readSatchelSummon() {
  try {
    const param = new URLSearchParams(globalThis.location?.search || '').get('spw-satchel');
    if (param === 'launcher') return false;
    if (param === 'rail') return true;
    return Boolean(window.matchMedia?.(HANDLE_COMPACT_QUERY).matches);
  } catch {
    return false;
  }
}

/* The html flag is what hides the satchel's own launcher, so it is set only
   while the rail that replaces it is on screen. At the top of a page, before
   the rail appears, the launcher stays the way in. */
function syncSatchelSummonFlag(summon, visible) {
  const html = document.documentElement;
  const want = summon && visible;
  if (want && html.dataset.spwSatchelSummon !== 'rail') html.dataset.spwSatchelSummon = 'rail';
  else if (!want && html.dataset.spwSatchelSummon) delete html.dataset.spwSatchelSummon;
}

async function summonCauldron(trigger) {
  const site = globalThis.__SPW_SITE__;
  try {
    await site?.mountModule?.('cauldron');
  } catch {
    // Fall back to direct chrome import if module registry is unavailable.
  }
  try {
    const mod = await import('/public/js/interface/cauldron/chrome.js');
    mod.openCauldronDialog?.(trigger);
  } catch {
    const anchor = document.getElementById('memory-garden-cauldron');
    if (anchor instanceof HTMLElement) landOn(anchor, { block: 'center' });
  }
}

async function summonSatchel(source) {
  const site = globalThis.__SPW_SITE__;
  if (!document.querySelector('[data-spw-state-inspector-root]')) {
    try {
      await site?.mountModule?.('state-inspector');
    } catch {
      return;
    }
  }
  (site?.bus || globalThis.bus)?.emit?.('state-inspector:summon', { source });
}

const PASSIVE_UPDATE_SOURCES = new Set(['scroll', 'resize']);

function measureSectionHandleState(sections, state) {
  const activeIndex = resolveActiveIndex(sections);
  const activeSection = sections[activeIndex] || null;
  const compactViewport = Boolean(window.matchMedia?.(HANDLE_COMPACT_QUERY).matches);
  const viewportHeight = readViewportBox().innerHeight || 800;
  const scrollThreshold = compactViewport
    ? Math.min(HANDLE_VISIBILITY_SCROLL, Math.max(160, viewportHeight * 0.18))
    : Math.max(HANDLE_VISIBILITY_SCROLL, viewportHeight * 0.34);
  const scrolledPast = window.scrollY > scrollThreshold;
  const visible = sections.length > 1 && (scrolledPast || activeIndex > 0);
  const hasCauldronResonance = Boolean(activeSection && (
    activeSection.classList.contains('is-cauldron-jump-target')
    || activeSection.hasAttribute('data-spw-cauldron-category')
    || activeSection.querySelector('[data-spw-ingredient-primed], [data-spw-spell-candidate], [data-spw-component-variant="cauldron-candidate"]')
  ));
  const root = document.documentElement?.dataset || {};
  const signature = [
    activeIndex,
    visible,
    hasCauldronResonance,
    state.phase,
    state.storyOverlay,
    state.compact,
    sections.length,
    railLayer,
    railLayer === 'activation' ? lastActivation : '',
    railLayer === 'component' ? (readingLead()?.textContent || '').slice(0, 24) : '',
    root.spwBottomLaneHandle || '',
    root.spwCauldronState || '',
    root.spwActiveRegionSimilar || root.spwRegionSimilar || '',
    root.spwActiveRegionContrast || root.spwRegionContrast || '',
    root.spwActiveRegionResonate || root.spwRegionResonate || '',
  ].join('|');
  return { activeIndex, visible, hasCauldronResonance, signature };
}

function updateSectionHandleState({
  sections,
  state,
  handle,
  shell,
  refs,
  generated,
  source = 'sync',
  updateActiveState,
  reading = measureSectionHandleState(sections, state),
}) {
  if (PASSIVE_UPDATE_SOURCES.has(source) && reading.signature === state.lastReading) return;
  state.lastReading = reading.signature;
  state.activeIndex = reading.activeIndex;
  const activeSection = sections[state.activeIndex];
  const info = describeSection(activeSection, state.activeIndex, sections);
  if (!info) return;

  const snapshot = buildSectionSnapshot(
    activeSection,
    state.activeIndex,
    state.activeIndex,
    state.phase,
    source,
    generated ? 'generated' : 'markup',
    sections.length
  );
  if (!snapshot) return;

  syncHandleContent(
    {
      opNode: refs.opNode,
      labelNode: refs.labelNode,
      currentToken: refs.currentToken,
      currentLabel: refs.currentLabel,
      currentForm: refs.currentForm,
      currentCadence: refs.currentCadence,
      progressNode: refs.progressNode,
      currentLink: refs.currentLink,
      prevButton: refs.prevButton,
      nextButton: refs.nextButton,
      cauldronNode: refs.cauldronNode,
      cauldronSigil: refs.cauldronSigil,
      cauldronCount: refs.cauldronCount,
    },
    info,
    state.activeIndex,
    sections.length,
    state.storyOverlay
  );
  syncSectionHandleSwipeHint(shell, state.compact, state.activeIndex, sections.length);

  syncSectionHandleAttributes(handle, shell, info, state.activeIndex, sections.length, snapshot, source);
  const { visible } = reading;
  const approach = resolveHandleApproach(visible, state.phase, sections.length);
  syncSectionHandleSections(sections, state.activeIndex, approach);
  syncSectionHandleAvailability(refs, state.activeIndex, sections.length);
  syncRegionKinTravel(refs, sections, state.activeIndex);
  syncSectionHandleVisibility(handle, shell, visible, state.satchelSummon);
  syncBottomLaneHandlePressure(state, shell, refs.toggleButton);

  writePageSectionDatasets(snapshot);
  syncChromeLocomotionExpression(snapshot, visible, state.phase, handle, shell);
  syncRootFieldBalance(visible, state.activeIndex, sections.length);

  // Enhance floating chrome UX with vocabulary context (for resonance + priming)
  syncSectionVocabularyHint(sections, state.activeIndex, handle, shell);

  // Subvocalization + attentional architecture refinements, resonance with spells and cauldron:
  // Mark handle (and shell) when active section is jump target / has cauldron category / contains primed candidates
  // (wired from composition.js hook on ingredient inspect + visibility modes + card discharge).
  // Gives the section handle a "rehearsal" cue so locomotion feels like subvocal inner-speech (speech bubble metaphysics).
  // Resonance probe already echoes operators; this extends the field to cauldron/spell bidirectional gestures.
  // Enhancement-level (from settings) modulates how rich the transient cues feel (see floating-chrome + notices).
  if (reading.hasCauldronResonance) {
    handle.setAttribute(SUBVOCAL_REHEARSAL_ATTR, 'cauldron');
    handle.setAttribute(CAULDRON_RESONANCE_ATTR, 'active');
    if (shell) shell.setAttribute(CAULDRON_RESONANCE_ATTR, 'active');
  } else {
    if (handle.hasAttribute(SUBVOCAL_REHEARSAL_ATTR)) handle.removeAttribute(SUBVOCAL_REHEARSAL_ATTR);
    if (handle.hasAttribute(CAULDRON_RESONANCE_ATTR)) handle.removeAttribute(CAULDRON_RESONANCE_ATTR);
    if (shell && shell.hasAttribute(CAULDRON_RESONANCE_ATTR)) shell.removeAttribute(CAULDRON_RESONANCE_ATTR);
  }

  if (state.phase === 'traveling' && state.travelTargetId && info.id === state.travelTargetId) {
    window.clearTimeout(state.travelTimer);
    state.travelTimer = window.setTimeout(() => {
      state.phase = 'settled';
      syncSectionHandlePhase(shell, handle, 'settled');
      updateActiveState('settled');
    }, 120);
  }
}

function resolvePageBottomScrollTarget(sections) {
  const footer = document.querySelector('.site-footer, body > footer');
  if (footer instanceof HTMLElement) return footer;
  return sections[sections.length - 1] || null;
}

function travelSectionHandleToIndex({
  sections,
  state,
  shell,
  handle,
  updateActiveState,
  nextIndex,
  source,
  scrollBlock = 'start',
  targetOverride = null,
}) {
  const targetIndex = Math.max(0, Math.min(nextIndex, sections.length - 1));
  const target = targetOverride || sections[targetIndex];
  if (!target) return;

  state.phase = 'traveling';
  state.travelTargetId = ensureSectionId(target, targetIndex);
  syncSectionHandlePhase(shell, handle, 'traveling');
  window.clearTimeout(state.travelTimer);
  state.travelTimer = window.setTimeout(() => {
    state.phase = 'settled';
    syncSectionHandlePhase(shell, handle, 'settled');
    updateActiveState(`${source}-settled`);
  }, HANDLE_TRAVEL_SETTLE_MS);
  landOn(target, { block: scrollBlock });

  // Announce explicit control travel only; passive scroll stays quiet.
  if (EXPLICIT_SECTION_TRAVEL_SOURCES.has(source)) {
    const live = shell.querySelector('.spw-section-handle-live');
    const heading = target.querySelector('h1, h2, h3, .frame-sigil')?.textContent?.trim() || 'section';
    announceSectionTravel(live, heading);
  }

  updateActiveState(source);
}

export const SECTION_HANDLE_SWIPE_DELTA_PX = GESTURE_MEASURE.swipeMinPx;

/**
 * Collapsed pocket rail: swipe cycles the visible ‹ › rooms.
 * Expanded rail: swipe cycles kin, because those controls are on-screen.
 * A sub-threshold drag is not a swipe.
 */
export function resolveSectionHandleSwipe({
  compact = false,
  dx = 0,
  activeIndex = 0,
  sectionCount = 0,
  kinFocus = 'similar',
} = {}) {
  if (!Number.isFinite(dx) || Math.abs(dx) < SECTION_HANDLE_SWIPE_DELTA_PX) return null;
  const forward = dx < 0;
  if (compact) {
    const nextIndex = activeIndex + (forward ? 1 : -1);
    if (nextIndex < 0 || nextIndex >= sectionCount) return null;
    return {
      mode: 'section',
      nextIndex,
      source: forward ? 'next' : 'prev',
    };
  }
  return {
    mode: 'kin',
    relation: forward ? nextKinRelation(kinFocus) : prevKinRelation(kinFocus),
  };
}

function setSectionHandleCompactMode(state, shell, toggleButton) {
  syncSectionHandleShellState(shell, toggleButton, state.compact);
}

function syncBottomLaneHandlePressure(state, shell, toggleButton) {
  const pressure = document.documentElement.dataset.spwBottomLaneHandle;
  if (pressure !== 'compact' || state.manualCompact) return;
  if (state.compact) return;
  state.compact = true;
  setSectionHandleCompactMode(state, shell, toggleButton);
}

function createSectionHandleController({
  sections,
  handle,
  shell,
  generated,
}) {
  const refs = getSectionHandleRefs(handle, shell);
  const state = createSectionHandleState();
  const railCrumb = readRailCrumb();
  if (railCrumb) applyRailCrumb(shell);

  const updateActiveState = (source = 'sync', reading = undefined) => {
    updateSectionHandleState({
      sections,
      state,
      handle,
      shell,
      refs,
      generated,
      source,
      updateActiveState,
      ...(reading ? { reading } : {}),
    });
  };

  /* Scroll and resize measure after the frame's style pass, in the shared
     lane (kernel/measured-frame.js) beside the shell and page-state reads, so
     one clean style serves every scroll-time read. A frame callback read
     scrollY after this update's own writes and forced the whole pass. */
  let pendingUpdateSource = 'scroll';
  const updateLane = createMeasuredLane({
    name: 'section-handle',
    measure: () => measureSectionHandleState(sections, state),
    apply: (reading) => updateActiveState(pendingUpdateSource, reading),
  });
  const runUpdate = (source = 'scroll') => {
    pendingUpdateSource = source;
    updateLane.schedule();
  };

  const syncCompactPreference = () => {
    if (!state.manualCompact) {
      state.compact = window.matchMedia(HANDLE_COMPACT_QUERY).matches;
    }
    if (!window.matchMedia(HANDLE_COMPACT_QUERY).matches) {
      state.compact = false;
      state.manualCompact = false;
    }
    setSectionHandleCompactMode(state, shell, refs.toggleButton);
  };

  const handleButtonClick = (event) => {
    if (suppressClick) {
      event.preventDefault();
      return;
    }
    const button = event.target.closest?.('[data-spw-handle-target]');
    if (!(button instanceof HTMLButtonElement)) return;
    const target = button.dataset.spwHandleTarget || '';
    switch (target) {
      case 'cauldron':
        void summonCauldron(button);
        return;
      case 'satchel':
        void summonSatchel('rail');
        return;
      case 'layer': {
        const index = RAIL_LAYERS.findIndex((layer) => layer.id === railLayer);
        writeRailLayer(RAIL_LAYERS[(index + 1) % RAIL_LAYERS.length].id);
        syncRailLayerButton(refs.layerButton, shell);
        updateActiveState('layer');
        return;
      }
      case 'toggle':
        state.compact = !state.compact;
        state.manualCompact = true;
        setSectionHandleCompactMode(state, shell, refs.toggleButton);
        updateActiveState('toggle');
        requestFloatingChromeSync({
          source: 'attention-architecture',
          reason: 'section-handle-compact-toggle',
        });

        // Instrumentation for debuggability of floating chrome interactions
        try {
          const bus = window.__SPW_SITE__?.bus || window.bus;
          bus?.emit?.('spw:chrome-interaction', {
            type: 'section-handle-compact-toggle',
            compact: state.compact,
            source: 'user',
          });
        } catch (_) {}
        break;
      case 'top':
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: 0,
          source: 'top',
        });
        break;
      case 'prev':
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: state.activeIndex - 1,
          source: 'prev',
        });
        break;
      case 'next':
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: state.activeIndex + 1,
          source: 'next',
        });
        break;
      case 'bottom':
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: sections.length - 1,
          source: 'bottom',
          scrollBlock: 'end',
          targetOverride: resolvePageBottomScrollTarget(sections),
        });
        break;
      case 'similar':
      case 'contrast':
      case 'resonate': {
        if (skipKinClick) break;
        const kinId = button.dataset.spwRegionTarget || '';
        const nextIndex = sections.findIndex((section, index) => (
          (section.id || ensureSectionId(section, index)) === kinId
        ));
        if (nextIndex >= 0) {
          travelSectionHandleToIndex({
            sections,
            state,
            shell,
            handle,
            updateActiveState,
            nextIndex,
            source: target,
          });
        }
        break;
      }
      default:
        break;
    }
  };

  const clearRegionPreview = () => {
    document.documentElement.removeAttribute('data-spw-region-preview');
    document.querySelectorAll('[data-spw-region-preview="true"]').forEach((node) => {
      delete node.dataset.spwRegionPreview;
    });
  };

  const previewRegion = (id) => {
    clearRegionPreview();
    if (!id) return;
    document.documentElement.setAttribute('data-spw-region-preview', id);
    const target = document.getElementById(id);
    if (target) target.dataset.spwRegionPreview = 'true';
  };

  let skipKinClick = false;
  let holdTimer = 0;
  const HOLD_MS = GESTURE_MEASURE.holdMs;

  const handleKinPointerDown = (event) => {
    const button = event.target.closest?.('[data-spw-region-relation]');
    if (!(button instanceof HTMLButtonElement) || button.disabled) return;
    window.clearTimeout(holdTimer);
    holdTimer = window.setTimeout(() => {
      skipKinClick = true;
      previewRegion(button.dataset.spwRegionTarget || '');
    }, HOLD_MS);
  };

  const handleKinPointerUp = () => {
    window.clearTimeout(holdTimer);
    holdTimer = 0;
    window.setTimeout(() => {
      skipKinClick = false;
      clearRegionPreview();
    }, 40);
  };

  let swipeStartX = 0;
  let swipeStartY = 0;
  if (railCrumb) {
    // The element loads only under the flag, and is defined before its model is set.
    void import('/public/js/interface/spw-expression.js').then(() => {
      mountCrumbExpression(shell, {
        route: routeHandle(),
        routes: readRouteChoices(document, railHandle),
        lenses: readLensChoices(document),
        sections: sections.map((section, index) => ({
          value: railHandle(ensureSectionId(section, index)),
          label: (section.querySelector('h1, h2, h3')?.textContent || getSectionLabel(section, index)).trim().replace(/\s+/g, ' '),
        })),
        current: state.activeIndex,
        onTravel: (nextIndex) => travelSectionHandleToIndex({ sections, state, shell, handle, updateActiveState, nextIndex, source: 'expression' }),
        onTurn: ({ slot, value }) => {
          try {
            const bus = window.__SPW_SITE__?.bus || window.bus;
            bus?.emit?.('spw:chrome-interaction', { type: 'crumb-expression-turn', slot, value, source: 'user' });
          } catch (_) {}
        },
      });
      syncCrumbExpression(shell, { section: railHandle(ensureSectionId(sections[state.activeIndex], state.activeIndex)) });
    }).catch(() => {});
  }
  const syncSatchelSummon = () => {
    state.satchelSummon = readSatchelSummon();
    if (refs.satchelButton instanceof HTMLButtonElement) refs.satchelButton.hidden = !state.satchelSummon;
    // A resize that leaves the rail's reading unchanged skips the update, so
    // the flag follows the new answer here too.
    syncSatchelSummonFlag(state.satchelSummon, shell.getAttribute(HANDLE_STATE_ATTR) === 'visible');
  };
  syncSatchelSummon();
  let swipeArmed = false;
  let suppressClick = false;
  const armClickSuppress = () => {
    suppressClick = true;
    window.setTimeout(() => {
      suppressClick = false;
    }, 40);
  };
  const handleShellPointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    swipeStartX = event.clientX || 0;
    swipeStartY = event.clientY || 0;
    swipeArmed = true;
  };
  const handleShellPointerUp = (event) => {
    if (!swipeArmed) return;
    swipeArmed = false;
    const dx = (event.clientX || 0) - swipeStartX;
    const dy = (event.clientY || 0) - swipeStartY;
    if (state.satchelSummon && dy < -SECTION_HANDLE_SWIPE_DELTA_PX && Math.abs(dy) > Math.abs(dx)) {
      armClickSuppress();
      event.preventDefault();
      void summonSatchel('swipe');
      return;
    }
    const intent = resolveSectionHandleSwipe({
      compact: state.compact,
      dx,
      activeIndex: state.activeIndex,
      sectionCount: sections.length,
      kinFocus: shell.dataset.spwRegionKinFocus || 'similar',
    });
    if (!intent) return;
    armClickSuppress();
    event.preventDefault();
    if (intent.mode === 'section') {
      travelSectionHandleToIndex({
        sections,
        state,
        shell,
        handle,
        updateActiveState,
        nextIndex: intent.nextIndex,
        source: intent.source,
      });
      return;
    }
    shell.dataset.spwRegionKinFocus = intent.relation;
    const button = refs[`${intent.relation}Button`];
    const kinId = button?.dataset.spwRegionTarget || '';
    const nextIndex = sections.findIndex((section, index) => (
      (section.id || ensureSectionId(section, index)) === kinId
    ));
    if (nextIndex < 0) return;
    travelSectionHandleToIndex({
      sections,
      state,
      shell,
      handle,
      updateActiveState,
      nextIndex,
      source: intent.relation,
    });
  };

  const handleCurrentClick = (event) => {
    if (suppressClick) {
      event.preventDefault();
      return;
    }
    // In the breadcrumb form the crumb opens and closes the moves; ‹ › still travel.
    if (railCrumb) {
      event.preventDefault();
      refs.toggleButton?.click();
      return;
    }
    state.phase = 'traveling';
    syncSectionHandlePhase(shell, handle, 'traveling');
    window.clearTimeout(state.travelTimer);
    state.travelTimer = window.setTimeout(() => {
      state.phase = 'settled';
      syncSectionHandlePhase(shell, handle, 'settled');
      updateActiveState('current-settled');
    }, HANDLE_TRAVEL_SETTLE_MS);
  };

  const handleShellKeydown = (event) => {
    if (event.altKey || event.metaKey || event.ctrlKey) return;
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault();
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: state.activeIndex - 1,
          source: 'arrow-prev',
        });
        break;
      case 'ArrowRight':
        event.preventDefault();
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: state.activeIndex + 1,
          source: 'arrow-next',
        });
        break;
      case 'Home':
        event.preventDefault();
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: 0,
          source: 'home',
        });
        break;
      case 'End':
        event.preventDefault();
        travelSectionHandleToIndex({
          sections,
          state,
          shell,
          handle,
          updateActiveState,
          nextIndex: sections.length - 1,
          source: 'end',
        });
        break;
      default:
        break;
    }
  };

  const onScroll = () => {
    runUpdate('scroll');
  };

  const onResize = () => {
    syncCompactPreference();
    syncSatchelSummon();
    runUpdate('resize');
  };

  shell.addEventListener('click', (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  shell.addEventListener('click', handleButtonClick);
  shell.addEventListener('keydown', handleShellKeydown);
  // What the reader last engaged, for the ! layer; passive and capture, so it never delays a tap.
  const handleActivation = (event) => {
    if (noteActivation(event.target) && railLayer === 'activation') updateActiveState('activation');
  };
  document.addEventListener('pointerdown', handleActivation, { capture: true, passive: true });
  document.addEventListener('focusin', handleActivation, { capture: true, passive: true });
  syncRailLayerButton(refs.layerButton, shell);
  shell.addEventListener('pointerdown', handleKinPointerDown);
  shell.addEventListener('pointerup', handleKinPointerUp);
  shell.addEventListener('pointercancel', handleKinPointerUp);
  shell.addEventListener('pointerdown', handleShellPointerDown);
  shell.addEventListener('pointerup', handleShellPointerUp);
  refs.currentLink?.addEventListener('click', handleCurrentClick);
  const onWrapContext = () => runUpdate('wrap-context');
  document.addEventListener('spw:mode-change', onWrapContext);
  document.addEventListener('spw:scene-enter', onWrapContext);
  document.addEventListener('spw:scene-exit', onWrapContext);
  document.addEventListener('spw:variant-selected', onWrapContext);
  const contextObserver = new MutationObserver(onWrapContext);
  contextObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-spw-interaction-context', 'data-spw-cauldron-state'],
  });

  const STORY_SOURCES = new Set([
    'in-page-hop',
    'hash-hop',
    'landmark-swipe',
    'section-travel',
    'cauldron-gather',
    'cauldron-inspect',
    'cauldron-release',
    'swipe-rail',
    'cross-page-hop',
  ]);
  const onInteractionPhase = (event) => {
    const detail = event?.detail || {};
    const source = detail.source || '';
    if (!STORY_SOURCES.has(source)) return;
    const story = readInteractionStory(document);
    state.storyOverlay = story.reading;
    if (detail.phase === 'discover' || detail.phase === 'charge' || detail.phase === 'inspect') {
      syncSectionHandlePhase(shell, handle, 'traveling');
    }
    if (refs.liveRegion) {
      refs.liveRegion.textContent = story.reading;
      window.setTimeout(() => {
        if (refs.liveRegion?.textContent === story.reading) refs.liveRegion.textContent = '';
      }, 1200);
    }
    const activeSection = sections[state.activeIndex];
    const html = document.documentElement;
    if (!html.getAttribute(PROBE_ATTR) && activeSection instanceof HTMLElement) {
      const op = activeSection.getAttribute('data-spw-operator')
        || activeSection.querySelector('[data-spw-operator]')?.getAttribute('data-spw-operator')
        || '';
      if (op) {
        html.setAttribute(PROBE_ATTR, op);
        window.setTimeout(() => {
          if (html.getAttribute(PROBE_ATTR) === op) html.removeAttribute(PROBE_ATTR);
        }, 1400);
      }
    }
    updateActiveState('interaction-story');
    window.clearTimeout(state.storyTimer);
    state.storyTimer = window.setTimeout(() => {
      state.storyOverlay = '';
      updateActiveState('interaction-story-clear');
    }, 1400);
  };
  document.addEventListener(PHASE_EVENT, onInteractionPhase);

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('orientationchange', onResize);

  syncSectionHandlePhase(shell, handle, 'settled');
  syncCompactPreference();
  updateActiveState('init');

  return () => {
    document.removeEventListener('pointerdown', handleActivation, { capture: true });
    document.removeEventListener('focusin', handleActivation, { capture: true });
    shell.removeEventListener('click', handleButtonClick);
    shell.removeEventListener('keydown', handleShellKeydown);
    shell.removeEventListener('pointerdown', handleKinPointerDown);
    shell.removeEventListener('pointerup', handleKinPointerUp);
    shell.removeEventListener('pointercancel', handleKinPointerUp);
    shell.removeEventListener('pointerdown', handleShellPointerDown);
    shell.removeEventListener('pointerup', handleShellPointerUp);
    refs.currentLink?.removeEventListener('click', handleCurrentClick);
    window.clearTimeout(holdTimer);
    clearRegionPreview();
    document.removeEventListener('spw:mode-change', onWrapContext);
    document.removeEventListener('spw:scene-enter', onWrapContext);
    document.removeEventListener('spw:scene-exit', onWrapContext);
    document.removeEventListener('spw:variant-selected', onWrapContext);
    contextObserver.disconnect();
    document.removeEventListener(PHASE_EVENT, onInteractionPhase);
    window.clearTimeout(state.storyTimer);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('orientationchange', onResize);
    updateLane.cancel();
    window.clearTimeout(state.travelTimer);
    shell.remove();
    syncSatchelSummonFlag(false, false);
    handle.hidden = false;
    clearAttributes(handle, [HANDLE_ENHANCED_ATTR, HANDLE_PHASE_ATTR, HANDLE_AVAILABILITY_ATTR, WONDER_ENTRY_ATTR, APPROACH_ATTR]);
    sections.forEach((section) => {
      clearAttributes(section, [SECTION_STATE_ATTR, SECTION_INDEX_ATTR, SECTION_TIER_ATTR, APPROACH_ATTR]);
    });
    clearAttributes(document.documentElement, [
      PAGE_SECTION_CURRENT_ATTR,
      PAGE_SECTION_INDEX_ATTR,
      PAGE_SECTION_COUNT_ATTR,
      PAGE_SECTION_PHASE_ATTR,
      PAGE_SECTION_EDGE_ATTR,
      PAGE_SECTION_DIRECTION_ATTR,
    ]);
    document.documentElement.style.removeProperty('--spw-section-progress');
    document.documentElement.style.removeProperty('--spw-section-step');
    if (document.documentElement.dataset.spwWonderMemoryState !== 'active') {
      document.documentElement.style.removeProperty('--field-balance');
    }
    if (generated) {
      handle.remove();
    }
  };
}

function resolveActiveIndex(sections) {
  if (!sections.length) return -1;

  const indexForNode = (node) => {
    if (!(node instanceof Node)) return -1;
    return sections.findIndex((section) => section === node || section.contains(node));
  };

  /* Authored attention outranks the viewport's automatic reading anchor.
     Focus and explicit selection are durable interaction signals. A fragment
     address wins while its target remains in the local viewport field, then
     passive scroll is free to resume section locomotion. */
  const focusedIndex = indexForNode(document.activeElement);
  if (focusedIndex >= 0 && document.activeElement !== document.body) {
    return focusedIndex;
  }

  const selectedIndex = sections.findIndex((section) => section.matches([
    '[data-spw-region-mark]',
    '[data-spw-active="true"]',
    '[data-spw-selection="focused"]',
  ].join(', ')));
  if (selectedIndex >= 0) return selectedIndex;

  const viewportHeight = readViewportBox().innerHeight;
  const target = document.querySelector(':target');
  const targetedIndex = indexForNode(target);
  if (targetedIndex >= 0 && target instanceof HTMLElement) {
    const targetRect = target.getBoundingClientRect();
    const attentionMargin = viewportHeight * 0.25;
    const targetInLocalField = (
      targetRect.bottom >= -attentionMargin
      && targetRect.top <= viewportHeight + attentionMargin
    );
    if (targetInLocalField) return targetedIndex;
  }

  const anchorY = window.scrollY + Math.min(Math.max(viewportHeight * 0.28, 120), 320);
  let activeIndex = sections.length - 1;

  for (let index = 0; index < sections.length; index += 1) {
    const nextTop = index + 1 < sections.length
      ? sections[index + 1].getBoundingClientRect().top + window.scrollY
      : Number.POSITIVE_INFINITY;

    if (anchorY < nextTop - 1) {
      activeIndex = index;
      break;
    }
  }

  return Math.max(0, activeIndex);
}

function describeAvailability(activeIndex, count) {
  const availability = ['current'];
  if (activeIndex > 0) availability.unshift('prev', 'top');
  if (activeIndex < count - 1) availability.push('next', 'bottom');
  const root = document.documentElement?.dataset || {};
  if (root.spwActiveRegionSimilar || root.spwRegionSimilar) availability.push('similar');
  if (root.spwActiveRegionContrast || root.spwRegionContrast) availability.push('contrast');
  if (root.spwActiveRegionResonate || root.spwRegionResonate) availability.push('resonate');
  return availability;
}

function writePageSectionDatasets(snapshot) {
  const edge = getPageSectionEdge(snapshot.currentIndex, snapshot.sectionCount);
  const direction = getSectionDirection(snapshot.currentIndex);
  const progress = getSectionProgress(snapshot.currentIndex, snapshot.sectionCount);
  const step = snapshot.sectionCount > 0
    ? (snapshot.currentIndex + 1) / snapshot.sectionCount
    : 1;

  // Every section change while scrolling lands here, so the state is written
  // to one root: <html>, where the stylesheets read it.
  const root = document.documentElement;
  writeAttributes(root, {
    [PAGE_SECTION_CURRENT_ATTR]: snapshot.currentId,
    [PAGE_SECTION_INDEX_ATTR]: snapshot.currentIndex + 1,
    [PAGE_SECTION_COUNT_ATTR]: snapshot.sectionCount,
    [PAGE_SECTION_PHASE_ATTR]: snapshot.phase,
    [PAGE_SECTION_EDGE_ATTR]: edge,
    [PAGE_SECTION_DIRECTION_ATTR]: direction,
  });
  writeSectionProgressStyle(root, progress, step);
  lastSectionIndex = snapshot.currentIndex;

  document.dispatchEvent(new CustomEvent(PAGE_SECTION_EVENT, {
    detail: {
      ...snapshot,
      edge,
      direction,
      progress,
    },
  }));

  const logKey = `${snapshot.currentId}:${snapshot.phase}:${snapshot.source}`;
  if (logKey !== lastSectionLogKey) {
    lastSectionLogKey = logKey;
    logger.debug(
      `section ${snapshot.phase}: ${snapshot.currentLabel}`,
      { ...snapshot, edge },
      SPW_LOG_RELATIONSHIPS.LIFECYCLE
    );
  }
}

function initHandleCauldronNudge(ctx, handle, shell) {
  const bus = ctx?.bus || window.__SPW_SITE__?.bus || window.bus;
  if (!bus || typeof bus.on !== 'function') return () => {};

  const targets = [handle, shell].filter((node) => node instanceof HTMLElement);
  const unsubs = [];
  let raf = 0;
  let clearTimer = 0;

  const nudge = (event, fallback = 'inspect') => {
    const resonance = String(event?.detail?.action || fallback);
    if (raf) window.cancelAnimationFrame(raf);
    raf = window.requestAnimationFrame(() => {
      raf = 0;
      targets.forEach((target) => target.setAttribute(CAULDRON_RESONANCE_ATTR, resonance));
      if (clearTimer) window.clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        clearTimer = 0;
        targets.forEach((target) => {
          if (target.getAttribute(CAULDRON_RESONANCE_ATTR) === resonance) {
            target.removeAttribute(CAULDRON_RESONANCE_ATTR);
          }
        });
      }, 1400);
    });
  };

  try {
    unsubs.push(bus.on('cauldron:ingredient-inspected', (event) => nudge(event, 'inspect')));
    unsubs.push(bus.on('cauldron:updated', (event) => nudge(event, event?.detail?.count > 0 ? 'gather' : 'empty')));
    unsubs.push(bus.on('cauldron:gardened', (event) => nudge(event, event?.detail?.action || 'garden')));
  } catch (_) {
    unsubs.forEach((off) => {
      try { if (typeof off === 'function') off(); } catch (_) {}
    });
    return () => {};
  }

  return () => {
    if (raf) window.cancelAnimationFrame(raf);
    if (clearTimer) window.clearTimeout(clearTimer);
    unsubs.forEach((off) => {
      try { if (typeof off === 'function') off(); } catch (_) {}
    });
    targets.forEach((target) => target.removeAttribute(CAULDRON_RESONANCE_ATTR));
  };
}

function initSectionHandle(root, ctx = {}) {
  const doc = root?.nodeType === 9 ? root : root?.ownerDocument || document;
  applyAttentionCapturePins(doc);
  const sections = collectSections(doc);
  const { handle, generated } = ensureHandle(doc, sections);
  if (!handle) return () => {};

  if (!sections.length) {
    setHandleState(handle, 'hidden');
    return () => {};
  }

  const shell = createHandleShell(generated ? 'generated' : 'markup', doc);

  handle.after(shell);

  sections.forEach((section, index) => {
    section.setAttribute(SECTION_INDEX_ATTR, String(index + 1));
    ensureSectionId(section, index);
  });

  const cleanupController = createSectionHandleController({
    sections,
    handle,
    shell,
    generated,
  });
  handle.hidden = true;
  handle.setAttribute(HANDLE_ENHANCED_ATTR, 'true');
  const cleanupCauldronNudge = initHandleCauldronNudge(ctx, handle, shell);

  return () => {
    cleanupCauldronNudge();
    cleanupController();
  };
}

export { initSectionHandle };

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'attention-section-handle',
  mount: (ctx, root) => initSectionHandle(resolveAttentionDocument(ctx, root), ctx),
  describes: 'attention[section-handle|section-state|region-kin|cauldron-nudge] locomotion',
  timingArc: 'idle-attention',
  effectScope: ['element-state', 'css-vars', 'listeners', 'root-state', 'bus'],
});

export const spwModule = SPW_MODULE_EXPORT;
