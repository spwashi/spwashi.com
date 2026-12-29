/** Value normalizers, JSON-LD, preflight, and <spw-site-head>/<spw-site-header> renderers for template.mjs. */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  parseStylesheetMode,
  renderStylesheetLinks,
  resolveRouteStylesheets,
} from '../../typed/css-scopes.mjs';
import {
  HEAD_CLOSE_RE,
  PRIMARY_NAV_ITEMS,
  PUBLIC_NAV_ITEMS,
  REPO_ROOT,
} from './constants.mjs';
import { normalizeRouteHref } from '../../../public/js/kernel/route-flow.js';
import {
  attrEscape,
  htmlEscape,
  interpolateValue,
} from './partials.mjs';

export function escapeJsonForScript(value) {
  return JSON.stringify(value, null, 8).replace(/</g, '\\u003c');
}

export function normalizeContent(value) {
  return String(value ?? '').trim().replace(/\s+/g, ' ');
}

export function firstValue(...values) {
  for (const value of values) {
    const normalized = normalizeContent(value);
    if (normalized) return normalized;
  }
  return '';
}

function splitList(value = '') {
  return String(value)
    .split(/[|,]/)
    .map((item) => normalizeContent(item))
    .filter(Boolean);
}

/**
 * Space/pipe/comma token lists for wonder, features, route-family, modes.
 * Lowercases, collapses whitespace, dedupes preserving first-seen order.
 */
export function normalizeTokenList(value = '', { separator = ' ' } = {}) {
  const seen = new Set();
  const out = [];
  for (const raw of String(value || '').split(/[\s|,]+/)) {
    const token = normalizeContent(raw).toLowerCase();
    if (!token || seen.has(token)) continue;
    // Prefer kebab-case for multi-word tokens already using hyphens
    const normalized = token.replace(/_+/g, '-');
    if (seen.has(normalized)) continue;
    seen.add(token);
    seen.add(normalized);
    out.push(normalized);
  }
  return out.join(separator);
}

/**
 * Related routes: site paths get a trailing slash; absolute external URLs pass through.
 * Pipe-separated; first-seen order; empty segments dropped.
 */
export function normalizeRelatedRoutes(value = '') {
  return String(value || '')
    .split('|')
    .map((item) => {
      const raw = normalizeContent(item);
      if (!raw) return '';
      if (/^https?:\/\//i.test(raw)) {
        try {
          const url = new URL(raw);
          // External hosts keep full origin; site host normalizes to path-only.
          if (url.hostname === 'spwashi.com' || url.hostname === 'www.spwashi.com') {
            return ensureTrailingSlash(url.pathname || '/');
          }
          return url.href;
        } catch {
          return raw;
        }
      }
      return normalizeUrlPath(raw);
    })
    .filter(Boolean)
    .filter((pathValue, index, all) => all.indexOf(pathValue) === index)
    .join('|');
}

function ensureTrailingSlash(pathname = '/') {
  const pathValue = pathname || '/';
  if (pathValue === '/') return '/';
  return pathValue.endsWith('/') ? pathValue : `${pathValue}/`;
}

export function normalizePageFamily(value = '') {
  return normalizeContent(value).toLowerCase().replace(/[_\s]+/g, '-');
}

function splitLines(value = '') {
  return String(value)
    .split('|')
    .map((item) => normalizeContent(item))
    .filter(Boolean);
}

function parseKeyedList(value = '') {
  return splitLines(value)
    .map((item) => {
      const separatorIndex = item.indexOf(':');
      if (separatorIndex < 0) return null;
      const key = normalizeContent(item.slice(0, separatorIndex));
      const content = normalizeContent(item.slice(separatorIndex + 1));
      if (!key || !content) return null;
      return { key, content };
    })
    .filter(Boolean);
}

export function normalizeUrlPath(value = '') {
  const normalized = normalizeContent(value);
  if (!normalized) return '';

  try {
    const pathname = new URL(normalized, 'https://spwashi.com').pathname || '/';
    return ensureTrailingSlash(pathname.replace(/\/{2,}/g, '/'));
  } catch {
    const pathValue = normalized.startsWith('/') ? normalized : `/${normalized}`;
    return ensureTrailingSlash(pathValue.replace(/\/{2,}/g, '/'));
  }
}

export function normalizeLocaleCode(value = '') {
  return normalizeContent(value).replace(/_/g, '-');
}

export function localeToOgLocale(value = '') {
  const locale = normalizeLocaleCode(value);
  if (!locale) return '';
  if (locale.toLowerCase() === 'en') return 'en_US';
  return locale.replace(/-/g, '_');
}

export function mergeScopeVars(scopeVars, rawAttrs, warnings) {
  const attrs = {};
  for (const [k, v] of Object.entries(rawAttrs)) {
    attrs[k] = interpolateValue(v, scopeVars, warnings);
  }
  return { ...scopeVars, ...attrs };
}

function renderExtraStyles(value = '') {
  return splitList(value)
    .map((href) => `    <link href="${attrEscape(href)}" rel="stylesheet" />`)
    .join('\n');
}

function renderExtraScripts(value = '') {
  return splitList(value)
    .map((src) => `    <script src="${attrEscape(src)}" type="module"></script>`)
    .join('\n');
}

export function isOff(value = '') {
  return /^(?:0|false|no|off)$/i.test(normalizeContent(value));
}

function renderPreconnectLinks(value = '') {
  return splitList(value)
    .map((href) => {
      const needsCrossorigin = /\/\/fonts\.gstatic\.com(?:\/|$)/i.test(href);
      const crossorigin = needsCrossorigin ? ' crossorigin' : '';
      return `    <link href="${attrEscape(href)}" rel="preconnect"${crossorigin} />`;
    })
    .join('\n');
}

const SPECULATION_RULES = Object.freeze({
  prefetch: [{
    where: {
      and: [
        { href_matches: '/*' },
        { not: { href_matches: '/public/*' } },
        { not: { selector_matches: '[download], [target="_blank"], [rel~="nofollow"]' } },
      ],
    },
    eagerness: 'moderate',
  }],
});

function renderSpeculationRules() {
  return `    <script type="speculationrules">${JSON.stringify(SPECULATION_RULES)}</script>`;
}

function renderModulePreloadLinks(value = '') {
  return splitList(value)
    .map((href) => `    <link href="${attrEscape(href)}" rel="modulepreload" />`)
    .join('\n');
}

/**
 * The body face. `reset/base.css` sets body text in --site-mono-font, which is
 * JetBrains Mono unless a reader picks another; its latin file is only found
 * once core.css has downloaded and parsed. Preloading it starts that fetch
 * with the stylesheets, so text swaps from the fallback sooner. The href and
 * crossorigin must match the `@font-face` in `tokens/fonts.css` exactly, or
 * the browser fetches the file twice.
 */
const BODY_FONT_PRELOAD_HREF = '/public/fonts/jetbrains-mono-latin.woff2';

function renderBodyFontPreload() {
  return `    <link href="${BODY_FONT_PRELOAD_HREF}" rel="preload" as="font" type="font/woff2" crossorigin />`;
}

function renderAnalyticsScript(vars) {
  const engine = firstValue(vars.analytics_engine, vars.analytics, vars.head_analytics, 'none').toLowerCase();
  if (!engine || isOff(engine) || engine === 'none') return '';

  const src = firstValue(vars.analytics_src, vars.analytics_script_src);
  if (!src) return '';

  const attrs = [
    `src="${attrEscape(src)}"`,
    'defer',
    `data-spw-analytics-engine="${attrEscape(engine)}"`,
  ];

  const site = firstValue(vars.analytics_site, vars.analytics_domain);
  if (site) attrs.push(`data-site="${attrEscape(site)}"`);

  return `    <script ${attrs.join(' ')}></script>`;
}

const PREPAINT_SOURCE_PATH = path.join(REPO_ROOT, 'public/js/runtime/arrival/prepaint-state.js');

// Read the zero-dep preflight IIFE once and inline it into the head. Inlining
// (rather than <script src>) removes a render-blocking network round-trip for a
// script that must execute before first paint — so the saved theme / font /
// color-scheme apply during parse instead of flashing the defaults and reflowing
// once the external script lands. The file stays the single source of truth.
let prepaintInlineSourceCache = null;
function readPrepaintInlineSource() {
  if (prepaintInlineSourceCache === null) {
    // Escape any literal `</script` so the inlined body can't close the tag early.
    prepaintInlineSourceCache = readFileSync(PREPAINT_SOURCE_PATH, 'utf8')
      .replace(/<\/script/gi, '<\\/script')
      .trim();
  }
  return prepaintInlineSourceCache;
}

function renderSettingsPreflightScript() {
  return `    <script data-spw-settings-preflight>\n${readPrepaintInlineSource()}\n    </script>`;
}

export function injectSettingsPreflight(source) {
  if (source.includes('data-spw-settings-preflight') || source.includes('/public/js/runtime/arrival/prepaint-state.js')) return source;
  const script = renderSettingsPreflightScript();
  const styleLinkPattern = /(\s*<link\b[^>]*\bhref=["']\/public\/css\/style\.css[^>]*>)/i;
  if (styleLinkPattern.test(source)) {
    return source.replace(styleLinkPattern, `\n${script}$1`);
  }
  if (HEAD_CLOSE_RE.test(source)) {
    return source.replace(HEAD_CLOSE_RE, `${script}\n</head>`);
  }
  return source;
}

export function injectPwaManifestLink(source) {
  if (!HEAD_CLOSE_RE.test(source)) return source;
  const manifestLinkPattern = /<link\b(?=[^>]*\brel=["'][^"']*\bmanifest\b[^"']*["'])[^>]*>/i;
  if (manifestLinkPattern.test(source)) return source;
  return source.replace(
    HEAD_CLOSE_RE,
    '    <link href="/manifest.webmanifest" rel="manifest" />\n</head>',
  );
}

function renderAlternateLocaleLinks(vars) {
  return parseKeyedList(vars.alternate_locales || vars.alternates || '')
    .map(({ key, content }) => `    <link rel="alternate" hreflang="${attrEscape(normalizeLocaleCode(key))}" href="${attrEscape(content)}" />`)
    .join('\n');
}

function renderPageJsonLd(vars) {
  const title = firstValue(vars.title, vars.og_title, 'Spwashi');
  const description = firstValue(vars.description, vars.og_description);
  const canonical = firstValue(vars.canonical, 'https://spwashi.com/');
  const about = splitList(firstValue(vars.jsonld_about, vars.about, vars.keywords));
  const payload = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: title,
    description,
    url: canonical,
    isPartOf: {
      '@type': 'WebSite',
      name: 'Spwashi',
      url: 'https://spwashi.com/',
    },
  };

  if (about.length) payload.about = about;

  return `    <script data-spw-generated="page" type="application/ld+json">\n${escapeJsonForScript(payload).split('\n').map((line) => `        ${line}`).join('\n')}\n    </script>`;
}

function renderBreadcrumbJsonLd(vars) {
  const label = firstValue(vars.breadcrumb_label, vars.nav_current, vars.header_current, vars.title);
  const canonical = firstValue(vars.canonical);
  if (!label || !canonical) return '';

  const items = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: 'https://spwashi.com/',
    },
  ];

  if (normalizeUrlPath(canonical) !== '/') {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: label.replace(/^Spwashi\s*[•-]\s*/i, ''),
      item: canonical,
    });
  }

  const payload = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };

  return `    <script data-spw-generated="breadcrumbs" type="application/ld+json">\n${escapeJsonForScript(payload).split('\n').map((line) => `        ${line}`).join('\n')}\n    </script>`;
}

export function renderSiteHead(vars) {
  const title = firstValue(vars.title, vars.og_title, 'Spwashi');
  const description = firstValue(vars.description, vars.og_description, 'Spwashi builds software and makes art.');
  const canonical = firstValue(vars.canonical, 'https://spwashi.com/');
  const ogTitle = firstValue(vars.og_title, title);
  const ogDescription = firstValue(vars.og_description, description);
  const ogImage = firstValue(vars.og_image, 'https://spwashi.com/public/images/routes/spwashi-creator-share-og.jpg');
  const ogImageAlt = firstValue(vars.og_image_alt, 'Spwashi logo and spwashi.com: I build software and make art.');
  const keywords = firstValue(vars.keywords);
  const robots = firstValue(vars.robots);
  const locale = normalizeLocaleCode(firstValue(vars.locale, vars.lang, 'en'));
  const sourceLocale = normalizeLocaleCode(firstValue(vars.source_locale, vars.source_lang, locale));
  const alternateLocaleLinks = renderAlternateLocaleLinks(vars);
  const preconnectLinks = renderPreconnectLinks(firstValue(vars.preconnect, vars.head_preconnect));
  const includeSiteScript = !isOff(firstValue(vars.site_script, vars.head_site_script));
  const authoredPreloads = splitList(firstValue(vars.modulepreloads, vars.module_preloads, vars.head_modulepreloads));
  const modulePreloadLinks = renderModulePreloadLinks(
    [...new Set([...(includeSiteScript ? ['/public/js/site.js'] : []), ...authoredPreloads])].join('|'),
  );
  const includeFontPreload = !isOff(firstValue(vars.font_preload, vars.head_font_preload));
  const extraStyles = renderExtraStyles(vars.extra_styles);
  const extraScripts = renderExtraScripts(vars.extra_scripts);
  const pageJsonLd = renderPageJsonLd(vars);
  const breadcrumbs = renderBreadcrumbJsonLd(vars);
  const analyticsScript = renderAnalyticsScript(vars);
  const includePrepaint = !isOff(firstValue(vars.prepaint, vars.head_prepaint));
  // Page to page: fetch a same-site page's HTML when a reader leans toward its
  // link (hover on a laptop, the start of a tap on a phone), so the next room
  // opens from cache. Prefetch only, never prerender: no script runs early.
  const includeSpeculation = !isOff(firstValue(vars.speculation, vars.head_speculation));
  const stylesheetMode = parseStylesheetMode(firstValue(vars.stylesheet_mode, vars.site_stylesheet_mode, 'full'));
  const stylesheetHref = firstValue(vars.stylesheet, vars.site_stylesheet, '/public/css/style.css');
  const siteScriptSrc = firstValue(vars.site_script_src, vars.site_runtime, '/public/js/site.js');
  const scopedStylesheets = stylesheetMode === 'scoped'
    ? resolveRouteStylesheets({
      surface: firstValue(vars.surface, vars.spw_surface),
      // data-spw-features is space-separated (same as helpers.splitList / body attrs).
      features: normalizeContent(firstValue(vars.features, vars.spw_features))
        .split(/\s+/)
        .filter(Boolean),
      extraStyles: splitList(vars.extra_styles),
      mode: 'scoped',
    })
    : null;

  return [
    `    <title>${htmlEscape(title)}</title>`,
    '    <meta charset="utf-8" />',
    '    <meta content="width=device-width, initial-scale=1" name="viewport" />',
    '    <meta content="#1a9999" name="theme-color" />',
    '    <meta content="yes" name="mobile-web-app-capable" />',
    '    <meta content="yes" name="apple-mobile-web-app-capable" />',
    '    <meta content="black-translucent" name="apple-mobile-web-app-status-bar-style" />',
    '    <meta content="Spwashi" name="apple-mobile-web-app-title" />',
    `    <meta name="description" content="${attrEscape(description)}" />`,
    robots ? `    <meta name="robots" content="${attrEscape(robots)}" />` : '',
    `    <meta name="spw:locale" content="${attrEscape(locale)}" />`,
    `    <meta name="spw:source-locale" content="${attrEscape(sourceLocale)}" />`,
    '',
    preconnectLinks,
    includeFontPreload ? renderBodyFontPreload() : '',
    modulePreloadLinks,
    '',
    '    <link href="/favicon.ico" rel="icon" type="image/x-icon" sizes="any" />',
    '    <link href="/public/images/icon-192.png" rel="icon" type="image/png" sizes="192x192" />',
    '    <link href="/public/images/apple-touch-icon.png" rel="apple-touch-icon" />',
    '    <link href="/manifest.webmanifest" rel="manifest" />',
    includePrepaint ? renderSettingsPreflightScript() : '',
    scopedStylesheets
      ? renderStylesheetLinks(scopedStylesheets, '    ')
      : `    <link href="${attrEscape(stylesheetHref)}" rel="stylesheet" />`,
    scopedStylesheets ? '' : extraStyles,
    '',
    analyticsScript,
    includeSiteScript ? `    <script src="${attrEscape(siteScriptSrc)}" type="module"></script>` : '',
    extraScripts,
    includeSpeculation ? renderSpeculationRules() : '',
    '',
    `    <link href="${attrEscape(canonical)}" rel="canonical" />`,
    alternateLocaleLinks,
    '',
    '    <meta content="website" property="og:type" />',
    '    <meta content="Spwashi" property="og:site_name" />',
    `    <meta content="${attrEscape(ogTitle)}" property="og:title" />`,
    `    <meta content="${attrEscape(ogDescription)}" property="og:description" />`,
    `    <meta content="${attrEscape(canonical)}" property="og:url" />`,
    `    <meta content="${attrEscape(localeToOgLocale(locale))}" property="og:locale" />`,
    `    <meta content="${attrEscape(ogImage)}" property="og:image" />`,
    `    <meta content="${attrEscape(ogImageAlt)}" property="og:image:alt" />`,
    '    <meta content="1200" property="og:image:width" />',
    '    <meta content="630" property="og:image:height" />',
    '',
    '    <meta content="summary_large_image" name="twitter:card" />',
    `    <meta content="${attrEscape(ogTitle)}" name="twitter:title" />`,
    `    <meta content="${attrEscape(ogDescription)}" name="twitter:description" />`,
    `    <meta content="${attrEscape(ogImage)}" name="twitter:image" />`,
    `    <meta content="${attrEscape(ogImageAlt)}" name="twitter:image:alt" />`,
    keywords ? `    <meta name="keywords" content="${attrEscape(keywords)}" />` : '',
    '',
    pageJsonLd,
    breadcrumbs,
  ].filter((line) => line !== '').join('\n');
}

const FOLIO_SHELF = '/design/folios/';

function isFolioShelf(href) {
  return normalizeUrlPath(normalizeRouteHref(href)) === FOLIO_SHELF;
}

/** Every primary nav offers the laminated shelf, named as itself. */
function withFolioDoor(items) {
  const doors = items.map((item) => ({ ...item }));
  const shelf = doors.find((item) => isFolioShelf(item.href));
  if (shelf) {
    shelf.label = 'Folios';
    return doors;
  }
  const namedFolios = doors.some((item) => String(item.label || '').toLowerCase() === 'folios');
  const door = { label: namedFolios ? 'Shelf' : 'Folios', href: FOLIO_SHELF };
  const settingsAt = doors.findIndex((item) => normalizeUrlPath(normalizeRouteHref(item.href)) === '/settings/');
  if (settingsAt >= 0) doors.splice(settingsAt, 0, door);
  else doors.push(door);
  return doors;
}

export function renderSiteHeader(vars) {
  const current = firstValue(vars.current, vars.header_current, vars.nav_current, vars.breadcrumb_label);
  const currentHref = normalizeUrlPath(firstValue(vars.current_href, vars.header_current_href, vars.canonical));
  const indicator = firstValue(vars.indicator, vars.header_indicator, current).toLowerCase();
  const annotation = firstValue(vars.annotation, vars.header_annotation, vars.guide, vars.header_guide);
  const configuredNavItems = parseKeyedList(firstValue(vars.nav_items, vars.header_nav, vars.primary_nav));
  const navSource = withFolioDoor(configuredNavItems.length
    ? configuredNavItems.map(({ key, content }) => ({ label: key, href: content }))
    : PUBLIC_NAV_ITEMS);
  const relatedRoutes = firstValue(vars.related_routes, vars.spw_related_routes);
  const seed = firstValue(vars.seed, vars.header_seed);
  const contextRelevance = firstValue(vars.context_relevance, vars.header_context_relevance);
  const currentLabel = current.toLowerCase();
  const attrs = [
    'class="site-header"',
    'role="banner"',
    'data-spw-kind="shell"',
    'data-spw-role="routing"',
    'data-spw-liminality="entry"',
    'data-spw-category-family="portal"',
    'data-spw-template="site-header"',
    'data-spw-nav-visual="authored"',
    'data-spw-shell-microinteraction="pointer-field"',
    seed ? `data-spw-seed="${attrEscape(seed)}"` : '',
    relatedRoutes ? `data-spw-related-routes="${attrEscape(relatedRoutes)}"` : '',
    contextRelevance ? `data-spw-context-relevance="${attrEscape(contextRelevance)}"` : '',
    annotation ? `data-spw-header-annotation="${attrEscape(annotation)}"` : '',
  ].filter(Boolean).join(' ');
  const navItems = navSource.map((item) => {
    const canonicalHref = normalizeRouteHref(item.href);
    const hrefPath = normalizeUrlPath(canonicalHref);
    const routeInfo = PRIMARY_NAV_ITEMS.find((route) => (
      normalizeUrlPath(route.href) === hrefPath
      || route.label.toLowerCase() === String(item.label || '').toLowerCase()
    ));
    const isCurrent = item.label.toLowerCase() === currentLabel || (currentHref && hrefPath === currentHref);
    const aria = isCurrent ? ' aria-current="page"' : '';
    const note = firstValue(item.note, routeInfo?.note);
    const noteAttrs = note
      ? ` title="${attrEscape(note)}" data-spw-route-note="${attrEscape(note)}" aria-label="${attrEscape(`${item.label}${isCurrent ? ', current page' : ''}. ${note}`)}"`
      : '';
    const token = firstValue(item.token, routeInfo?.token);
    const op = firstValue(item.operator, routeInfo?.operator);
    const spwAttrs = [
      op ? ` data-spw-operator="${attrEscape(op)}"` : '',
      token ? ` data-spw-nav-token="${attrEscape(token)}"` : '',
    ].join('');
    return `            <li><a${aria}${noteAttrs}${spwAttrs} href="${attrEscape(canonicalHref)}">${htmlEscape(item.label)}</a></li>`;
  }).join('\n');

  const onPlayRoute = normalizeUrlPath(vars.canonical) === '/play/';
  const cauldronHref = onPlayRoute ? '#media-cauldron' : '/play/#media-cauldron';
  const cauldronCurrent = onPlayRoute ? ' aria-current="location"' : '';
  const cauldronLabel = onPlayRoute
    ? 'Jump to saved fragments in the Media Cauldron on this page'
    : 'Open saved fragments in the Media Cauldron';

  return `<header ${attrs}>\n`
    + '    <div class="header-surface" aria-hidden="true" data-spw-layout-owner="header-surface"></div>\n'
    + '    <div class="header-brand">\n'
    + '        <a aria-label="Spwashi home" class="header-sigil" href="/" data-spw-operator="frame" data-spw-sigil="#&gt;spwashi" data-spw-semantic-expression="identity[brand]{route.home}">#&gt;spwashi</a>\n'
    + '        <a href="/topics/search/" class="spw-header-action spw-header-action--search" data-spw-site-search-open data-spw-operator="probe" aria-label="Search routes (Control or Command K)" title="Search routes (Ctrl/⌘K)">Search</a>\n'
    + (annotation
      ? `        <button type="button" class="header-annotation" data-spw-annotation-handle data-spw-annotation-kind="${attrEscape(annotation)}" aria-label="Inspect ${attrEscape(annotation)} annotation">${htmlEscape(annotation)}</button>\n`
      : '')
    + '    </div>\n\n'
    + '    <nav id="spw-shell-nav" aria-label="Primary">\n'
    + '        <ul>\n'
    + `${navItems}\n`
    + '        </ul>\n'
    + '    </nav>\n\n'
    + '    <div class="spw-header-actions" data-spw-feature="shell-primary-actions" data-spw-semantic-expression="shell[actions]{attention.cauldron.tune.search}">\n'
    + `        <a class="spw-header-action spw-header-action--cauldron" href="${cauldronHref}"${cauldronCurrent} data-spw-operator="action" data-spw-shell-action="open-media-cauldron" aria-label="${cauldronLabel}">Cauldron</a>\n`
    + '        <button type="button" class="spw-attention-posture-pill" data-spw-shell-action="preview-attention-posture" data-spw-attention-posture="self-local-global" aria-label="Preview attention scope">\n'
    + '            <span class="spw-attention-posture-pill__kicker">Attention</span>\n'
    + '            <span class="spw-attention-posture-pill__value" data-spw-attention-posture-label>self / local / global</span>\n'
    + '        </button>\n'
    + '    </div>\n\n'
    + '    <button type="button" class="spw-nav-toggle" aria-controls="spw-shell-nav" aria-expanded="false" aria-label="Open navigation menu">\n'
    + '        <span class="spw-nav-toggle-glyph" aria-hidden="true"></span>\n'
    + '        <span class="spw-nav-toggle-copy">\n'
    + '            <span class="spw-nav-toggle-label">Routes</span>\n'
    + '            <span class="spw-nav-toggle-state">tap to open</span>\n'
    + '        </span>\n'
    + '        <span class="spw-nav-toggle-meta" aria-hidden="true">routes</span>\n'
    + '    </button>\n'
    + '    <span aria-hidden="true" class="header-op-indicator" data-header-op-slot>\n'
    + `        <span class="header-op-indicator__token">${htmlEscape(indicator)}</span>\n`
    + '    </span>\n'
    + '    <div class="spw-header-trace" data-spw-template-slot="header-trace"></div>\n'
    + '</header>';
}
