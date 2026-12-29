/**
 * Still germs: each page, region and component still as a prompt for
 * connected design. (Germ, not seed: the wander's --seed is a random seed.)
 *
 * A capture already says what a still is (prompts, captureExpression). A germ
 * also says where it sits and what it may become:
 *   within / holds  the captured subjects that contain it and that it contains
 *   kin             other stills that share its operator, seat, region voice
 *                   (harmony, tempo, canopy) or a material it owns
 *   assumes         what it relies on at capture: scripts, attributes the
 *                   runtime wrote, claimed pseudo-elements, containment, a box
 *                   that slid before it settled
 *   free            the axes that may re-stage it, named by the reality that
 *                   re-binds them (.spw/caches/design-constants-and-realities-2026-11.spw)
 *   line            one Spw line: ~subject[flow]{what it holds}<where it may go>
 *
 * Pure functions over manifest captures; the in-page read is a string the
 * capture script evaluates after the shutter.
 */

import { readFileSync } from 'node:fs';

import { WANDER_AXES, WANDER_SCRIPT_FREE_AXES, routePath, sha8 } from './visual-capture-plan.mjs';

const OPERATOR_DETECTION_URL = new URL('../../public/js/kernel/operator-detection.js', import.meta.url);

function loadOperatorAliases() {
  const source = readFileSync(OPERATOR_DETECTION_URL, 'utf8');
  const match = source.match(/const OPERATOR_TYPE_ALIASES = Object\.freeze\(\{([\s\S]*?)\}\);/);
  if (!match) return Object.freeze({});
  const body = match[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  const map = {};
  for (const entry of body.matchAll(/(?:['"]([^'"]+)['"]|([a-zA-Z0-9_-]+))\s*:\s*['"]([^'"]+)['"]/g)) {
    const key = (entry[1] || entry[2] || '').trim().toLowerCase();
    const val = (entry[3] || '').trim().toLowerCase();
    if (key && val) map[key] = val;
  }
  return Object.freeze(map);
}

export const GERM_OPERATOR_ALIASES = loadOperatorAliases();

/** Canonicalize raw data-spw-operator aliases (probe -> wonder, object -> integration, ref -> potential, address -> frame). */
export function canonicalOperatorType(raw) {
  if (!raw) return null;
  const normalized = String(raw).trim().toLowerCase();
  if (!normalized) return null;
  return GERM_OPERATOR_ALIASES[normalized] || normalized;
}

function canonicalizeOperatorCounts(operators = []) {
  const counts = new Map();
  for (const entry of operators || []) {
    const op = canonicalOperatorType(entry?.op);
    if (!op) continue;
    counts.set(op, (counts.get(op) || 0) + Number(entry?.n || 0));
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([op, n]) => ({ op, n }));
}

export const GERM_SCHEMA = 'still-germ.v0';

/** Each wander axis under the reality that re-binds it. Viewport is room. */
export const GERM_AXIS_REALITY = Object.freeze({
  colorMode: 'light',
  themePack: 'light',
  highContrast: 'light',
  forcedColors: 'light',
  paletteResonance: 'light',
  layoutTuner: 'room',
  spacingTuner: 'room',
  componentDensity: 'room',
  semanticDensity: 'reading',
  enhancement: 'reading',
  explorePosture: 'reading',
  reducedMotion: 'motion',
  interactionTuner: 'motion',
  script: 'arrival',
  displayMode: 'arrival',
});

/**
 * Kin share something a designer could carry across: the operator a subject
 * speaks in, its seat, the region voice the profiler reads (harmony, canopy,
 * tempo), or a material it owns. Chapter and liminality only tip a tie; a
 * material every subject inherits from the root says nothing.
 */
const KIN_WEIGHTS = Object.freeze({
  operator: 3, seat: 2, harmony: 2, ownMaterial: 2, canopy: 1, tempo: 1, kind: 1, chapter: 1, liminality: 1,
});
const KIN_STRONG = Object.freeze(['operator', 'seat', 'harmony', 'ownMaterial']);

/**
 * The region profiler's fallbacks (region-profiler.js): ambient when no role
 * or kind says otherwise, base tempo, and a clearing canopy under six cards.
 * A fallback is not a voice, so a germ treats it as silence; otherwise every
 * line says "clearing" and every subject is kin by canopy.
 */
const VOICE_FALLBACKS = Object.freeze({ harmony: 'ambient', tempo: 'base', canopy: 'clearing' });
const voiced = (key, value) => (value && value !== VOICE_FALLBACKS[key] ? value : null);
const KIN_LIMIT = 4;
const KIN_FLOOR = 3;

/**
 * In-page read. `routeSubjects` is every known fixture/recipe selector on this
 * route; the read names which contain the subject and which it contains. The
 * served HTML is fetched once per URL so attributes the runtime wrote can be
 * told from authored ones, and so the subject's own line is one the author wrote.
 */
export const GERM_CONTEXT_READ_EXPRESSION = `async function readGermContext(el, selector, routeSubjects) {
  const ancestry = [];
  for (let node = el.parentElement; node && node !== document.body && ancestry.length < 4; node = node.parentElement) {
    if (!node.id && !node.hasAttribute('data-spw-kind') && !node.hasAttribute('data-spw-feature')) continue;
    ancestry.push({
      tag: node.tagName.toLowerCase(),
      id: node.id || null,
      kind: node.getAttribute('data-spw-kind') || null,
      feature: node.getAttribute('data-spw-feature') || null,
      operator: node.getAttribute('data-spw-operator') || null,
    });
  }
  const within = [];
  const holds = [];
  for (const other of routeSubjects || []) {
    if (!other || other === selector) continue;
    let nodes = [];
    try { nodes = document.querySelectorAll(other); } catch { continue; }
    for (const node of nodes) {
      if (node === el) continue;
      if (node.contains(el)) { within.push(other); break; }
      if (el.contains(node)) { holds.push(other); break; }
    }
  }
  const settled = el.getAttributeNames().filter((name) => name.startsWith('data-spw-'));
  let authored = null;
  let runtimeMade = false;
  let servedTwin = null;
  try {
    const url = location.href.split('#')[0];
    const cache = window.__spwGermServed || (window.__spwGermServed = {});
    if (!cache[url]) {
      cache[url] = fetch(url, { cache: 'force-cache', credentials: 'same-origin' })
        .then((response) => (response.ok ? response.text() : ''))
        .then((html) => (html ? new DOMParser().parseFromString(html, 'text/html') : null));
    }
    const served = await cache[url];
    if (served) {
      const twin = served.querySelector(selector);
      if (twin) {
        servedTwin = twin;
        authored = twin.getAttributeNames().filter((name) => name.startsWith('data-spw-'));
      } else runtimeMade = true;
    }
  } catch { /* the served comparison is evidence, not a gate */ }
  const cs = getComputedStyle(el);
  const pseudo = ['before', 'after'].filter((part) => {
    const content = getComputedStyle(el, '::' + part).content;
    return Boolean(content) && content !== 'none' && content !== 'normal';
  });
  const materialHost = el.closest('[data-spw-metamaterial], [data-spw-base-metamaterial]');
  const materialSource = !materialHost ? null
    : materialHost === el ? 'own'
      : (materialHost === document.documentElement || materialHost === document.body) ? 'root' : 'ancestor';
  const ds = el.dataset || {};
  const voice = {
    harmony: ds.spwHarmony || null,
    tempo: ds.spwTempo || null,
    canopy: ds.spwCanopy || null,
    density: ds.spwDensity || null,
    surface: ds.spwSurface || null,
    role: ds.spwRole || null,
  };
  const spoken = new Map();
  for (const node of el.querySelectorAll('[data-spw-operator]')) {
    const op = node.getAttribute('data-spw-operator');
    if (op) spoken.set(op, (spoken.get(op) || 0) + 1);
  }
  const operators = [...spoken].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([op, n]) => ({ op, n }));
  // The site's own line for this subject: its own, else the region's around
  // it, else the first inside, read only from the served HTML, since scripts
  // also write generated lines (link-copy's nav[...]). A subject the served
  // page cannot match claims no line.
  const lineRoot = servedTwin;
  const lineHost = lineRoot
    ? (lineRoot.closest('[data-spw-semantic-expression]') || lineRoot.querySelector('[data-spw-semantic-expression]'))
    : null;
  const authoredLine = lineHost
    ? {
      text: lineHost.getAttribute('data-spw-semantic-expression'),
      from: lineHost === lineRoot ? 'self' : (lineHost.contains(lineRoot) ? 'ancestor' : 'descendant'),
      served: Boolean(servedTwin),
    }
    : null;
  return {
    ancestry,
    // Copy belongs to this host. Reference the authored unit without copying
    // its prose or inheriting another region's personal context.
    copyUnit: servedTwin?.getAttribute('data-spw-copy-unit') || null,
    // Keep the first few local choices in reading order, before runtime decoration.
    destinations: servedTwin ? [...servedTwin.querySelectorAll('a[href]')]
      .filter((link) => !link.closest('[hidden]'))
      .map((link) => ({
        operator: link.getAttribute('data-spw-operator'),
        href: link.getAttribute('href'),
        label: (link.getAttribute('aria-label') || link.textContent).trim().replace(/\\s+/g, ' ').slice(0, 120),
      }))
      .filter(({ href }) => /^(?:#.|\\/(?!\\/))/.test(href) && !href.includes('?'))
      .slice(0, 8) : [],
    authoredLine,
    within,
    holds,
    voice,
    operators,
    materialSource,
    material: materialHost
      ? (materialHost.getAttribute('data-spw-metamaterial') || materialHost.getAttribute('data-spw-base-metamaterial'))
      : null,
    assumes: {
      runtimeMade,
      written: authored ? settled.filter((name) => !authored.includes(name)) : [],
      authored: authored ? authored.length : null,
      settled: settled.length,
      pseudo,
      contain: cs.contain && cs.contain !== 'none' ? cs.contain : null,
      display: cs.display,
      geometry: { radius: cs.borderTopLeftRadius, minHeight: cs.minHeight, border: cs.borderTopWidth },
    },
  };
}`;

/** Every known subject selector, by route path, for the in-page read. */
export function routeSubjectSelectors(lists = []) {
  const byRoute = new Map();
  for (const list of lists) {
    for (const entry of list || []) {
      if (!entry?.selector || !entry?.specimenRoute) continue;
      const route = routePath(entry.specimenRoute);
      if (!byRoute.has(route)) byRoute.set(route, new Set());
      byRoute.get(route).add(entry.selector);
    }
  }
  return new Map([...byRoute].map(([route, set]) => [route, [...set]]));
}

function conditionKey(conditions = {}) {
  return Object.keys(conditions || {})
    .filter((key) => conditions[key] != null && conditions[key] !== false)
    .sort()
    .map((key) => `${key}=${conditions[key]}`)
    .join('&');
}

/**
 * <flow>/<still id>@<frame>: region/home-hook@pocket. The flow is part of the
 * id because a component fixture is captured as a region and as a component
 * under the same still id and frame.
 */
export function germIdFor(capture = {}) {
  const frame = capture.aspect || capture.viewport || 'fit';
  return `${capture.flow || 'still'}/${capture.id || capture.fixtureId || 'still'}@${frame}`;
}

/** Spw names: letters, digits and underscores. */
export function germName(value, fallback = 'still') {
  const name = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (!name) return fallback;
  return /^[0-9]/.test(name) ? `s_${name}` : name;
}

function subjectOf(capture = {}) {
  const sem = capture.semantics || {};
  const context = capture.germContext || {};
  const voice = context.voice || {};
  const operators = canonicalizeOperatorCounts(context.operators || []);
  const material = context.material || null;
  return {
    label: capture.label || capture.id || null,
    kind: sem.kind || capture.composition?.semantics?.kind || null,
    role: sem.role || voice.role || null,
    // Its own operator (canonicalized), else the one its chips and sigils speak most.
    operator: canonicalOperatorType(sem.operator) || operators[0]?.op || null,
    operators,
    feature: sem.feature || null,
    seat: capture.seat || null,
    material,
    materialSource: context.materialSource || null,
    ownMaterial: material && context.materialSource && context.materialSource !== 'root' ? material : null,
    harmony: voiced('harmony', voice.harmony),
    tempo: voiced('tempo', voice.tempo),
    canopy: voiced('canopy', voice.canopy),
    chapter: capture.chapter || null,
    liminality: capture.liminality || null,
    expression: capture.componentExpression || null,
    copyUnit: context.copyUnit || null,
    destinations: (context.destinations || []).map((link) => ({
      ...link, operator: canonicalOperatorType(link.operator),
    })),
    // A read's answer stands, even when it found no line; only a pack read
    // before germs falls back to the live attribute, which scripts may have written.
    authoredLine: capture.germContext
      ? (context.authoredLine || null)
      : (capture.componentExpression ? { text: capture.componentExpression, from: 'self' } : null),
  };
}

function scriptsAssumed(capture = {}) {
  if (capture.conditions?.script === 'off') return 'off';
  if (capture.prepare || capture.germContext?.assumes?.runtimeMade) return 'on';
  return capture.germContext?.assumes?.written?.length ? 'on' : 'either';
}

function assumesOf(capture = {}) {
  const read = capture.germContext?.assumes || null;
  return {
    scripts: scriptsAssumed(capture),
    runtimeMade: Boolean(read?.runtimeMade),
    written: read?.written || [],
    pseudo: read?.pseudo || [],
    contain: read?.contain || null,
    display: read?.display || null,
    geometry: read?.geometry || null,
    settle: capture.germContext?.boxSettle || null,
    room: capture.layoutScenarios || null,
    read: Boolean(read),
  };
}

/** The axes that may re-stage a still: unset, and meaningful for its scripts. */
export function freeAxesFor(capture = {}, { viewports = [] } = {}) {
  const held = new Set(Object.keys(capture.conditions || {}).filter((key) => capture.conditions[key] != null));
  const scriptOff = capture.conditions?.script === 'off';
  const axes = [];
  const frame = capture.viewport || null;
  const rooms = (capture.layoutScenarios?.length ? capture.layoutScenarios : viewports)
    .filter((id) => id && id !== frame);
  if (rooms.length && capture.track !== 'social') {
    axes.push({ axis: 'viewport', reality: 'room', values: [...new Set(rooms)] });
  }
  for (const [axis, def] of Object.entries(WANDER_AXES)) {
    if (held.has(axis)) continue;
    if (scriptOff && !WANDER_SCRIPT_FREE_AXES.includes(axis)) continue;
    axes.push({ axis, reality: GERM_AXIS_REALITY[axis] || 'other', values: [...def.values] });
  }
  return axes;
}

function says(axis, value) {
  if (axis === 'viewport') return `at ${value}`;
  const def = WANDER_AXES[axis];
  return def ? def.says(value) : `${axis} ${value}`;
}

/**
 * One deterministic move per germ, so a germ re-reads the same way. A still
 * cannot show motion or arrival, so the move draws from what a picture shows
 * (light, room, reading) and falls back only when nothing else is free.
 */
const STILL_REALITIES = Object.freeze(['light', 'room', 'reading']);

export function germMove(germId, free = []) {
  const pool = free.filter((entry) => STILL_REALITIES.includes(entry.reality));
  const source = pool.length ? pool : free;
  if (!source.length) return null;
  const hash = Number.parseInt(sha8(germId), 16);
  const entry = source[hash % source.length];
  const value = entry.values[Math.floor(hash / source.length) % entry.values.length];
  return { axis: entry.axis, reality: entry.reality, value, says: says(entry.axis, value) };
}

function kinScore(a, b) {
  const shared = [];
  let score = 0;
  let strong = false;
  for (const [key, weight] of Object.entries(KIN_WEIGHTS)) {
    if (a[key] && b[key] && a[key] === b[key]) {
      score += weight;
      shared.push(`${key === 'ownMaterial' ? 'material' : key}:${a[key]}`);
      if (KIN_STRONG.includes(key)) strong = true;
    }
  }
  return { score: strong ? score : 0, shared };
}

function boxContains(outer, inner) {
  if (!outer || !inner) return false;
  return outer.x <= inner.x + 1
    && outer.y <= inner.y + 1
    && outer.x + outer.width >= inner.x + inner.width - 1
    && outer.y + outer.height >= inner.y + inner.height - 1
    && (outer.width * outer.height) > (inner.width * inner.height);
}

/** a · a and b · a, b and c · a, b, c and 2 more */
function itemList(values = [], limit = 3) {
  const list = values.filter(Boolean);
  if (!list.length) return '';
  const head = list.slice(0, limit);
  const rest = list.length - head.length;
  if (rest > 0) return `${head.join(', ')} and ${rest} more`;
  if (head.length === 1) return head[0];
  return `${head.slice(0, -1).join(', ')} and ${head[head.length - 1]}`;
}

/** ~subject[flow]{held words}<where it may go> */
export function germLine(germ) {
  const body = [
    germ.subject.kind,
    germ.subject.seat,
    germ.subject.operator,
    germ.subject.harmony,
    germ.subject.canopy,
    germ.subject.ownMaterial,
    ...germ.holds.slice(0, 3).map((entry) => entry.name),
  ].filter(Boolean).map((word) => germName(word));
  const projection = [...new Set(germ.free.map((entry) => entry.reality).filter((r) => r !== 'arrival'))];
  const mode = germName(germ.flow || 'still');
  return `~${germName(germ.subjectId)}[${mode}]{${[...new Set(body)].join(', ')}}<${projection.join(', ')}>`;
}

export function germPrompts(germ) {
  const subject = germ.subject;
  const what = [subject.label, subject.kind && subject.kind !== subject.label ? `a ${subject.kind}` : null]
    .filter(Boolean).join(', ');
  const keep = [
    subject.operator && `its ${subject.operator} operator`,
    subject.seat && `its ${subject.seat} seat`,
    germ.holds.length && `what it holds (${itemList(germ.holds.map((h) => h.label))})`,
    subject.ownMaterial && `its ${subject.ownMaterial} material`,
  ].filter(Boolean);
  const voice = [
    subject.harmony && `${subject.harmony} harmony`,
    subject.tempo && `a ${subject.tempo} tempo`,
    subject.canopy && `a ${subject.canopy} canopy`,
  ].filter(Boolean);
  const restage = [
    `${what} from spwashi.com, a ${germ.flow} still at ${germ.frame}.`,
    voice.length ? `It reads with ${itemList(voice, 3)}.` : null,
    subject.authoredLine?.text ? `Its own Spw line is "${subject.authoredLine.text}".` : null,
    germ.wonder,
    keep.length ? `Keep ${itemList(keep, 4)}.` : null,
    germ.move ? `Restage it ${germ.move.axis === 'viewport' ? '' : 'with '}${germ.move.says}.` : null,
  ].filter(Boolean).join(' ');
  const connect = [
    (() => {
      // The whole-page still is the route itself, not a container to name.
      const parents = germ.within.filter((w) => !w.page);
      if (parents.length) return `It sits inside ${itemList(parents.map((w) => w.label))} on ${germ.route}.`;
      return germ.within.length ? `It sits on the ${germ.route} page.` : `It stands alone on ${germ.route}.`;
    })(),
    germ.holds.length ? `It holds ${itemList(germ.holds.map((h) => h.label))}.` : null,
    germ.kin.length
      ? `Its kin: ${itemList(germ.kin.map((k) => `${k.label} (${k.shared.join(', ')})`), 3)}.`
      : null,
    subject.destinations?.length
      ? 'Keep these paths usable: ' + subject.destinations.map(({ label, href }) => label + ' → ' + href).join(' · ')
      : null,
    'Design a variation where those relationships still read at a glance.',
  ].filter(Boolean).join(' ');
  const assumed = germ.assumes;
  const leans = [
    assumed.scripts === 'on' && (assumed.runtimeMade ? 'scripts make it' : 'scripts finish it'),
    assumed.written.length && (assumed.written.length > 4
      ? `the runtime writes ${assumed.written.length} attributes on it`
      : `the runtime writes ${itemList(assumed.written, 4)}`),
    assumed.pseudo.length && `it draws ::${assumed.pseudo.join(' and ::')}`,
    assumed.contain && `it is contained (${assumed.contain})`,
    assumed.settle?.moved && `it slid ${assumed.settle.moved}px before it settled`,
  ].filter(Boolean);
  const vary = [
    leans.length
      ? `It leans on: ${leans.join('; ')}.`
      : assumed.read ? 'It reads as served.' : 'Not read in the page; recapture to see what it leans on.',
    germ.free.length
      ? `Free to vary: ${itemList([...new Set(germ.free.map((f) => f.reality))], 6)}.`
      : 'Nothing free to vary in this frame.',
  ].join(' ');
  return {
    restage,
    connect,
    vary,
    recapture: `npm run visual:capture -- --ids=${germ.subjectId}${germ.frame ? ` --viewports=${germ.frame}` : ''}`,
  };
}

/**
 * Germs from manifest captures. `subjects` lists fixtures and recipes
 * ({ id, label, selector, specimenRoute }) so a parent can be named even when
 * this run skipped it.
 */
export function buildGerms(captures = [], { subjects = [], viewports = [] } = {}) {
  const usable = captures.filter((c) => c && c.file && (c.flow === 'page' || c.flow === 'region' || c.flow === 'component'));
  // Two fixtures on one route can each ask for the same whole-page still; it is one subject, so one germ.
  const seen = new Set();
  const unique = usable.filter((capture) => {
    const id = germIdFor(capture);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const rows = unique.map((capture) => ({
    capture,
    germId: germIdFor(capture),
    route: routePath(capture.specimenRoute),
    frameKey: `${capture.viewport || capture.aspect || ''}|${conditionKey(capture.conditions)}`,
    subject: subjectOf(capture),
  }));

  const known = new Map();
  for (const entry of subjects) {
    if (!entry?.selector || !entry?.specimenRoute) continue;
    const key = `${routePath(entry.specimenRoute)}|${entry.selector}`;
    if (!known.has(key)) known.set(key, entry);
  }

  const link = (row, selector) => {
    const twin = rows.find((other) => other !== row
      && other.route === row.route
      && other.frameKey === row.frameKey
      && other.capture.selector === selector);
    if (twin) {
      return { germId: twin.germId, name: germName(twin.capture.id), label: twin.subject.label || twin.capture.id };
    }
    const entry = known.get(`${row.route}|${selector}`);
    return { germId: null, name: germName(entry?.id || selector, 'part'), label: entry?.label || entry?.id || selector };
  };

  const germs = rows.map((row) => {
    const { capture } = row;
    const context = capture.germContext || null;
    let within = (context?.within || []).map((selector) => link(row, selector));
    let holds = (context?.holds || []).map((selector) => link(row, selector));
    if (!context && capture.clip && capture.clip.coordinateSpace !== 'viewport') {
      const sameFrame = rows.filter((other) => other !== row
        && other.route === row.route
        && other.frameKey === row.frameKey
        && other.capture.clip);
      within = sameFrame.filter((other) => boxContains(other.capture.clip, capture.clip))
        .map((other) => ({ germId: other.germId, name: germName(other.capture.id), label: other.subject.label }));
      holds = sameFrame.filter((other) => boxContains(capture.clip, other.capture.clip))
        .map((other) => ({ germId: other.germId, name: germName(other.capture.id), label: other.subject.label }));
    }
    const twins = rows
      .filter((other) => other !== row && (
        other.capture.id === capture.id
        || (capture.fixtureId && other.capture.fixtureId === capture.fixtureId)
      ))
      .map((other) => other.germId);
    const free = freeAxesFor(capture, { viewports });
    return {
      schema: GERM_SCHEMA,
      germId: row.germId,
      subjectId: capture.id,
      fixtureId: capture.fixtureId || null,
      flow: capture.flow,
      frame: capture.aspect || capture.viewport || null,
      conditions: capture.conditions || null,
      route: row.route,
      selector: capture.selector || null,
      file: capture.file,
      wonder: capture.wonder || null,
      subject: row.subject,
      ancestry: context?.ancestry || [],
      within,
      holds,
      twins,
      kin: [],
      assumes: assumesOf(capture),
      free,
      move: germMove(row.germId, free),
    };
  });

  // A whole-page still holds every captured subject on its route in its frame.
  for (const row of rows) {
    if (row.capture.flow !== 'page' || row.capture.selector) continue;
    const page = germs.find((germ) => germ.germId === row.germId);
    for (const other of rows) {
      if (other === row || other.route !== row.route || other.frameKey !== row.frameKey) continue;
      if (other.capture.flow === 'page' && !other.capture.selector) continue;
      const child = germs.find((germ) => germ.germId === other.germId);
      page.holds.push({ germId: child.germId, name: germName(other.capture.id), label: child.subject.label || other.capture.id });
      child.within.push({ germId: page.germId, name: germName(row.capture.id), label: page.subject.label || row.capture.id, page: true });
    }
  }

  for (const germ of germs) {
    const twinSet = new Set(germ.twins);
    // One kin per subject: the same frame as this germ when it was captured there.
    const bySubject = new Map();
    germs
      .filter((other) => other !== germ && !twinSet.has(other.germId) && other.subjectId !== germ.subjectId)
      .map((other) => ({ other, ...kinScore(germ.subject, other.subject) }))
      .filter((entry) => entry.score >= KIN_FLOOR)
      .forEach((entry) => {
        const held = bySubject.get(entry.other.subjectId);
        const sameFrame = entry.other.frame === germ.frame;
        if (!held || (sameFrame && held.other.frame !== germ.frame)) bySubject.set(entry.other.subjectId, entry);
      });
    germ.kin = [...bySubject.values()]
      .sort((a, b) => b.score - a.score || a.other.germId.localeCompare(b.other.germId))
      .slice(0, KIN_LIMIT)
      .map((entry) => ({
        germId: entry.other.germId,
        label: entry.other.subject.label || entry.other.subjectId,
        shared: entry.shared,
      }));
  }
  for (const germ of germs) {
    germ.line = germLine(germ);
    germ.prompts = germPrompts(germ);
  }
  return germs;
}

/** What a run of germs says about assumptions, for the audit and the pack header. */
export function summarizeGerms(germs = []) {
  const count = (fn) => germs.filter(fn).length;
  const written = new Map();
  for (const germ of germs) {
    for (const name of germ.assumes.written) written.set(name, (written.get(name) || 0) + 1);
  }
  const routes = new Map();
  for (const germ of germs) routes.set(germ.route, (routes.get(germ.route) || 0) + 1);
  return {
    germs: germs.length,
    read: count((g) => g.assumes.read),
    byFlow: Object.fromEntries(['page', 'region', 'component'].map((flow) => [flow, count((g) => g.flow === flow)])),
    scripts: {
      on: count((g) => g.assumes.scripts === 'on'),
      off: count((g) => g.assumes.scripts === 'off'),
      either: count((g) => g.assumes.scripts === 'either'),
      runtimeMade: count((g) => g.assumes.runtimeMade),
    },
    writtenBy: count((g) => g.assumes.written.length > 0),
    written: [...written].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n })),
    pseudo: count((g) => g.assumes.pseudo.length > 0),
    contained: count((g) => Boolean(g.assumes.contain)),
    material: {
      own: count((g) => g.subject.materialSource === 'own'),
      ancestor: count((g) => g.subject.materialSource === 'ancestor'),
      root: count((g) => g.subject.materialSource === 'root'),
    },
    slid: count((g) => (g.assumes.settle?.moved || 0) >= 1),
    unsettled: count((g) => g.assumes.settle && g.assumes.settle.settled === false),
    connected: {
      within: count((g) => g.within.length > 0),
      holds: count((g) => g.holds.length > 0),
      kin: count((g) => g.kin.length > 0),
      alone: count((g) => !g.within.length && !g.holds.length && !g.kin.length),
    },
    routes: [...routes].sort((a, b) => b[1] - a[1]).map(([route, n]) => ({ route, n })),
  };
}

/** The germs as one Spw file the editor can open: a line per still. */
export function formatGermsSpw(germs = [], { at = '', run = '' } = {}) {
  const lines = [
    '# Still germs — one line per page, region and component still',
    `# ${at}${run ? ` · ${run}` : ''}`,
    '# ~subject[flow]{what it holds}<the realities that may re-stage it>',
    '',
    '#>still_germs',
    '#:operation #!cache',
    '#:fixity #!experimental',
    '',
  ];
  const used = new Set();
  for (const germ of germs) {
    let name = germName(`${germ.subjectId}_${germ.frame || ''}`);
    while (used.has(name)) name = `${name}_x`;
    used.add(name);
    lines.push(`${name} = ${germ.line}  # ${germ.file}`);
  }
  return `${lines.join('\n')}\n`;
}
