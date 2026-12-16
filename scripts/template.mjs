/**
 * HTML-native template renderer.
 *
 * Composition directives are custom elements — IDEs parse them as regular HTML,
 * so attribute auto-complete and outline navigation both work.
 *
 *   <spw-page title="..." description="..." canonical="..."></spw-page>
 *     Declares page-scope variables. Stripped from output.
 *     Any attribute becomes a variable of the same name (kebab-case preserved).
 *
 *   <spw-include src="head-meta"></spw-include>
 *     Inlines `_partials/head-meta.html` (or `src` literal if it ends in `.html`).
 *     Any extra attributes override page vars for the duration of that include.
 *
 *   <spw-site-head></spw-site-head>
 *     Generates the standard route head from page vars.
 *     Optional attrs: analytics="off", prepaint="off", site_script="off",
 *     font_preload="off",
 *     analytics_engine="none|custom", analytics_src="/path/to/script.js",
 *     preconnect="https://example.com|https://cdn.example.com",
 *     modulepreloads="/public/js/module.js|/public/js/other.js".
 *     Analytics defaults to none; an engine must be declared explicitly.
 *
 *   <spw-site-header current="Settings" indicator="settings" header_annotation="local state"></spw-site-header>
 *     Generates the primary navigation chrome from compact route metadata.
 *     Use `nav_items="Home:/|Settings:/settings/"` for page-specific nav.
 *     Use `header_annotation` for a compact guide phrase beside the sigil.
 *
 *   <spw-site-footer></spw-site-footer>
 *     Generates the shared footer chrome from `_partials/site-footer.html`.
 *
 * Variable substitution uses `{{name}}` inside text and attribute values — this
 * is the one non-HTML-native bit, because you can't place a child element inside
 * an attribute string. HTML-escaped by default.
 *
 * Rules:
 *   - Opt-in per source: a file is processed only if it contains `<spw-page`,
 *     `<spw-include`, or `{{`. Otherwise it passes through verbatim.
 *   - Include depth is capped; self-referential or cyclic includes throw.
 *   - Unknown `{{name}}` is left as a literal and logged once per render.
 *
 * Zero deps. Shared by build.mjs and dev-server.mjs so dev matches prod.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';

import { applyScopedStylesheets } from './typed/css-scopes.mjs';
import {
  PAGE_FAMILY_PERSONALITY,
  PAGE_VAR_BODY_ATTRS,
  PARTIALS_DIR,
  REPO_ROOT,
  SPW_INCLUDE_RE,
  SPW_PAGE_RE,
  SPW_SITE_FOOTER_RE,
  SPW_SITE_HEAD_RE,
  SPW_SITE_HEADER_RE,
  VAR_RE,
} from './lib/template/constants.mjs';
import {
  clearTemplatePartialCache,
  expandIncludes,
  extractPageVars,
  getTemplateStats,
  resetTemplateStats,
  shouldProcess,
  substituteVars,
  templateStats,
} from './lib/template/partials.mjs';
import {
  firstValue,
  injectPwaManifestLink,
  injectSettingsPreflight,
  isOff,
  normalizePageFamily,
  normalizeRelatedRoutes,
  normalizeTokenList,
  normalizeUrlPath,
} from './lib/template/shell.mjs';
import {
  applyPageDocumentAttributes,
  enhanceHtmlMetadata,
  expandSiteDirectives,
  listPageFamilyPersonalities,
  resolvePageFamilyPersonality,
} from './lib/template/metadata.mjs';

export {
  PAGE_FAMILY_PERSONALITY,
  clearTemplatePartialCache,
  getTemplateStats,
  listPageFamilyPersonalities,
  resetTemplateStats,
  resolvePageFamilyPersonality,
};

/**
 * Render a template source string to HTML.
 * Returns `{ output, vars, warnings, ms }`. If the source is not a template,
 * `output === source` unchanged (still may inject scoped CSS / PWA / preflight).
 */
export async function renderTemplate(source, { sourceLabel = '<string>' } = {}) {
  const started = performance.now();
  const warnings = [];
  if (!shouldProcess(source)) {
    templateStats.passthrough += 1;
    const output = enhanceHtmlMetadata(
      injectPwaManifestLink(applyScopedStylesheets(injectSettingsPreflight(source))),
      warnings,
    );
    const ms = Math.round(performance.now() - started);
    templateStats.renderMs += ms;
    return { output, vars: {}, warnings, ms };
  }
  templateStats.renders += 1;
  const { vars: rawVars, rest } = extractPageVars(source);
  // Normalize common spw-page vars once so head/header/body share the same tokens
  const vars = { ...rawVars };
  if (vars.page_family) vars.page_family = normalizePageFamily(vars.page_family);
  if (vars.features || vars.spw_features) {
    const features = normalizeTokenList(firstValue(vars.features, vars.spw_features));
    vars.features = features;
    vars.spw_features = features;
  }
  if (vars.wonder) vars.wonder = normalizeTokenList(vars.wonder);
  if (vars.route_family) vars.route_family = normalizeTokenList(vars.route_family);
  if (vars.page_modes) vars.page_modes = normalizeTokenList(vars.page_modes);
  if (vars.related_routes) vars.related_routes = normalizeRelatedRoutes(vars.related_routes);
  if (vars.canonical) {
    try {
      const url = new URL(vars.canonical, 'https://spwashi.com');
      if (url.pathname && !url.pathname.endsWith('/')) {
        url.pathname = `${url.pathname}/`;
      }
      vars.canonical = url.href;
    } catch {
      // leave canonical as authored
    }
  }
  const expanded = await expandIncludes(rest, vars, 0, new Set(), warnings);
  const withSiteDirectives = await expandSiteDirectives(expanded, vars, warnings);
  const withPageAttrs = applyPageDocumentAttributes(withSiteDirectives, vars);
  const substituted = substituteVars(withPageAttrs, vars, warnings);
  const withPreflight = isOff(firstValue(vars.prepaint, vars.head_prepaint))
    ? substituted
    : injectSettingsPreflight(substituted);
  const output = enhanceHtmlMetadata(
    injectPwaManifestLink(applyScopedStylesheets(withPreflight)),
    warnings,
  );
  if (warnings.length) {
    for (const w of warnings) {
      console.warn(`[template] ${sourceLabel}: ${w}`);
    }
  }
  const ms = Math.round(performance.now() - started);
  templateStats.renderMs += ms;
  return { output, vars, warnings, ms };
}

export async function renderTemplateFile(absPath) {
  const source = await fs.readFile(absPath, 'utf8');
  return renderTemplate(source, { sourceLabel: path.relative(REPO_ROOT, absPath) });
}

export const TEMPLATE_INTERNALS = {
  PARTIALS_DIR,
  SPW_PAGE_RE,
  SPW_INCLUDE_RE,
  SPW_SITE_HEAD_RE,
  SPW_SITE_HEADER_RE,
  SPW_SITE_FOOTER_RE,
  VAR_RE,
  PAGE_FAMILY_PERSONALITY,
  PAGE_VAR_BODY_ATTRS,
  normalizeTokenList,
  normalizeRelatedRoutes,
  normalizePageFamily,
  normalizeUrlPath,
};
