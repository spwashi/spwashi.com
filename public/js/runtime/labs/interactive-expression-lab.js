/**
 * interactive-expression-lab.js
 * --------------------------------------------------------------------------
 * In-situ editable Spw expressions with delimiter geometry, boundary-aware
 * autocompletion, differential comparison (<concept>, (scene), [mode], {payload}),
 * site search integration, route discovery, local persistence for screenshotting,
 * and live cauldron resonance.
 * ========================================================================== */

import {
  scanSpwExpression,
  describeSpwDimensionality,
  describeSpwExpression,
} from '/public/js/semantic/spw-expression-geometry.js';
import { expressionPlaces, expressionReading, expressionTitle } from '/public/js/semantic/expression-places.js';
import { writeDatasetValue } from '/public/js/kernel/dom-contracts.js';
import { readJson, writeJson } from '/public/js/kernel/storage-utils.js';
import { readViewportBox } from '/public/js/kernel/viewport.js';

const STORAGE_KEY = 'spw-edited-expressions';
const LINE_LIST = new URL('../../../data/spw-lines.json', import.meta.url);
const GENERIC_TITLE = /^(Click to (inspect or edit|inspect or vary a slot|inspect or vary a station|edit or open Geometry HUD|edit or drop))$/;
const authoredTitles = new WeakMap();

let lineCatalogPromise = null;
let lineCatalog = null;
function askLineCatalog() {
  lineCatalogPromise ||= fetch(LINE_LIST)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => {
      lineCatalog = data;
      return data;
    })
    .catch(() => null);
  return lineCatalogPromise;
}

function paintExpressionTitle(el, source, place) {
  if (!authoredTitles.has(el)) authoredTitles.set(el, el.getAttribute('title') || '');
  const authored = authoredTitles.get(el);
  if (authored && !GENERIC_TITLE.test(authored)) {
    el.title = place?.room ? `${authored} Opens ${place.room}.` : authored;
    return;
  }
  el.title = expressionTitle(source, place);
}

const KNOWN_ROUTES = Object.freeze({
  software: '/topics/software/',
  spw: '/topics/software/spw/',
  atlas: '/topics/software/spw/',
  workbench: '/topics/software/spw/',
  math: '/topics/math/',
  calculus: '/topics/math/calculus/',
  physics: '/topics/physics/',
  culinary: '/recipes/',
  kitchen: '/recipes/',
  recipes: '/recipes/',
  session: '/play/rpg-wednesday/',
  rpg: '/play/rpg-wednesday/',
  gameplay: '/play/rpg-wednesday/',
  palettes: '/design/palettes/',
  spectral: '/design/palettes/',
  design: '/design/',
  craft: '/craft/',
  about: '/about/',
  services: '/services/',
  shop: '/shop/',
  cart: '/shop/#cart',
  bundle: '/shop/#compose-a-bundle',
  folios: '/design/folios/',
  budgeting: '/tools/budgeting/',
  calibration: '/research/#calibration-loops',
  plans: '/plans/',
  play: '/play/',
  settings: '/settings/',
});

const BOUNDARY_SEMANTICS = Object.freeze({
  capsule: {
    label: 'Concept / Topic',
    role: 'concept',
    open: '<',
    close: '>',
    glyph: '< >',
    description: 'Opens a topical boundary; indexes into kin concept nodes.',
    suggestions: ['software', 'math', 'syntax', 'physics', 'grammar', 'culinary', 'dialogue', 'material'],
  },
  scope: {
    label: 'Scene / Midprocess',
    role: 'scene',
    open: '(',
    close: ')',
    glyph: '( )',
    description: 'Stages an ephemeral midprocess or runtime interaction posture.',
    suggestions: ['reading', 'perusal', 'inspection', 'session', 'encounter', 'craft', 'tending'],
  },
  frame: {
    label: 'Mode / Lens Variant',
    role: 'mode',
    open: '[',
    close: ']',
    glyph: '[ ]',
    description: 'Selects a discrete presentation lens, variant, or layout mode.',
    suggestions: ['reading', 'inspect', 'compare', 'build', 'field', 'workshop', 'atlas'],
  },
  body: {
    label: 'Payload / Practice',
    role: 'practice',
    open: '{',
    close: '}',
    glyph: '{ }',
    description: 'Holds operational payloads, ingredient sets, or practices for cauldron digestion.',
    suggestions: ['combine', 'discover', 'reward', 'sear', 'emulsify', 'align', 'resonate', 'balance'],
  },
});

function readStoredExpressions() {
  return readJson(STORAGE_KEY, {}, { requireObject: true });
}

function writeStoredExpressions(data) {
  writeJson(STORAGE_KEY, data);
}

function resolveRouteForExpression(geometry) {
  const candidates = [
    geometry.root?.toLowerCase(),
    ...geometry.channels.map((c) => c.toLowerCase()),
    ...geometry.tokens.filter((t) => t.type === 'text').map((t) => t.value.trim().toLowerCase()),
  ].filter(Boolean);

  for (const token of candidates) {
    if (KNOWN_ROUTES[token]) {
      return { token, href: KNOWN_ROUTES[token] };
    }
  }
  return null;
}

let activeHud = null;
let activeHudTarget = null;
let activeHudGeometry = null;
let hudPositionFrame = 0;

function hideActiveHud(target = null) {
  if (!activeHud || (target && target !== activeHudTarget)) return;
  activeHud.classList.remove('is-visible');
  activeHudTarget = null;
  activeHudGeometry = null;
  if (hudPositionFrame) {
    window.cancelAnimationFrame(hudPositionFrame);
    hudPositionFrame = 0;
  }
}

function syncHudPosition() {
  hudPositionFrame = 0;
  if (!activeHud?.classList.contains('is-visible') || !activeHudTarget?.isConnected) return;

  const targetRect = activeHudTarget.getBoundingClientRect();
  const hudRect = activeHud.getBoundingClientRect();
  const viewport = readViewportBox();
  const viewportLeft = viewport.left;
  const viewportTop = viewport.top;
  const viewportWidth = viewport.width;
  const viewportHeight = viewport.height;
  const gutter = 12;
  const minLeft = viewportLeft + gutter;
  const maxLeft = Math.max(minLeft, viewportLeft + viewportWidth - hudRect.width - gutter);
  const minTop = viewportTop + gutter;
  const maxTop = Math.max(minTop, viewportTop + viewportHeight - hudRect.height - gutter);
  const below = targetRect.bottom + 6;
  const above = targetRect.top - hudRect.height - 6;
  const preferredTop = below + hudRect.height <= viewportTop + viewportHeight - gutter
    ? below
    : above;

  activeHud.style.left = `${Math.max(minLeft, Math.min(targetRect.left, maxLeft))}px`;
  activeHud.style.top = `${Math.max(minTop, Math.min(preferredTop, maxTop))}px`;
}

function scheduleHudPosition() {
  if (hudPositionFrame || !activeHud?.classList.contains('is-visible') || !activeHudTarget) return;
  hudPositionFrame = window.requestAnimationFrame(syncHudPosition);
}

function ensureHud() {
  if (activeHud) return activeHud;

  const hud = document.createElement('div');
  hud.className = 'spw-expression-hud';
  hud.setAttribute('role', 'dialog');
  hud.setAttribute('aria-label', 'Spw Expression Geometry & Discovery HUD');

  hud.innerHTML = `
    <div class="spw-expression-hud__header">
      <span class="spw-expression-hud__title">This line</span>
      <span class="spec-pill" data-hud="wake">unbounded</span>
    </div>
    <ol class="spw-expression-hud__dimensions" aria-label="Expression dimensions from handle to replay path">
      <li data-hud-dimension="0">
        <a href="/topics/software/#software-surface">
          <span class="spw-expression-hud__order">0D</span>
          <strong>Handle</strong>
          <small data-hud-dimension-status>in source</small>
        </a>
      </li>
      <li data-hud-dimension="1">
        <a href="/topics/software/spw/#operator-ring">
          <span class="spw-expression-hud__order">1D</span>
          <strong>Vector</strong>
          <small data-hud-dimension-status>operator</small>
        </a>
      </li>
      <li data-hud-dimension="2">
        <a href="/topics/software/spw/#concept-form-lab">
          <span class="spw-expression-hud__order">2D</span>
          <strong>Form</strong>
          <small data-hud-dimension-status>boundary</small>
        </a>
      </li>
      <li data-hud-dimension="3">
        <a href="/topics/software/codebase/#semantic-fields">
          <span class="spw-expression-hud__order">3D</span>
          <strong>Field</strong>
          <small data-hud-dimension-status>host context</small>
        </a>
      </li>
      <li data-hud-dimension="4">
        <a href="/settings/state/#spell-board">
          <span class="spw-expression-hud__order">4D</span>
          <strong>Path</strong>
          <small data-hud-dimension-status>runtime replay</small>
        </a>
      </li>
    </ol>
    <div class="spw-expression-hud__forms">
      <button type="button" class="spw-form-morph-btn" data-morph="frame" title="Select as Mode/Variant [ ]">
        <span class="spw-form-glyph">[mode]</span>
        <span>Variant</span>
      </button>
      <button type="button" class="spw-form-morph-btn" data-morph="body" title="Hold as Payload/Practice { }">
        <span class="spw-form-glyph">{payload}</span>
        <span>Practice</span>
      </button>
      <button type="button" class="spw-form-morph-btn" data-morph="capsule" title="Open as Concept/Topic < >">
        <span class="spw-form-glyph">&lt;concept&gt;</span>
        <span>Topic</span>
      </button>
      <button type="button" class="spw-form-morph-btn" data-morph="scope" title="Stage as Scene/Midprocess ( )">
        <span class="spw-form-glyph">(scene)</span>
        <span>Midprocess</span>
      </button>
    </div>
    <div class="spw-expression-hud__suggestions" data-hud="suggestions"></div>
    <div class="spw-expression-hud__nav-strip" data-hud="nav-strip">
      <a class="spw-hud-nav-link" data-hud="route-link" href="#" hidden>
        <span>➔</span> <span data-hud="route-label">Navigate to Route</span>
      </a>
      <button type="button" class="spw-hud-search-btn" data-hud="search-btn">
        <span>🔍</span> <span data-hud="search-label">Search this line</span>
      </button>
    </div>
  `;

  hud.addEventListener('click', (event) => {
    const button = event.target.closest?.('.spw-form-morph-btn');
    if (!button || !activeHudTarget || !activeHudGeometry) return;

    event.preventDefault();
    const targetForm = button.getAttribute('data-morph');
    const targetConfig = BOUNDARY_SEMANTICS[targetForm];
    if (!targetConfig) return;

    const root = activeHudGeometry.root || 'stem';
    const firstToken = activeHudGeometry.channels[0] || 'token';
    activeHudTarget.textContent = `${root}${targetConfig.open}${firstToken}${targetConfig.close}`;
    activeHudTarget.dispatchEvent(new Event('input', { bubbles: true }));
    activeHudTarget.focus({ preventScroll: true });
  });

  hud.addEventListener('focusout', () => {
    window.setTimeout(() => {
      const focused = document.activeElement;
      if (!hud.contains(focused) && focused !== activeHudTarget) hideActiveHud();
    }, 0);
  });

  document.body.appendChild(hud);
  window.addEventListener('resize', scheduleHudPosition, { passive: true });
  window.addEventListener('scroll', scheduleHudPosition, { passive: true, capture: true });
  window.visualViewport?.addEventListener('resize', scheduleHudPosition, { passive: true });
  window.visualViewport?.addEventListener('scroll', scheduleHudPosition, { passive: true });
  activeHud = hud;
  return hud;
}

// Custom highlights leave the plaintext editor, selection and undo stack intact.
function paintInlineMarks(el) {
  if (!globalThis.CSS?.highlights || !globalThis.Highlight) return;
  const ranges = [];
  const paint = () => {
    for (const [group, range] of ranges) group.delete(range);
    ranges.length = 0;
    const node = el.firstChild;
    if (node?.nodeType !== Node.TEXT_NODE || node.nextSibling) return;
    for (const token of scanSpwExpression(node.data).tokens) {
      if (token.type !== 'operator' && token.type !== 'boundary') continue;
      const key = token.type === 'operator' ? 'spw-sigil' : token.direction === 'open' ? 'spw-open' : 'spw-close';
      if (!CSS.highlights.has(key)) CSS.highlights.set(key, new Highlight());
      const group = CSS.highlights.get(key);
      const range = document.createRange();
      range.setStart(node, token.start);
      range.setEnd(node, token.end);
      group.add(range);
      ranges.push([group, range]);
    }
  };
  paint();
  el.addEventListener('input', paint);
  return () => {
    el.removeEventListener('input', paint);
    for (const [group, range] of ranges) group.delete(range);
  };
}

export function initInteractiveExpressionLab(root = document) {
  const host = root instanceof Node ? root : document;
  const elements = host.querySelectorAll?.('[data-spw-interactive-expression], .spw-interactive-expression, [data-spw-semantic-expression][data-spw-editable="true"]');
  if (!elements || !elements.length) return () => {};

  const stored = readStoredExpressions();
  const pagePath = location.pathname;

  const cleanups = [];
  elements.forEach((el, index) => {
    if (el.dataset.spwExpressionLabBound) return;
    el.dataset.spwExpressionLabBound = 'true';

    const exprKey = el.dataset.spwExpressionKey || `${pagePath}#expr-${index}`;
    const authored = el.dataset.spwAuthoredExpression || el.textContent.trim();
    el.dataset.spwAuthoredExpression = authored;

    // Restore saved edit if present
    if (stored[exprKey] && stored[exprKey] !== authored) {
      el.textContent = stored[exprKey];
      el.dataset.spwEdited = 'true';
      writeDatasetValue(el, 'spwCharge', 'charged');
    }

    el.setAttribute('contenteditable', 'plaintext-only');
    el.setAttribute('spellcheck', 'false');
    cleanups.push(paintInlineMarks(el));

    let currentGeometry = describeSpwExpression(el.textContent.trim());

    function positionHud(target) {
      const hud = ensureHud();
      activeHudTarget = target;
      updateHudDisplay(target);
      hud.classList.add('is-visible');
      scheduleHudPosition();
    }

    function updateHudDisplay(target) {
      if (!activeHud) return;
      const text = target.textContent.trim();
      currentGeometry = describeSpwExpression(text);
      activeHudGeometry = currentGeometry;

      const reading = expressionReading(text);
      const here = `${location.pathname}${location.hash}`;
      const places = expressionPlaces(text, lineCatalog, here);
      const place = places[0] || null;
      paintExpressionTitle(target, text, place);

      const title = activeHud.querySelector('.spw-expression-hud__title');
      if (title) title.textContent = `${reading.who}, ${reading.how}`;

      const wakeLabel = activeHud.querySelector('[data-hud="wake"]');
      if (wakeLabel) wakeLabel.textContent = currentGeometry.wake || 'root';

      const hostContext = target.closest('section[id], article[id], main[id], body');
      const dimensionality = describeSpwDimensionality(text, {
        hostContext: hostContext?.id || hostContext?.dataset?.spwSurface || 'page',
        runtimePath: place?.href || '/settings/state/#spell-board',
      });
      const currentOrder = dimensionality.authoredThrough;
      const detail = {
        0: reading.root || 'this line',
        1: currentGeometry.operators[0] || 'no mark',
        2: reading.how,
        3: hostContext?.id || 'this page',
        4: place?.room || 'no room yet',
      };

      activeHud.querySelectorAll('[data-hud-dimension]').forEach((item) => {
        const order = Number(item.getAttribute('data-hud-dimension'));
        const dimension = dimensionality.dimensions[order];
        const status = item.querySelector('[data-hud-dimension-status]');
        const link = item.querySelector('a');

        item.dataset.dimensionState = dimension?.state || 'available';
        if (status) status.textContent = detail[order] || 'next layer';
        if (link) {
          if (order === 0) {
            link.href = hostContext?.id ? `#${hostContext.id}` : `${location.pathname}${location.search}`;
          }
          if (order === 4) link.href = place?.href || '/settings/state/#spell-board';
          if (order === currentOrder) link.setAttribute('aria-current', 'step');
          else link.removeAttribute('aria-current');
        }
      });

      // Mark active form morph buttons
      activeHud.querySelectorAll('.spw-form-morph-btn').forEach((btn) => {
        const form = btn.getAttribute('data-morph');
        const isActive = currentGeometry.forms.includes(form);
        btn.classList.toggle('is-active', isActive);
      });

      const suggestionsHost = activeHud.querySelector('[data-hud="suggestions"]');
      if (suggestionsHost) {
        suggestionsHost.replaceChildren(...places.slice(1).map((next) => {
          const link = document.createElement('a');
          link.className = 'spw-hud-nav-link';
          link.href = next.href;
          link.textContent = next.room || next.href;
          return link;
        }));
        suggestionsHost.hidden = places.length < 2;
      }

      const matchedRoute = place
        ? { href: place.href, label: `Open ${place.room || 'that room'}` }
        : (() => {
          const known = resolveRouteForExpression(currentGeometry);
          return known ? { href: known.href, label: `Open ${known.token}` } : null;
        })();
      const routeLink = activeHud.querySelector('[data-hud="route-link"]');
      const routeLabel = activeHud.querySelector('[data-hud="route-label"]');
      if (routeLink && routeLabel) {
        if (matchedRoute) {
          routeLink.href = matchedRoute.href;
          routeLabel.textContent = matchedRoute.label;
          routeLink.hidden = false;
        } else {
          routeLink.hidden = true;
        }
      }

      // Wire search button
      const searchLabel = activeHud.querySelector('[data-hud="search-label"]');
      if (searchLabel) searchLabel.textContent = reading.root ? `Search ${reading.root}` : 'Search this line';

      const searchBtn = activeHud.querySelector('[data-hud="search-btn"]');
      if (searchBtn) {
        searchBtn.onclick = (e) => {
          e.preventDefault();
          const cleanQuery = currentGeometry.root || text.replace(/[{}\[\]()<>\s]+/g, ' ').trim();
          if (window.spwSearch?.open) {
            window.spwSearch.open({ query: cleanQuery, source: 'interactive-expression' });
          } else {
            location.href = `/search/?q=${encodeURIComponent(cleanQuery)}`;
          }
        };
      }
    }

    // Focus & Input Listeners
    paintExpressionTitle(el, el.textContent.trim(), null);
    el.addEventListener('focus', () => {
      positionHud(el);
      askLineCatalog().then(() => {
        if (activeHudTarget === el) updateHudDisplay(el);
      });
    });

    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const next = expressionPlaces(el.textContent.trim(), lineCatalog, `${location.pathname}${location.hash}`)[0]
          || resolveRouteForExpression(currentGeometry);
        if (next?.href) {
          location.href = next.href;
        } else if (window.spwSearch?.open) {
          window.spwSearch.open({ query: currentGeometry.root || el.textContent.trim(), source: 'expression-enter' });
        }
      }
    });

    el.addEventListener('input', () => {
      const val = el.textContent.trim();
      const currentStored = readStoredExpressions();
      if (val !== authored) {
        currentStored[exprKey] = val;
        el.dataset.spwEdited = 'true';
        writeDatasetValue(el, 'spwCharge', 'charged');
      } else {
        delete currentStored[exprKey];
        delete el.dataset.spwEdited;
      }
      writeStoredExpressions(currentStored);
      updateHudDisplay(el);
      scheduleHudPosition();

      // Emit event for cauldron & wonder memory
      window.dispatchEvent(new CustomEvent('spw:expression-tuned', {
        bubbles: true,
        detail: { key: exprKey, expression: val, geometry: currentGeometry },
      }));
    });

    el.addEventListener('blur', () => {
      setTimeout(() => {
        if (!document.activeElement?.closest?.('.spw-expression-hud')) {
          hideActiveHud(el);
        }
      }, 200);
    });
  });

  return () => cleanups.forEach((cleanup) => cleanup?.());
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'interactive-expression-lab',
  mount: (ctx, root) => initInteractiveExpressionLab(root instanceof Node ? root : document),
  describes: 'interactive[expression]{edit|autocomplete|compare|navigate-0d-4d} boundary geometry and dimensional HUD',
  timingArc: 'visible-expression-lab',
  effectScope: ['local-dom', 'element-state', 'floating-chrome', 'storage', 'bus'],
});

export const spwModule = SPW_MODULE_EXPORT;
