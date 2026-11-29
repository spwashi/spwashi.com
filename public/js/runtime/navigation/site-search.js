/**
 * site-search.js
 * ---------------------------------------------------------------------------
 * Structured sitewide route search over public/data/site-search-index.json.
 *
 * Spells:
 *   Ctrl/Cmd+K  → open site search
 *   Escape      → close
 *   ? (bare)    → open when not typing
 *
 * Structure:
 *   Facets: all | nest | operators | places | labs | … | terms
 *   Terms: each living term with the routes it is practiced on (index terms[])
 *   Nest groups by nestRoot (topics/, design/, …)
 *   Sigil queries (#>, ?, ^, ~, !, &, {) boost geometry matches
 *
 * Progressive hosts: [data-spw-site-search-host]
 * Triggers: [data-spw-site-search-open], window.spwSearch
 */

import { dayWindow } from '/public/js/kernel/day-seed.js';
import { ensureSiteSearchStyles } from '/public/js/kernel/deferred-styles.js';
import {
  annotateFloatingChromeElement,
  requestFloatingChromeSync,
} from '/public/js/kernel/dom-contracts.js';
import { emitSpwAction, isInputFocused } from '/public/js/kernel/shared.js';
import { bestExpressionMatch, parseExpressionQuery } from '/public/js/semantic/expression-query.js';
import { registerTermNoteRow } from '/public/js/semantic/term-note-rows.js';
import { readMicrointeractionPulseMs } from '../physics/pulse-timing.js';

const INDEX_HREF = '/public/data/site-search-index.json';
const ROOT_ATTR = 'data-spw-site-search';
const OPEN_SELECTOR = '[data-spw-site-search-open]';
const HOST_SELECTOR = '[data-spw-site-search-host]';
const MAX_RESULTS = 28;

const FACETS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'nest', label: 'Nested' },
  { id: 'frames', label: 'Frames' },
  { id: 'operators', label: 'Operators' },
  { id: 'places', label: 'Places' },
  { id: 'labs', label: 'Labs' },
  { id: 'components', label: 'Components' },
  { id: 'expressions', label: 'Expressions' },
  { id: 'pieces', label: 'Pieces' },
  { id: 'terms', label: 'Terms' },
]);

const TERM_SEARCH_PATH = '/topics/search/';
const MAX_TERM_LIST = 60;

const PIECES_HREF = '/public/data/folio-days.json';

/** Longer prefixes first so `#>` wins over `#`. Matches operator-detection.js. */
// Workbench relation: mutation, via the kernel. A hand copy of its types with search labels (tone, probe, projection); import the kernel when the table moves.
const SIGIL_ALIASES = Object.freeze({
  '#>': { motion: 'anchor', operator: 'frame', label: 'frame' },
  '#:': { motion: 'anchor', operator: 'layer', label: 'layer' },
  '#': { motion: 'anchor', operator: 'vibration', label: 'tone' },
  '?': { motion: 'collapse', operator: 'wonder', label: 'probe' },
  '^': { motion: 'lift', operator: 'integration', label: 'integration' },
  '~': { motion: 'tether', operator: 'potential', label: 'potential' },
  '!': { motion: 'discharge', operator: 'action', label: 'action' },
  '@': { motion: 'situate', operator: 'perspective', label: 'perspective' },
  '&': { motion: 'pair', operator: 'subject', label: 'subject' },
  '*': { motion: 'lift', operator: 'value', label: 'value' },
  '$': { motion: 'anchor', operator: 'substrate', label: 'substrate' },
  '%': { motion: 'collapse', operator: 'normalize', label: 'normalize' },
  '=': { motion: 'pair', operator: 'binding', label: 'binding' },
  '{': { motion: 'seal', operator: 'direction', label: 'direction' },
  '[': { motion: 'snap', operator: 'mode', label: 'mode' },
  '(': { motion: 'encapsulate', operator: 'scene', label: 'scene' },
  '.': { motion: 'anchor', operator: 'ground', label: 'ground' },
  '<': { motion: 'pair', operator: 'concept', label: 'concept' },
  '>': { motion: 'pair', operator: 'concept-edge', label: 'projection' },
});

let initialized = false;
let indexPromise = null;
let dialog = null;
let input = null;
let list = null;
let status = null;
let facetBar = null;
let lastFocus = null;
let activeIndex = -1;
let entries = [];
let facetsMeta = null;
let geometryLegend = null;
let filterText = '';
let activeFacet = 'all';
let debounceTimer = 0;
let flatResults = [];
/** concept → index term record; null until the index has loaded. */
let termsByConcept = null;

function tokenize(query = '') {
  return String(query || '')
    .toLowerCase()
    .split(/[\s/|,_-]+/)
    .map((token) => token.trim())
    .filter((token) => token.length >= 1);
}

function extractSigilHints(query = '') {
  const raw = String(query || '');
  const hints = [];
  for (const [sigil, profile] of Object.entries(SIGIL_ALIASES)) {
    if (raw.includes(sigil)) hints.push({ sigil, ...profile });
  }
  return hints;
}

/* A copy unit's key (home.reason.why.issue) is the address an editor reads
   in the inspector, the copy audit, or a .spw citation. Typed back whole it
   lands on that sentence; typed as a prefix it lands on the outermost unit
   that starts with it. */
const KEY_QUERY_RE = /^[a-z][\w-]*(?:\.[a-z][\w-]*)+\.?$/i;

export function matchUnitKey(unitHosts, query = '') {
  const typed = String(query || '').trim().toLowerCase();
  if (!unitHosts || !KEY_QUERY_RE.test(typed)) return null;
  let best = null;
  for (const key of Object.keys(unitHosts)) {
    const lower = key.toLowerCase();
    if (lower === typed) return { key, exact: true };
    if (lower.startsWith(typed) && (!best || key.length < best.key.length)) best = { key, exact: false };
  }
  return best;
}

function hasBoundaryMatch(text, token) {
  if (!text || !token) return false;
  if (text === token) return true;
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:[^a-z0-9]|$)`, 'i').test(text);
}

function passesFacet(entry, facet) {
  if (facet === 'all' || facet === 'nest') return true;
  if (facet === 'operators') return entry.kind === 'operator' || Boolean(entry.operatorSlug);
  if (facet === 'places') return entry.kind === 'place' || entry.kind === 'atlas';
  if (facet === 'labs') return entry.kind === 'lab' || entry.kind === 'play';
  if (facet === 'frames') return entry.kind === 'frame';
  if (facet === 'components') return entry.kind === 'component' || Boolean(entry.componentId);
  if (facet === 'expressions') return Array.isArray(entry.expressions) && entry.expressions.length > 0;
  if (facet === 'pieces') return entry.kind === 'piece';
  if (facet === 'terms') return entry.kind === 'term';
  return true;
}

function scoreEntry(entry, tokens, sigilHints, query = '') {
  let score = 0;
  let matchedExpression = '';
  const unit = matchUnitKey(entry.unitHosts, query);
  const matchedUnit = unit?.key || '';
  if (unit) score += unit.exact ? 260 : 120;
  const title = String(entry.title || '').toLowerCase();
  const route = String(entry.route || '').toLowerCase();
  const haystack = String(entry.haystack || '').toLowerCase();
  const routeSegments = route.split('/').filter(Boolean);
  const nestLabel = String(entry.nestLabel || '').toLowerCase();

  const handleHay = Array.isArray(entry.handles) ? entry.handles.join(' ').toLowerCase() : '';
  const operatorHay = Array.isArray(entry.operators) ? entry.operators.join(' ') : '';

  /* A frame's own handle is the most Spw-native address on the site: the
     sigil a reader sees on the page (#>collect_a_folio). Typed back, it
     should land on that frame ahead of every route that merely uses #>. */
  const queryHandle = String(query || '').trim().toLowerCase().replace(/\s+/g, '');
  if (entry.kind === 'frame' && entry.handle && queryHandle.length > 1) {
    const frameHandle = String(entry.handle).toLowerCase().replace(/\s+/g, '');
    if (frameHandle === queryHandle) score += 240;
    else if (frameHandle.startsWith(queryHandle)) score += 140;
    else if (frameHandle.replace(/^[^a-z0-9]+/, '').startsWith(queryHandle.replace(/^[^a-z0-9]+/, '')) && queryHandle.replace(/^[^a-z0-9]+/, '').length > 2) score += 90;
  }

  for (const hint of sigilHints) {
    if (entry.motion && hint.motion && entry.motion === hint.motion) score += 36;
    if (entry.operator && hint.operator && entry.operator === hint.operator) score += 32;
    if (entry.sigil && hint.sigil && entry.sigil === hint.sigil) score += 40;
    if (hint.operator && operatorHay.includes(hint.operator)) score += 24;
    if (hint.sigil && handleHay.includes(hint.sigil.toLowerCase())) score += 28;
    if (hint.label && (title.includes(hint.label) || haystack.includes(hint.label))) score += 8;
  }

  if (!tokens.length && !sigilHints.length) return { score, matchedExpression, matchedUnit };

  for (const token of tokens) {
    // Skip pure punctuation already handled as sigils
    if (SIGIL_ALIASES[token] || /^[#?^~!&{[(.$@%*=><:]+$/.test(token)) continue;

    if (title === token) score += 40;
    else if (title.startsWith(token)) score += 22;
    else if (hasBoundaryMatch(title, token)) score += 16;
    else if (title.includes(token)) score += 8;

    if (route === token || route === `/${token}/`) score += 30;
    else if (routeSegments.some((segment) => segment === token || segment.startsWith(token))) score += 18;
    else if (hasBoundaryMatch(route, token)) score += 12;
    else if (route.includes(token)) score += 5;

    if (nestLabel.includes(token)) score += 6;
    if (entry.motion === token || entry.geometry === token || entry.brace === token) score += 14;
    if (entry.kind === token) score += 10;

    if (hasBoundaryMatch(haystack, token)) score += 5;
    else if (haystack.includes(token)) score += 1;
    else if (!sigilHints.length) score -= 8;
  }

  if (entry.pageRole === 'topic-register' || entry.pageFamily === 'field-guide') score += 1;
  if (entry.kind === 'operator') score += 1;
  if (entry.kind === 'component') score += 2;

  const queryShape = parseExpressionQuery(query);
  if (queryShape.wrapped || queryShape.subject || queryShape.freeTokens.length) {
    const best = bestExpressionMatch(entry.expressions || [], queryShape);
    if (best?.hits) {
      score += Math.min(48, best.hits * 8);
      matchedExpression = best.expression;
    }
  }

  return { score, matchedExpression, matchedUnit };
}

function rankEntries(query, facet = activeFacet) {
  const tokens = tokenize(query);
  const pool = entries.filter((entry) => passesFacet(entry, facet));
  // A key that names a unit is an address, so its dots are not ground sigils.
  const isKey = pool.some((entry) => matchUnitKey(entry.unitHosts, query));
  const sigilHints = isKey ? [] : extractSigilHints(query);

  if (!tokens.length && !sigilHints.length) {
    /* Nothing typed yet: start where the reader is. The frames of the current
       route come first, in page order, then the places the site opens on. */
    const here = window.location.pathname;
    const local = facet === 'all' || facet === 'nest' || facet === 'frames'
      ? pool.filter((entry) => entry.kind === 'frame' && entry.frameOf === here)
      : [];
    const limit = facet === 'operators' || facet === 'expressions' ? 20 : 14;
    if (facet === 'pieces') {
      /* The art, starting from today's piece: the same order for every reader today, a new one tomorrow. */
      return dayWindow(pool, new Date(), Math.min(limit, pool.length), 'site-search-pieces')
        .map(({ item }) => ({ entry: item, score: 0, matchedExpression: '' }));
    }
    if (facet === 'terms') {
      return pool.slice(0, MAX_TERM_LIST).map((entry) => ({ entry, score: 0, matchedExpression: '' }));
    }
    const rest = pool.filter((entry) => !local.includes(entry) && entry.kind !== 'frame' && entry.kind !== 'piece' && entry.kind !== 'term').slice(0, Math.max(6, limit - local.length));
    return local.concat(rest).map((entry) => ({ entry, score: 0, matchedExpression: '' }));
  }

  return pool
    .map((entry) => {
      const scored = scoreEntry(entry, tokens, sigilHints, query);
      return { entry, score: scored.score, matchedExpression: scored.matchedExpression, matchedUnit: scored.matchedUnit };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.route.localeCompare(b.entry.route))
    .slice(0, MAX_RESULTS);
}

function groupByNest(ranked) {
  const groups = new Map();
  for (const row of ranked) {
    const key = row.entry.nestRoot || 'home';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  return [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
}

const PIECE_LABELS = Object.freeze({ folio: 'folios', panel: 'panel faces', prime: 'cutouts', pad: 'scratchpads' });

/** Scanned pieces as search entries: the original work carries * (value), like its provenance mark. */
function piecesToEntries(feed) {
  const pieces = Array.isArray(feed?.pieces) ? feed.pieces : [];
  return pieces.map((piece) => ({
    kind: 'piece',
    title: piece.title,
    route: piece.href,
    nestRoot: 'design',
    nestLabel: PIECE_LABELS[piece.id.split('-')[0]] || 'folios',
    sigil: '*',
    operator: 'value',
    handles: piece.handles || [],
    wonder: piece.opens ? `?${piece.opens}` : '',
    surface: 'original',
    thumb: piece.thumb,
    thumbWidth: piece.width,
    thumbHeight: piece.height,
    haystack: [piece.title, piece.alt, piece.opens, ...(piece.handles || [])].filter(Boolean).join(' '),
  }));
}

/** Where the search page opens on a term: a plain link, readable with scripts off. */
export function termSearchHref(concept = '') {
  return `${TERM_SEARCH_PATH}?q=${encodeURIComponent(String(concept || '').trim())}&facet=terms`;
}

/**
 * Index terms[] as search entries: one per concept, landing on the first
 * place it is practiced, with the rest listed beside it. No glossary: the
 * entry only says where the word lives.
 */
export function termsToEntries(terms = []) {
  return (Array.isArray(terms) ? terms : []).filter((term) => term?.concept).map((term) => {
    const places = (Array.isArray(term.routes) ? term.routes : []).filter((place) => place?.route);
    const first = places[0] || { route: termSearchHref(term.concept), hostId: null };
    const routes = [...new Set(places.map((place) => place.route))];
    return {
      kind: 'term',
      concept: term.concept,
      title: term.text || term.concept.replace(/-/g, ' '),
      route: first.route,
      anchor: first.hostId || '',
      places,
      nestRoot: 'terms',
      nestLabel: 'living terms',
      definition: term.definition || '',
      expressions: term.expression ? [term.expression] : [],
      expressionHosts: term.expression && first.hostId ? { [term.expression]: first.hostId } : {},
      haystack: [term.concept, term.concept.replace(/-/g, ' '), term.text, term.definition, term.expression, routes.join(' ')]
        .filter(Boolean).join(' ').toLowerCase(),
    };
  });
}

/**
 * How many routes practise a term, counting a partial's includers: distinct
 * routes, or a partial's reach when that is wider. With `here`, that route is
 * left out. The note row and the Terms facet both count this way.
 */
export function countPlaces(record, here = null) {
  const places = Array.isArray(record?.routes) ? record.routes : [];
  const routes = new Set(places.map((place) => place?.route).filter(Boolean)).size;
  const widest = places.reduce((most, place) => Math.max(most, Number(place?.reach) || 1), 0);
  const total = Math.max(routes, widest);
  const isHere = here !== null && places.some((place) => place?.route === here);
  return Math.max(0, total - (isHere || (here !== null && widest > routes) ? 1 : 0));
}

/** How many other routes practise a term, counting a partial's includers. */
export function countOtherPlaces(record, here = '/') {
  return countPlaces(record, here);
}

/** Each distinct route once, in index order, with the widest reach seen there. */
export function distinctPlaces(places = []) {
  const byRoute = new Map();
  for (const place of Array.isArray(places) ? places : []) {
    if (!place?.route) continue;
    const reach = Number(place.reach) || 1;
    const seen = byRoute.get(place.route);
    if (!seen) byRoute.set(place.route, { ...place, reach });
    else if (reach > seen.reach) seen.reach = reach;
  }
  return [...byRoute.values()];
}

function placeLabel(place) {
  return place.reach > 1 ? `${place.route} (+${place.reach - 1})` : place.route;
}

/** "practiced on N pages", counted the way the note row counts. */
function termPlacesMeta(entry) {
  const count = countPlaces({ routes: entry.places });
  if (!count) return '';
  return `practiced on ${count} page${count === 1 ? '' : 's'}`;
}

/**
 * The search row in a living term's note (semantic/term-note-rows.js):
 * a plain link into the terms facet, with the count of other routes only
 * when the index is already in memory. It never fetches.
 */
export const SEARCH_TERM_NOTE_ROW = Object.freeze({
  id: 'search',
  when: (ctx) => Boolean(ctx?.concept),
  render: (ctx) => {
    const href = termSearchHref(ctx.concept);
    // Not loaded, loaded without terms[], or a word the index has not met yet
    // (a stale copy, or a route it filtered): point at search, claim no count.
    const record = termsByConcept?.get(ctx.concept);
    if (!record) return { label: 'practiced on', value: 'find it in search', href };
    const others = countOtherPlaces(record, ctx.route);
    return {
      label: 'practiced on',
      value: others ? `${others} other page${others === 1 ? '' : 's'}` : 'only this page so far',
      href,
    };
  },
});

registerTermNoteRow(SEARCH_TERM_NOTE_ROW);

/** Test seam: hand the search row an index's terms[] (or null for "not loaded"). */
export function setLoadedTerms(terms) {
  termsByConcept = Array.isArray(terms) ? new Map(terms.filter((t) => t?.concept).map((t) => [t.concept, t])) : null;
}

function loadIndex() {
  if (indexPromise) return indexPromise;
  indexPromise = Promise.all([
    fetch(INDEX_HREF, { credentials: 'same-origin' }),
    // The scanned pieces, read from their sidecars; search still works when they are missing.
    fetch(PIECES_HREF, { credentials: 'same-origin' }).then((response) => (response.ok ? response.json() : null)).catch(() => null),
  ])
    .then(async ([response, piecesFeed]) => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      const payload = await response.json();
      const routes = Array.isArray(payload?.routes) ? payload.routes : [];
      const components = Array.isArray(payload?.components) ? payload.components : [];
      const frames = Array.isArray(payload?.frames) ? payload.frames : [];
      const terms = Array.isArray(payload?.terms) ? payload.terms : null;
      setLoadedTerms(terms);
      entries = routes.concat(frames, components, piecesToEntries(piecesFeed), termsToEntries(terms || []));
      facetsMeta = payload?.facets || null;
      geometryLegend = payload?.geometryLegend || null;
      return entries;
    })
    .catch((error) => {
      console.warn('[site-search] index load failed', error);
      indexPromise = null;
      entries = [];
      facetsMeta = null;
      geometryLegend = null;
      setLoadedTerms(null);
      return entries;
    });
  return indexPromise;
}

function ensureDialog() {
  if (dialog) return dialog;
  ensureSiteSearchStyles();

  dialog = document.createElement('div');
  dialog.className = 'spw-site-search';
  dialog.setAttribute(ROOT_ATTR, 'closed');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.setAttribute('aria-label', 'Search routes');
  dialog.hidden = true;

  const panel = document.createElement('div');
  panel.className = 'spw-site-search__panel';

  const header = document.createElement('div');
  header.className = 'spw-site-search__header';

  const op = document.createElement('span');
  op.className = 'spw-site-search__op';
  op.setAttribute('aria-hidden', 'true');
  op.textContent = '?[';

  input = document.createElement('input');
  input.className = 'spw-site-search__input';
  input.type = 'search';
  input.placeholder = 'A place, a frame sigil (#>collect_a_folio), or a wrap ([reading])…';
  input.setAttribute('aria-label', 'Search the site');
  input.setAttribute('aria-controls', 'spw-site-search-list');
  input.setAttribute('aria-autocomplete', 'list');
  input.autocomplete = 'off';
  input.enterKeyHint = 'search';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'spw-site-search__close';
  closeBtn.setAttribute('aria-label', 'Close search');
  closeBtn.textContent = '×';

  header.append(op, input, closeBtn);

  facetBar = document.createElement('div');
  facetBar.className = 'spw-site-search__facets';
  facetBar.setAttribute('role', 'tablist');
  facetBar.setAttribute('aria-label', 'Search structure');
  FACETS.forEach((facet) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spw-site-search__facet';
    button.dataset.facet = facet.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', facet.id === activeFacet ? 'true' : 'false');
    button.textContent = facet.label;
    button.addEventListener('click', () => {
      activeFacet = facet.id;
      syncFacetBar();
      renderResults();
      input?.focus();
    });
    facetBar.appendChild(button);
  });

  status = document.createElement('p');
  status.className = 'spw-site-search__status';
  status.id = 'spw-site-search-status';
  status.setAttribute('aria-live', 'polite');

  list = document.createElement('div');
  list.className = 'spw-site-search__list';
  list.id = 'spw-site-search-list';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Search results');

  const footer = document.createElement('div');
  footer.className = 'spw-site-search__footer';
  footer.innerHTML = [
    '<span class="spw-spell">⌘K</span> open',
    '<span class="spw-spell">esc</span> close',
    '<span class="spw-spell">#&gt;</span> frame',
    '<span class="spw-spell">[ { &lt;</span> expression',
    '<span class="spw-spell">? ^ ~</span> geometry',
    '<a href="/topics/search/">field guide</a>',
    '<a href="/topics/software/spw/">operator atlas</a>',
    '<a href="/design/experiments/balance/">brace physics</a>',
  ].join(' · ');

  panel.append(header, facetBar, status, list, footer);
  dialog.appendChild(panel);
  document.body.appendChild(dialog);

  annotateFloatingChromeElement(dialog, {
    role: 'site-search',
    island: 'search-dialog',
    tier: 'drawer',
    mutator: 'site-search',
    reason: 'site-search-open',
    stylingAxis: 'site-search',
  });

  closeBtn.addEventListener('click', () => closeSearch());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeSearch();
  });
  input.addEventListener('input', () => {
    filterText = input.value;
    scheduleRender();
  });
  input.addEventListener('keydown', handleInputKeydown);
  list.addEventListener('click', handleListClick);
  list.addEventListener('keydown', handleListKeydown);

  return dialog;
}

function syncFacetBar() {
  if (!facetBar) return;
  facetBar.querySelectorAll('.spw-site-search__facet').forEach((button) => {
    const selected = button.dataset.facet === activeFacet;
    button.setAttribute('aria-selected', selected ? 'true' : 'false');
    button.dataset.active = selected ? 'true' : 'false';
  });
}

function scheduleRender() {
  if (debounceTimer) window.clearTimeout(debounceTimer);
  debounceTimer = window.setTimeout(() => {
    debounceTimer = 0;
    renderResults();
  }, 60);
}

function geometryMeta(entry) {
  return [
    entry.sigil,
    entry.geometry,
    entry.motion ? `motion:${entry.motion}` : null,
    entry.brace ? `brace:${entry.brace}` : null,
  ].filter(Boolean).join(' · ');
}

function appendResult(container, entry, index, matchedExpression = '', matchedUnit = '') {
  const item = document.createElement('div');
  item.className = 'spw-site-search__item';
  item.setAttribute('role', 'option');
  item.id = `spw-site-search-option-${index}`;

  const hostId = (matchedUnit && entry.unitHosts?.[matchedUnit])
    || (matchedExpression && entry.expressionHosts ? entry.expressionHosts[matchedExpression] : '');
  const link = document.createElement('a');
  link.className = 'spw-site-search__result';
  link.href = hostId
    ? `${entry.route}#${hostId}`
    : entry.kind === 'term' && entry.anchor ? `${entry.route}#${entry.anchor}` : entry.route;
  link.dataset.index = String(index);
  if (entry.motion) link.dataset.spwMotion = entry.motion;
  if (entry.geometry) link.dataset.spwGeometry = entry.geometry;
  // A piece row lays out around its thumb; the operator attribute would dress it as an inline chip.
  if (entry.operator && entry.kind !== 'piece') link.dataset.spwOperator = entry.operator;
  if (index === activeIndex) {
    link.setAttribute('aria-selected', 'true');
    item.dataset.active = 'true';
  }

  const titleRow = document.createElement('span');
  titleRow.className = 'spw-site-search__title-row';

  if (entry.sigil) {
    const sigil = document.createElement('span');
    sigil.className = 'spw-site-search__sigil';
    sigil.setAttribute('aria-hidden', 'true');
    sigil.textContent = entry.sigil;
    titleRow.appendChild(sigil);
  }

  const title = document.createElement('span');
  title.className = 'spw-site-search__title';
  title.textContent = String(entry.title || '').replace(/^Spwashi\s*[•·]\s*/, '');
  titleRow.appendChild(title);

  const meta = document.createElement('span');
  meta.className = 'spw-site-search__meta';
  meta.textContent = entry.kind === 'term' ? [
    entry.concept,
    entry.definition,
    entry.expressions[0],
    termPlacesMeta(entry),
  ].filter(Boolean).join(' · ') : [
    matchedUnit,
    entry.kind === 'frame' ? (entry.handle || `#${entry.anchor}`) : (entry.nestLabel || entry.route),
    entry.kind === 'frame' ? String(entry.routeTitle || entry.frameOf || '').replace(/^Spwashi\s*[•·]\s*/, '') : entry.kind,
    entry.kind === 'frame' ? entry.regionRole || entry.region : entry.surface,
    geometryMeta(entry),
    entry.kind === 'frame' ? (entry.expressions && entry.expressions[0]) : entry.wonder,
  ].filter(Boolean).join(' · ');

  if (entry.kind === 'piece' && entry.thumb) {
    // A scanned piece shows itself beside its title; the title still names it, so the thumb is decorative.
    link.classList.add('spw-site-search__result--piece');
    const thumb = document.createElement('img');
    thumb.className = 'spw-site-search__thumb';
    thumb.src = entry.thumb;
    if (entry.thumbWidth) thumb.width = entry.thumbWidth;
    if (entry.thumbHeight) thumb.height = entry.thumbHeight;
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.decoding = 'async';
    link.appendChild(thumb);
  }
  link.append(titleRow, meta);
  item.appendChild(link);

  if (entry.kind === 'term' && distinctPlaces(entry.places).length > 1) {
    // Where else the word is practiced, as plain text: the option itself is
    // the one link, so arrow keys and Tab reach the same things.
    const places = document.createElement('span');
    places.className = 'spw-site-search__meta';
    places.textContent = distinctPlaces(entry.places).map(placeLabel).join(' · ');
    link.appendChild(places);
  }

  if (matchedExpression) {
    const expressionBtn = document.createElement('button');
    expressionBtn.type = 'button';
    expressionBtn.className = 'spw-site-search__expression';
    expressionBtn.dataset.expression = matchedExpression;
    expressionBtn.setAttribute('aria-label', `Refine search to ${matchedExpression}`);
    expressionBtn.textContent = matchedExpression;
    item.appendChild(expressionBtn);
  }

  container.appendChild(item);
}

function renderResults() {
  if (!list || !status) return;
  const ranked = rankEntries(filterText, activeFacet);
  list.replaceChildren();
  flatResults = ranked;
  activeIndex = ranked.length ? 0 : -1;

  if (!ranked.length) {
    input?.removeAttribute('aria-activedescendant');
    status.textContent = filterText.trim()
      ? `Nothing matches “${filterText.trim()}”. Try a frame sigil (#>), a nest (topics), or a wrap ([reading]).`
      : entries.length
        ? `${entries.length} places, frames, and components indexed. Type a sigil you saw on a page to go there.`
        : 'Search index unavailable.';
    return;
  }

  const sigilHints = extractSigilHints(filterText);
  const hintNote = sigilHints.length
    ? ` · geometry ${sigilHints.map((h) => h.sigil || h.motion).join(' ')}`
    : '';

  const localCount = filterText.trim() ? 0 : ranked.filter((row) => row.entry.kind === 'frame' && row.entry.frameOf === window.location.pathname).length;
  status.textContent = filterText.trim()
    ? `${ranked.length} match${ranked.length === 1 ? '' : 'es'}${hintNote}`
    : localCount
      ? `${localCount} frame${localCount === 1 ? '' : 's'} on this page, then ${ranked.length - localCount} places · facet ${activeFacet}`
      : `Showing ${ranked.length} · facet ${activeFacet}`;

  const useNest = activeFacet === 'nest' || (!filterText.trim() && activeFacet === 'all');
  let index = 0;

  if (useNest) {
    const here = window.location.pathname;
    const local = filterText.trim() ? [] : ranked.filter((row) => row.entry.kind === 'frame' && row.entry.frameOf === here);
    if (local.length) {
      const group = document.createElement('section');
      group.className = 'spw-site-search__group';
      group.setAttribute('aria-label', 'this page');
      const heading = document.createElement('h3');
      heading.className = 'spw-site-search__group-label';
      heading.textContent = `here · ${local.length}`;
      group.appendChild(heading);
      local.forEach((row) => {
        appendResult(group, row.entry, index, row.matchedExpression, row.matchedUnit);
        index += 1;
      });
      list.appendChild(group);
    }
    const groups = groupByNest(ranked.filter((row) => !local.includes(row)));
    groups.forEach(([nestRoot, rows]) => {
      const group = document.createElement('section');
      group.className = 'spw-site-search__group';
      group.setAttribute('aria-label', nestRoot);

      const heading = document.createElement('h3');
      heading.className = 'spw-site-search__group-label';
      heading.textContent = `${nestRoot} · ${rows.length}`;
      group.appendChild(heading);

      rows.forEach((row) => {
        appendResult(group, row.entry, index, row.matchedExpression, row.matchedUnit);
        index += 1;
      });
      list.appendChild(group);
    });
  } else {
    ranked.forEach((row) => {
      appendResult(list, row.entry, index, row.matchedExpression, row.matchedUnit);
      index += 1;
    });
  }

  input?.setAttribute('aria-activedescendant', activeIndex >= 0
    ? `spw-site-search-option-${activeIndex}`
    : '');
}

function setActive(index) {
  if (!list) return;
  const items = [...list.querySelectorAll('.spw-site-search__result')];
  if (!items.length) {
    activeIndex = -1;
    return;
  }
  activeIndex = Math.max(0, Math.min(items.length - 1, index));
  items.forEach((item, i) => {
    const selected = i === activeIndex;
    item.setAttribute('aria-selected', selected ? 'true' : 'false');
    item.parentElement.dataset.active = selected ? 'true' : 'false';
    if (selected) item.scrollIntoView({ block: 'nearest' });
  });
  input?.setAttribute('aria-activedescendant', `spw-site-search-option-${activeIndex}`);
}

function activateActive() {
  if (!list || activeIndex < 0) return;
  const link = list.querySelector(`.spw-site-search__result[data-index="${activeIndex}"]`);
  if (link instanceof HTMLAnchorElement) {
    emitSpwAction('@search.navigate', `Open ${link.getAttribute('href')}`);
    window.location.assign(link.href);
  }
}

function handleInputKeydown(event) {
  if (event.isComposing) return;
  if (debounceTimer && ['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
    window.clearTimeout(debounceTimer);
    debounceTimer = 0;
    renderResults();
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    setActive(activeIndex < 0 ? 0 : activeIndex + 1);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    setActive(activeIndex <= 0 ? 0 : activeIndex - 1);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    activateActive();
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    closeSearch();
  }
}

function handleListKeydown(event) {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Escape') {
    handleInputKeydown(event);
  }
}

function handleListClick(event) {
  const expressionBtn = event.target?.closest?.('button.spw-site-search__expression');
  if (expressionBtn instanceof HTMLButtonElement) {
    event.preventDefault();
    const nextQuery = expressionBtn.dataset.expression || '';
    if (!nextQuery || !input) return;
    filterText = nextQuery;
    input.value = nextQuery;
    renderResults();
    input.focus();
    emitSpwAction('@search.refine', `Expression ${nextQuery}`);
    return;
  }
  const link = event.target?.closest?.('a.spw-site-search__result');
  if (!(link instanceof HTMLAnchorElement)) return;
  emitSpwAction('@search.navigate', `Open ${link.getAttribute('href')}`);
}

function pulseOpen() {
  const html = document.documentElement;
  html.dataset.spwSiteSearch = 'open';
  html.dataset.spwSearchSelectionPulse = 'open';
  const ms = readMicrointeractionPulseMs(document);
  window.setTimeout(() => {
    if (html.dataset.spwSearchSelectionPulse === 'open') {
      delete html.dataset.spwSearchSelectionPulse;
    }
  }, ms);
}

export async function openSearch({ query = '', facet = null, source = 'api' } = {}) {
  ensureDialog();

  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  dialog.hidden = false;
  dialog.setAttribute(ROOT_ATTR, 'open');
  document.documentElement.dataset.spwSiteSearch = 'open';
  if (facet && FACETS.some((item) => item.id === facet)) activeFacet = facet;
  syncFacetBar();
  pulseOpen();
  requestFloatingChromeSync({ source: 'site-search', reason: 'open' });

  filterText = query || '';
  input.value = filterText;
  renderResults();
  if (!entries.length) status.textContent = 'Loading search…';
  input.focus();
  input.select();

  await loadIndex();
  if (!isSearchOpen()) return;
  renderResults();

  emitSpwAction('@search.open', `Site search (${source})`);
  document.dispatchEvent(new CustomEvent('spw:site-search', {
    detail: {
      state: 'open',
      source,
      query: filterText,
      facet: activeFacet,
      geometryLegend,
      facets: facetsMeta,
    },
    bubbles: true,
  }));
}

export function closeSearch({ restoreFocus = true } = {}) {
  if (!dialog) return;
  window.clearTimeout(debounceTimer);
  debounceTimer = 0;
  dialog.hidden = true;
  dialog.setAttribute(ROOT_ATTR, 'closed');
  delete document.documentElement.dataset.spwSiteSearch;
  delete document.documentElement.dataset.spwSearchSelectionPulse;
  requestFloatingChromeSync({ source: 'site-search', reason: 'close' });

  if (restoreFocus && lastFocus?.focus) {
    try { lastFocus.focus(); } catch { /* detached */ }
  }
  lastFocus = null;

  emitSpwAction('@search.close', 'Site search closed');
  document.dispatchEvent(new CustomEvent('spw:site-search', {
    detail: { state: 'closed' },
    bubbles: true,
  }));
}

export function isSearchOpen() {
  return dialog?.getAttribute(ROOT_ATTR) === 'open';
}

function hydrateHost(host) {
  if (!(host instanceof HTMLElement) || host.dataset.spwSiteSearchBound === 'true') return;
  host.dataset.spwSiteSearchBound = 'true';

  const form = host.querySelector('form');
  const hostInput = host.querySelector('input[type="search"], input[name="q"]');
  const results = host.querySelector('[data-spw-site-search-results]');
  const facetLinks = host.querySelectorAll('[data-spw-search-facet]');

  facetLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      const facet = link.getAttribute('data-spw-search-facet');
      if (!facet) return;
      event.preventDefault();
      openSearch({
        query: hostInput instanceof HTMLInputElement ? hostInput.value : '',
        facet,
        source: 'page-facet',
      });
    });
  });

  if (form instanceof HTMLFormElement) {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = hostInput instanceof HTMLInputElement ? hostInput.value : '';
      openSearch({ query: q, source: 'page-host' });
    });
  }

  if (hostInput instanceof HTMLInputElement) {
    hostInput.addEventListener('focus', () => {
      loadIndex();
    });
    hostInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        openSearch({ query: hostInput.value, source: 'page-host-key' });
      }
    });
  }

  if (results instanceof HTMLElement) {
    results.hidden = false;
    results.innerHTML = [
      '<p class="frame-note">',
      'Structured search: facets for nested places, operators, and labs. ',
      'Wrap fragments like <code>[reading]</code>, <code>home[</code>, or <code>{open</code> match authored expressions. ',
      'Sigils like <code>?[</code>, <code>#&gt;</code>, <code>^</code>, <code>~</code> boost geometry. ',
      'Press <kbd>⌘K</kbd> / <kbd>Ctrl+K</kbd> anywhere.',
      '</p>',
    ].join('');
  }

  if (host.closest('body[data-spw-page-seed="page_topics_search"]')) {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || '';
    const facet = params.get('facet') || '';
    if (q || facet) {
      if (hostInput instanceof HTMLInputElement && q) hostInput.value = q;
      openSearch({ query: q, facet: facet || null, source: 'query-param' });
    }
  }
}

function bindOpeners(root) {
  root.querySelectorAll(OPEN_SELECTOR).forEach((node) => {
    if (!(node instanceof HTMLElement) || node.dataset.spwSiteSearchOpenBound === 'true') return;
    node.dataset.spwSiteSearchOpenBound = 'true';
    node.addEventListener('click', (event) => {
      event.preventDefault();
      openSearch({ source: 'trigger' });
    });
  });
}

function onDocumentKeydown(event) {
  if (event.key === 'Escape' && isSearchOpen()) {
    event.preventDefault();
    closeSearch();
    return;
  }

  const mod = event.metaKey || event.ctrlKey;
  if (mod && (event.key === 'k' || event.key === 'K')) {
    event.preventDefault();
    if (isSearchOpen()) closeSearch();
    else openSearch({ source: 'keyboard' });
    return;
  }

  if (!mod && event.key === '?' && !isInputFocused() && !isSearchOpen()) {
    event.preventDefault();
    openSearch({ source: 'probe-key' });
  }
}

export function initSiteSearch(ctx, root) {
  if (!(root instanceof Node)) {
    root = document;
  }
  if (initialized) return () => {};
  initialized = true;

  const controller = new AbortController();
  bindOpeners(root);
  root.querySelectorAll(HOST_SELECTOR).forEach(hydrateHost);

  document.addEventListener('keydown', onDocumentKeydown, { signal: controller.signal });

  if (typeof MutationObserver === 'function') {
    const observer = new MutationObserver(() => {
      bindOpeners(root);
      root.querySelectorAll(HOST_SELECTOR).forEach(hydrateHost);
    });
    observer.observe(root.body || root.documentElement, { childList: true, subtree: true });
    controller.signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }

  window.spwSearch = {
    open: openSearch,
    close: closeSearch,
    isOpen: isSearchOpen,
    setFacet: (facet) => {
      if (FACETS.some((item) => item.id === facet)) {
        activeFacet = facet;
        syncFacetBar();
        renderResults();
      }
    },
    reload: () => {
      indexPromise = null;
      return loadIndex();
    },
  };

  controller.signal.addEventListener('abort', () => {
    closeSearch({ restoreFocus: false });
    dialog?.remove();
    dialog = null;
    input = null;
    list = null;
    status = null;
    facetBar = null;
    delete window.spwSearch;
    initialized = false;
  }, { once: true });

  return () => controller.abort();
}
