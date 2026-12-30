/**
 * modules/services/cart-store.js
 *
 * Single owner for the shared browser cart (`spw.services.cart.v1`), selection
 * token parsing/formatting, canonical snake_case Spw identifiers, posture &
 * topical discovery mapping, live event dispatch, and badge sync.
 */
import { readJson, writeJson } from '/public/js/kernel/storage-utils.js';

export const CART_KEY = 'spw.services.cart.v1';
export const CART_CHANGE_EVENT = 'spw:cart:change';

const CREATIVE_LANES = new Set(['art', 'media']);
const TECHNICAL_LANES = new Set(['small', 'design', 'engineering', 'qa']);

const COMPANION_PAIRS = Object.freeze({
  'page-check': ['trace', 'text-link-kit', 'phone-feel'],
  trace: ['page-check', 'half-hour', 'debloat-pass'],
  'text-link-kit': ['phone-feel', 'sunlight-type', 'search-ai-ready'],
  'phone-feel': ['text-link-kit', 'sunlight-type', 'debloat-pass'],
  'sunlight-type': ['search-ai-ready', 'phone-feel', 'text-link-kit'],
  'search-ai-ready': ['sunlight-type', 'text-link-kit', 'debloat-pass'],
  'debloat-pass': ['phone-feel', 'keep-alive', 'search-ai-ready'],
  'visual-refresh': ['debloat-pass', 'text-link-kit', 'keep-alive'],
  'author-site': ['text-link-kit', 'handoff', 'signup'],
  'business-site': ['search-ai-ready', 'handoff', 'keep-alive'],
  plate: ['share-images', 'epub', 'cover'],
  cover: ['author-site', 'share-images', 'epub'],
  clip: ['caption', 'preview', 'cue-sheet'],
  diagnostic: ['hour-block', 'debloat-pass', 'search-ai-ready'],
  'ai-check': ['half-hour', 'diagnostic'],
});

/** Suggest up to `max` unpicked companion SKU ids that naturally pair with current picks. */
export function suggestCompanions(selectedIds = [], max = 3) {
  const held = new Set(selectedIds);
  if (!held.size) return [];
  const scores = new Map();
  for (const id of held) {
    for (const candidate of COMPANION_PAIRS[id] || []) {
      if (held.has(candidate)) continue;
      scores.set(candidate, (scores.get(candidate) || 0) + 1);
    }
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, max)
    .map(([id]) => id);
}

const DISCOVERY_TRAILS = Object.freeze({
  empty: Object.freeze({
    prompt: 'Explore a topic first, or add items from any page:',
    links: Object.freeze([
      { href: '/topics/entrepreneurship/', label: '?entrepreneurship' },
      { href: '/design/components/recipes/', label: '#>recipes' },
    ]),
  }),
  creative: Object.freeze({
    prompt: 'Creative posture — related studio rooms:',
    links: Object.freeze([
      { href: '/design/folios/#folio-prices', label: '*folio_shelf' },
      { href: '/topics/craft/', label: '~visual_craft' },
    ]),
  }),
  technical: Object.freeze({
    prompt: 'Technical posture — related benches:',
    links: Object.freeze([
      { href: '/design/components/recipes/', label: '#>component_recipes' },
      { href: '/research/#calibration-loops', label: '?calibration_loops' },
    ]),
  }),
  hybrid: Object.freeze({
    prompt: 'Hybrid posture — art meets systems:',
    links: Object.freeze([
      { href: '/tools/budgeting/#number-sense', label: '%number_sense' },
      { href: '/services/ecosystem/#regions', label: '~ecosystem_regions' },
    ]),
  }),
});

/** "trace:3,page-check" -> Map { trace => 3, page-check => 1 } */
export function parseSelection(text) {
  const picks = new Map();
  String(text || '').split(',').forEach((part) => {
    const match = /^([a-z0-9-]+)(?::([1-9]\d*))?$/.exec(part.trim());
    if (match) picks.set(match[1], Number(match[2] || 1));
  });
  return picks;
}

/** Map { trace => 3, page-check => 1 } -> "trace:3,page-check" */
export function formatSelection(picks) {
  return [...picks.entries()]
    .filter(([, qty]) => qty > 0)
    .map(([id, qty]) => (qty > 1 ? `${id}:${qty}` : id))
    .join(',');
}

/** Merge two token strings, summing shared item quantities. */
export function mergeCartTokens(existingText, addText) {
  const merged = parseSelection(existingText);
  for (const [id, qty] of parseSelection(addText)) {
    merged.set(id, (merged.get(id) || 0) + qty);
  }
  return formatSelection(merged);
}

/** Convert a URL/HTML kebab slug into a canonical snake_case Spw identifier. */
export function toSpwId(slug) {
  return String(slug || '').toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '');
}

// A mode names the platform. The stored SKU and quantity stay independent.
const spendModes = new Map([['tiktok_spend', 'TikTok'], ['x_spend', 'X']]);

export function cartToken(id) {
  const key = toSpwId(id);
  return spendModes.has(key) ? `spend[${spendModes.get(key)}]` : key;
}

export function spendToken(mode) {
  for (const [key, platform] of spendModes) {
    if (platform.toLowerCase() === mode.toLowerCase()) return key;
  }
  throw new Error('Choose spend[TikTok] or spend[X].');
}

/** Format a cart token string as compact, parse-clean Spw peers in company: `^cart{ page_check, fix:2 }`. */
export function cartExpression(tokens, { compact = false } = {}) {
  const picks = parseSelection(tokens);
  if (!picks.size) return '^cart[]{}';
  const items = [...picks.entries()].map(([id, qty]) => {
    const spwId = compact ? toSpwId(id) : cartToken(id);
    return qty > 1 ? `${spwId}:${qty}` : spwId;
  });
  return compact ? `^cart{${items.join(',')}}` : `^cart{ ${items.join(', ')} }`;
}

/** Parseable Spw expression for the cart's live state + posture: `.empty`, `~forming[@technical]`, `^composed[@hybrid]`. */
export function cartStateExpression(state = 'empty', posture = 'empty') {
  const base = state === 'empty' ? '.empty' : state === 'forming' ? '~forming' : '^composed';
  if (state === 'empty' || !posture || posture === 'empty') return base;
  return `${base}[@${toSpwId(posture)}]`;
}

/** Parseable Spw confirmation emitted when items land in the cart: `*added{ page_check, fix:2 }`. */
export function addedExpression(tokens) {
  const picks = parseSelection(tokens);
  if (!picks.size) return '*added{}';
  const items = [...picks.entries()].map(([id, qty]) => {
    const spwId = toSpwId(id);
    return qty > 1 ? `${spwId}:${qty}` : spwId;
  });
  return `*added{ ${items.join(', ')} }`;
}

/** Parseable Spw action annotated with a held-count scope: `!add[plate](held:2)`. */
export function heldExpression(actionLabel = '', qty = 0) {
  const clean = String(actionLabel || '').trim();
  if (!clean || qty <= 0) return clean;
  return `${clean}(held:${qty})`;
}

/** Derive regional posture from active lanes for state-machine distinction. */
export function inferPosture(lanes = []) {
  if (!lanes.length) return 'empty';
  let hasCreative = false;
  let hasTechnical = false;
  for (const lane of lanes) {
    if (CREATIVE_LANES.has(lane)) hasCreative = true;
    else if (TECHNICAL_LANES.has(lane)) hasTechnical = true;
  }
  if (hasCreative && hasTechnical) return 'hybrid';
  if (hasCreative) return 'creative';
  if (hasTechnical) return 'technical';
  return 'hybrid';
}

export function discoveryForLanes(lanes = []) {
  const posture = inferPosture(lanes);
  return { posture, ...(DISCOVERY_TRAILS[posture] || DISCOVERY_TRAILS.empty) };
}

export function totalCartUnits(picks) {
  let sum = 0;
  for (const qty of picks.values()) sum += qty;
  return sum;
}

export function readCart() {
  try {
    return parseSelection(readJson(CART_KEY, ''));
  } catch {
    return new Map();
  }
}

export function writeCart(picks) {
  const tokens = formatSelection(picks);
  let saved = false;
  try {
    saved = writeJson(CART_KEY, tokens);
  } catch {
    saved = false;
  }
  if (saved && typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
    window.dispatchEvent(new CustomEvent(CART_CHANGE_EVENT, {
      detail: {
        count: totalCartUnits(picks),
        tokens,
        expression: cartExpression(tokens),
      },
    }));
  }
  return saved;
}

export function syncCartBadges(root, picks) {
  const scope = root instanceof Document ? root : document;
  const count = totalCartUnits(picks);
  const expr = cartExpression(formatSelection(picks));
  for (const badge of scope.querySelectorAll('[data-shop-cart-count]')) {
    badge.textContent = String(count);
  }
  for (const readout of scope.querySelectorAll('[data-shop-cart-expression]')) {
    readout.textContent = expr;
  }
}
