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

/* The ids are addresses (?facet=pieces); the labels are what a reader would call the thing. */
const FACETS = Object.freeze([
  { id: 'all', label: 'All' },
  { id: 'places', label: 'Places' },
  { id: 'frames', label: 'Sections' },
  { id: 'pieces', label: 'Pictures' },
  { id: 'expressions', label: 'Lines' },
  { id: 'terms', label: 'Words' },
  { id: 'operators', label: 'Marks' },
  { id: 'labs', label: 'Labs' },
  { id: 'components', label: 'Parts' },
  { id: 'nest', label: 'By area' },
]);

const TERM_SEARCH_PATH = '/topics/search/';
const MAX_TERM_LIST = 60;

const PIECES_HREF = '/public/data/folio-days.json';
const LINES_HREF = '/public/data/spw-lines.json';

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
let loadFailed = false;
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

const NOT_PLACES = new Set(['frame', 'piece', 'term', 'line', 'component', 'operator', 'lab', 'play']);

function passesFacet(entry, facet) {
  if (facet === 'all' || facet === 'nest') return true;
  if (facet === 'operators') return entry.kind === 'operator' || Boolean(entry.operatorSlug);
  // Every page is a place, but for the ones a nearer word already names.
  if (facet === 'places') return !NOT_PLACES.has(entry.kind);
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

  /* A line typed from its start, or from the start of its word, is that line. */
  if (entry.kind === 'line' && queryHandle.length > 1) {
    const line = title.replace(/\s+/g, '');
    if (line.startsWith(queryHandle)) score += 200;
    else if (line.replace(/^[^a-z0-9]+/, '').startsWith(queryHandle)) score += 160;
    else if (line.includes(queryHandle)) score += 60;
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

/** A line answers to its own facet, or to a query written with braces; plain words look for places. */
const admits = (entry, facet, query) => passesFacet(entry, facet)
  && (entry.kind !== 'line' || facet === 'expressions' || /[[{<(]/.test(query));

/** Everything a query finds, best first, before a facet narrows it. */
function scoreAll(query) {
  const tokens = tokenize(query);
  // A key that names a unit is an address, so its dots are not ground sigils.
  const isKey = entries.some((entry) => matchUnitKey(entry.unitHosts, query));
  // A brace on the end of a word starts a line (practice[), so it is not asking for the brace itself.
  const startsLine = /[\p{L}\p{N}][[{<(]/u.test(query);
  const sigilHints = isKey || startsLine ? [] : extractSigilHints(query);
  if (!tokens.length && !sigilHints.length) return null;
  return entries
    .map((entry) => ({ entry, ...scoreEntry(entry, tokens, sigilHints, query) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.route.localeCompare(b.entry.route));
}

/** How many of what was found each facet would show. */
export function countFacets(rows, query = '') {
  return Object.fromEntries(FACETS.map(({ id }) => [id, rows.filter(({ entry }) => admits(entry, id, query)).length]));
}

/** What a facet opens on before anything is typed. */
function startingEntries(facet) {
  const pool = entries.filter((entry) => admits(entry, facet, ''));
  const asRows = (list) => list.map((entry) => ({ entry, score: 0, matchedExpression: '', matchedUnit: '' }));
  const dealt = (list, salt) => asRows(dayWindow(list, new Date(), Math.min(20, list.length), salt).map(({ item }) => item));
  // The art and the lines start from today's: the same order for every reader today, a new one tomorrow.
  if (facet === 'pieces') return dealt(pool, 'site-search-pieces');
  if (facet === 'expressions') return dealt(pool.filter((entry) => entry.kind === 'line'), 'site-search-lines');
  if (facet === 'terms') return asRows(pool.slice(0, MAX_TERM_LIST));
  // Start where the reader is: this page's sections in page order, then the places the site opens on.
  const local = facet === 'all' || facet === 'nest' || facet === 'frames'
    ? pool.filter((entry) => entry.kind === 'frame' && entry.frameOf === window.location.pathname)
    : [];
  const limit = facet === 'operators' ? 20 : 14;
  const rest = pool.filter((entry) => !local.includes(entry) && !['frame', 'piece', 'term', 'line'].includes(entry.kind));
  return asRows(local.concat(rest.slice(0, Math.max(6, limit - local.length))));
}

/** Letters apart, up to `most`; past that it only says "more". */
function lettersApart(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    if (Math.min(...next) > most) return most + 1;
    row = next;
  }
  return row[b.length];
}

/** The nearest word the site does use, for a query that found nothing. */
export function nearestWord(query, list = entries) {
  const word = String(query || '').toLowerCase().match(/[a-z]{3,}/g)?.at(-1);
  if (!word) return '';
  const most = word.length > 5 ? 2 : 1;
  let best = '';
  let least = most + 1;
  const seen = new Set([word]);
  for (const entry of list) {
    for (const candidate of `${entry.title || ''} ${entry.concept || ''}`.toLowerCase().match(/[a-z]{3,}/g) || []) {
      if (seen.has(candidate)) continue;
      seen.add(candidate);
      const apart = lettersApart(word, candidate, most);
      if (apart < least) { least = apart; best = candidate; }
    }
  }
  return best;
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

/** Lines of Spw as search entries, each landing where its page says it. A frame already answers for its own line. */
export function linesToEntries(feed, frames = []) {
  const framed = new Set(frames.flatMap((frame) => frame.expressions || []));
  return (Array.isArray(feed?.lines) ? feed.lines : []).filter((row) => row.at?.length && !framed.has(row.line)).map((row) => {
    const [route, anchor = ''] = row.at[0].split('#');
    return {
      kind: 'line',
      title: row.line,
      route,
      anchor,
      nestRoot: route.split('/')[1] || 'home',
      nestLabel: feed.rooms?.[route] || route,
      surface: row.at.length > 1 ? `said in ${row.at.length} rooms` : '',
      expressions: [row.line],
      expressionHosts: anchor ? { [row.line]: anchor } : {},
      haystack: [row.line, row.word, ...(row.holds || []), row.to].filter(Boolean).join(' ').replace(/_/g, ' '),
    };
  });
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
  loadFailed = false;
  indexPromise = Promise.all([
    fetch(INDEX_HREF, { credentials: 'same-origin' }),
    // The scanned pieces, read from their sidecars; search still works when they are missing.
    fetch(PIECES_HREF, { credentials: 'same-origin' }).then((response) => (response.ok ? response.json() : null)).catch(() => null),
    // Every line the pages say, with where. Missing, search finds the frames' own lines as it did.
    fetch(LINES_HREF, { credentials: 'same-origin' }).then((response) => (response.ok ? response.json() : null)).catch(() => null),
  ])
    .then(async ([response, piecesFeed, linesFeed]) => {
      if (!response.ok) throw new Error(`search index ${response.status}`);
      const payload = await response.json();
      const routes = Array.isArray(payload?.routes) ? payload.routes : [];
      const components = Array.isArray(payload?.components) ? payload.components : [];
      const frames = Array.isArray(payload?.frames) ? payload.frames : [];
      const terms = Array.isArray(payload?.terms) ? payload.terms : null;
      setLoadedTerms(terms);
      entries = routes.concat(frames, components, piecesToEntries(piecesFeed), termsToEntries(terms || []), linesToEntries(linesFeed, frames));
      facetsMeta = payload?.facets || null;
      geometryLegend = payload?.geometryLegend || null;
      return entries;
    })
    .catch((error) => {
      console.warn('[site-search] index load failed', error);
      loadFailed = true;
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
  input.placeholder = 'A word, a place, a line…';
  input.setAttribute('aria-label', 'Search the site');
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-expanded', 'true');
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
  facetBar.setAttribute('aria-label', 'Show only');
  FACETS.forEach((facet) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spw-site-search__facet';
    button.dataset.facet = facet.id;
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', facet.id === activeFacet ? 'true' : 'false');
    const count = document.createElement('span');
    count.className = 'spw-site-search__count';
    button.append(facet.label, count);
    button.addEventListener('click', () => {
      activeFacet = facet.id;
      renderResults();
      button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
    '<span class="spw-site-search__keys"><kbd>↑</kbd> <kbd>↓</kbd> choose <kbd>↵</kbd> open <kbd>esc</kbd> close</span>',
    '<a href="/topics/search/">What you can type</a>',
  ].join('');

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
  status.addEventListener('click', (event) => {
    const word = event.target?.closest?.('.spw-site-search__try')?.dataset.query;
    if (word) askFor(word);
  });
  list.addEventListener('click', handleListClick);
  list.addEventListener('keydown', handleListKeydown);

  return dialog;
}

/** Search again for this, as if it had been typed. */
function askFor(query) {
  filterText = query;
  input.value = query;
  renderResults();
  input.focus();
}

/** Which facet is on, and what each would show for the words typed. */
function syncFacetBar(counts = null) {
  if (!facetBar) return;
  facetBar.querySelectorAll('.spw-site-search__facet').forEach((button) => {
    const selected = button.dataset.facet === activeFacet;
    const count = counts?.[button.dataset.facet];
    button.lastElementChild.textContent = count === undefined || button.dataset.facet === 'nest' ? '' : String(count);
    button.dataset.found = count === 0 ? 'none' : '';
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

const pageName = (text) => String(text || '').replace(/^Spwashi\s*[•·]\s*/, '');
const KIND_WORDS = Object.freeze({ operator: 'mark', component: 'part', lab: 'lab', play: 'play' });

/** What a result is and where it lives, in the reader's words. */
export function resultMeta(entry, matchedUnit = '') {
  const where = String(entry.route || '').split('/').filter(Boolean).join(' / ') || 'home';
  const parts = {
    term: [entry.definition, entry.expressions?.[0], termPlacesMeta(entry)],
    line: [`in ${entry.nestLabel}`, entry.surface],
    frame: [`in ${pageName(entry.routeTitle || entry.frameOf)}`, entry.handle],
    piece: [entry.wonder, entry.nestLabel],
  }[entry.kind] || [KIND_WORDS[entry.kind], where];
  return [matchedUnit, ...parts].filter(Boolean).join(' · ');
}

/** The title with the typed words marked, as nodes. */
function markedTitle(text, query) {
  const words = [...new Set(String(query).toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) || [])];
  if (!words.length) return [text];
  return text.split(new RegExp(`(${words.join('|')})`, 'giu')).filter(Boolean).map((part) => {
    if (!words.includes(part.toLowerCase())) return part;
    const mark = document.createElement('mark');
    mark.textContent = part;
    return mark;
  });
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
  link.dataset.kind = entry.kind || '';
  item.setAttribute('aria-selected', index === activeIndex ? 'true' : 'false');
  item.dataset.active = index === activeIndex ? 'true' : 'false';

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
  title.append(...markedTitle(pageName(entry.title), filterText));
  titleRow.appendChild(title);

  const meta = document.createElement('span');
  meta.className = 'spw-site-search__meta';
  meta.textContent = resultMeta(entry, matchedUnit);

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

  if (matchedExpression && entry.kind !== 'line') {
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

const RESTING_STATUS = Object.freeze({
  pieces: 'Starting from today’s.',
  expressions: 'Starting from today’s.',
});

function sayStatus(text, tryWord = '') {
  status.replaceChildren(text);
  if (!tryWord) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'spw-site-search__try';
  button.dataset.query = tryWord;
  button.textContent = tryWord;
  status.append(' Did you mean ', button, '?');
}

function renderResults() {
  if (!list || !status) return;
  const query = filterText.trim();
  const found = scoreAll(filterText);
  const fitting = found ? found.filter(({ entry }) => admits(entry, activeFacet, filterText)) : startingEntries(activeFacet);
  const ranked = found ? fitting.slice(0, MAX_RESULTS) : fitting;
  syncFacetBar(found && entries.length ? countFacets(found, filterText) : null);
  list.replaceChildren();
  list.scrollTop = 0;
  flatResults = ranked;
  activeIndex = ranked.length ? 0 : -1;

  if (!ranked.length) {
    input?.removeAttribute('aria-activedescendant');
    if (!entries.length) sayStatus(loadFailed ? 'Search could not load. Close it and try once more.' : 'Loading search…');
    else if (found?.length) sayStatus(`Nothing here for “${query}”. The counts above say where it is.`);
    else sayStatus(`Nothing for “${query}”.`, nearestWord(query));
    return;
  }

  const localCount = found ? 0 : ranked.filter(({ entry }) => entry.kind === 'frame' && entry.frameOf === window.location.pathname).length;
  sayStatus(!found
    ? (RESTING_STATUS[activeFacet] || (localCount ? 'This page first.' : ''))
    : fitting.length > ranked.length ? `The first ${ranked.length} of ${fitting.length}` : `${fitting.length} found`);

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
    item.parentElement.setAttribute('aria-selected', selected ? 'true' : 'false');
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
    askFor(nextQuery);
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

/** With no query given, the last words typed on this page come back, selected, so typing replaces them. */
export async function openSearch({ query = null, facet = null, source = 'api' } = {}) {
  ensureDialog();

  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  dialog.hidden = false;
  dialog.setAttribute(ROOT_ATTR, 'open');
  document.documentElement.dataset.spwSiteSearch = 'open';
  if (facet && FACETS.some((item) => item.id === facet)) activeFacet = facet;
  pulseOpen();
  requestFloatingChromeSync({ source: 'site-search', reason: 'open' });

  filterText = query ?? filterText;
  input.value = filterText;
  renderResults();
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
    // Reaching for search is reason enough to fetch the index.
    for (const reach of ['pointerenter', 'pointerdown', 'focus']) node.addEventListener(reach, () => void loadIndex(), { once: true, passive: true });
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
