/**
 * route-flow.js — single source of truth for cross-page route canonicalization
 * and paired next-step exits, shared between build templates and browser runtime.
 *
 * Pure and zero-DOM: strings in, canonical hrefs and paired { label, href }
 * exits out. Keeping one contract for build-time HTML and runtime hydration
 * prevents three recurring footguns:
 *   1. Non-canonical nav links missing trailing slashes (/about vs /about/).
 *   2. Split-brain footer "Next:" exits where label and href drift apart or
 *      drop valid same-page section anchors (#pricing, #stored-data).
 *   3. Scripts-off dishonesty where every static page points Next: to /topics/
 *      (including /topics/ itself).
 */

const ASSET_EXT_RE = /\.[a-z0-9]{2,6}$/i;
const EXTERNAL_SCHEME_RE = /^(?:https?:|mailto:|tel:|javascript:)/i;
const NOISY_HASHES = new Set(['#main-content', '#top']);

/**
 * Ensure a root-relative route pathname has a stable trailing slash.
 * Asset paths (/public/... or *.ext) stay untouched.
 */
export function normalizeRouteDirectory(pathname = '/') {
  const raw = String(pathname ?? '').trim();
  if (!raw || raw === '/') return '/';
  const collapsed = raw.startsWith('/')
    ? raw.replace(/\/{2,}/g, '/')
    : `/${raw.replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`;
  if (collapsed.startsWith('/public/') || ASSET_EXT_RE.test(collapsed)) return collapsed;
  return collapsed.endsWith('/') ? collapsed : `${collapsed}/`;
}

/**
 * Canonicalize an href for links and nav items while preserving query, hash,
 * asset paths, and external URLs untouched.
 */
export function normalizeRouteHref(rawHref = '') {
  const raw = String(rawHref ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('#') || EXTERNAL_SCHEME_RE.test(raw)) return raw;
  if (!raw.startsWith('/')) return raw;

  const hashIndex = raw.indexOf('#');
  const withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : '';

  const queryIndex = withoutHash.indexOf('?');
  const pathPart = queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash;
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : '';

  return `${normalizeRouteDirectory(pathPart)}${query}${hash}`;
}

/**
 * Parse a pipe- or comma-separated list of routes (e.g. data-spw-related-routes)
 * into canonicalized, deduped internal route hrefs.
 */
export function parseInternalRouteList(value = '') {
  const items = Array.isArray(value)
    ? value
    : String(value ?? '').split(/[|,]/);
  const seen = new Set();
  const out = [];

  for (const item of items) {
    const raw = String(item ?? '').trim();
    if (!raw || EXTERNAL_SCHEME_RE.test(raw)) continue;
    const href = normalizeRouteHref(raw);
    if (!href || !href.startsWith('/') || href.startsWith('/public/')) continue;
    if (seen.has(href)) continue;
    seen.add(href);
    out.push(href);
  }

  return out;
}

/**
 * True when `href` takes the reader somewhere meaningfully different from
 * `currentPathname`: either another route, or a named section anchor on the
 * current route (excluding #main-content / #top).
 */
export function isDistinctDestination(href = '', currentPathname = '/') {
  const normalized = normalizeRouteHref(href);
  if (!normalized || EXTERNAL_SCHEME_RE.test(normalized)) return false;

  if (normalized.startsWith('#')) {
    return normalized.length > 1 && !NOISY_HASHES.has(normalized.toLowerCase());
  }

  const hashIndex = normalized.indexOf('#');
  const withoutHash = hashIndex >= 0 ? normalized.slice(0, hashIndex) : normalized;
  const hash = hashIndex >= 0 ? normalized.slice(hashIndex) : '';
  const pathOnly = withoutHash.split('?')[0] || '/';

  const targetPath = normalizeRouteDirectory(pathOnly);
  const currentPath = normalizeRouteDirectory(currentPathname);

  if (targetPath !== currentPath) return true;
  return Boolean(hash && hash.length > 1 && !NOISY_HASHES.has(hash.toLowerCase()));
}

const KNOWN_ROUTE_LABELS = Object.freeze({
  '/': 'Home',
  '/about/': 'About Spwashi',
  '/about/work/': 'Career and practice',
  '/about/direction/': 'Where this is going',
  '/about/colophon/': 'How it is made',
  '/boonhonk/': 'The five voices',
  '/about/website/': 'How this site works',
  '/about/domains/': 'Domains & worlds',
  '/blog/': 'Field notes',
  '/cards/': 'Cards & editions',
  '/care/': 'Care interface',
  '/care/workbook/': 'Care workbook',
  '/contact/': 'Contact',
  '/coordination/': 'Coordination',
  '/curriculum/': 'Curriculum',
  '/design/': 'Design workbench',
  '/design/folios/': 'Studio folios',
  '/design/specimens/': 'Specimens',
  '/design/experiments/': 'Design experiments',
  '/membership/': 'Membership',
  '/now/': 'Studio now',
  '/play/': 'Play & games',
  '/play/rpg-wednesday/': 'RPG Wednesday',
  '/play/rpg-wednesday/character/': 'Character lab',
  '/play/rpg-wednesday/cast/': 'Town cast',
  '/play/rpg-wednesday/tropes/': 'Trope deck',
  '/play/rpg-wednesday/world/': 'Town world',
  '/play/rpg-wednesday/eggs/': 'Egg keeping',
  '/play/rpg-wednesday/keepers/': 'What kept you warm',
  '/privacy/': 'Privacy & local state',
  '/spw/': 'Spw',
  '/spw/why/': 'Why Spw',
  '/spw/forms/': 'The forms of Spw',
  '/spw/practice/': 'Spw in practice',
  '/spw/voice/': 'Voice in Spw',
  '/spw/changes/': 'How Spw changes',
  '/spw/cauldron/': 'The cauldron',
  '/rpg/story/': 'The story so far',
  '/rpg/week/': 'A week at the table',
  '/rpg/forge/': 'The forge',
  '/rpg/studio/': 'The studio',
  '/recipes/': 'Recipes',
  '/recipes/box/': 'The recipe box',
  '/recipes/plate/': 'The plate',
  '/recipes/garden/': 'The garden',
  '/recipes/season/': 'The season',
  '/recipes/table/': 'The table',
  '/recipes/pantry/': 'The pantry',
  '/recipes/mise-en-place/': 'Mise en place',
  '/research/': 'Research notes',
  '/services/': 'Services',
  '/settings/': 'Settings',
  '/settings/dials/': 'Every dial',
  '/settings/state/': 'What is on',
  '/tools/': 'Local tools',
  '/tools/spw-parser/': 'Spw literal parser',
  '/topics/': 'Browse topics',
  '/topics/software/': 'Software & Spw',
  '/topics/software/spw/': 'Spw operator atlas',
  '/topics/software/codebase/': 'A codebase that teaches',
  '/topics/math/': 'Math & visual structure',
  '/topics/craft/': 'Editorial craft',
  '/topics/film/after/': 'After the movie',
  '/topics/film/crew/': 'One shot, nine jobs',
  '/town/': 'Town atlas',
});

/** Human-readable destination label derived from a canonical internal route. */
export function labelForRoute(href = '') {
  const normalized = normalizeRouteHref(href);
  if (!normalized) return 'Browse topics';
  const [withoutHash] = normalized.split('#');
  const [pathOnly] = withoutHash.split('?');
  const dir = normalizeRouteDirectory(pathOnly);
  if (KNOWN_ROUTE_LABELS[dir]) return KNOWN_ROUTE_LABELS[dir];

  const leaf = dir.split('/').filter(Boolean).at(-1) || 'home';
  const words = leaf
    .replace(/[_-]+/g, ' ')
    .replace(/\.+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return 'Home';
  return words.map((part, idx) => (
    idx === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part
  )).join(' ');
}

function matchesPrefix(pathname, prefix) {
  const p = normalizeRouteDirectory(pathname);
  const pre = normalizeRouteDirectory(prefix);
  return p === pre || p.startsWith(pre);
}

/**
 * Paired next-exit rules. Every rule declares its label AND destination href
 * together so the promise and the landing can never drift apart.
 * Exact routes appear before their cluster fallbacks.
 */
export const ROUTE_EXITS = Object.freeze([
  Object.freeze({
    id: 'home',
    match: (p) => p === '/',
    responsibility: 'route sorter',
    label: 'Browse topics',
    href: '/topics/',
  }),
  Object.freeze({
    id: 'now',
    match: (p) => matchesPrefix(p, '/now/'),
    responsibility: 'status board',
    label: 'Support the sprint',
    href: '/services/#support',
  }),
  Object.freeze({
    id: 'services-root',
    match: (p) => p === '/services/',
    responsibility: 'commercial router',
    label: 'Compare offers',
    href: '/services/#pricing',
  }),
  Object.freeze({
    id: 'services-sub',
    match: (p) => matchesPrefix(p, '/services/'),
    responsibility: 'commercial router',
    label: 'Compare all services',
    href: '/services/#pricing',
  }),
  Object.freeze({
    id: 'cards',
    match: (p) => matchesPrefix(p, '/cards/'),
    responsibility: 'product surface',
    label: 'Browse studio folios',
    href: '/design/folios/',
  }),
  Object.freeze({
    id: 'membership',
    match: (p) => matchesPrefix(p, '/membership/'),
    responsibility: 'role model',
    label: 'Compare services & support',
    href: '/services/#support',
  }),
  Object.freeze({
    id: 'contact',
    match: (p) => matchesPrefix(p, '/contact/'),
    responsibility: 'intake fallback',
    label: 'Compare services',
    href: '/services/',
  }),
  Object.freeze({
    id: 'settings',
    match: (p) => matchesPrefix(p, '/settings/'),
    responsibility: 'performance console',
    label: 'Inspect saved data',
    href: '/settings/#stored-data',
  }),
  Object.freeze({
    id: 'about-root',
    match: (p) => p === '/about/',
    responsibility: 'kernel explanation',
    label: 'How this site works',
    href: '/about/website/',
  }),
  Object.freeze({
    id: 'about-website',
    match: (p) => p === '/about/website/',
    responsibility: 'kernel explanation',
    label: 'Explore the design workbench',
    href: '/design/',
  }),
  Object.freeze({
    id: 'about-sub',
    match: (p) => matchesPrefix(p, '/about/'),
    responsibility: 'kernel explanation',
    label: 'About Spwashi',
    href: '/about/',
  }),
  Object.freeze({
    id: 'town',
    match: (p) => matchesPrefix(p, '/town/'),
    responsibility: 'town atlas',
    label: 'Meet the cast',
    href: '/play/rpg-wednesday/cast/',
  }),
  Object.freeze({
    id: 'spw',
    match: (p) => matchesPrefix(p, '/spw/'),
    responsibility: 'language door',
    label: 'Try a line in the parser',
    href: '/tools/spw-parser/',
  }),
  Object.freeze({
    id: 'boonhonk',
    match: (p) => matchesPrefix(p, '/boonhonk/'),
    responsibility: 'voice register',
    label: 'Play the voices at a table',
    href: '/rpg/story/#rpgw-boonhonk',
  }),
  Object.freeze({
    id: 'topics-root',
    match: (p) => p === '/topics/',
    responsibility: 'atlas',
    label: 'Explore software & Spw',
    href: '/topics/software/',
  }),
  Object.freeze({
    id: 'topics-software',
    match: (p) => p === '/topics/software/',
    responsibility: 'atlas',
    label: 'Open the Spw operator atlas',
    href: '/topics/software/spw/',
  }),
  Object.freeze({
    id: 'topics-sub',
    match: (p) => matchesPrefix(p, '/topics/'),
    responsibility: 'atlas',
    label: 'Browse all topics',
    href: '/topics/',
  }),
  Object.freeze({
    id: 'play-root',
    match: (p) => p === '/play/',
    responsibility: 'experiment stage',
    label: 'Enter RPG Wednesday',
    href: '/play/rpg-wednesday/',
  }),
  Object.freeze({
    id: 'play-sub',
    match: (p) => matchesPrefix(p, '/play/'),
    responsibility: 'experiment stage',
    label: 'All play & games',
    href: '/play/',
  }),
  Object.freeze({
    id: 'design-root',
    match: (p) => p === '/design/',
    responsibility: 'design workbench',
    label: 'Browse studio folios',
    href: '/design/folios/',
  }),
  Object.freeze({
    id: 'design-sub',
    match: (p) => matchesPrefix(p, '/design/'),
    responsibility: 'design workbench',
    label: 'Design workbench',
    href: '/design/',
  }),
  Object.freeze({
    id: 'recipes-root',
    match: (p) => p === '/recipes/',
    responsibility: 'kitchen atlas',
    label: 'Explore mise en place',
    href: '/recipes/mise-en-place/',
  }),
  Object.freeze({
    id: 'recipes-sub',
    match: (p) => matchesPrefix(p, '/recipes/'),
    responsibility: 'kitchen atlas',
    label: 'All recipes',
    href: '/recipes/',
  }),
  Object.freeze({
    id: 'tools-root',
    match: (p) => p === '/tools/',
    responsibility: 'toolbench',
    label: 'Try the Spw literal parser',
    href: '/tools/spw-parser/',
  }),
  Object.freeze({
    id: 'tools-sub',
    match: (p) => matchesPrefix(p, '/tools/'),
    responsibility: 'toolbench',
    label: 'All local tools',
    href: '/tools/',
  }),
  Object.freeze({
    id: 'blog',
    match: (p) => matchesPrefix(p, '/blog/'),
    responsibility: 'field notes',
    label: 'Read what is live now',
    href: '/now/',
  }),
  Object.freeze({
    id: 'research',
    match: (p) => matchesPrefix(p, '/research/'),
    responsibility: 'evidence shelf',
    label: 'Browse topics',
    href: '/topics/',
  }),
  Object.freeze({
    id: 'curriculum',
    match: (p) => matchesPrefix(p, '/curriculum/'),
    responsibility: 'curriculum',
    label: 'Explore software & Spw',
    href: '/topics/software/',
  }),
]);

/**
 * Resolve one coherent `{ label, href, responsibility, source }` exit for a route.
 *
 * Precedence:
 *   1. Explicit authored `authoredHref` (with `authoredLabel` or derived route label).
 *   2. Paired `ROUTE_EXITS` rule matching `pathname` (always distinct from current route).
 *   3. First distinct internal route in curated `relatedRoutes`, labeled from that route.
 *   4. Guaranteed non-self fallback (`/topics/` or `/now/`).
 */
export function resolvePageNextExit({
  pathname = '/',
  authoredHref = '',
  authoredLabel = '',
  relatedRoutes = [],
} = {}) {
  const current = normalizeRouteDirectory(pathname);
  const matched = ROUTE_EXITS.find((rule) => rule.match(current)) || null;
  const responsibility = matched?.responsibility || 'route sorter';

  const explicitHref = normalizeRouteHref(authoredHref);
  if (explicitHref && isDistinctDestination(explicitHref, current)) {
    const label = String(authoredLabel ?? '').trim() || labelForRoute(explicitHref);
    return { label, href: explicitHref, responsibility, source: 'authored' };
  }

  if (matched && isDistinctDestination(matched.href, current)) {
    return {
      label: matched.label,
      href: normalizeRouteHref(matched.href),
      responsibility,
      source: `rule:${matched.id}`,
    };
  }

  const curated = parseInternalRouteList(relatedRoutes)
    .find((candidate) => isDistinctDestination(candidate, current));
  if (curated) {
    return {
      label: labelForRoute(curated),
      href: curated,
      responsibility,
      source: 'related-routes',
    };
  }

  const fallbackHref = current === '/topics/' ? '/now/' : '/topics/';
  return {
    label: labelForRoute(fallbackHref),
    href: fallbackHref,
    responsibility,
    source: 'fallback',
  };
}
