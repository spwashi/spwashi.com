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

export const GERM_SCHEMA = 'still-germ.v1';

/**
 * Registered @property dials from public/css/tokens/core.css.
 * Comparing resolved computed values against these initial values lets a germ
 * distinguish active token work from dormant defaults ripe for experimentation.
 */
export const GERM_TOKEN_DIALS = Object.freeze([
  Object.freeze({ token: '--spw-tangibility', name: 'tangibility', baseline: 0.5, probe: '0.85', cue: 'denser, tactile substrate' }),
  Object.freeze({ token: '--spw-coherence', name: 'coherence', baseline: 0.5, probe: '0.85', cue: 'tighter crystalline alignment' }),
  Object.freeze({ token: '--spw-edge-tension', name: 'edge-tension', baseline: 0, probe: '0.65', cue: 'taut frame boundary membrane' }),
  Object.freeze({ token: '--spw-accent-strength', name: 'accent-strength', baseline: 1, probe: '0.45', cue: 'quieter pigment weight' }),
  Object.freeze({ token: '--spw-depth', name: 'depth', baseline: 0, probe: '0.6', cue: 'lifted expressive register' }),
  Object.freeze({ token: '--spw-viscosity', name: 'viscosity', baseline: 0.3, probe: '0.7', cue: 'heavier settling feel' }),
  Object.freeze({ token: '--spw-field-intensity', name: 'field-intensity', baseline: 0, probe: '0.5', cue: 'ambient attention glow' }),
  Object.freeze({ token: '--spw-bias', name: 'bias', baseline: 0, probe: '0.5', cue: 'situated meaning tilt' }),
]);

/** Site vocabularies tracked for design diversity and underused-token discovery. */
export const GERM_DIVERSITY_VOCAB = Object.freeze({
  materials: Object.freeze(['paper', 'ledger', 'matte', 'field', 'bioplastic', 'glass']),
  forms: Object.freeze(['brace', 'square', 'circle', 'angle', 'block']),
  harmonies: Object.freeze(['anchored', 'measured', 'indexed', 'editorial']),
  operators: Object.freeze([
    'frame', 'wonder', 'integration', 'potential', 'perspective', 'action',
    'concept-edge', 'concept', 'mode', 'ground', 'value', 'substrate',
  ]),
});

const MATERIAL_TOKEN_CUES = Object.freeze({
  paper: '--shape-surface: 2px, crisp warm sheet',
  ledger: '--shape-surface: 0px, ruled top-accent hairline',
  matte: '--shape-surface: 5px, quiet opaque ground',
  field: '--spw-tangibility: 0.25, open porous membrane',
  bioplastic: '--shape-surface: 10px, resilient translucent shell',
  glass: '--shape-surface: 12px, frosted layered depth',
});

const FORM_TOKEN_CUES = Object.freeze({
  brace: 'enclosing { } chamber geometry',
  square: 'framed [ ] indexed specimen bounds',
  circle: 'soft ( ) scenic pill rhythm',
  angle: 'pointed < > projection edge',
  block: 'grounded structural block register',
});

const CONTRAST_LIMIT = 2;
const CONTRAST_FLOOR = 3;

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
  const climateHost = el.closest('[data-spw-climate]');
  const climateSource = !climateHost ? null
    : climateHost === el ? 'own'
      : (climateHost === document.documentElement || climateHost === document.body) ? 'root' : 'ancestor';
  const ds = el.dataset || {};
  const voice = {
    harmony: ds.spwHarmony || null,
    tempo: ds.spwTempo || null,
    canopy: ds.spwCanopy || null,
    density: ds.spwDensity || null,
    surface: ds.spwSurface || null,
    role: ds.spwRole || null,
  };
  const dialNames = [
    '--spw-tangibility', '--spw-coherence', '--spw-edge-tension', '--spw-accent-strength',
    '--spw-depth', '--spw-viscosity', '--spw-field-intensity', '--spw-bias',
  ];
  const dials = {};
  for (const name of dialNames) {
    const raw = cs.getPropertyValue(name).trim();
    if (raw) dials[name] = raw;
  }
  const tokens = {
    opColor: cs.getPropertyValue('--active-op-color').trim() || null,
    shapeSurface: cs.getPropertyValue('--shape-surface').trim() || null,
    fontFamily: cs.fontFamily || null,
    fontSize: cs.fontSize || null,
    backdropFilter: cs.backdropFilter && cs.backdropFilter !== 'none' ? cs.backdropFilter : null,
    boxShadow: cs.boxShadow && cs.boxShadow !== 'none' ? cs.boxShadow : null,
    borderStyle: cs.borderTopStyle || null,
    borderWidth: cs.borderTopWidth || null,
    dials,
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
    form: el.getAttribute('data-spw-form') || null,
    climate: climateHost ? climateHost.getAttribute('data-spw-climate') : null,
    climateSource,
    tokens,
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
  const climate = context.climate || null;
  return {
    label: capture.label || capture.id || null,
    kind: sem.kind || capture.composition?.semantics?.kind || null,
    role: sem.role || voice.role || null,
    form: sem.form || context.form || null,
    surface: voice.surface || null,
    climate,
    ownClimate: climate && context.climateSource && context.climateSource !== 'root' ? climate : null,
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

/** Classify a resolved border radius / --shape-surface value into a design shape token. */
export function classifyShapeRadius(raw) {
  if (raw == null || raw === '') return null;
  const text = String(raw).trim().toLowerCase();
  if (!text) return null;
  const pxMatch = text.match(/^([0-9]+(?:\.[0-9]+)?)px$/);
  const remMatch = text.match(/^([0-9]+(?:\.[0-9]+)?)rem$/);
  const px = pxMatch ? Number(pxMatch[1]) : remMatch ? Number(remMatch[1]) * 16 : Number.NaN;
  if (!Number.isFinite(px)) return null;
  if (px <= 0.5) return 'sharp';
  if (px <= 3.5) return 'paper';
  if (px <= 7.5) return 'crisp';
  if (px <= 15.5) return 'soft';
  return 'pill';
}

/** Classify a resolved font-family stack into a typographic voice. */
export function classifyTypeVoice(fontFamily) {
  if (!fontFamily) return null;
  const lower = String(fontFamily).toLowerCase();
  if (/\b(mono|jetbrains|fira code|sfmono|consolas|menlo|courier)\b/.test(lower)) return 'mono';
  const withoutSans = lower.replace(/sans-serif/g, '');
  if (/\b(newsreader|georgia|garamond|palatino|times|serif)\b/.test(withoutSans)) return 'serif';
  return 'sans';
}

/** Classify surface optics from backdrop-filter, shadow, and border style. */
export function classifyOptics(tokens = {}, geometry = {}) {
  if (tokens.backdropFilter && tokens.backdropFilter !== 'none') return 'frosted';
  if (tokens.boxShadow && tokens.boxShadow !== 'none') return 'shadowed';
  const style = (tokens.borderStyle || '').toLowerCase();
  const width = tokens.borderWidth || geometry?.border || '';
  const hasBorder = Boolean(width) && !/^0(?:px|rem|em)?$/.test(String(width).trim());
  if (hasBorder && (style === 'dashed' || style === 'dotted')) return 'dashed';
  if (hasBorder) return 'ruled';
  if (tokens.borderStyle || geometry?.border) return 'flat';
  return null;
}

/** Read resolved CSS token intrigue profile from a capture's germContext. */
export function tokenProfileOf(capture = {}) {
  const ctx = capture.germContext || {};
  const raw = ctx.tokens || null;
  const geometry = ctx.assumes?.geometry || null;
  const shape = classifyShapeRadius(raw?.shapeSurface || geometry?.radius);
  const typeVoice = classifyTypeVoice(raw?.fontFamily);
  const optics = raw || geometry ? classifyOptics(raw || {}, geometry || {}) : null;
  const activeDials = [];
  const dormantDials = [];
  if (raw?.dials && typeof raw.dials === 'object') {
    for (const spec of GERM_TOKEN_DIALS) {
      const valueStr = raw.dials[spec.token];
      if (valueStr == null || valueStr === '') continue;
      const numeric = Number.parseFloat(valueStr);
      if (!Number.isFinite(numeric)) continue;
      if (Math.abs(numeric - spec.baseline) >= 0.04) {
        activeDials.push({
          token: spec.token,
          name: spec.name,
          value: Math.round(numeric * 1000) / 1000,
          baseline: spec.baseline,
        });
      } else {
        dormantDials.push(spec.token);
      }
    }
  }
  return {
    read: Boolean(raw),
    opColor: raw?.opColor || null,
    shape,
    typeVoice,
    optics,
    activeDials,
    dormantDials,
  };
}

/** Canonical visual signature used to detect crowded monocultures vs. design outliers. */
export function diversitySignatureOf(subject = {}, tokens = {}) {
  const parts = [
    subject.operator && `op:${subject.operator}`,
    subject.seat && `seat:${subject.seat}`,
    subject.ownMaterial && `mat:${subject.ownMaterial}`,
    subject.form && `form:${subject.form}`,
    subject.harmony && `harm:${subject.harmony}`,
    tokens.shape && `shape:${tokens.shape}`,
    tokens.optics && `opt:${tokens.optics}`,
    tokens.typeVoice && `type:${tokens.typeVoice}`,
  ].filter(Boolean);
  if (!parts.length) return subject.kind ? `kind:${subject.kind}` : 'bare';
  return parts.join('|');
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

/**
 * Productive contrast (foil): share at least one structural bridge so the
 * comparison stays grounded, while diverging across material, form, harmony,
 * shape, optics, typography, or active @property dials.
 */
function contrastScore(a, b) {
  const bridge = [];
  let bridgeWeight = 0;
  if (a.subject.seat && b.subject.seat && a.subject.seat === b.subject.seat) {
    bridge.push(`seat:${a.subject.seat}`);
    bridgeWeight += 3;
  }
  if (a.subject.operator && b.subject.operator && a.subject.operator === b.subject.operator) {
    bridge.push(`operator:${a.subject.operator}`);
    bridgeWeight += 2;
  }
  if (a.subject.kind && b.subject.kind && a.subject.kind === b.subject.kind) {
    bridge.push(`kind:${a.subject.kind}`);
    bridgeWeight += 1;
  }
  if (!bridge.length && a.flow === b.flow && a.route !== b.route) bridge.push(`flow:${a.flow}`);
  if (!bridge.length) return { score: 0, bridge: [], diverges: [] };

  const diverges = [];
  let score = 0;
  let visualDiffs = 0;
  const matA = a.subject.ownMaterial || (a.subject.materialSource === 'root' ? 'root' : null);
  const matB = b.subject.ownMaterial || (b.subject.materialSource === 'root' ? 'root' : null);
  if (matA && matB && matA !== matB && (a.subject.ownMaterial || b.subject.ownMaterial)) {
    score += 3;
    visualDiffs += 1;
    diverges.push(`material:${matA}->${matB}`);
  }
  if (a.subject.form && b.subject.form && a.subject.form !== b.subject.form) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`form:${a.subject.form}->${b.subject.form}`);
  }
  if (a.subject.harmony && b.subject.harmony && a.subject.harmony !== b.subject.harmony) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`harmony:${a.subject.harmony}->${b.subject.harmony}`);
  }
  if (a.tokens.shape && b.tokens.shape && a.tokens.shape !== b.tokens.shape) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`shape:${a.tokens.shape}->${b.tokens.shape}`);
  }
  if (a.tokens.optics && b.tokens.optics && a.tokens.optics !== b.tokens.optics) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`optics:${a.tokens.optics}->${b.tokens.optics}`);
  }
  if (a.tokens.typeVoice && b.tokens.typeVoice && a.tokens.typeVoice !== b.tokens.typeVoice) {
    score += 1;
    visualDiffs += 1;
    diverges.push(`type:${a.tokens.typeVoice}->${b.tokens.typeVoice}`);
  }
  if (a.subject.operator && b.subject.operator && a.subject.operator !== b.subject.operator) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`operator:${a.subject.operator}->${b.subject.operator}`);
  }
  const dialsA = new Set((a.tokens.activeDials || []).map((d) => d.name));
  const dialsB = new Set((b.tokens.activeDials || []).map((d) => d.name));
  const extraB = [...dialsB].filter((name) => !dialsA.has(name));
  if (extraB.length) {
    score += 2;
    visualDiffs += 1;
    diverges.push(`dials:+${extraB[0]}`);
  }
  if (a.route !== b.route) {
    score += 1;
    diverges.push(`route:${b.route}`);
  }
  return { score: visualDiffs > 0 ? score + bridgeWeight : 0, bridge, diverges };
}

function leastUsed(vocab, counts) {
  let min = Infinity;
  for (const item of vocab) min = Math.min(min, counts.get(item) || 0);
  return vocab.filter((item) => (counts.get(item) || 0) <= min + 1);
}

function buildDiversityIndex(germs = []) {
  // Count once per distinct subjectId so multi-viewport twins do not distort scarcity.
  const bySubject = new Map();
  for (const germ of germs) {
    const prev = bySubject.get(germ.subjectId);
    if (!prev || (!prev.tokens?.read && germ.tokens?.read)) bySubject.set(germ.subjectId, germ);
  }
  const subjects = [...bySubject.values()];
  const signatures = new Map();
  const materials = new Map();
  const forms = new Map();
  const harmonies = new Map();
  const operators = new Map();
  const activeDials = new Map();
  const shapes = new Map();
  const optics = new Map();
  const typeVoices = new Map();
  let tokenReads = 0;

  for (const germ of subjects) {
    const sig = germ.signature;
    if (!signatures.has(sig)) signatures.set(sig, []);
    signatures.get(sig).push(germ.subjectId);
    if (germ.subject.ownMaterial) materials.set(germ.subject.ownMaterial, (materials.get(germ.subject.ownMaterial) || 0) + 1);
    if (germ.subject.form) forms.set(germ.subject.form, (forms.get(germ.subject.form) || 0) + 1);
    if (germ.subject.harmony) harmonies.set(germ.subject.harmony, (harmonies.get(germ.subject.harmony) || 0) + 1);
    if (germ.subject.operator) operators.set(germ.subject.operator, (operators.get(germ.subject.operator) || 0) + 1);
    if (germ.tokens?.read) tokenReads += 1;
    if (germ.tokens?.shape) shapes.set(germ.tokens.shape, (shapes.get(germ.tokens.shape) || 0) + 1);
    if (germ.tokens?.optics) optics.set(germ.tokens.optics, (optics.get(germ.tokens.optics) || 0) + 1);
    if (germ.tokens?.typeVoice) typeVoices.set(germ.tokens.typeVoice, (typeVoices.get(germ.tokens.typeVoice) || 0) + 1);
    for (const dial of germ.tokens?.activeDials || []) {
      activeDials.set(dial.token, (activeDials.get(dial.token) || 0) + 1);
    }
  }
  const dormantDials = tokenReads > 0
    ? GERM_TOKEN_DIALS.map((d) => d.token).filter((token) => !activeDials.has(token))
    : [];
  return {
    subjects: subjects.length,
    signatures,
    materials,
    forms,
    harmonies,
    operators,
    activeDials,
    dormantDials,
    tokenReads,
    shapes,
    optics,
    typeVoices,
    underused: {
      materials: leastUsed(GERM_DIVERSITY_VOCAB.materials, materials),
      forms: leastUsed(GERM_DIVERSITY_VOCAB.forms, forms),
      harmonies: leastUsed(GERM_DIVERSITY_VOCAB.harmonies, harmonies),
      operators: leastUsed(GERM_DIVERSITY_VOCAB.operators, operators),
    },
  };
}

function rarityFor(clusterSize) {
  if (clusterSize <= 1) return 'unique';
  if (clusterSize === 2) return 'rare';
  if (clusterSize <= 5) return 'common';
  return 'crowded';
}

/**
 * Deterministic token-intrigue move weighted toward what is scarce or dormant
 * in this capture pack, giving every still a concrete diversity probe.
 */
export function tokenIntrigueMove(germ, index) {
  const candidates = [];
  const subject = germ.subject || {};
  const tokens = germ.tokens || {};

  // 1. Owned material move when the subject inherits root glass or sits in a crowded cluster.
  const materialPool = (index?.underused?.materials || GERM_DIVERSITY_VOCAB.materials)
    .filter((mat) => mat !== subject.ownMaterial);
  if (!subject.ownMaterial && materialPool.length) {
    for (const mat of materialPool) {
      candidates.push({
        kind: 'material',
        token: 'data-spw-metamaterial',
        from: subject.materialSource === 'root' ? `root(${subject.material || 'glass'})` : 'inherited',
        to: mat,
        says: `claim data-spw-metamaterial="${mat}" (${MATERIAL_TOKEN_CUES[mat]})`,
      });
    }
  }

  // 2. Wake a dormant @property dial from core.css.
  const activeSet = new Set((tokens.activeDials || []).map((d) => d.token));
  const dormantPool = GERM_TOKEN_DIALS.filter((spec) => !activeSet.has(spec.token) && (
    !index?.dormantDials?.length || index.dormantDials.includes(spec.token)
  ));
  const dialSpecs = dormantPool.length ? dormantPool : GERM_TOKEN_DIALS.filter((spec) => !activeSet.has(spec.token));
  for (const spec of dialSpecs) {
    candidates.push({
      kind: 'dial',
      token: spec.token,
      from: String(spec.baseline),
      to: spec.probe,
      says: `set ${spec.token}: ${spec.probe} (from ${spec.baseline} — ${spec.cue})`,
    });
  }

  // 3. Underused data-spw-form when no form is authored.
  const formPool = (index?.underused?.forms || GERM_DIVERSITY_VOCAB.forms)
    .filter((form) => form !== subject.form);
  if (!subject.form && formPool.length) {
    for (const form of formPool) {
      candidates.push({
        kind: 'form',
        token: 'data-spw-form',
        from: 'none',
        to: form,
        says: `give it data-spw-form="${form}" (${FORM_TOKEN_CUES[form]})`,
      });
    }
  }

  if (!candidates.length) {
    const spec = GERM_TOKEN_DIALS[0];
    candidates.push({
      kind: 'dial',
      token: spec.token,
      from: String(spec.baseline),
      to: spec.probe,
      says: `test ${spec.token}: ${spec.probe} (${spec.cue})`,
    });
  }

  const hash = Number.parseInt(sha8(`${germ.germId}:diverge`), 16);
  return candidates[hash % candidates.length];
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
  const tokens = germ.tokens || {};
  const tokenBits = [
    tokens.shape && `${tokens.shape} corners`,
    tokens.optics && `${tokens.optics} optics`,
    tokens.typeVoice && `${tokens.typeVoice} voice`,
    subject.form && `${subject.form} form`,
    ...(tokens.activeDials || []).slice(0, 3).map((d) => `${d.token}: ${d.value}`),
  ].filter(Boolean);
  const intrigue = germ.intrigue || null;
  const topFoil = germ.contrast?.[0] || null;
  const rarityLine = intrigue
    ? (intrigue.rarity === 'unique'
      ? 'Its visual signature is unique in this pack — protect what sets it apart.'
      : intrigue.rarity === 'rare'
        ? `Only ${intrigue.clusterSize} subjects share this register.`
        : `${intrigue.clusterSize} subjects share this ${intrigue.rarity} register (${intrigue.signature}).`)
    : null;
  const diverge = [
    tokenBits.length
      ? `Token register: ${itemList(tokenBits, 5)}.`
      : 'Token register sits at inherited site defaults.',
    rarityLine,
    topFoil
      ? `Contrast against ${topFoil.label} (same ${topFoil.bridge.join(', ')}; diverges on ${topFoil.diverges.slice(0, 3).join(', ')}).`
      : null,
    intrigue?.tokenMove
      ? `Token move: ${intrigue.tokenMove.says}${keep.length ? `, while keeping ${itemList(keep, 3)}` : ''}.`
      : null,
  ].filter(Boolean).join(' ');
  return {
    restage,
    connect,
    vary,
    diverge,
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
    const tokens = tokenProfileOf(capture);
    const signature = diversitySignatureOf(row.subject, tokens);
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
      tokens,
      signature,
      visual: {
        hash: capture.sha256 ? String(capture.sha256).slice(0, 12) : null,
        ratio: capture.ratioLabel || null,
      },
      ancestry: context?.ancestry || [],
      within,
      holds,
      twins,
      kin: [],
      contrast: [],
      intrigue: null,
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

  const diversityIndex = buildDiversityIndex(germs);

  for (const germ of germs) {
    const twinSet = new Set(germ.twins);
    const familySet = new Set([
      ...germ.within.map((entry) => entry.germId),
      ...germ.holds.map((entry) => entry.germId),
    ].filter(Boolean));
    // One kin per subject: the same frame as this germ when it was captured there.
    const bySubject = new Map();
    const contrastBySubject = new Map();
    for (const other of germs) {
      if (other === germ || twinSet.has(other.germId) || other.subjectId === germ.subjectId) continue;
      const sameFrame = other.frame === germ.frame;

      const kin = kinScore(germ.subject, other.subject);
      if (kin.score >= KIN_FLOOR) {
        const held = bySubject.get(other.subjectId);
        if (!held || (sameFrame && held.other.frame !== germ.frame)) bySubject.set(other.subjectId, { other, ...kin });
      }

      if (!familySet.has(other.germId)) {
        const foil = contrastScore(germ, other);
        if (foil.score >= CONTRAST_FLOOR) {
          const held = contrastBySubject.get(other.subjectId);
          if (!held || (sameFrame && held.other.frame !== germ.frame)) {
            contrastBySubject.set(other.subjectId, { other, ...foil });
          }
        }
      }
    }
    germ.kin = [...bySubject.values()]
      .sort((a, b) => b.score - a.score || a.other.germId.localeCompare(b.other.germId))
      .slice(0, KIN_LIMIT)
      .map((entry) => ({
        germId: entry.other.germId,
        label: entry.other.subject.label || entry.other.subjectId,
        shared: entry.shared,
      }));
    germ.contrast = [...contrastBySubject.values()]
      .sort((a, b) => b.score - a.score || a.other.germId.localeCompare(b.other.germId))
      .slice(0, CONTRAST_LIMIT)
      .map((entry) => ({
        germId: entry.other.germId,
        label: entry.other.subject.label || entry.other.subjectId,
        bridge: entry.bridge,
        diverges: entry.diverges,
      }));
    const clusterSize = diversityIndex.signatures.get(germ.signature)?.length || 1;
    germ.intrigue = {
      signature: germ.signature,
      rarity: rarityFor(clusterSize),
      clusterSize,
      activeTokens: [
        germ.subject.ownMaterial && `material:${germ.subject.ownMaterial}`,
        germ.subject.form && `form:${germ.subject.form}`,
        germ.tokens.shape && `shape:${germ.tokens.shape}`,
        germ.tokens.optics && `optics:${germ.tokens.optics}`,
        germ.tokens.typeVoice && `type:${germ.tokens.typeVoice}`,
        ...(germ.tokens.activeDials || []).map((d) => `${d.token}=${d.value}`),
      ].filter(Boolean),
      tokenMove: tokenIntrigueMove(germ, diversityIndex),
    };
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
  const diversityIndex = buildDiversityIndex(germs);
  const rankMap = (map, keyName) => [...map]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([k, n]) => ({ [keyName]: k, n }));
  const crowdedClusters = [...diversityIndex.signatures]
    .filter(([, ids]) => ids.length >= 3)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([signature, ids]) => ({ signature, subjects: ids.length, sample: ids.slice(0, 4) }));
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
      contrast: count((g) => (g.contrast?.length || 0) > 0),
      alone: count((g) => !g.within.length && !g.holds.length && !g.kin.length),
    },
    diversity: {
      subjects: diversityIndex.subjects,
      uniqueSignatures: diversityIndex.signatures.size,
      crowdedClusters,
      outliers: germs.filter((g) => g.intrigue?.rarity === 'unique').map((g) => g.germId),
      contrasted: count((g) => (g.contrast?.length || 0) > 0),
      underused: diversityIndex.underused,
      tokens: {
        read: diversityIndex.tokenReads,
        active: rankMap(diversityIndex.activeDials, 'token'),
        dormant: diversityIndex.dormantDials,
        shapes: rankMap(diversityIndex.shapes, 'shape'),
        optics: rankMap(diversityIndex.optics, 'optics'),
        typeVoices: rankMap(diversityIndex.typeVoices, 'voice'),
      },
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
