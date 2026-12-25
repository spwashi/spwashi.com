/**
 * Deferred stylesheets.
 *
 * Some CSS is only ever spent by a minority of visitors: a palette nobody but
 * its chooser sees, seam overlays only visible with debug on. Shipping it in
 * bundles/core.css bills every route for it, and core weight is already
 * tracked as a forced-recalc risk.
 *
 * Files registered here are deliberately kept OUT of style-core.css's import
 * graph, so the bundler never pulls them into core, and are appended on demand
 * instead.
 *
 * Two patterns make this safe for everything registered here:
 *   1. Opt-in sheets are gated behind state that is off by default.
 *   2. Runtime-owned sheets load with the module that creates or updates their
 *      consumers. First-paint structure remains in core; late sheets add paint
 *      or corrections at the lifecycle stage that owns them.
 *
 * Loads are idempotent and sheets are never removed — a visitor toggling debug
 * or switching palettes should not re-fetch.
 */

import { bus } from '/public/js/kernel/bus.js';

const LOADED = new Map();

/**
 * Append a deferred stylesheet once.
 * @param {string} id stable element id, so repeat calls reuse the same link.
 * @param {string} href absolute site path to the stylesheet.
 * @returns {boolean} whether the stylesheet is present after this call.
 */
export function ensureDeferredStyles(id, href) {
  if (typeof document === 'undefined') return false;
  if (LOADED.has(id)) return true;

  const existing = document.getElementById(id);
  if (existing) {
    LOADED.set(id, existing);
    return true;
  }

  const link = document.createElement('link');
  link.id = id;
  link.rel = 'stylesheet';
  // Resolve against this module's own URL, not the page's: on this site the
  // two agree, and on another origin that imports the runtime the sheet still
  // comes from here instead of 404ing on the host.
  link.href = new URL(href, import.meta.url).href;
  // These restyle opt-in surfaces; they must never hold up first paint.
  link.fetchPriority = 'low';
  // A deferred sheet lands after callers may already have resolved and cached
  // computed values from it (room-signal memoizes --component-accent). Its own
  // cache key cannot see a stylesheet arriving, so invalidate on load.
  // A deferred sheet can change a region's resolved accent without the theme
  // changing; readers that memoize on the theme (semantic/room-signal.js)
  // listen for this instead of the kernel reaching up to invalidate them.
  link.addEventListener('load', () => bus.emit('deferred-styles:loaded', { href: link.href }), { once: true });
  document.head.append(link);
  LOADED.set(id, link);
  return true;
}

/** The pack whose values are already the :root defaults in tokens/core.css. */
export const DEFAULT_THEME_PACK = 'neutral-paper';

/**
 * Theme packs (themes/packs.css). The default pack is the :root palette, so
 * a default visitor never fetches anything, unless the page shows specimens:
 * elements that wear another pack's palette (.spw-theme-specimen).
 * @param {string} [pack] defaults to the current root attribute.
 * @param {{ specimens?: boolean }} [options]
 */
export function ensureThemePackStyles(pack, { specimens = false } = {}) {
  if (typeof document === 'undefined') return false;
  const active = pack || document.documentElement.dataset.spwThemePack || DEFAULT_THEME_PACK;
  if (active === DEFAULT_THEME_PACK && !specimens) return LOADED.has('spw-theme-packs');
  return ensureDeferredStyles('spw-theme-packs', '/public/css/themes/packs.css');
}

/**
 * Debug seam overlays (effects/debug.css). Every rule in that file sits behind
 * html[data-spw-debug-mode="on"] or a data-spw-debug token, so it is inert for
 * ordinary reading and pure weight until someone inspects.
 * @param {boolean} [active] defaults to reading the current debug attributes.
 */
export function ensureDebugStyles(active) {
  if (typeof document === 'undefined') return false;
  const html = document.documentElement;
  const on = active ?? (
    html.dataset.spwDebugMode === 'on'
    || Boolean(html.dataset.spwDebug)
    || Boolean(html.dataset.spwDebugLayers)
  );
  if (!on) return LOADED.has('spw-debug-styles');
  ensureInspectStyles(true);
  return ensureDeferredStyles('spw-debug-styles', '/public/css/effects/debug.css');
}

/**
 * Atmosphere pack (effects/flourish-pack.css). Tokens already live in
 * flourish-defaults. This sheet restyles grain, motion, wonder, and
 * ornament after interactive. html[data-spw-flourish="ready"] marks arrival.
 */
export function ensureFlourishStyles() {
  const present = ensureDeferredStyles('spw-flourish-styles', '/public/css/effects/flourish-pack.css');
  const link = typeof document === 'undefined' ? null : LOADED.get('spw-flourish-styles');
  if (link && !link.dataset.spwFlourishBound) {
    link.dataset.spwFlourishBound = 'true';
    const markReady = () => {
      document.documentElement.dataset.spwFlourish = 'ready';
    };
    if (link.sheet) markReady();
    else link.addEventListener('load', markReady, { once: true });
  }
  return present;
}

/**
 * Inspect overlays (components/runtime-inspect.css). Lab chrome.
 * Cascade stays components. Loaded with debug or module-visuals so
 * ordinary reading never pays for it.
 * @param {boolean} [active] defaults to reading current inspect attributes.
 */
export function ensureInspectStyles(active) {
  if (typeof document === 'undefined') return false;
  const html = document.documentElement;
  const on = active ?? (
    html.dataset.spwDebugMode === 'on'
    || Boolean(html.dataset.spwDebug)
    || html.dataset.spwModuleVisuals === 'on'
  );
  if (!on) return LOADED.has('spw-inspect-styles');
  return ensureDeferredStyles('spw-inspect-styles', '/public/css/components/runtime-inspect.css');
}

/**
 * Spatial gravity (systems/spatial-gravity.css). Rules are gated on
 * [data-spw-gravity]; absence is inert until the SETTLED module measures.
 */
export function ensureSpatialGravityStyles() {
  return ensureDeferredStyles('spw-spatial-gravity-styles', '/public/css/systems/spatial-gravity.css');
}

/**
 * Interaction phase pulses (systems/interaction-progression.css). Tokens live
 * in tokens/core.css; these rules only apply after the VISIBLE module writes
 * data-spw-interaction-phase.
 */
export function ensureInteractionProgressionStyles() {
  return ensureDeferredStyles('spw-interaction-progression-styles', '/public/css/systems/interaction-progression.css');
}

/** Charged-paper container paint, loaded only with its optional runtime. */
export function ensureElectromagneticContainerStyles() {
  return ensureDeferredStyles('spw-electromagnetic-container-styles', '/public/css/effects/electromagnetic-container.css');
}

/** Settled-pass layout corrections, loaded with layout-assumptions.js. */
export function ensureLayoutAssumptionStyles() {
  return ensureDeferredStyles('spw-layout-assumption-styles', '/public/css/ornament/layout-assumptions.css');
}

/** The shell mark as a spool for modules waking after idle, loaded with module-effects.js. */
export function ensureModuleArrivalStyles() {
  return ensureDeferredStyles('spw-module-arrival-styles', '/public/css/ornament/module-arrival.css');
}

/** The sheet a running recipe step paints, and its ticket, loaded by runtime/page/recipe-step.js. */
export function ensureRecipePaintStyles() {
  return ensureDeferredStyles('spw-recipe-paint-styles', '/public/css/ornament/recipe-paint.css');
}

/** The walk through a page's parts, loaded by runtime/page/part-walk.js. */
export function ensurePartWalkStyles() {
  return ensureDeferredStyles('spw-part-walk-styles', '/public/css/ornament/part-walk.css');
}

/** The pleats a long in-page jump folds shut, loaded by watchReading() in kernel/crossing.js. */
export function ensureCrossingStyles() {
  return ensureDeferredStyles('spw-crossing-styles', '/public/css/effects/crossing.css');
}

/** Frame focus, arrival, and relation cues, loaded when interactions bind. */
export function ensureRelationalStateStyles() {
  return ensureDeferredStyles('spw-relational-state-styles', '/public/css/ornament/relational-state.css');
}

/** Token and drawer treatment, loaded with opt-in narrative instrumentation. */
export function ensureNarrativeStyles() {
  return ensureDeferredStyles('spw-narrative-styles', '/public/css/effects/narrative.css');
}

/** Theme-cluster waveform, loaded when the cauldron actually has kin to paint. */
export function ensureThemeResonanceStyles() {
  return ensureDeferredStyles('spw-theme-resonance-styles', '/public/css/systems/theme-resonance.css');
}

/** Editorial climate weather, loaded with the climate runtime. */
export function ensureDevelopmentalClimateStyles() {
  return ensureDeferredStyles('spw-developmental-climate-styles', '/public/css/effects/developmental-climate.css');
}

/** Opt-in inspection salience and enriched code surfaces. */
export function ensureEnrichmentStyles() {
  return ensureDeferredStyles('spw-enrichment-styles', '/public/css/effects/enrichment.css');
}

/**
 * Spw source colors (components/spw-source.css): the reader's roles and each
 * mark's operator color. Runtime-owned: modules/tools/spw-code.js and the
 * literal parser load it when they first paint Spw, so pages without Spw
 * never fetch it. Cascade stays components.
 */
export function ensureSpwSourceStyles() {
  return ensureDeferredStyles('spw-source-styles', '/public/css/components/spw-source.css');
}

/**
 * Site search dialog (components/site-search-dialog.css): the Ctrl/Cmd+K
 * route probe overlay. Runtime-owned: site-search.js loads it when first
 * building the dialog, leaving only the progressive host in core.css.
 */
export function ensureSiteSearchStyles() {
  return ensureDeferredStyles('spw-site-search-styles', '/public/css/components/site-search-dialog.css');
}
