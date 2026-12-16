/** Device reasons, social aspects, clip/crop math, search params, browse paths, and nav grouping for visual capture. */

import { createHash } from 'node:crypto';

import { VIEWPORT_STILL_RECIPES } from '../viewport-still-recipes.mjs';

export const SEAT_PRIORITY = Object.freeze(['hook', 'path', 'cluster', 'hub', 'read', 'wide']);

/** Compact/line-scale component specimens (chips, seat lines) legitimately sit under 40px tall. */
export function isLineScaleClip(job = {}, box = null) {
  if (job?.flow !== 'component') return false;
  if (job?.sizeToken === 'measure-compact' || job?.chapter === 'linguistics') return true;
  if (box?.semantics?.kind === 'chip') return true;
  return false;
}

/** A clip too thin or vacant to be a specimen. Page stills stay device frames. */
export function isStarvedClip(job = {}, box = null, occupancy = null) {
  if (job?.flow === 'page' || job?.still || job?.canvas === 'card') return false;
  const width = Number(box?.width || 0);
  const height = Number(box?.height || 0);
  const lineScale = isLineScaleClip(job, box);
  const minWidth = lineScale ? 36 : 96;
  const minHeight = lineScale ? 16 : 40;
  if (width < minWidth || height < minHeight) return true;
  if (occupancy?.occupancy === 'empty') return true;
  const textLength = Number(box?.textLength || 0);
  const minText = lineScale ? 2 : 24;
  if (occupancy?.occupancy === 'light' && !(occupancy.mediaCount > 0) && textLength < minText) return true;
  return false;
}

/** Compositor blanks compress hard. A small real clip can be well under 40KB. */
export function isBlankStill(buffer, job, clip = null) {
  const bytes = buffer?.length || 0;
  const pixels = Math.max(0, (clip?.width || 0) * (clip?.height || 0));
  if (bytes < 800) return true;
  if (job?.flow === 'page' && bytes < 48000) return true;
  if (pixels > 10000 && bytes / pixels < 0.025 && bytes < 25000) return true;
  if ((job?.flow === 'component' || job?.flow === 'template') && bytes < 500) return true;
  return false;
}

/** Device reasons used for QA. Aliases map onto harness viewport ids. */
export const DEVICE_REASONS = Object.freeze({
  pocket: Object.freeze({
    id: 'pocket',
    viewport: 'phone',
    width: 390,
    height: 844,
    media: '(max-width: 45rem) and (max-aspect-ratio: 3/4)',
    wonder: 'One hand. Tall. The region has to stand without leftover tracks.',
  }),
  phablet: Object.freeze({
    id: 'phablet',
    viewport: 'phablet',
    width: 430,
    height: 932,
    media: '(max-width: 45rem) and (min-width: 26.25rem) and (max-aspect-ratio: 3/4)',
    wonder: 'Tall one-hand. Chip rows and wrap before leftover tracks; not a second pocket alias.',
  }),
  fold: Object.freeze({
    id: 'fold',
    viewport: 'tablet',
    width: 768,
    height: 1024,
    media: '(min-width: 45rem) and (max-width: 61.24rem) and (min-aspect-ratio: 3/4) and (max-aspect-ratio: 4/3)',
    wonder: 'Square-ish desk. Leftover frames wrap inside cluster seats; main is not two equal columns.',
  }),
  broadsheet: Object.freeze({
    id: 'broadsheet',
    viewport: 'desktop',
    width: 1440,
    height: 900,
    media: '(min-width: 61.25rem)',
    wonder: 'Room to spare. Cluster leftover tracks and years 3-up should actually spend it.',
  }),
});

/**
 * Named social canvases. `fit` is the unique precipitate: the still is the
 * component's own box, not a feed crop. Named ratios are the postable versions.
 */
export const SOCIAL_ASPECTS = Object.freeze({
  fit: Object.freeze({
    id: 'fit',
    ratio: null,
    ratioLabel: 'content-fit',
    width: null,
    height: null,
    wonder: 'The card is the component physics. Ratio is a consequence, not a crop.',
  }),
  square: Object.freeze({
    id: 'square',
    ratio: 1,
    ratioLabel: '1/1',
    width: 1080,
    height: 1080,
    wonder: 'Equal pressure — chip, card, and region compete on one plane.',
  }),
  portrait: Object.freeze({
    id: 'portrait',
    ratio: 4 / 5,
    ratioLabel: '4/5',
    width: 1080,
    height: 1350,
    wonder: 'Feed portrait. Leftover packing and years 3-up become the intrigue.',
  }),
  story: Object.freeze({
    id: 'story',
    ratio: 9 / 16,
    ratioLabel: '9/16',
    width: 1080,
    height: 1920,
    wonder: 'Pocket height — one region, one breath.',
  }),
  landscape: Object.freeze({
    id: 'landscape',
    ratio: 16 / 9,
    ratioLabel: '16/9',
    width: 1920,
    height: 1080,
    wonder: 'Broadsheet still. Cluster leftover tracks read as a desk.',
  }),
  og: Object.freeze({
    id: 'og',
    ratio: 1.91,
    ratioLabel: '1.91/1',
    width: 1200,
    height: 630,
    wonder: 'Link preview. Hook copy has to survive a short crop.',
  }),
});

export const VIEWPORT_ALIASES = Object.freeze({
  pocket: 'phone',
  fold: 'tablet',
  broadsheet: 'desktop',
  phone: 'phone',
  phablet: 'phablet',
  tablet: 'tablet',
  laptop: 'laptop',
  desktop: 'desktop',
  wide: 'wide',
});

export function sha8(text) {
  return createHash('sha256').update(String(text || '')).digest('hex').slice(0, 8);
}

export function extFor(format) {
  return format === 'jpeg' ? 'jpg' : format;
}

export function routePath(route) {
  return String(route || '/').split('#')[0] || '/';
}

export function routeFileId(route) {
  return routePath(route).replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'home';
}

export function navigationKey(route, viewportId) {
  return `${routePath(route)}|${viewportId}`;
}

export function ratioLabel(width, height) {
  if (!width || !height) return null;
  const r = width / height;
  for (const aspect of Object.values(SOCIAL_ASPECTS)) {
    if (aspect.ratio && Math.abs(aspect.ratio - r) < 0.025) return aspect.ratioLabel;
  }
  return `${Math.round(r * 100) / 100}`;
}

export function cropToAspect(box, aspect, padding = 0) {
  if (!box) return null;
  const spec = typeof aspect === 'string' ? SOCIAL_ASPECTS[aspect] : aspect;
  const padded = {
    x: box.x - padding,
    y: box.y - padding,
    width: box.width + padding * 2,
    height: box.height + padding * 2,
    viewportX: (box.viewportX ?? 0) - padding,
    viewportY: (box.viewportY ?? 0) - padding,
  };
  if (!spec || spec.id === 'fit' || !spec.ratio) {
    return {
      ...padded,
      aspect: 'fit',
      ratioLabel: ratioLabel(padded.width, padded.height),
    };
  }

  const target = spec.ratio;
  const current = padded.width / Math.max(1, padded.height);
  let { x, y, width, height, viewportX, viewportY } = padded;
  if (current > target) {
    width = padded.height * target;
    x = padded.x + (padded.width - width) / 2;
    viewportX = padded.viewportX + (padded.width - width) / 2;
  } else {
    height = padded.width / target;
    y = padded.y + (padded.height - height) / 2;
    viewportY = padded.viewportY + (padded.height - height) / 2;
  }
  return {
    x,
    y,
    width,
    height,
    viewportX,
    viewportY,
    aspect: spec.id,
    ratioLabel: spec.ratioLabel,
  };
}

export const CLIP_MAX_HEIGHT = 8000;

/** Header-only text from a region/component still — the clip missed the specimen. */
export function looksLikeShellChrome(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  return /^(#>\s*)?SPWASHI\b/i.test(t) && /\bROUTES\b/i.test(t) && t.length < 480;
}

/**
 * Clip in CSS pixels.
 * `document` space is the element's page box (captureBeyondViewport).
 * `viewport` space is the visible slice after scroll.
 */
export function clipForBox(box, viewport, padding, aspect, {
  space = 'document',
  maxHeight = CLIP_MAX_HEIGHT,
} = {}) {
  const cropped = cropToAspect(box, aspect || 'fit', padding);
  if (!cropped) return null;
  if (space === 'viewport') {
    const vpW = viewport?.width || 1440;
    const vpH = viewport?.height || 900;
    const rawX = cropped.viewportX ?? 0;
    const rawY = cropped.viewportY ?? 0;
    const viewportX = Math.max(0, Math.floor(rawX));
    const viewportY = Math.max(0, Math.floor(rawY));
    const adjustedWidth = cropped.width + Math.min(0, rawX);
    const adjustedHeight = cropped.height + Math.min(0, rawY);
    return {
      x: viewportX,
      y: viewportY,
      width: Math.max(2, Math.min(vpW - viewportX, Math.ceil(adjustedWidth))),
      height: Math.max(2, Math.min(vpH - viewportY, Math.ceil(adjustedHeight))),
      scale: 1,
      aspect: cropped.aspect,
      ratioLabel: cropped.ratioLabel,
      coordinateSpace: 'viewport',
      captureBeyondViewport: false,
    };
  }
  const rawDocX = cropped.x ?? 0;
  const rawDocY = cropped.y ?? 0;
  const docX = Math.max(0, Math.floor(rawDocX));
  const docY = Math.max(0, Math.floor(rawDocY));
  const adjustedDocWidth = cropped.width + Math.min(0, rawDocX);
  const adjustedDocHeight = cropped.height + Math.min(0, rawDocY);
  return {
    x: docX,
    y: docY,
    width: Math.max(2, Math.ceil(adjustedDocWidth)),
    height: Math.max(2, Math.min(maxHeight, Math.ceil(adjustedDocHeight))),
    scale: 1,
    aspect: cropped.aspect,
    ratioLabel: cropped.ratioLabel,
    coordinateSpace: 'document',
    captureBeyondViewport: true,
  };
}

export function clipSpaceForJob(job) {
  if (job?.clipSpace === 'viewport' || job?.clipSpace === 'document') return job.clipSpace;
  // Page and named viewport stills are the device frame, including chrome.
  if (!job || job.flow === 'page' || job.still) return null;
  if (job.canvas === 'card' || job.flow === 'template' || job.flow === 'region' || job.flow === 'component') {
    return 'document';
  }
  return 'document';
}

export function isMissedSpecimen(job, box) {
  if (!job || job.flow === 'page' || job.canvas === 'card') return false;
  return looksLikeShellChrome(box?.text);
}

function viewportFamily(id) {
  const alias = VIEWPORT_ALIASES[id] || id;
  const reason = DEVICE_REASONS[id]
    || Object.values(DEVICE_REASONS).find((entry) => entry.id === id || entry.viewport === id);
  return new Set([id, alias, reason?.id, reason?.viewport].filter(Boolean));
}

export function viewportMatchesScenario(viewportId, layoutScenarios) {
  if (!layoutScenarios?.length) return true;
  const wanted = viewportFamily(viewportId);
  return layoutScenarios.some((scenario) => {
    for (const token of viewportFamily(scenario)) {
      if (wanted.has(token)) return true;
    }
    return false;
  });
}

export function deviceReasonFor(viewportId) {
  return DEVICE_REASONS[viewportId]
    || Object.values(DEVICE_REASONS).find((entry) => entry.viewport === viewportId)
    || null;
}

export function browseStem(job) {
  return String(job?.id || 'still')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    || 'still';
}

function climateClusterKey(conditions = {}, attention = {}) {
  const pack = conditions?.themePack ? String(conditions.themePack) : '';
  const dark = conditions?.colorMode === 'dark';
  const hc = conditions?.highContrast === 'on' || conditions?.highContrast === true;
  if (pack && dark && hc) return `${pack}-dark-high-contrast`;
  if (pack && dark) return `${pack}-dark`;
  if (pack && hc) return `${pack}-high-contrast`;
  if (pack) return pack;
  if (hc && dark) return 'dark-high-contrast';
  if (hc) return 'high-contrast';
  if (dark) return 'dark-mode';
  if (conditions?.reducedMotion === 'reduce' || conditions?.reducedMotion === true) return 'reduced-motion';
  if (attention?.probe && !attention?.section) return 'operator-probe';
  if (attention?.section || attention?.probe) return 'section-pin';
  return '';
}

/**
 * Settings the capture can pass as a query. Keys are setting names, values
 * the canonical query key (first alias in settings-query-parity.js
 * SETTINGS_TO_QUERY; a test keeps them in step).
 */
export const CAPTURE_SETTING_QUERY = Object.freeze({
  paletteResonance: 'palette',
  componentDensity: 'component-density',
  semanticDensity: 'semantic-density',
  layoutTuner: 'layout',
  spacingTuner: 'spacing',
  interactionTuner: 'interaction',
  explorePosture: 'explore-posture',
});

/** Environment axes CDP sets, not the page: scripts, display mode, forced colors. */
export function captureScriptOff(conditions = {}) {
  return conditions?.script === 'off' || conditions?.script === false;
}

function environmentClusterTokens(conditions = {}) {
  const tokens = [];
  for (const [setting, key] of Object.entries(CAPTURE_SETTING_QUERY)) {
    if (conditions?.[setting]) tokens.push(`${key}-${conditions[setting]}`);
  }
  if (conditions?.displayMode === 'standalone') tokens.push('standalone');
  if (conditions?.forcedColors === 'active' || conditions?.forcedColors === true) tokens.push('forced-colors');
  if (captureScriptOff(conditions)) tokens.push('js-off');
  return tokens;
}

/** Folder suffix: the climate name, then any settings or environment axes. */
export function conditionClusterKey(conditions = {}, attention = {}) {
  const base = climateClusterKey(conditions, attention);
  const extra = environmentClusterTokens(conditions || {});
  return [base, ...extra].filter(Boolean).join('-');
}

export function captureSearchParams(conditions = {}, attention = {}) {
  const params = new URLSearchParams();
  if (conditions.colorMode) params.set('color-mode', conditions.colorMode);
  if (conditions.themePack) params.set('theme', conditions.themePack);
  if (conditions.highContrast === 'on' || conditions.highContrast === true) {
    params.set('high-contrast', 'on');
  }
  if (conditions.enhancement) params.set('enhancement', conditions.enhancement);
  for (const [setting, key] of Object.entries(CAPTURE_SETTING_QUERY)) {
    if (conditions[setting]) params.set(key, String(conditions[setting]));
  }
  if (attention.section) params.set('pin', attention.section);
  if (attention.probe) params.set('probe', attention.probe);
  return params;
}

/** Recovery must wait as long as the first specimen nav — flourish CSS is idle. */
export function captureRecoverSettleMs(settleMs, { floorMs = 2500 } = {}) {
  const requested = Number(settleMs);
  if (!Number.isFinite(requested) || requested <= 0) return floorMs;
  return Math.max(requested, floorMs);
}

export function mergeAttentionIntoSearch(search = '', attention = {}) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  captureSearchParams({}, attention).forEach((value, key) => {
    params.set(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function captureSearchNeedsAttention(search = '', attention = {}) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  if (attention.probe && params.get('probe') !== String(attention.probe)) return true;
  if (attention.section && params.get('pin') !== String(attention.section)) return true;
  return false;
}

function navigationRouteForJob(job) {
  const route = job?.specimenRoute || '/';
  // Stills and section pins rely on #hash for scroll/target state; region and component clips select by DOM selector.
  return (job?.still || job?.attention?.section) ? route : routePath(route);
}

export function specimenNavigationKey(job) {
  const lens = job?.lens ? `${job.lens.id}:${job.lens.value}` : 'plain';
  const env = conditionClusterKey(job?.conditions, job?.attention);
  const pin = job?.attention?.section || job?.attention?.probe || '';
  return `${navigationRouteForJob(job)}|${job?.viewportId || ''}|${env}|${pin}|${lens}`;
}

/** Folder a person arrows through in the file tree. JSON and errors stay out. */
export function browseCluster(job) {
  if (job?.track === 'social' || job?.canvas === 'card' || job?.flow === 'template') return 'social';
  const viewport = job?.viewportId || 'desktop';
  const env = conditionClusterKey(job?.conditions, job?.attention);
  return env ? `${viewport}--${env}` : viewport;
}

function browseRank(job) {
  const recipe = VIEWPORT_STILL_RECIPES.findIndex((recipe) => recipe.id === job?.id);
  if (recipe >= 0) return recipe;
  if (job?.still) return 50;
  if (job?.flow === 'page') return 80;
  const seat = SEAT_PRIORITY.indexOf(job?.seat);
  if (seat >= 0) return 100 + seat;
  return 200;
}

export function compareBrowseOrder(a, b) {
  const rank = browseRank(a) - browseRank(b);
  if (rank) return rank;
  return String(a?.id || '').localeCompare(String(b?.id || ''));
}

export function jobFile(job, format = 'jpeg') {
  const ext = extFor(format);
  const stem = browseStem(job);
  if (job?.track === 'social' || job?.canvas === 'card' || job?.flow === 'template') {
    return `captures/social/${stem}--${job.aspect || 'fit'}.${ext}`;
  }
  const cluster = browseCluster(job);
  if (job?.walk) {
    const slug = routeFileId(job.specimenRoute);
    return `captures/${cluster}/${slug}--00000.${ext}`;
  }
  const seq = String(job?.browseIndex || 1).padStart(2, '0');
  return `captures/${cluster}/${seq}-${stem}.${ext}`;
}

export function errorFile(kind, job, format = 'jpeg') {
  const ext = extFor(format);
  const cluster = job?.viewportId || browseCluster(job) || 'qa';
  return `captures/errors/${cluster}--${kind}--${browseStem(job)}.${ext}`;
}

/** Number stills inside each viewport folder so arrow-key preview follows review order. */
export function assignBrowsePaths(jobs, format = 'jpeg') {
  const clusters = new Map();
  for (const job of jobs || []) {
    const cluster = browseCluster(job);
    if (!clusters.has(cluster)) clusters.set(cluster, []);
    clusters.get(cluster).push(job);
  }
  for (const group of clusters.values()) {
    group.sort(compareBrowseOrder);
    group.forEach((job, index) => {
      job.browseIndex = index + 1;
      job.file = jobFile(job, format);
    });
  }
  return jobs || [];
}

export function sourceFilesForComponent(fixture) {
  return [fixture.snippet, fixture.cssOwner].filter(Boolean);
}

export function sourceFilesForEcology(fixture) {
  const routeFile = `${routePath(fixture.specimenRoute).replace(/^\//, '')}index.html`.replace(/^index.html$/, 'index.html');
  return [routeFile, fixture.cssOwner, 'public/css/systems/region-seats.css', 'public/css/shell/layout.css'].filter(Boolean);
}

export function fingerprintJob(job, hashes = {}) {
  return sha8([
    job.kind,
    job.id,
    job.track,
    job.flow,
    job.viewportId,
    job.aspect || '',
    job.lens ? `${job.lens.id}:${job.lens.value}` : '',
    job.selector || '',
    hashes.snippet || '',
    hashes.css || '',
  ].join('|'));
}

export function jobTouchesChanged(job, changedFiles) {
  if (!changedFiles?.length) return true;
  return job.sourceFiles.some((file) => changedFiles.some((changed) => (
    changed === file
    || changed.endsWith(`/${file}`)
    || file.endsWith(changed)
  )));
}

export function shouldSkipJob(job, { priorFingerprints, existingFiles } = {}) {
  if (!job.fingerprint || !job.file) return false;
  const known = priorFingerprints instanceof Set
    ? priorFingerprints.has(job.fingerprint)
    : Boolean(priorFingerprints?.[job.fingerprint]);
  const exists = existingFiles instanceof Set
    ? existingFiles.has(job.file)
    : Boolean(existingFiles?.[job.file]);
  return known && exists;
}

export function groupJobsByNavigation(jobs) {
  const groups = [];
  const index = new Map();
  for (const job of jobs) {
    if (job.flow === 'template' || job.canvas === 'card') {
      groups.push({
        key: `card|${job.id}|${job.viewportId}|${job.aspect || 'qa'}`,
        route: null,
        viewportId: job.viewportId,
        canvas: 'card',
        jobs: [job],
      });
      continue;
    }
    // Full-page stills do not share a tab. Home + theme packs killed the
    // shared target and the old `gone` path skipped the rest of the group.
    if (job.flow === 'page') {
      groups.push({
        key: `page|${job.id}|${specimenNavigationKey(job)}`,
        route: job.specimenRoute,
        viewportId: job.viewportId,
        canvas: 'specimen',
        jobs: [job],
      });
      continue;
    }
    const key = specimenNavigationKey(job);
    if (!index.has(key)) {
      const group = { key, route: navigationRouteForJob(job), viewportId: job.viewportId, canvas: 'specimen', jobs: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).jobs.push(job);
  }
  return groups;
}
