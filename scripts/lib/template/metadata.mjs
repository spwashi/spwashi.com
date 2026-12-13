/** Site directive expansion, page personality attributes, and derived HTML metadata for template.mjs. */

import {
  BODY_OPEN_RE,
  DERIVED_META_FIELDS,
  HEAD_CLOSE_RE,
  HTML_OPEN_RE,
  PAGE_FAMILY_PERSONALITY,
  PAGE_JSON_LD_RE,
  PAGE_VAR_BODY_ATTRS,
  SPW_SITE_FOOTER_RE,
  SPW_SITE_HEAD_RE,
  SPW_SITE_HEADER_RE,
} from './constants.mjs';
import {
  attrEscape,
  cloneRegex,
  expandIncludes,
  htmlEscape,
  loadSiteFooterTemplate,
  parseAttrs,
  resolvePartialPath,
  substituteVars,
} from './partials.mjs';
import {
  escapeJsonForScript,
  firstValue,
  localeToOgLocale,
  mergeScopeVars,
  normalizeContent,
  normalizeLocaleCode,
  normalizePageFamily,
  normalizeRelatedRoutes,
  normalizeTokenList,
  normalizeUrlPath,
  renderSiteHead,
  renderSiteHeader,
} from './shell.mjs';
import { resolvePageNextExit } from '../../../public/js/kernel/route-flow.js';

export function bodyScopeVarsFromDocument(text) {
  const bodyMatch = text.match(/<body\b([^>]*)>/i);
  if (!bodyMatch?.[1]) return {};
  const attrs = parseAttrs(bodyMatch[1]);
  const surface = normalizeContent(attrs['data-spw-surface']);
  const features = normalizeContent(attrs['data-spw-features']);
  const stylesheetMode = normalizeContent(attrs['data-spw-stylesheet-mode']);
  const extraStyles = normalizeContent(attrs['data-spw-extra-styles']);
  const vars = {};
  if (surface) {
    vars.surface = surface;
    vars.spw_surface = surface;
  }
  if (features) {
    vars.features = features;
    vars.spw_features = features;
  }
  if (stylesheetMode) {
    vars.stylesheet_mode = stylesheetMode;
    vars.site_stylesheet_mode = stylesheetMode;
  }
  if (extraStyles) vars.extra_styles = extraStyles;
  return vars;
}

export async function expandSiteDirectives(text, scopeVars, warnings) {
  const bodyScope = bodyScopeVarsFromDocument(text);
  let output = text.replace(cloneRegex(SPW_SITE_HEAD_RE), (_match, attrString) => {
    // Body data-spw-stylesheet-mode/surface/features drive scoped CSS for spw-site-head pages.
    const vars = mergeScopeVars(
      mergeScopeVars(bodyScope, scopeVars, warnings),
      parseAttrs(attrString),
      warnings,
    );
    return renderSiteHead(vars);
  });

  output = output.replace(cloneRegex(SPW_SITE_HEADER_RE), (_match, attrString) => {
    const vars = mergeScopeVars(scopeVars, parseAttrs(attrString), warnings);
    return renderSiteHeader(vars);
  });

  if (/<spw-site-footer\b/i.test(output)) {
    const bodyMatch = output.match(/<body\b([^>]*)>/i);
    const bodyRelatedRoutes = bodyMatch?.[1]
      ? normalizeContent(parseAttrs(bodyMatch[1])['data-spw-related-routes'])
      : '';
    // The footer is a partial like any other, so its own <spw-include>s expand.
    const footerTemplate = await expandIncludes(
      await loadSiteFooterTemplate(), scopeVars, 1, new Set([resolvePartialPath('site-footer')]), warnings,
    );
    output = output.replace(cloneRegex(SPW_SITE_FOOTER_RE), (_match, attrString) => {
      const vars = mergeScopeVars(scopeVars, parseAttrs(attrString), warnings);
      const nextExit = resolvePageNextExit({
        pathname: normalizeUrlPath(firstValue(vars.canonical, vars.current_href, vars.header_current_href, '/')),
        authoredHref: firstValue(vars.next_href, vars.page_primary_href),
        authoredLabel: firstValue(vars.next_label, vars.page_primary_action),
        relatedRoutes: firstValue(vars.related_routes, vars.spw_related_routes, bodyRelatedRoutes),
      });
      const footerVars = {
        ...vars,
        next_href: nextExit.href,
        next_label: nextExit.label,
      };
      return substituteVars(footerTemplate, footerVars, warnings);
    });
  }

  return output;
}

export function mergeHtmlAttributes(existingAttrs, nextAttrs) {
  const attrs = { ...parseAttrs(existingAttrs) };
  for (const [key, value] of Object.entries(nextAttrs)) {
    const normalized = normalizeContent(value);
    if (!normalized) continue;
    attrs[key] = normalized;
  }

  return Object.entries(attrs)
    .map(([key, value]) => ` ${key}="${attrEscape(value)}"`)
    .join('');
}

/**
 * Resolve page-family personality defaults (layout / wonder / modes).
 * Exported for migration tooling and contracts.
 */
export function resolvePageFamilyPersonality(pageFamily = '') {
  const family = normalizePageFamily(pageFamily);
  if (!family) return null;
  return PAGE_FAMILY_PERSONALITY[family] || null;
}

export function listPageFamilyPersonalities() {
  return { ...PAGE_FAMILY_PERSONALITY };
}

/**
 * Build body data-spw-* fills from spw-page vars + page-family personality.
 * Never overwrites an authored body attribute (missingOnly).
 */
function buildBodyPersonalityAttrs(vars, existingBodyAttrs = {}) {
  const next = {};
  const has = (attr) => Boolean(normalizeContent(existingBodyAttrs[attr]));

  for (const [varName, attr] of PAGE_VAR_BODY_ATTRS) {
    if (has(attr)) continue;
    const raw = firstValue(vars[varName]);
    if (!raw) continue;
    if (attr === 'data-spw-related-routes') next[attr] = normalizeRelatedRoutes(raw);
    else if (
      attr === 'data-spw-features'
      || attr === 'data-spw-wonder'
      || attr === 'data-spw-route-family'
      || attr === 'data-spw-page-modes'
    ) {
      next[attr] = normalizeTokenList(raw);
    } else if (attr === 'data-spw-page-family') {
      next[attr] = normalizePageFamily(raw);
    } else {
      next[attr] = normalizeContent(raw);
    }
  }

  // Personality defaults for layout / density / context / wonder / modes when still missing
  const family = normalizePageFamily(
    next['data-spw-page-family']
    || existingBodyAttrs['data-spw-page-family']
    || vars.page_family
    || '',
  );
  const personality = resolvePageFamilyPersonality(family);
  if (personality) {
    if (!has('data-spw-layout') && !next['data-spw-layout'] && personality.layout) {
      next['data-spw-layout'] = personality.layout;
    }
    if (!has('data-spw-density') && !next['data-spw-density'] && personality.density) {
      next['data-spw-density'] = personality.density;
    }
    if (!has('data-spw-context') && !next['data-spw-context'] && personality.context) {
      next['data-spw-context'] = personality.context;
    }
    if (!has('data-spw-wonder') && !next['data-spw-wonder'] && personality.wonder) {
      next['data-spw-wonder'] = personality.wonder;
    }
    if (!has('data-spw-page-modes') && !next['data-spw-page-modes'] && personality.modes) {
      next['data-spw-page-modes'] = personality.modes;
    }
  }

  // Default scoped stylesheets for templated public routes when unspecified
  if (!has('data-spw-stylesheet-mode') && !next['data-spw-stylesheet-mode']) {
    const mode = firstValue(vars.stylesheet_mode, vars.site_stylesheet_mode);
    if (mode) next['data-spw-stylesheet-mode'] = normalizeContent(mode);
  }

  return next;
}

function normalizeExistingBodySemanticAttrs(existingBodyAttrs = {}) {
  const next = {};
  for (const [attr, value] of Object.entries(existingBodyAttrs)) {
    if (!attr.startsWith('data-spw-')) continue;
    const raw = normalizeContent(value);
    if (!raw) continue;
    if (attr === 'data-spw-related-routes') next[attr] = normalizeRelatedRoutes(raw);
    else if (
      attr === 'data-spw-features'
      || attr === 'data-spw-wonder'
      || attr === 'data-spw-route-family'
      || attr === 'data-spw-page-modes'
    ) {
      next[attr] = normalizeTokenList(raw);
    } else if (attr === 'data-spw-page-family') {
      next[attr] = normalizePageFamily(raw);
    }
  }
  return next;
}

export function applyPageDocumentAttributes(source, vars) {
  if (!/<html\b/i.test(source)) return source;

  let output = source;
  const lang = normalizeLocaleCode(firstValue(vars.lang, vars.locale));
  const dir = firstValue(vars.dir, vars.text_direction);
  if (lang || dir) {
    output = output.replace(HTML_OPEN_RE, (_match, attrs) => `<html${mergeHtmlAttributes(attrs || '', { lang, dir })}>`);
  }

  if (BODY_OPEN_RE.test(output)) {
    output = output.replace(BODY_OPEN_RE, (_match, attrs) => {
      const existing = parseAttrs(attrs || '');
      const normalizedExisting = normalizeExistingBodySemanticAttrs(existing);
      const fills = buildBodyPersonalityAttrs(vars, { ...existing, ...normalizedExisting });
      const merged = { ...normalizedExisting, ...fills };
      return `<body${mergeHtmlAttributes(attrs || '', merged)}>`;
    });
  }

  return output;
}

function parseDocumentSemanticMeta(source) {
  const htmlMatch = source.match(HTML_OPEN_RE);
  const bodyMatch = source.match(BODY_OPEN_RE);
  if (!bodyMatch) return [];

  const htmlAttrs = htmlMatch ? parseAttrs(htmlMatch[1]) : {};
  const bodyAttrs = parseAttrs(bodyMatch[1]);
  const entries = [];

  for (const field of DERIVED_META_FIELDS) {
    const rawValue = bodyAttrs[field.attr];
    const value = normalizeContent(rawValue);
    if (!value) continue;
    entries.push({
      metaName: field.metaName,
      propertyName: field.propertyName,
      value,
    });
  }

  const sourceLocale = normalizeLocaleCode(bodyAttrs['data-spw-source-locale'] || htmlAttrs['data-spw-source-locale']);
  if (sourceLocale) {
    entries.push({
      metaName: 'spw:source-locale',
      propertyName: 'spwSourceLocale',
      value: sourceLocale,
    });
  }

  const lang = normalizeLocaleCode(htmlAttrs.lang);
  if (lang) {
    entries.push({
      property: 'og:locale',
      value: localeToOgLocale(lang),
    });
    entries.push({
      metaName: 'spw:locale',
      propertyName: 'spwLocale',
      value: lang,
    });
  }

  return entries;
}

function hasMetaTag(headHtml, { metaName, property }) {
  if (metaName) {
    const pattern = new RegExp(`<meta\\b[^>]*\\bname=["']${metaName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i');
    return pattern.test(headHtml);
  }
  if (property) {
    const pattern = new RegExp(`<meta\\b[^>]*\\bproperty=["']${property.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'i');
    return pattern.test(headHtml);
  }
  return false;
}

function injectDerivedMetaTags(source, entries) {
  if (!entries.length || !HEAD_CLOSE_RE.test(source)) return source;

  const headCloseMatch = source.match(HEAD_CLOSE_RE);
  if (!headCloseMatch || headCloseMatch.index == null) return source;

  const headSegment = source.slice(0, headCloseMatch.index);
  const derivedTags = entries
    .filter((entry) => !hasMetaTag(headSegment, entry))
    .map((entry) => {
      if (entry.property) {
        return `    <meta property="${entry.property}" content="${htmlEscape(entry.value)}"/>`;
      }
      return `    <meta name="${entry.metaName}" content="${htmlEscape(entry.value)}"/>`;
    });

  if (!derivedTags.length) return source;

  return source.replace(HEAD_CLOSE_RE, `${derivedTags.join('\n')}\n</head>`);
}

function enrichPageJsonLd(source, entries, warnings) {
  if (!entries.length) return source;

  return source.replace(PAGE_JSON_LD_RE, (fullMatch, jsonSource) => {
    let parsed;
    try {
      parsed = JSON.parse(jsonSource.trim());
    } catch (error) {
      warnings.push(`unable to parse page json-ld for metadata enrichment: ${error.message}`);
      return fullMatch;
    }

    const additionalProperty = Array.isArray(parsed.additionalProperty) ? [...parsed.additionalProperty] : [];
    const knownNames = new Set(
      additionalProperty
        .map((item) => (item && typeof item.name === 'string' ? item.name : null))
        .filter(Boolean),
    );

    let changed = false;
    for (const entry of entries) {
      if (!entry.propertyName || knownNames.has(entry.propertyName)) continue;
      additionalProperty.push({
        '@type': 'PropertyValue',
        name: entry.propertyName,
        value: entry.value,
      });
      knownNames.add(entry.propertyName);
      changed = true;
    }

    if (!changed) return fullMatch;

    parsed.additionalProperty = additionalProperty;
    return fullMatch.replace(jsonSource, `\n${escapeJsonForScript(parsed)}\n`);
  });
}

export function enhanceHtmlMetadata(source, warnings) {
  if (!/<html\b/i.test(source) || !/<head\b/i.test(source) || !/<body\b/i.test(source)) {
    return source;
  }

  const entries = parseDocumentSemanticMeta(source);
  if (!entries.length) return source;

  let output = injectDerivedMetaTags(source, entries);
  output = enrichPageJsonLd(output, entries, warnings);
  return output;
}
