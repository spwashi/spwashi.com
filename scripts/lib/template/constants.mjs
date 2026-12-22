/** Shared constants, regexes, navigation items, and page-family personalities for template.mjs. */

import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
export const PARTIALS_DIR = path.join(REPO_ROOT, '_partials');

export const SPW_PAGE_RE = /<spw-page\b([^>]*?)(?:\/>|>\s*<\/spw-page>)/i;
export const SPW_INCLUDE_RE = /<spw-include\b([^>]*?)(?:\/>|>\s*<\/spw-include>)/gi;
export const SPW_SITE_HEAD_RE = /<spw-site-head\b([^>]*?)(?:\/>|>\s*<\/spw-site-head>)/gi;
export const SPW_SITE_HEADER_RE = /<spw-site-header\b([^>]*?)(?:\/>|>\s*<\/spw-site-header>)/gi;
export const SPW_SITE_FOOTER_RE = /<spw-site-footer\b([^>]*?)(?:\/>|>\s*<\/spw-site-footer>)/gi;
export const ATTR_RE = /([a-zA-Z][a-zA-Z0-9_:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s/>]+))/g;
export const VAR_RE = /\{\{\s*([a-zA-Z][a-zA-Z0-9_-]*)\s*\}\}/g;
export const HTML_OPEN_RE = /<html\b([^>]*)>/i;
export const BODY_OPEN_RE = /<body\b([^>]*)>/i;
export const HEAD_CLOSE_RE = /<\/head>/i;
export const PAGE_JSON_LD_RE = /<script\b(?=[^>]*type=["']application\/ld\+json["'])(?=[^>]*data-spw-generated=["']page["'])[^>]*>([\s\S]*?)<\/script>/i;
export const MAX_INCLUDE_DEPTH = 8;

export const PUBLIC_NAV_ITEMS = Object.freeze([
  { href: '/', label: 'Home', token: '#>home', operator: 'frame', note: 'Start here and find a nearby route.' },
  { href: '/about/', label: 'About', token: '.about', operator: 'ground', note: 'How I work and what guides the site.' },
  { href: '/topics/', label: 'Topics', token: '<topics>', operator: 'concept', note: 'Software, math, craft, design, and related notes.' },
  { href: '/play/', label: 'Play', token: '~play', operator: 'potential', note: 'RPG Wednesday, session logs, world notes, and play.' },
  { href: '/design/folios/', label: 'Art', token: '>folios', operator: 'concept-edge', note: 'Folios, images, and studio surfaces.' },
  { href: '/services/', label: 'Services', token: '@services', operator: 'perspective', note: 'Systems sprints, creator commissions, and advisory.' },
  { href: '/now/', label: 'Now', token: '!now', operator: 'action', note: 'Current sprint, asks, and live notes.' },
  { href: '/settings/', label: 'Settings', token: '=settings', operator: 'binding', note: 'Tune local reading, appearance, and saved state.' },
]);

export const PRIMARY_NAV_ITEMS = Object.freeze([
  ...PUBLIC_NAV_ITEMS,
  { href: '/design/', label: 'Design', token: '#>design', operator: 'frame', note: 'CSS, SVG, layout, and interaction studies.' },
  { href: '/topics/software/', label: 'Software', token: '<software>', operator: 'concept', note: 'Spw, parsers, renderers, and software practice.' },
  { href: '/topics/math/', label: 'Math', token: '<math>', operator: 'concept', note: 'Visual routes into mathematical structure.' },
  { href: '/tools/', label: 'Tools', token: '^tools', operator: 'integration', note: 'Local tools for profiles, prompts, budgets, and Spw.' },
  { href: '/blog/', label: 'Blog', token: '*blog', operator: 'vibration', note: 'Working notes, drafts, and public process.' },
  { href: '/about/domains/lore.land/', label: 'lore.land', token: '~lore.land', operator: 'potential', note: 'Long-form stories, ebooks, and narrative work.' },
]);

export const DERIVED_META_FIELDS = [
  { attr: 'data-spw-surface', metaName: 'spw:surface', propertyName: 'spwSurface' },
  { attr: 'data-spw-features', metaName: 'spw:features', propertyName: 'spwFeatures' },
  { attr: 'data-spw-route-family', metaName: 'spw:route-family', propertyName: 'spwRouteFamily' },
  { attr: 'data-spw-context', metaName: 'spw:context', propertyName: 'spwContext' },
  { attr: 'data-spw-wonder', metaName: 'spw:wonder', propertyName: 'spwWonder' },
  { attr: 'data-spw-page-family', metaName: 'spw:page-family', propertyName: 'spwPageFamily' },
  { attr: 'data-spw-page-modes', metaName: 'spw:page-modes', propertyName: 'spwPageModes' },
  { attr: 'data-spw-page-role', metaName: 'spw:page-role', propertyName: 'spwPageRole' },
  { attr: 'data-spw-page-seed', metaName: 'spw:page-seed', propertyName: 'spwPageSeed' },
  { attr: 'data-spw-related-routes', metaName: 'spw:related-routes', propertyName: 'spwRelatedRoutes' },
  { attr: 'data-spw-layout', metaName: 'spw:layout', propertyName: 'spwLayout' },
];

/**
 * Page-family personality defaults (layout / density / context / wonder / modes).
 * Authored body attributes always win; these only fill gaps during render.
 * Keep in sync with .spw/conventions/page-template-authoring.spw
 */
export function personality(layout, density, context, wonder, modes) {
  return Object.freeze({
    layout, density, context, wonder, modes,
  });
}

export const PAGE_FAMILY_PERSONALITY = Object.freeze({
  'kernel-atlas': personality('wide', 'balanced', 'orientation', 'orientation locality consequence', 'reading inspect collect'),
  'kernel-portrait': personality('reading', 'roomy', 'reflection', 'orientation consequence resonance', 'reading compare navigate'),
  'field-guide': personality('reading', 'roomy', 'reading', 'comparison consequence locality', 'read compare practice'),
  'operator-atlas': personality('wide', 'compact', 'analysis', 'comparison constraint locality', 'read inspect compare'),
  curriculum: personality('wide', 'compact', 'analysis', 'comparison constraint locality', 'read inspect compare build'),
  atlas: personality('atlas', 'compact', 'routing', 'orientation comparison projection', 'navigate compare collect read'),
  constellation: personality('wide', 'balanced', 'reflection', 'orientation locality consequence', 'read compare navigate'),
  campaign: personality('wide', 'balanced', 'play', 'projection resonance consequence', 'read play explore'),
  studio: personality('wide', 'balanced', 'publishing', 'texture locality consequence', 'read make compare'),
  laboratory: personality('wide', 'balanced', 'publishing', 'orientation locality consequence', 'reading inspect compose'),
  toolbench: personality('wide', 'compact', 'analysis', 'projection locality consequence', 'inspect build compare use'),
  workshop: personality('wide', 'compact', 'analysis', 'projection locality consequence', 'edit inspect export'),
  playfield: personality('wide', 'balanced', 'play', 'projection resonance consequence', 'read play explore'),
  'care-interface': personality('wide', 'roomy', 'reflection', 'translation consequence community', 'read reflect prepare share'),
  coordination: personality('wide', 'balanced', 'collaboration', 'roles circulation consequence', 'read plan join'),
  membership: personality('wide', 'roomy', 'participation', 'belonging consequence locality', 'read join support'),
  menu: personality('wide', 'balanced', 'action', 'projection consequence locality', 'read compare book contact'),
  switchboard: personality('wide', 'compact', 'routing', 'locality consequence resonance', 'navigate contact compare'),
  'proof-cards': personality('wide', 'compact', 'reference', 'locality consequence record', 'read collect support'),
  funding: personality('wide', 'balanced', 'collaboration', 'consequence locality projection', 'read support plan'),
  'runtime-observatory': personality('wide', 'compact', 'settings', 'comparison constraint locality', 'start write tune inspect'),
  policy: personality('reading', 'roomy', 'reference', 'locality consent inspectability', 'read inspect reset'),
  'kitchen-atlas': personality('wide', 'balanced', 'ritual', 'cultivation locality consequence', 'read cook practice'),
  'recipe-book': personality('reading', 'roomy', 'ritual', 'cultivation locality consequence', 'read cook practice'),
  design: personality('wide', 'compact', 'analysis', 'comparison constraint locality', 'inspect compare build'),
  'experiment-lab': personality('wide', 'compact', 'analysis', 'projection constraint locality', 'probe compare tune'),
  'practice-bed': personality('wide', 'balanced', 'play', 'projection resonance consequence', 'play practice inspect'),
  register: personality('reading', 'balanced', 'routing', 'orientation locality consequence', 'read inspect compare'),
  research: personality('wide', 'roomy', 'analysis', 'comparison consequence locality', 'read inspect compare'),
  seasonal: personality('wide', 'roomy', 'ritual', 'orientation belonging projection', 'read celebrate plan'),
  fallback: personality('reading', 'roomy', 'reference', 'locality consequence', 'read recover'),
  'topic-stub': personality('reading', 'roomy', 'reading', 'orientation locality', 'read navigate'),
  topic: personality('reading', 'roomy', 'reading', 'orientation comparison locality', 'read compare navigate'),
  'topic-hub': personality('wide', 'balanced', 'routing', 'orientation comparison projection', 'navigate compare read'),
  spec: personality('reading', 'compact', 'verification', 'comparison constraint locality', 'read inspect compare'),
  lab: personality('wide', 'compact', 'analysis', 'projection locality consequence', 'probe inspect compose'),
  // Authored families found on public leaves (keep in sync with route bodies)
  observatory: personality('wide', 'compact', 'analysis', 'orientation publication locality', 'read inspect publish'),
  roadmap: personality('wide', 'balanced', 'analysis', 'projection constraint consequence', 'read plan compare'),
  glossary: personality('reading', 'compact', 'reference', 'comparison locality orientation', 'read inspect compare'),
  chronicle: personality('reading', 'roomy', 'reading', 'memory consequence locality', 'read compare collect'),
  'folio-archive': personality('wide', 'balanced', 'reference', 'artifact memory locality', 'read inspect study share'),
  'syntax-atlas': personality('wide', 'compact', 'analysis', 'comparison constraint locality', 'read inspect compose'),
  'town-library': personality('wide', 'balanced', 'reading', 'memory locality consequence', 'read browse recall'),
});

/** spw-page var → body data-spw-* attribute (only filled when body lacks the attr). */
export const PAGE_VAR_BODY_ATTRS = Object.freeze([
  ['surface', 'data-spw-surface'],
  ['spw_surface', 'data-spw-surface'],
  ['features', 'data-spw-features'],
  ['spw_features', 'data-spw-features'],
  ['route_family', 'data-spw-route-family'],
  ['context', 'data-spw-context'],
  ['density', 'data-spw-density'],
  ['wonder', 'data-spw-wonder'],
  ['page_family', 'data-spw-page-family'],
  ['page_modes', 'data-spw-page-modes'],
  ['page_role', 'data-spw-page-role'],
  ['page_seed', 'data-spw-page-seed'],
  ['related_routes', 'data-spw-related-routes'],
  ['layout', 'data-spw-layout'],
  ['stylesheet_mode', 'data-spw-stylesheet-mode'],
  ['horizon', 'data-spw-horizon'],
  ['micro_world', 'data-spw-micro-world'],
]);
