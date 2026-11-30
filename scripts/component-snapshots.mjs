#!/usr/bin/env node
/**
 * Component + region ecology capture (zero new npm deps).
 *
 * QA track: device-reason viewports (pocket / fold / broadsheet) and their media queries.
 * Social track: unique content-fit cards plus named feed crops for posting.
 *
 * Output is a review pack: stills + manifest.json + precipitate.json + index.html.
 * Not a pixel-diff baseline system until a fixture opts into baseline ownership.
 *
 * Usage:
 *   npm run visual:capture -- --base http://127.0.0.1:4173
 *   npm run visual:ecology
 *   npm run visual:social -- --ids frame-card
 *   npm run visual:capture -- --dry-plan
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

import { COMPONENT_FIXTURES } from '../public/js/kernel/component-fixtures.js';
import { REGION_ECOLOGY_FIXTURES } from '../public/js/kernel/region-ecology-fixtures.js';
import {
  FLOWS,
  DEFAULT_QA_FLOWS,
  DEFAULT_QA_VIEWPORTS,
  DEFAULT_ECOLOGY_VIEWPORTS,
  DEFAULT_SOCIAL_ASPECTS,
  SOCIAL_ASPECTS,
  VISIBILITY_LENSES,
  sha8,
  routePath,
  shouldSkipJob,
  fingerprintJob,
  socialViewport,
  templateDocumentHtml,
  buildCapturePlan,
  enhancementHint,
  marketingPrompt,
  intelligencePrompts,
  parseSpwCaptureTokens,
  formatCapturePlanSpw,
  estimatePlanCost,
  clipForBox,
  clipSpaceForJob,
  isMissedSpecimen,
  assessCaptureOccupancy,
  assessViewportSubject,
  assessStillAttention,
  assessStillOverflow,
  isBlankStill,
  isStarvedClip,
  formatCaptureExpression,
  errorFile,
  captureSearchParams,
  captureRecoverSettleMs,
  CAPTURE_MEASURE,
  evaluateTimeoutMsFor,
  screenshotTimeoutMsFor,
  REVIEW_CHAPTERS,
  classifyCaptureFailure,
  attentionMissError,
  attentionReceipt,
  attentionStepKind,
  attentionStepRequest,
  recaptureJobIds,
  reviewChapterFor,
  buildCaptureIndex,
  STILL_ATTENTION_READ_EXPRESSION,
  captureScriptOff,
  wanderBatch,
  loadWanderSpell,
  formatWanderReceipt,
  WANDER_DEFAULT_COUNT,
} from './lib/visual-capture-plan.mjs';
import {
  VIEWPORT_STILL_CHECKS,
  VIEWPORT_STILL_RECIPES,
  VIEWPORT_STILL_WANDERS,
} from './lib/viewport-still-recipes.mjs';
import {
  CAPTURE_PROFILES,
  DEFAULT_WALK_ROUTES,
  applyCaptureProfile,
  captureRunLayout,
  resolveCaptureProfile,
  walkFileName,
  writeRunPointer,
  writeRunsIndex,
} from './lib/capture-profiles.mjs';
import {
  GERM_CONTEXT_READ_EXPRESSION,
  buildGerms,
  formatGermsSpw,
  routeSubjectSelectors,
  germIdFor,
  germName,
  summarizeGerms,
} from './lib/visual-capture-germs.mjs';
import { recordGermLedger, siteStamp } from './lib/visual-capture-germ-keeping.mjs';
import {
  archiveKeptPack,
  writeArchiveIndex,
  pruneArchivePacks,
  sealWipToCommit,
  isArchiveOnly,
} from './lib/visual-capture-archive.mjs';
import {
  CdpSession,
  applyViewport,
  closePageTarget,
  createChromeProfileDir,
  installShutdown,
  isChromeSessionError,
  killProcessTree,
  navigateAndProbe,
  newPageTarget,
  openChrome,
  pickFreePort,
  pickViewports,
  resolveChrome,
  screenshotBuffer,
  spawnDevServer,
  waitForHttp,
  evaluateProbe,
  sleep,
  ROOT,
} from './lib/chrome-headless-harness.mjs';

/** The capture root: gitignored by the site, and the home of the germ ledger. */
const DEFAULT_PACK_ROOT = path.join(ROOT, 'design/components/captures');

function parseArgs(argv) {
  const options = {
    aspects: [],
    base: null,
    changed: false,
    chrome: null,
    dryPlan: false,
    ecology: false,
    flows: [...DEFAULT_QA_FLOWS],
    format: 'jpeg',
    help: false,
    ids: null,
    json: false,
    keep: false,
    prune: false,
    rebuildGerms: false,
    noLedger: false,
    index: false,
    seal: false,
    retain: 12,
    lenses: [],
    noComponents: false,
    out: DEFAULT_PACK_ROOT,
    port: 0,
    precipitate: false,
    quality: 70,
    quick: false,
    seats: null,
    settleMs: 2500,
    social: false,
    socialOnly: false,
    stills: false,
    checks: false,
    walk: false,
    walkRoutes: null,
    maxSlices: 8,
    maxNavs: null,
    themeViewport: null,
    retryErrors: null,
    profile: null,
    seed: null,
    count: null,
    timeoutMs: 45000,
    viewports: null,
    tokens: [],
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--dry-plan') options.dryPlan = true;
    else if (arg === '--ecology') options.ecology = true;
    else if (arg === '--stills') options.stills = true;
    else if (arg === '--checks') options.checks = true;
    else if (arg === '--walk') options.walk = true;
    else if (arg === '--profile' && argv[i + 1]) options.profile = argv[++i];
    else if (arg.startsWith('--profile=')) options.profile = arg.slice(10);
    else if (arg === '--budget' && argv[i + 1]) options.maxNavs = Number(argv[++i]) || 0;
    else if (arg.startsWith('--budget=')) options.maxNavs = Number(arg.slice(9)) || 0;
    else if (arg === '--retry-errors') options.retryErrors = true;
    else if (arg === '--seed' && argv[i + 1]) options.seed = argv[++i];
    else if (arg.startsWith('--seed=')) options.seed = arg.slice(7);
    else if (arg === '--count' && argv[i + 1]) options.count = Number(argv[++i]) || null;
    else if (arg.startsWith('--count=')) options.count = Number(arg.slice(8)) || null;
    else if (arg === '--no-components') options.noComponents = true;
    else if (arg === '--social') options.social = true;
    else if (arg === '--social-only') {
      options.social = true;
      options.socialOnly = true;
    }
    else if (arg === '--precipitate') options.precipitate = true;
    else if (arg === '--changed') options.changed = true;
    else if (arg === '--keep') options.keep = true;
    else if (arg === '--prune') options.prune = true;
    else if (arg === '--index') options.index = true;
    else if (arg === '--seal') options.seal = true;
    else if (arg === '--rebuild-germs') options.rebuildGerms = true;
    else if (arg === '--no-ledger') options.noLedger = true;
    else if (arg === '--retain' && argv[i + 1]) options.retain = Number(argv[++i]) || 12;
    else if (arg.startsWith('--retain=')) options.retain = Number(arg.slice(9)) || 12;
    else if (arg === '--quick') options.quick = true;
    else if (arg === '--base' && argv[i + 1]) options.base = argv[++i];
    else if (arg.startsWith('--base=')) options.base = arg.slice(7);
    else if (arg === '--out' && argv[i + 1]) {
      options.out = argv[++i];
      options.outExplicit = true;
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice(6);
      options.outExplicit = true;
    }
    else if (arg === '--chrome' && argv[i + 1]) options.chrome = argv[++i];
    else if (arg.startsWith('--chrome=')) options.chrome = arg.slice(9);
    else if (arg === '--ids' && argv[i + 1]) options.ids = argv[++i].split(',').filter(Boolean);
    else if (arg.startsWith('--ids=')) options.ids = arg.slice(6).split(',').filter(Boolean);
    else if (arg === '--seats' && argv[i + 1]) options.seats = argv[++i].split(',').filter(Boolean);
    else if (arg.startsWith('--seats=')) options.seats = arg.slice(7).split(',').filter(Boolean);
    else if (arg === '--flows' && argv[i + 1]) {
      options.flows = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--flows=')) {
      options.flows = arg.slice(8).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg === '--viewports' && argv[i + 1]) {
      options.viewports = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--viewports=')) {
      options.viewports = arg.slice(12).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg === '--aspects' && argv[i + 1]) {
      options.aspects = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--aspects=')) {
      options.aspects = arg.slice(10).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg === '--lenses' && argv[i + 1]) {
      options.lenses = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg.startsWith('--lenses=')) {
      options.lenses = arg.slice(9).split(',').map((s) => s.trim()).filter(Boolean);
    } else if (arg === '--format' && argv[i + 1]) options.format = argv[++i];
    else if (arg.startsWith('--format=')) options.format = arg.slice(9);
    else if (arg === '--quality' && argv[i + 1]) options.quality = Number(argv[++i]) || options.quality;
    else if (arg === '--settle-ms' && argv[i + 1]) options.settleMs = Number(argv[++i]) || options.settleMs;
    else if (arg === '--timeout-ms' && argv[i + 1]) options.timeoutMs = Number(argv[++i]) || options.timeoutMs;
    else if (arg === '--port' && argv[i + 1]) options.port = Number(argv[++i]) || 0;
    else if (arg === '--fast') {
      options.quick = true;
      options.settleMs = 1500;
    } else if (arg === '--set') {
      options.ecology = true;
      options.format = options.precipitate ? options.format : 'jpeg';
    } else if (!arg.startsWith('-')) {
      options.tokens.push(arg);
    }
  }

  if (options.tokens.length) {
    const knownIds = [
      ...COMPONENT_FIXTURES.map((fixture) => fixture.id),
      ...REGION_ECOLOGY_FIXTURES.map((fixture) => fixture.id),
      ...VIEWPORT_STILL_RECIPES.map((recipe) => recipe.id),
      ...VIEWPORT_STILL_CHECKS.map((recipe) => recipe.id),
      ...VIEWPORT_STILL_WANDERS.map((recipe) => recipe.id),
    ];
    const parsed = parseSpwCaptureTokens(options.tokens, knownIds);
    if (parsed.seats.length) options.seats = [...new Set([...(options.seats || []), ...parsed.seats])];
    if (parsed.aspects.length) options.aspects = [...new Set([...options.aspects, ...parsed.aspects])];
    if (parsed.viewports.length) options.viewports = [...new Set([...(options.viewports || []), ...parsed.viewports])];
    if (parsed.lenses.length) options.lenses = [...new Set([...options.lenses, ...parsed.lenses])];
    if (parsed.ids.length) options.ids = [...new Set([...(options.ids || []), ...parsed.ids])];
    if (parsed.ecology) options.ecology = true;
    if (parsed.social) options.social = true;
    if (parsed.set) options.ecology = true;
    if (parsed.stills) options.stills = true;
    if (parsed.checks) {
      options.checks = true;
      options.stills = true;
    }
    if (parsed.walk) options.walk = true;
    if (parsed.seats.length && !parsed.ids.length) options.noComponents = true;
    if (options.tokens.includes('explore') || options.tokens.includes('iterate')) {
      options.profile = options.profile || 'explore';
    }
    if (options.tokens.includes('stabilize')) {
      options.profile = options.profile || 'stabilize';
    }
    if (parsed.wander) options.profile = options.profile || 'wander';
  }
  if (options.seed != null && !options.profile) options.profile = 'wander';
  // A hand-set --budget caps a wander draw; a profile's own budget stretches to fit it.
  options.budgetExplicit = options.maxNavs != null;

  if (options.profile) {
    const profile = resolveCaptureProfile(options.profile);
    if (!profile) {
      throw new Error(`Unknown capture profile: ${options.profile}. Use ${Object.keys(CAPTURE_PROFILES).join(', ')}`);
    }
    Object.assign(options, applyCaptureProfile(options, profile));
  }
  if (options.checks) options.stills = true;
  if (options.walk) {
    options.walkRoutes = options.walkRoutes || [...DEFAULT_WALK_ROUTES];
    options.noComponents = true;
  }
  const flowsPassed = argv.some((arg) => arg === '--flows' || arg.startsWith('--flows='));
  // Germs want all three scales, so a page still can name its regions and parts.
  const iterateProfile = ['explore', 'stabilize', 'germs'].includes(options.profile);
  if ((options.stills || options.walk) && !flowsPassed && !iterateProfile) {
    options.flows = ['page'];
    options.noComponents = true;
  }
  if (iterateProfile && !flowsPassed) {
    options.flows = ['page', 'region', 'component'];
    options.ecology = true;
    options.noComponents = false;
  }

  if (options.quick) {
    options.viewports = options.viewports || ['pocket', 'broadsheet'];
    options.settleMs = Math.min(options.settleMs, 2000);
    options.format = options.format === 'png' && options.precipitate ? 'png' : 'jpeg';
  }
  if (options.precipitate) {
    options.format = 'png';
    options.social = true;
    options.keep = true;
  }
  if (options.social && !options.aspects.length) options.aspects = [...DEFAULT_SOCIAL_ASPECTS];
  if (options.changed) options.keep = true;
  if (!options.viewports) {
    options.viewports = options.ecology && options.noComponents
      ? [...DEFAULT_ECOLOGY_VIEWPORTS]
      : [...DEFAULT_QA_VIEWPORTS];
  }
  const profileViewports = Boolean(options.profile && CAPTURE_PROFILES[options.profile]?.viewports);
  if (
    options.ecology
    && !options.noComponents
    && !profileViewports
    && !argv.some((arg) => arg === '--viewports' || arg.startsWith('--viewports='))
  ) {
    options.viewports = [...DEFAULT_ECOLOGY_VIEWPORTS];
  }
  return options;
}

function printHelp() {
  console.log(`visual-capture — component + region ecology stills

Tracks:
  qa       Device-reason viewports (pocket / fold / broadsheet)
  social   Unique content-fit prints + named feed crops

Public names (not Storybook stories):
  situation  Component + live copy in a room (region flow)
  print      Manufactured part on the compose.css bed (template flow)
  set        Midjourney-style plate of situations for review / direction

Usage:
  npm run spw:capture:plan -- hook
  npm run spw:capture -- situation set --dry-plan
  npm run visual:capture -- --dry-plan
  npm run visual:ecology
  npm run visual:social -- --ids frame-card --aspects fit,square,portrait
  npm run visual:capture -- --precipitate --ids frame-card,about-years --ecology

Options:
  --base URL         Server base (optional: auto-spawn dev-server)
  --out PATH         Review pack directory (default design/components/captures)
  --ids a,b          Job or fixture ids (still recipe id, component, or ecology)
  --seats hook,cluster
  --flows a,b        page,region,component,template (default region,component)
  --viewports a,b    phone,fold,desktop,pocket,broadsheet,…
  --aspects a,b      fit,square,portrait,story,landscape,og
  --lenses a,b       density,enhancement,tangibility,labels (opt-in visibility/tangibility)
  --ecology          Include region-ecology seats
  --stills           Named viewport stills (device frame after scroll/prepare). Default flow is page.
  --checks           Route/env/theme/attention pin stills (deep link, probe, focus spend, dark, reduced motion).
  --walk             Viewport-tall slices to the bottom of core routes.
  --profile name     explore | stabilize | ambient | walk | checks | survey | wander | germs
  --seed VALUE       Wander seed (default: UTC date). Same seed, same batch. Implies --profile wander.
  --count N          Wander batch size (default ${WANDER_DEFAULT_COUNT})
  --budget N         Cap specimen navs (explore default 12). Drops lowest-priority combinations.
  --retry-errors     Recapture job ids from the latest pack's named misses into a new run.
  --out PATH         Pack root (default design/components/captures). Runs nest as runs/<day>/<profile>/<clock>--<hash>/
  --no-components    Skip component fixtures
  --social           Emit unique/social cards on top of QA
  --social-only      Social cards only (content-fit + named aspects)
  --precipitate      PNG lock + precipitate.json (implies --social)
  --changed          Only jobs whose source files changed (implies --keep)
  --keep             Do not wipe the pack; skip unchanged fingerprints
  --prune            Drop oldest dated archive packs; keep --retain (default 12). Alone: prune without capturing.
  --index            Rebuild archive/index.html from dated stills. No Chrome.
  --seal             Move archive/images/_wip into archive/images/<commit>/. No Chrome.
  --rebuild-germs    Rebuild germs.json, germs.spw and the gallery for the latest run (or --out). No Chrome.
  --no-ledger        Skip the germ ledger commit (the pack root's own local git history).
  --retain N         How many dated packs to keep with --prune
  --dry-plan         Print navigation groups, no Chrome
  --quick            region+component, phone+desktop, jpeg
  --format jpeg|png  Review default jpeg; precipitate forces png
  --settle-ms N      Default 2500
  --json

Clips: region/component use the element's document box (beyond the viewport).
Runs nest as runs/<day>/<profile>/<clock>--<hash>/. Viewport folders use readable names (pocket, pocket--dark-mode).
Walks write home--00000.jpg, home--00844.jpg so slices sort down the page.
JSON stays at pack root. Blanks/misses go in captures/errors/.
Every pack writes germs.json and germs.spw: each page, region and component still
with what holds it, what it holds, its kin, what it leans on, and the axes free to
re-stage it, plus restage / connect / vary prompts. npm run visual:germs captures
all three scales at pocket and broadsheet. The pack root is its own local git repo
(ignored by the site): each run commits germs/<profile>.spw there, so git log -p
shows how a germ moved. npm run visual:keep -- <germ id> shelves one in the site.
Retries keep the clip. Header-only hits are miss--, not specimen stills.
`);
}

function captureQuery(url, job = null) {
  const u = new URL(url);
  const lens = job?.lens;
  if (lens?.query && lens?.value) u.searchParams.set(lens.query, lens.value);
  // Conditions before house defaults, so a drawn interaction axis beats calm.
  const extra = captureSearchParams(job?.conditions || {}, job?.attention || {});
  extra.forEach((value, key) => {
    if (!u.searchParams.has(key)) u.searchParams.set(key, value);
  });
  if (!u.searchParams.has('interaction')) u.searchParams.set('interaction', 'calm');
  if (!u.searchParams.has('precipitate')) u.searchParams.set('precipitate', 'print');
  if (!u.searchParams.has('capture-mode')) u.searchParams.set('capture-mode', 'screenshot');
  return u.href;
}

/**
 * Scripts off must be set before the page loads, and set back after, so it
 * sits beside applyEmulatedMedia. Tracked per session to skip no-op sends.
 */
const scriptStateBySession = new WeakMap();
const mediaSetBySession = new WeakMap();

async function applyScriptExecution(session, conditions = {}) {
  const disabled = captureScriptOff(conditions);
  if ((scriptStateBySession.get(session) || false) === disabled) return;
  try {
    await session.send('Emulation.setScriptExecutionDisabled', { value: disabled });
    scriptStateBySession.set(session, disabled);
  } catch {
    // older Chrome: the still then shows the scripted page; the folder name still says js-off
  }
}

/**
 * Media features go on before Page.navigate: boot-time matchMedia readers
 * (display-mode in site-settings-ui and pwa-update-handler) look once.
 */
async function applyEmulatedMedia(session, conditions = {}) {
  const features = [];
  if (conditions.colorMode === 'dark' || conditions.colorScheme === 'dark') {
    features.push({ name: 'prefers-color-scheme', value: 'dark' });
  } else if (conditions.colorMode === 'light' || conditions.colorScheme === 'light') {
    features.push({ name: 'prefers-color-scheme', value: 'light' });
  }
  if (conditions.reducedMotion === 'reduce' || conditions.reducedMotion === true) {
    features.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  }
  if (conditions.displayMode === 'standalone') {
    features.push({ name: 'display-mode', value: 'standalone' });
  }
  if (conditions.forcedColors === 'active' || conditions.forcedColors === true) {
    features.push({ name: 'forced-colors', value: 'active' });
  }
  // Send an empty list only to clear what the previous still set, so forced
  // colors or standalone do not leak into the next boot. An unconditional empty
  // send before every navigation kept home-cauldron-open's dialog from pinning.
  const hadFeatures = mediaSetBySession.get(session) === true;
  if (!features.length && !hadFeatures) return;
  try {
    await session.send('Emulation.setEmulatedMedia', { features });
    mediaSetBySession.set(session, features.length > 0);
  } catch {
    // optional on older Chrome
  }
}

/** After load: wait for the runtime to write the theme attributes the still asked for. */
async function awaitCaptureTheme(session, conditions = {}, timeoutMs = CAPTURE_MEASURE.evaluateTimeoutMs) {
  const pack = conditions.themePack || '';
  const mode = conditions.colorMode || '';
  // Scripts off: nothing will write the theme attributes, so there is nothing to wait for.
  if ((!pack && !mode) || captureScriptOff(conditions)) return;
  try {
    await session.send('Runtime.evaluate', {
      expression: `(() => new Promise((resolve) => {
        const deadline = Date.now() + 1800;
        const wantPack = ${JSON.stringify(pack)};
        const wantMode = ${JSON.stringify(mode)};
        const tick = () => {
          const html = document.documentElement;
          const packOk = !wantPack || html.getAttribute('data-spw-theme-pack') === wantPack;
          const modeOk = !wantMode || html.getAttribute('data-spw-color-mode') === wantMode;
          if ((packOk && modeOk) || Date.now() > deadline) resolve({ packOk, modeOk });
          else requestAnimationFrame(tick);
        };
        tick();
      }))()`,
      awaitPromise: true,
      returnByValue: true,
    }, timeoutMs);
  } catch {
    // theme wait is best-effort
  }
}

function gitChangedFiles() {
  const result = spawnSync('git', ['diff', '--name-only', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (result.status !== 0) return [];
  return result.stdout.split('\n').map((line) => line.trim()).filter(Boolean);
}

function visitorOverlayPinJob(job) {
  const prepare = job?.prepare;
  if (!prepare) return false;
  const has = (key) => Array.isArray(prepare[key]) && prepare[key].length;
  return has('charge') || has('hold') || has('contextmenu');
}

function pinVisitorOverlaysScript({ assert = false } = {}) {
  return `(() => {
    const pinOverlay = (el) => {
      if (!el) return false;
      el.style.removeProperty('inset');
      el.style.setProperty('position', 'fixed', 'important');
      el.style.setProperty('top', '4.75rem', 'important');
      el.style.setProperty('left', '0.75rem', 'important');
      el.style.setProperty('right', 'auto', 'important');
      el.style.setProperty('bottom', 'auto', 'important');
      el.style.setProperty('inset-block-start', '4.75rem', 'important');
      el.style.setProperty('inset-block-end', 'auto', 'important');
      el.style.setProperty('inset-inline-start', '0.75rem', 'important');
      el.style.setProperty('inset-inline-end', 'auto', 'important');
      el.style.setProperty('transform', 'none', 'important');
      el.style.setProperty('translate', 'none', 'important');
      el.style.setProperty('z-index', '4000', 'important');
      el.style.setProperty('opacity', '1', 'important');
      el.style.setProperty('visibility', 'visible', 'important');
      if (getComputedStyle(el).display === 'none') {
        el.style.setProperty('display', 'grid', 'important');
      }
      if (el.classList.contains('spw-region-menu')) {
        el.style.setProperty('max-block-size', 'min(72dvh, calc(100dvh - 6.5rem))', 'important');
        el.style.setProperty('max-inline-size', 'min(22rem, calc(100vw - 1.5rem))', 'important');
      } else {
        el.style.setProperty('overflow', 'visible', 'important');
      }
      return true;
    };
    pinOverlay(document.querySelector('.spw-region-menu[data-spw-state="open"]'));
    pinOverlay(document.querySelector('.spw-topic-popover.is-visible'));
    pinOverlay(document.querySelector('.spw-pronunciation-hint.is-visible'));
    ${assert ? `const miss = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const visible = r.width > 8 && r.height > 8 && r.bottom > 12 && r.top < vh - 12 && r.right > 12 && r.left < vw - 12;
      if (!visible) {
        throw new Error('overlay-offscreen: ' + sel + ' ' + Math.round(r.top) + ',' + Math.round(r.left) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' vs ' + vw + 'x' + vh);
      }
    };
    miss('.spw-region-menu[data-spw-state="open"]');
    miss('.spw-topic-popover.is-visible');
    miss('.spw-pronunciation-hint.is-visible');` : ''}
    return true;
  })()`;
}

/**
 * Frames lay out lazily (content-visibility: auto with an estimated size), so
 * a jump scroll slides the subject as the frames it passes take their real
 * heights, and an off-screen subject is not painted: a document clip lands on
 * an empty box. A still shows what a reader sees once there, so each page
 * lays every frame out for real once, at navigation, before any measure.
 */
const REAL_GEOMETRY_EXPRESSION = `(async () => {
  if (!document.getElementById('spw-capture-real-geometry')) {
    const style = document.createElement('style');
    style.id = 'spw-capture-real-geometry';
    style.textContent = ':where(.spw-frame, [data-spw-kind="frame"]) { content-visibility: visible !important; }';
    document.head.append(style);
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return { frames: document.querySelectorAll('.spw-frame, [data-spw-kind="frame"]').length };
})()`;

async function layOutFramesForReal(session) {
  try {
    await evaluateProbe(session, REAL_GEOMETRY_EXPRESSION, 15000);
  } catch (error) {
    if (isChromeSessionError(error)) throw error;
    // The measure injects the same style if this missed; it only costs that measure more.
  }
}

/**
 * The still's germ: where the subject sits among the route's known subjects
 * and what it leans on. Its own evaluate, after the measure, so a slow served
 * fetch never costs the still; a miss leaves the germ unread.
 */
const GERM_READ_TIMEOUT_MS = 10000;

async function readGermContextFor(session, selector, germSubjects) {
  if (!selector || !Array.isArray(germSubjects)) return null;
  try {
    const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
      expression: `(async () => {
        ${GERM_CONTEXT_READ_EXPRESSION}
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        return readGermContext(el, ${JSON.stringify(selector)}, ${JSON.stringify(germSubjects)});
      })()`,
      returnByValue: true,
      awaitPromise: true,
    }, GERM_READ_TIMEOUT_MS);
    if (exceptionDetails) return null;
    return result?.value || null;
  } catch {
    // A wedged session shows itself on the next screenshot; the germ only goes unread.
    return null;
  }
}

async function measureSelector(session, selector, timeoutMs = CAPTURE_MEASURE.evaluateTimeoutMs, { skipScroll = false } = {}) {
  const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
    expression: `(async () => {
      const race = (promise, ms) => Promise.race([
        promise,
        new Promise((resolve) => setTimeout(resolve, ms)),
      ]);
      ${STILL_ATTENTION_READ_EXPRESSION}
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const html = document.documentElement;
      const body = document.body;
      if (html) html.setAttribute('data-spw-capture-mode', 'screenshot');
      if (body) body.setAttribute('data-spw-capture-mode', 'screenshot');
      // Frames lay out lazily (content-visibility: auto with an estimated size).
      // A jump scroll then slides the subject as the frames it passes take their
      // real heights, and an off-screen subject is not painted, so a document
      // clip lands on an empty box. A still shows what a reader sees once
      // there, so the capture lays every frame out for real first.
      const lazyFrames = document.querySelectorAll('.spw-frame, [data-spw-kind="frame"]').length;
      if (!document.getElementById('spw-capture-real-geometry')) {
        const realGeometry = document.createElement('style');
        realGeometry.id = 'spw-capture-real-geometry';
        realGeometry.textContent = ':where(.spw-frame, [data-spw-kind="frame"]) { content-visibility: visible !important; }';
        document.head.append(realGeometry);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      if (!${JSON.stringify(Boolean(skipScroll))}) {
        try { el.scrollIntoView({ behavior: 'auto', block: 'start', inline: 'nearest' }); }
        catch { el.scrollIntoView(true); }
      }
      if (document.fonts && document.fonts.ready) {
        try { await race(document.fonts.ready, ${CAPTURE_MEASURE.fontWaitMs}); } catch { /* ignore font errors */ }
      }
      const pendingImages = Array.from(el.querySelectorAll('img')).filter((img) => !img.complete);
      if (pendingImages.length) {
        await race(Promise.allSettled(pendingImages.map((img) => img.decode ? img.decode() : new Promise((res) => { img.onload = img.onerror = res; }))), ${CAPTURE_MEASURE.imageWaitMs});
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      // Off-screen frames lay out lazily (content-visibility: auto with an
      // estimated size), so a jump scroll can slide the subject for a beat.
      // Measure once two reads of its document box agree; a clip taken from a
      // moving box lands on empty ground.
      const settleStart = performance.now();
      const docBox = () => {
        const b = el.getBoundingClientRect();
        return { top: b.top + window.scrollY, height: b.height };
      };
      let prevBox = docBox();
      let moved = 0;
      let agreed = 0;
      while (agreed < 2 && performance.now() - settleStart < ${CAPTURE_MEASURE.settleBoxMs}) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const nextBox = docBox();
        const delta = Math.abs(nextBox.top - prevBox.top) + Math.abs(nextBox.height - prevBox.height);
        if (delta < 1) agreed += 1;
        else {
          agreed = 0;
          moved = Math.max(moved, delta);
        }
        prevBox = nextBox;
      }
      if (moved >= 1 && !${JSON.stringify(Boolean(skipScroll))}) {
        // It slid out of the frame it was scrolled to; bring it back before the shutter.
        try { el.scrollIntoView({ behavior: 'auto', block: 'start', inline: 'nearest' }); }
        catch { el.scrollIntoView(true); }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      // Timers stretch on a busy main thread, so the last agreeing pair is the verdict.
      const boxSettle = {
        ms: Math.round(performance.now() - settleStart),
        moved: Math.round(moved),
        settled: agreed >= 1,
        lazyFrames,
      };
      const r = el.getBoundingClientRect();
      const ds = el.dataset || {};
      const text = (el.innerText || '').trim();
      let composition = null;
      let pretext = null;
      let measurementError = null;

      try {
        const compositionUrl = new URL('/public/js/runtime/regions/composition-box-model.js', document.baseURI).href;
        const pretextUrl = new URL('/public/js/semantic/pretext-measurement-bus.js', document.baseURI).href;
        const [boxModule, pretextModule] = await race(Promise.all([
          import(compositionUrl),
          import(pretextUrl),
        ]), ${CAPTURE_MEASURE.importWaitMs});
        if (!boxModule || !pretextModule) {
          throw new Error('measurement modules timed out');
        }
        const boxSnapshot = boxModule.snapshotCompositionBox(el, { root: document });
        if (boxSnapshot) {
          composition = {
            role: boxSnapshot.role,
            presence: boxSnapshot.presence,
            measure: boxSnapshot.measure,
            sizeContext: boxSnapshot.sizeContext,
            contentTone: boxSnapshot.contentTone,
            settlePhase: boxSnapshot.settlePhase,
            flow: boxSnapshot.flow,
            box: boxSnapshot.box,
            packLocal: boxSnapshot.packLocal,
            packLayout: boxSnapshot.packLayout,
            packFill: boxSnapshot.packFill,
            story: boxSnapshot.story,
            semantics: boxSnapshot.semantics,
          };
        }

        const signals = pretextModule.readPretextSignals(el);
        if (signals?.host) {
          pretext = {
            kind: signals.kind || null,
            density: signals.density || null,
            measure: signals.measure || null,
            projection: signals.projection || null,
            ornament: signals.ornament || null,
            wrap: signals.wrap || null,
            widthClass: signals.widthClass || null,
            mode: signals.mode || null,
            preset: signals.preset || null,
            canonicalWidth: signals.canonicalWidth || null,
            projectedWidth: signals.projectedWidth || null,
            lineCount: signals.lineCount || null,
            projectedLineCount: signals.projectedLineCount || null,
            heightPx: signals.heightPx || null,
            measureKind: signals.measureKind,
            source: signals.source,
          };

          if (!signals.lineCount) {
            const hostRect = signals.host.getBoundingClientRect();
            const hostStyle = getComputedStyle(signals.host);
            const padding = (Number.parseFloat(hostStyle.paddingLeft) || 0)
              + (Number.parseFloat(hostStyle.paddingRight) || 0);
            const width = Math.max(40, hostRect.width - padding);
            const measured = await pretextModule.measureTextLayout({
              text: (signals.host.innerText || '').trim(),
              width,
            });
            pretext = {
              ...pretext,
              lineCount: measured.lineCount,
              projectedLineCount: measured.compareLineCount,
              heightPx: measured.height,
              widthPx: measured.width,
              compareWidthPx: measured.compareWidth,
              wrap: measured.wrap,
              measureKind: measured.measureKind,
              source: 'visual-capture-pretext',
            };
          }
        }
      } catch (error) {
        // Capture still proceeds; module-derived evidence is an enhancement.
        measurementError = String(error?.message || error || 'measurement module unavailable');
      }

      const res = {
        found: true,
        boxSettle,
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        viewportX: r.left,
        viewportY: r.top,
        width: r.width,
        height: r.height,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
        inView: r.bottom > 0 && r.top < (window.innerHeight || 1),
        semantics: {
          kind: ds.spwKind || el.getAttribute('data-spw-kind') || composition?.semantics?.kind || null,
          role: ds.spwRole || el.getAttribute('data-spw-role') || composition?.semantics?.role || composition?.role || null,
          region: ds.spwRegion || el.getAttribute('data-spw-region') || null,
          cluster: ds.spwCluster || el.getAttribute('data-spw-cluster') || null,
          feature: ds.spwFeature || el.getAttribute('data-spw-feature') || null,
          operator: ds.spwOperator || el.getAttribute('data-spw-operator') || null,
        },
        componentExpression: ds.spwSemanticExpression || el.getAttribute('data-spw-semantic-expression') || null,
        attention: readStillAttention(el),
        composition,
        pretext,
        measurementError,
        area: Math.round(r.width * r.height),
        childCount: el.childElementCount,
        mediaCount: el.querySelectorAll('img, picture, video, canvas, svg').length,
        interactiveCount: el.querySelectorAll('a[href], button, input, select, textarea, [role="button"]').length,
        textLength: text.length,
        text: text.slice(0, 240),
        clipOverflow: false,
        clipCulprit: (() => {
          const handles = el.querySelectorAll(':scope > .frame-topline > .frame-sigil, :scope > .frame-heading > .frame-sigil');
          for (const node of handles) {
            const hr = node.getBoundingClientRect();
            if (hr.width < 2 || hr.height < 2) continue;
            if (hr.right > r.right + 2 || hr.left < r.left - 2) return 'handle-sigil:' + node.textContent;
          }
          for (const node of el.querySelectorAll('*')) {
            // A picture cropped by its figure is the crop working, and SVG
            // boxes have no scroll width worth reading; neither is a clipped handle.
            if (node instanceof SVGElement || node.matches('picture, img, video, canvas, iframe')) continue;
            const cs = getComputedStyle(node);
            if (cs.display === 'inline' || cs.display === 'none' || cs.visibility === 'hidden') continue;
            if (node.clientWidth < 2) continue;
            const scrollsX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
            if (scrollsX) continue;
            // Two pixels is subpixel rounding; three is a word losing a letter.
            if (node.scrollWidth >= node.clientWidth + 3) {
              let p = node;
              while (p && p !== el.parentElement) {
                const ps = getComputedStyle(p);
                if (ps.overflowX === 'auto' || ps.overflowX === 'scroll') break;
                if (ps.overflowX === 'clip' || ps.overflowX === 'hidden') {
                  const nodeName = node.tagName.toLowerCase() + (node.className ? '.' + String(node.className).trim().replace(/\\s+/g, '.') : '');
                  const pName = p.tagName.toLowerCase() + (p.className ? '.' + String(p.className).trim().replace(/\\s+/g, '.') : '');
                  return nodeName + '[sw=' + node.scrollWidth + ',cw=' + node.clientWidth + ']_in_' + pName;
                }
                if (p === el) break;
                p = p.parentElement;
              }
            }
          }
          return null;
        })(),
      };
      res.clipOverflow = Boolean(res.clipCulprit);
      return res;
    })()`,
    returnByValue: true,
    awaitPromise: true,
  }, timeoutMs);
  if (exceptionDetails) throw new Error(exceptionDetails.text || 'measureSelector failed');
  return result?.value || null;
}

function escapeGalleryText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function galleryRecipe(capture) {
  const { specimenRoute, selector, prepare, conditions } = capture;
  if (!specimenRoute && !selector && !prepare && !conditions) return '';
  const recipe = JSON.stringify({ specimenRoute, selector, prepare, conditions }, null, 2);
  return `<details><summary>Capture recipe</summary><pre>${escapeGalleryText(recipe)}</pre></details>`;
}

function stillAnchor(germId) {
  return `still-${germName(germId)}`;
}

function galleryGermLinks(entries = []) {
  return entries.map((entry) => {
    const label = escapeGalleryText(entry.label || entry.germId || entry.name);
    const shared = entry.shared?.length ? ` <span class="meta">(${escapeGalleryText(entry.shared.join(', '))})</span>` : '';
    return entry.germId ? `<a href="#${stillAnchor(entry.germId)}">${label}</a>${shared}` : `${label}${shared}`;
  }).join(', ');
}

/** A still's germ, folded under its caption: line, relations, leanings, prompts to copy. */
function galleryGerm(germ) {
  if (!germ) return '';
  const own = germ.subject.authoredLine;
  const rows = [
    own?.text && `<dt>Own line</dt><dd><code>${escapeGalleryText(own.text)}</code> <span class="meta">(${escapeGalleryText(own.from)})</span></dd>`,
    germ.within.length && `<dt>Inside</dt><dd>${galleryGermLinks(germ.within)}</dd>`,
    germ.holds.length && `<dt>Holds</dt><dd>${galleryGermLinks(germ.holds)}</dd>`,
    germ.kin.length && `<dt>Kin</dt><dd>${galleryGermLinks(germ.kin)}</dd>`,
    `<dt>Free</dt><dd>${escapeGalleryText([...new Set(germ.free.map((f) => f.reality))].join(', ') || 'nothing in this frame')}</dd>`,
  ].filter(Boolean).join('');
  const prompt = (name, text) => `
          <p class="prompt"><span class="meta">${name}</span> ${escapeGalleryText(text)}
            <button type="button" class="copy" data-copy="${escapeGalleryText(text)}">copy</button></p>`;
  return `
        <details class="germ">
          <summary>Germ</summary>
          <p><code>${escapeGalleryText(germ.line)}</code>
            <button type="button" class="copy" data-copy="${escapeGalleryText(germ.line)}">copy</button></p>
          <dl>${rows}</dl>
          ${prompt('restage', germ.prompts.restage)}
          ${prompt('connect', germ.prompts.connect)}
          ${prompt('vary', germ.prompts.vary)}
        </details>`;
}

function galleryHtml(manifest, germs = []) {
  const germById = new Map(germs.map((germ) => [germ.germId, germ]));
  const linked = germs.filter((s) => s.within.length || s.holds.length || s.kin.length).length;
  const cards = (manifest.captures || []).map((c) => `
    <figure class="card" id="${stillAnchor(germIdFor(c))}" data-flow="${c.flow}" data-track="${c.track || 'qa'}" data-aspect="${c.aspect || 'qa'}" data-chapter="${c.chapter || ''}" data-fixture="${c.fixtureId || c.id || ''}">
      <a href="${escapeGalleryText(c.file)}"><img src="${escapeGalleryText(c.file)}" alt="${escapeGalleryText(c.alt || c.id)}" loading="lazy" width="${c.clip?.width || ''}" height="${c.clip?.height || ''}"/></a>
      <figcaption>
        <strong>${escapeGalleryText(c.id || c.fixtureId)}</strong> · ${c.chapter || 'page'} · ${c.track || 'qa'} · ${c.flow} · ${c.aspect || c.viewport || ''}
        <br/><span class="meta">${c.wonder || c.label || ''}</span>
        ${c.ratioLabel ? `<br/><code>${c.ratioLabel}</code>` : ''}
        ${c.clip?.coordinateSpace ? `<br/><code>${c.clip.coordinateSpace} ${Math.round(c.clip.x)},${Math.round(c.clip.y)} ${Math.round(c.clip.width)}×${Math.round(c.clip.height)}</code>` : ''}
        ${c.media ? `<br/><code>${c.media}</code>` : ''}
        ${c.captureExpression ? `<br/><code>${c.captureExpression}</code>` : ''}
        ${c.captureOccupancy?.occupancy ? `<br/><span class="meta">occupancy: ${c.captureOccupancy.occupancy}${c.captureOccupancy.reason ? ` · ${c.captureOccupancy.reason}` : ''}</span>` : ''}
        ${c.attention?.verdict && c.attention.verdict !== 'skip' ? `<br/><span class="meta">attention: ${c.attention.verdict}${c.attention.reason ? ` · ${c.attention.reason}` : ''}${c.attention.opacity != null ? ` · opacity ${c.attention.opacity}` : ''}</span>` : ''}
        ${c.textPreview ? `<br/><span class="meta">${String(c.textPreview).replace(/</g, '&lt;').slice(0, 160)}</span>` : ''}
        ${c.hint ? `<p>${escapeGalleryText(c.hint)}</p>` : ''}
        ${galleryGerm(germById.get(germIdFor(c)))}
        ${galleryRecipe(c)}
      </figcaption>
    </figure>`).join('\n');

  const errorCards = (manifest.errorArtifacts || []).map((e) => {
    const isImage = /\.(png|jpe?g|webp)$/i.test(e.file || '');
    const media = isImage
      ? `<a href="${escapeGalleryText(e.file)}"><img src="${escapeGalleryText(e.file)}" alt="${escapeGalleryText(`${e.kind} ${e.id || ''}`)}" loading="lazy"/></a>`
      : '';
    return `
    <figure class="card card--error">
      ${media}
      <figcaption>
        <strong>${e.kind}</strong> · ${e.id || ''} · ${e.viewport || ''} · ${e.flow || ''}
        <p>${escapeGalleryText(e.message || e.kind)}</p>
        <a href="${escapeGalleryText(e.file)}">Open artifact</a>
        ${e.twin ? `<br/><span class="meta">twin of ${e.twin}</span>` : ''}
        ${galleryRecipe(e)}
      </figcaption>
    </figure>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Visual capture pack · ${manifest.at || ''}</title>
  <style>
    :root { font-family: ui-sans-serif, system-ui, sans-serif; color: #1a1a1a; background: #f7f4ee; }
    body { margin: 0; padding: 1.5rem; }
    header { margin-bottom: 1.5rem; max-width: 64rem; }
    h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
    .meta { color: #555; font-size: 0.9rem; }
    .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
    .card { margin: 0; background: #fff; border: 1px solid #ddd4c4; border-radius: 0.5rem; overflow: hidden; }
    .card img { display: block; width: 100%; max-height: 14rem; height: auto; object-fit: contain; background: #eee; }
    .card--error { border-color: #c47a3a; }
    .card pre { margin: 0; padding: 0.75rem; font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; background: #f3ece3; }
    figcaption { padding: 0.65rem 0.75rem 0.85rem; font-size: 0.82rem; line-height: 1.35; }
    code { font-size: 0.75rem; color: #444; }
    .errors { margin-top: 2rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0 1rem; }
    .filters button { border: 1px solid #ccc; background: #fff; border-radius: 999px; padding: 0.25rem 0.7rem; cursor: pointer; }
    .filters button[aria-pressed="true"] { background: #1a9999; color: #fff; border-color: #1a9999; }
    .card:target { outline: 3px solid #1a9999; outline-offset: 2px; }
    .germ { margin-top: 0.5rem; }
    .germ summary { cursor: pointer; font-weight: 600; }
    .germ dl { display: grid; grid-template-columns: auto 1fr; gap: 0.15rem 0.5rem; margin: 0.4rem 0; }
    .germ dt { font-weight: 600; }
    .germ dd { margin: 0; }
    .germ code { overflow-wrap: anywhere; }
    .prompt { margin: 0.35rem 0; }
    .copy { font: inherit; font-size: 0.72rem; border: 1px solid #ccc; background: #fff; border-radius: 0.3rem; padding: 0 0.35rem; cursor: pointer; }
  </style>
</head>
<body>
  <header>
    <h1>Visual capture pack</h1>
    <p class="meta">Generated ${manifest.at || ''} · ${manifest.captures?.length || 0} stills · ${manifest.errors?.length || 0} named misses · chapters ${REVIEW_CHAPTERS.join(' → ')}</p>
    ${germs.length ? `<p class="meta">${germs.length} germs · ${linked} linked to another still · <a href="germs.json">germs.json</a> · <a href="germs.spw">germs.spw</a></p>` : ''}
    ${errorCards ? '<p><a href="#findings">Review capture findings</a></p>' : ''}
    <p class="meta"><a href="${manifest.archiveIndex || 'archive/index.html'}">Archive skim</a> · <a href="index.json">index.json</a> — stills cluster as <code>captures/&lt;viewport&gt;/NN-id.jpg</code>. Blanks, misses, and gone tabs live in <code>captures/errors/</code>.</p>
  </header>
  ${errorCards ? `<section class="errors" id="findings"><h2>Capture findings</h2><div class="grid">${errorCards}</div></section>` : ''}
  <section aria-labelledby="stills-title">
    <h2 id="stills-title">Captured stills</h2>
    <div class="filters" role="group" aria-label="Filter stills">
      <button type="button" data-filter="all" aria-pressed="true">all</button>
      ${REVIEW_CHAPTERS.map((chapter) => `<button type="button" data-filter="${chapter}">${chapter}</button>`).join('\n      ')}
      <button type="button" data-filter="qa">qa</button>
      <button type="button" data-filter="page">page</button>
      <button type="button" data-filter="region">region</button>
      <button type="button" data-filter="component">component</button>
    </div>
    <div class="grid" id="grid">${cards || '<p class="meta">No stills in this pack.</p>'}</div>
  </section>
  <script>
    document.querySelectorAll('.filters button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        const f = btn.dataset.filter;
        document.querySelectorAll('#grid .card').forEach((card) => {
          card.hidden = f !== 'all'
            && card.dataset.chapter !== f
            && card.dataset.track !== f
            && card.dataset.flow !== f
            && card.dataset.aspect !== f;
        });
      });
    });
    document.addEventListener('click', (event) => {
      const button = event.target.closest('button.copy');
      if (!button || !navigator.clipboard) return;
      navigator.clipboard.writeText(button.dataset.copy || '').then(() => {
        button.textContent = 'copied';
        setTimeout(() => { button.textContent = 'copy'; }, 1200);
      });
    });
  </script>
</body>
</html>`;
}

function errorArtifactRel(kind, job, ext = null) {
  const rel = errorFile(kind, job);
  if (!ext) return rel;
  const suffix = ext.startsWith('.') ? ext : `.${ext}`;
  return rel.replace(/\.[^.]+$/, suffix);
}

async function writeErrorArtifact(outDir, kind, job, { buffer, message, twin, attention = null } = {}) {
  const rel = buffer ? errorArtifactRel(kind, job) : errorArtifactRel(kind, job, '.txt');
  const abs = path.join(outDir, rel);
  await mkdir(path.dirname(abs), { recursive: true });
  if (buffer) await writeFile(abs, buffer);
  else {
    await writeFile(
      abs,
      [`${kind}`, `${job.id} ${job.viewportId} ${job.flow}`, message || '', twin ? `twin ${twin}` : '']
        .filter(Boolean)
        .join('\n') + '\n',
      'utf8',
    );
  }
  return {
    kind,
    file: rel,
    message: message || kind,
    twin: twin || null,
    id: job.id,
    fixtureId: job.fixtureId,
    viewport: job.viewportId,
    flow: job.flow,
    specimenRoute: job.specimenRoute,
    selector: job.selector,
    prepare: job.prepare,
    conditions: job.conditions,
    attention: attention || null,
  };
}

/** Fixtures and recipes a germ may name: parents, children, rooms. */
function germSubjectSources() {
  return [
    COMPONENT_FIXTURES,
    REGION_ECOLOGY_FIXTURES,
    VIEWPORT_STILL_RECIPES,
    VIEWPORT_STILL_CHECKS,
    VIEWPORT_STILL_WANDERS,
  ];
}

/** The rooms a subject declares, by id, for germs read from a manifest. */
function germRoomsById() {
  const rooms = new Map();
  for (const list of germSubjectSources()) {
    for (const entry of list) {
      if (entry?.id && entry.layoutScenarios && !rooms.has(entry.id)) rooms.set(entry.id, [...entry.layoutScenarios]);
    }
  }
  return rooms;
}

/** germs.json, germs.spw, and the gallery that shows them, for one pack. */
async function writeGermOutputs(outDir, manifest) {
  const rooms = germRoomsById();
  const subjects = germSubjectSources().flat();
  const captures = (manifest.captures || []).map((capture) => ({
    ...capture,
    layoutScenarios: capture.layoutScenarios
      || rooms.get(capture.id)
      || (capture.fixtureId ? rooms.get(capture.fixtureId) : null)
      || null,
  }));
  const germs = buildGerms(captures, {
    subjects,
    viewports: (manifest.viewports || []).map((v) => v.id),
  });
  const summary = summarizeGerms(germs);
  await writeFile(
    path.join(outDir, 'germs.json'),
    `${JSON.stringify({
      kind: 'visual-capture-germs',
      schema: germs[0]?.schema || null,
      at: manifest.at,
      run: manifest.run?.rel || null,
      note: 'Each still as a prompt: where it sits (within, holds, kin), what it leans on (assumes), and what may re-stage it (free). Pixels stay in the gitignored pack.',
      summary,
      germs,
    }, null, 2)}\n`,
  );
  await writeFile(
    path.join(outDir, 'germs.spw'),
    formatGermsSpw(germs, { at: manifest.at, run: manifest.run?.rel || '' }),
  );
  return { germs, summary };
}

/**
 * Commit a pack's stable germs to the capture root's own local repository.
 * Any pack under the default capture root is recorded (a run, or a rebuild of
 * one); a pack written elsewhere (--out to a scratch folder) is not. A
 * failure is reported and never fails the run.
 */
async function recordLedger(options, packDir, manifest, germs, { replace }) {
  const inside = path.resolve(packDir) === DEFAULT_PACK_ROOT
    || path.resolve(packDir).startsWith(`${DEFAULT_PACK_ROOT}${path.sep}`);
  if (!inside || options.noLedger || !germs.length) return;
  try {
    const result = await recordGermLedger(DEFAULT_PACK_ROOT, {
      profile: manifest.profile || manifest.run?.profile || 'capture',
      run: manifest.run?.rel || path.relative(DEFAULT_PACK_ROOT, packDir) || null,
      germs,
      replace,
      stamp: siteStamp(ROOT),
    });
    process.stdout.write(result.committed
      ? `[visual:germs] ledger ${result.sha} · ${result.entries.length} germs · git -C ${path.relative(ROOT, DEFAULT_PACK_ROOT)} log -p germs/\n`
      : '[visual:germs] ledger unchanged\n');
  } catch (error) {
    process.stderr.write(`[visual:germs] ledger skipped: ${error.message}\n`);
  }
}

/** The pack a no-Chrome step reads: an explicit --out, else the latest run. */
async function resolvePackDir(packRoot, outExplicit) {
  if (outExplicit) return packRoot;
  try {
    const latest = JSON.parse(await readFile(path.join(packRoot, 'runs', 'latest.json'), 'utf8'));
    return path.join(packRoot, latest.path);
  } catch {
    return packRoot;
  }
}

async function loadLatestErrorIds(packRoot) {
  try {
    const latest = JSON.parse(await readFile(path.join(packRoot, 'runs', 'latest.json'), 'utf8'));
    const manifestPath = path.join(packRoot, latest.path, 'manifest.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    return recaptureJobIds(manifest.errorArtifacts || []);
  } catch {
    return [];
  }
}

async function readPriorManifest(outDir) {
  try {
    return JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));
  } catch {
    return null;
  }
}

async function existingCaptureFiles(outDir) {
  const files = new Set();
  async function walk(dir, prefix) {
    let entries = [];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(path.join(dir, entry.name), rel);
        continue;
      }
      files.add(`captures/${rel}`);
    }
  }
  await walk(path.join(outDir, 'captures'), '');
  return files;
}

async function hashSources(job) {
  const hashes = { snippet: '', css: '' };
  if (job.snippet) {
    try { hashes.snippet = sha8(await readFile(path.join(ROOT, job.snippet), 'utf8')); } catch { /* missing snippet recorded by contracts */ }
  }
  if (job.cssOwner) {
    try { hashes.css = sha8(await readFile(path.join(ROOT, job.cssOwner), 'utf8')); } catch { /* same */ }
  }
  return hashes;
}

async function renderCardDocument(session, base, snippetHtml, aspect, viewport, sizeToken, lens = null) {
  const html = templateDocumentHtml(base, snippetHtml, { aspect, sizeToken, lens });
  await applyViewport(session, viewport);
  let frameId = null;
  try {
    const navigation = await session.send('Page.navigate', { url: `${base}/design/components/` }, 8000);
    frameId = navigation?.frameId || null;
  } catch {
    // Continue with the current frame; setDocumentContent still provides the bed.
  }
  if (!frameId) {
    const { frameTree } = await session.send('Page.getFrameTree');
    frameId = frameTree?.frame?.id || null;
  }
  if (!frameId) throw new Error('No main frame id for card document');
  await session.send('Page.setDocumentContent', { frameId, html });
  await new Promise((r) => setTimeout(r, 500));
}

function resolveJobViewport(job, qaViewports) {
  if (job.canvas === 'card') return socialViewport(job.aspect || 'fit');
  return qaViewports.find((viewport) => viewport.id === job.viewportId)
    || { id: job.viewportId, width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, hasTouch: false };
}

async function readPageExtent(session) {
  return evaluateProbe(session, `(() => ({
    scrollY: Math.round(window.scrollY),
    innerHeight: window.innerHeight || 1,
    scrollHeight: Math.max(
      document.documentElement.scrollHeight || 0,
      document.body?.scrollHeight || 0,
    ),
  }))()`, CAPTURE_MEASURE.evaluateTimeoutMs);
}

async function scrollPageTo(session, y) {
  return evaluateProbe(session, `(async () => {
    window.scrollTo(0, ${Number(y) || 0});
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return Math.round(window.scrollY);
  })()`, CAPTURE_MEASURE.evaluateTimeoutMs);
}

async function capturePageWalk(session, job, { viewport, format, quality }) {
  const ext = format === 'jpeg' ? 'jpg' : format;
  const cluster = String(job.file || '').replace(/^captures\//, '').split('/').slice(0, -1).join('/') || (job.viewportId || 'pocket');
  const maxSlices = Math.max(1, Number(job.maxSlices) || 8);
  const slices = [];
  const pinCaptureMode = `(() => {
    document.documentElement.setAttribute('data-spw-capture-mode', 'screenshot');
    document.body?.setAttribute('data-spw-capture-mode', 'screenshot');
  })()`;
  await evaluateProbe(session, pinCaptureMode);
  let extent = await readPageExtent(session);
  const lastY = Math.max(0, extent.scrollHeight - extent.innerHeight);
  let y = 0;
  for (let index = 0; index < maxSlices; index += 1) {
    await evaluateProbe(session, pinCaptureMode);
    await scrollPageTo(session, y);
    const buffer = await screenshotBuffer(session, { format, quality });
    const file = `captures/${cluster}/${walkFileName(job.specimenRoute, y, ext)}`;
    slices.push({
      buffer,
      file,
      y,
      scrollHeight: extent.scrollHeight,
      innerHeight: extent.innerHeight,
    });
    if (y >= lastY - 24) break;
    y = Math.min(lastY, y + extent.innerHeight);
    extent = await readPageExtent(session);
  }
  return slices;
}

async function applyCapturePrepare(session, job) {
  const prepare = job?.prepare;
  const attention = job?.attention || {};
  const close = Array.isArray(prepare?.close) ? prepare.close : (prepare?.close ? [prepare.close] : []);
  const open = Array.isArray(prepare?.open) ? prepare.open : (prepare?.open ? [prepare.open] : []);
  const check = Array.isArray(prepare?.check) ? prepare.check : (prepare?.check ? [prepare.check] : []);
  const click = Array.isArray(prepare?.click) ? prepare.click : (prepare?.click ? [prepare.click] : []);
  const charge = Array.isArray(prepare?.charge) ? prepare.charge : (prepare?.charge ? [prepare.charge] : []);
  const hold = Array.isArray(prepare?.hold) ? prepare.hold : (prepare?.hold ? [prepare.hold] : []);
  const contextmenu = Array.isArray(prepare?.contextmenu) ? prepare.contextmenu : (prepare?.contextmenu ? [prepare.contextmenu] : []);
  const hover = Array.isArray(prepare?.hover) ? prepare.hover : (prepare?.hover ? [prepare.hover] : []);
  const keys = Array.isArray(prepare?.keys) ? prepare.keys : (prepare?.keys ? [prepare.keys] : []);
  const focus = prepare?.focus;
  const needsPrepare = close.length || open.length || check.length || click.length || charge.length || hold.length || contextmenu.length || hover.length || keys.length || attention.section || attention.probe || Boolean(focus);
  await evaluateProbe(session, `(async () => {
    const html = document.documentElement;
    if (html) html.setAttribute('data-spw-capture-mode', 'screenshot');
    document.body?.setAttribute('data-spw-capture-mode', 'screenshot');
    if (!${needsPrepare ? 'true' : 'false'}) return true;
    for (const sel of ${JSON.stringify(close)}) {
      document.querySelectorAll(sel).forEach((el) => { if ('open' in el) el.open = false; });
    }
    for (const sel of ${JSON.stringify(open)}) {
      document.querySelectorAll(sel).forEach((el) => { if ('open' in el) el.open = true; });
    }
    for (const sel of ${JSON.stringify(check)}) {
      document.querySelectorAll(sel).forEach((el) => {
        if (el instanceof HTMLInputElement) {
          el.checked = true;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
    const clickSels = ${JSON.stringify(click)};
    const chargeSels = ${JSON.stringify(charge)};
    const holdSels = ${JSON.stringify(hold)};
    const menuSels = ${JSON.stringify(contextmenu)};
    const wantsSearch = clickSels.some((sel) => sel.includes('site-search'));
    const wantsCauldron = clickSels.some((sel) => sel.includes('memory-garden-cauldron'));
    const wantsNote = clickSels.some((sel) => sel.includes('living-term') || sel.includes('spw-living-term') || sel.includes('spw-concept'));
    const wantsLens = clickSels.some((sel) => sel.includes('data-set-mode') || sel.includes('mode-switch'));
    const wantsHint = chargeSels.length > 0;
    const wantsRegionMenu = menuSels.length > 0;
    const wantsTopic = holdSels.some((sel) => sel.includes('spw-topic') || sel.includes('data-spw-topic'));
    if (clickSels.length || chargeSels.length || holdSels.length || menuSels.length) {
      const readyDeadline = Date.now() + 4000;
      while (Date.now() < readyDeadline) {
        const searchReady = !wantsSearch || typeof window.spwSearch?.open === 'function';
        const cauldronReady = !wantsCauldron || Boolean(document.querySelector('#spw-cauldron-dialog'));
        const noteReady = !wantsNote || Boolean(document.querySelector('.spw-living-term[role="button"], [data-spw-living-term][role="button"]'));
        const lensReady = !wantsLens || Boolean(document.querySelector('.mode-switch [data-set-mode][data-spw-variant-bound="true"]'));
        if (searchReady && cauldronReady && noteReady && lensReady) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (wantsSearch && typeof window.spwSearch?.open !== 'function') {
        try {
          const mod = await import('/public/js/runtime/navigation/site-search.js');
          mod.initSiteSearch?.(null, document);
        } catch { /* catalog may still win */ }
      }
      if (wantsCauldron && !document.querySelector('#spw-cauldron-dialog')) {
        const mod = await import('/public/js/interface/composition.js');
        mod.initCauldron();
      }
      if (wantsNote && !document.querySelector('.spw-living-term[role="button"], [data-spw-living-term][role="button"]')) {
        try {
          const mod = await import('/public/js/interface/haptics.js');
          mod.initSpwHaptics?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsHint) {
        try {
          const mod = await import('/public/js/interface/pronunciation.js');
          mod.initPronunciationHints?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsRegionMenu) {
        try {
          const mod = await import('/public/js/runtime/regions/region-menu.js');
          mod.initSpwRegionMenu?.(null, document);
        } catch { /* catalog may still win */ }
      }
      if (wantsTopic) {
        try {
          const mod = await import('/public/js/interface/topic-discovery.js');
          mod.initTopicDiscovery?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsLens && !document.querySelector('.mode-switch [data-set-mode][data-spw-variant-bound="true"]')) {
        try {
          const mod = await import('/public/js/runtime/regions/variant-selection.js');
          mod.initVariantSelection?.(document);
        } catch { /* catalog may still win */ }
      }
    }
    const activate = (el) => {
      if (!el) return;
      try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch { /* detached */ }
    };
    for (const sel of clickSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      const mode = el.getAttribute?.('data-set-mode');
      if (mode) {
        const pressedDeadline = Date.now() + 1500;
        while (Date.now() < pressedDeadline) {
          if (el.getAttribute('aria-pressed') === 'true') break;
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
    }
    const point = (el) => {
      const rect = el.getBoundingClientRect();
      return {
        clientX: rect.left + Math.min(8, Math.max(1, rect.width / 2)),
        clientY: rect.top + Math.min(8, Math.max(1, rect.height / 2)),
      };
    };
    for (const sel of menuSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      try {
        const mod = await import('/public/js/runtime/regions/region-menu.js');
        mod.openRegionMenuForElement?.(el, { source: 'capture', graceMs: 8000 });
      } catch { /* fall through to pointer gestures */ }
      if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
        const { clientX, clientY } = point(el);
        el.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, composed: true, view: window, altKey: true, clientX, clientY,
        }));
        if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
          el.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, composed: true, view: window, button: 2, buttons: 2, clientX, clientY,
          }));
        }
        if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
          el.dispatchEvent(new PointerEvent('pointerdown', {
            bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, button: 0, clientX, clientY,
          }));
          await new Promise((r) => setTimeout(r, 640));
        }
      }
    }
    for (const sel of chargeSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      try {
        const { bus } = await import('/public/js/kernel/bus.js');
        bus.emit?.('brace:charged', {
          element: el,
          operator: el.dataset.spwOperator || 'frame',
          targetKind: 'sigil',
        });
      } catch { /* bus optional */ }
    }
    for (const sel of holdSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      const { clientX, clientY } = point(el);
      el.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, button: 0, clientX, clientY,
      }));
      await new Promise((r) => setTimeout(r, 640));
    }
    if (clickSels.length || chargeSels.length || holdSels.length || menuSels.length) {
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        if (document.querySelector('[data-spw-menu="open"]')
          || document.querySelector('.spw-concept-popover.is-visible, .spw-topic-popover.is-visible, .spw-semantic-popover.is-visible')
          || document.querySelector('.spw-region-menu[data-spw-state="open"]')
          || document.querySelector('.spw-pronunciation-hint.is-visible')
          || document.querySelector('[data-spw-site-search="open"]')) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      const overlayMiss = [];
      if (menuSels.length && !document.querySelector('.spw-region-menu[data-spw-state="open"]')) overlayMiss.push('region-menu');
      if (holdSels.length && !document.querySelector('.spw-topic-popover.is-visible')) overlayMiss.push('topic-popover');
      if (chargeSels.length && !document.querySelector('.spw-pronunciation-hint.is-visible')) overlayMiss.push('pronunciation-hint');
      if (overlayMiss.length) throw new Error('overlay-miss: ' + overlayMiss.join(','));
      ${pinVisitorOverlaysScript({ assert: false }).replace(/^/gm, '      ').trimStart()}
    }
    const focusWant = ${JSON.stringify(focus === true ? '' : String(focus || ''))};
    const focusHostSel = ${JSON.stringify(job.selector || '')};
    if (${JSON.stringify(Boolean(focus))}) {
      const host = focusHostSel ? document.querySelector(focusHostSel) : null;
      let target = focusWant && host ? host.querySelector(focusWant) : host;
      if (!target && focusWant) target = document.querySelector(focusWant);
      if (target) {
        if (target.tabIndex < 0) target.tabIndex = 0;
        try { target.focus({ preventScroll: true }); } catch { target.focus(); }
      }
    }
    const pins = {
      section: ${JSON.stringify(attention.section || '')},
      probe: ${JSON.stringify(attention.probe || '')},
    };
    if (pins.section || pins.probe) {
      const params = new URLSearchParams(location.search.replace(/^\\?/, ''));
      if (pins.section) params.set('pin', pins.section);
      if (pins.probe) params.set('probe', pins.probe);
      const next = '?' + params.toString();
      if (next !== location.search) {
        history.replaceState(null, '', location.pathname + next + location.hash);
      }
    }
    try {
      const mod = await import('/public/js/runtime/attention/capture-pins.js');
      mod.applyAttentionCapturePins(document, pins);
    } catch {
      if (pins.section) {
        const node = document.getElementById(pins.section);
        if (node) {
          node.setAttribute('data-spw-region-mark', 'capture');
          html.setAttribute('data-spw-page-section-current', pins.section);
        }
      }
      if (pins.probe) html.setAttribute('data-spw-resonance-probe', pins.probe);
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (pins.probe) {
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        if (html.getAttribute('data-spw-flourish') === 'ready'
          && html.getAttribute('data-spw-resonance-probe') === pins.probe) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    if (${JSON.stringify(Boolean((job.assertAttention === 'spend' || job.prepare?.focus) && keys.length === 0))}) {
      const deadline = Date.now() + 1800;
      while (Date.now() < deadline) {
        const groove = html.getAttribute('data-spw-reading-groove');
        if (groove === 'on' || groove === 'off') break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    return true;
  })()`, evaluateTimeoutMsFor(job));
  if (keys.length) await applyKeyPrepare(session, keys, job);
  const hoverMissed = hover.length ? await applyPointerHover(session, hover, job) : [];
  return readPrepareStep(session, job, {
    hoverMissed: hoverMissed.length > 0,
    waitGroove: keys.length > 0 && Boolean(job.assertAttention === 'spend' || job.prepare?.focus),
  });
}

function attentionStepExpression(request, { hoverMissed = false, waitGroove = false } = {}) {
  const body = { ...request, hoverMissed };
  return `(async () => {
    const html = document.documentElement;
    if (${waitGroove ? 'true' : 'false'}) {
      const deadline = Date.now() + 1800;
      while (Date.now() < deadline) {
        const groove = html?.getAttribute('data-spw-reading-groove');
        if (groove === 'on' || groove === 'off') break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    try {
      const mod = await import('/public/js/runtime/attention/capture-pins.js');
      return mod.readAttentionStep(document, ${JSON.stringify(body)});
    } catch {
      return null;
    }
  })()`;
}

async function readPrepareStep(session, job, { hoverMissed = false, waitGroove = false } = {}) {
  const request = attentionStepRequest(job);
  if (attentionStepKind(request) === 'rest') {
    return { step: 'rest', landed: true, section: '', probe: '', focusWithin: false, groove: '' };
  }
  const report = await evaluateProbe(
    session,
    attentionStepExpression(request, { hoverMissed, waitGroove }),
    evaluateTimeoutMsFor(job),
  );
  return report && typeof report === 'object' ? report : null;
}

const KEY_CODES = Object.freeze({
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Enter: { key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
  ' ': { key: ' ', code: 'Space', text: ' ', unmodifiedText: ' ', windowsVirtualKeyCode: 32 },
});

async function applyKeyPrepare(session, keys, job) {
  for (const name of keys) {
    const spec = KEY_CODES[name] || { key: String(name), code: String(name) };
    await session.send('Input.dispatchKeyEvent', { type: 'keyDown', ...spec });
    await session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: spec.key, code: spec.code, windowsVirtualKeyCode: spec.windowsVirtualKeyCode });
  }
  await evaluateProbe(session, `(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  })()`, evaluateTimeoutMsFor(job));
}

async function applyPointerHover(session, selectors, job) {
  const missed = [];
  await session.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'hover', value: 'hover' },
      { name: 'any-hover', value: 'hover' },
      { name: 'pointer', value: 'fine' },
      { name: 'any-pointer', value: 'fine' },
    ],
  }).catch(() => {});
  for (const sel of selectors) {
    const point = await evaluateProbe(session, `(() => {
      const el = document.querySelector(${JSON.stringify(sel)});
      if (!el) return { found: false };
      try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* detached */ }
      const r = el.getBoundingClientRect();
      return {
        found: true,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      };
    })()`, evaluateTimeoutMsFor(job));
    if (!point?.found) {
      missed.push(sel);
      continue;
    }
    await session.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: point.x,
      y: point.y,
      button: 'none',
      pointerType: 'mouse',
    });
  }
  await sleep(180);
  return missed;
}

function isTargetGoneError(error) {
  const message = String(error?.message || error || '');
  return /navigated or closed|session closed|websocket|timeout: Runtime\.evaluate/i.test(message);
}

async function captureJob(session, job, {
  base,
  viewport,
  format,
  quality,
  snippetCache,
}) {
  const started = performance.now();
  let box = null;
  let prepareReport = null;
  if (job.canvas === 'card') {
    const snippet = job.snippet
      ? snippetCache.get(job.snippet) ?? await readFile(path.join(ROOT, job.snippet), 'utf8')
      : '';
    snippetCache.set(job.snippet, snippet);
    await renderCardDocument(session, base, snippet, job.aspect || 'fit', viewport, job.sizeToken, job.lens);
    box = await measureSelector(session, job.selector, evaluateTimeoutMsFor(job))
      || await measureSelector(session, '[data-spw-capture-host="template"]', evaluateTimeoutMsFor(job));
  } else {
    // Scripts off: no gestures, pins, or attention reads; measure the HTML as served.
    const scriptOff = captureScriptOff(job.conditions || {});
    prepareReport = scriptOff ? null : await applyCapturePrepare(session, job);
    const pinOverlay = Boolean(!scriptOff && job.still && visitorOverlayPinJob(job));
    if (job.selector) {
      box = await measureSelector(session, job.selector, evaluateTimeoutMsFor(job), {
        skipScroll: pinOverlay,
      });
      if (!box || box.width < 2 || box.height < 2) {
        throw new Error(`selector-miss: ${job.selector} not found or empty`);
      }
      const occupancy = assessCaptureOccupancy(job, box);
      if (isStarvedClip(job, box, occupancy)) {
        throw new Error(`selector-miss: ${job.selector} starved clip ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
    }
    if (pinOverlay) {
      await evaluateProbe(session, pinVisitorOverlaysScript({ assert: true }), evaluateTimeoutMsFor(job));
    }
  }

  const padding = job.flow === 'region' ? 20 : job.canvas === 'card' ? 16 : 12;
  let clip = null;
  let buffer;
  const authoredClip = job.clipSpace === 'viewport' || job.clipSpace === 'document';
  const deviceFrame = (!authoredClip && (job.still || job.flow === 'page')) || !box;
  const shotTimeoutMs = screenshotTimeoutMsFor(job);
  if (deviceFrame) {
    buffer = await screenshotBuffer(session, { format, quality, timeoutMs: shotTimeoutMs });
  } else {
    const space = clipSpaceForJob(job) || 'document';
    clip = clipForBox(box, viewport, padding, job.aspect || 'fit', { space });
    buffer = await screenshotBuffer(session, { format, quality, clip, timeoutMs: shotTimeoutMs });
  }
  const sha256 = createHash('sha256').update(buffer).digest('hex');
  // After the shutter, so the read can never touch what the still shows.
  const germContext = job.canvas === 'card' || !box
    ? null
    : await readGermContextFor(session, job.selector, job.germSubjects);
  const snapshot = { ...(box?.pretext || {}), ...(box || {}) };
  if (prepareReport?.step) {
    snapshot.attention = {
      ...(snapshot.attention || {}),
      step: prepareReport.step,
      landed: prepareReport.landed === true,
    };
    if (prepareReport.focusWithin === true) snapshot.attention.focusWithin = true;
  }
  const captureOccupancy = assessCaptureOccupancy(job, snapshot);
  const subjectFit = assessViewportSubject(job, snapshot, viewport);
  const stillAttention = assessStillAttention(job, snapshot);
  if (prepareReport?.step && stillAttention.step == null) {
    stillAttention.step = prepareReport.step;
    stillAttention.landed = prepareReport.landed === true;
  }
  const stillOverflow = assessStillOverflow(job, snapshot);
  if (!stillOverflow.ok) {
    throw new Error(`overflow-x: ${stillOverflow.reason}${snapshot.clipCulprit ? ' (' + snapshot.clipCulprit + ')' : ''} ${job.selector || ''}`.trim());
  }
  if (!stillAttention.ok) {
    throw attentionMissError(job, {
      ...stillAttention,
      probe: snapshot.attention?.resonanceProbe || '',
      focusWithin: snapshot.attention?.focusWithin === true,
    });
  }
  return {
    buffer,
    clip,
    box,
    sha256,
    ms: Math.round(performance.now() - started),
    ratioLabel: clip?.ratioLabel || (box ? `${Math.round((box.width / box.height) * 100) / 100}` : null),
    semantics: box?.semantics || null,
    componentExpression: box?.componentExpression || null,
    germContext: germContext ? { ...germContext, boxSettle: box?.boxSettle || null } : null,
    composition: box?.composition || null,
    pretext: box?.pretext || null,
    measurementError: box?.measurementError || null,
    captureOccupancy,
    stillAttention,
    subjectFit,
    captureExpression: formatCaptureExpression(job, {
      ...snapshot,
      occupancy: captureOccupancy.occupancy,
      semantics: box?.semantics || null,
    }),
    hint: enhancementHint(job, snapshot) || subjectFit.hint,
    prompt: marketingPrompt(job, snapshot),
    prompts: intelligencePrompts(job, snapshot),
    textPreview: box?.text || null,
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    process.exit(0);
  }

  const wanderBudget = options.budgetExplicit && options.maxNavs > 0 ? options.maxNavs : null;
  const wanderCount = options.count || CAPTURE_PROFILES.wander?.count || WANDER_DEFAULT_COUNT;
  const wander = options.profile === 'wander'
    ? wanderBatch({
      seed: options.seed ?? undefined,
      spell: loadWanderSpell(options.seed),
      // The receipt names only stills the budget will visit, so a replay never claims a dropped one.
      n: wanderBudget ? Math.min(wanderCount, wanderBudget) : wanderCount,
    })
    : null;
  if (wander && !wanderBudget && options.maxNavs > 0) options.maxNavs = Math.max(options.maxNavs, wander.n);
  if (wander) {
    // The receipt picks each still's frame; Chrome needs every one of them.
    options.viewports = wander.viewports;
    process.stderr.write(formatWanderReceipt(wander));
  }

  if (options.stills && options.checks && !options.ids?.length && !options.dryPlan && !wander) {
    process.stderr.write(
      '[visual:checks] full pocket pack is dear. Cheap: npm run sense -- ink about-opening\n',
    );
    process.stderr.write('[visual:checks] list fixtures: npm run sense -- ids\n');
  }

  if (isArchiveOnly(options)) {
    if (options.seal) {
      const sealed = await sealWipToCommit(options.out);
      process.stdout.write(
        `[visual:seal] ${sealed.sealed} file${sealed.sealed === 1 ? '' : 's'} → ${sealed.cluster || 'nothing'}\n`,
      );
    }
    if (options.prune) {
      const dropped = await pruneArchivePacks(options.out, options.retain);
      process.stdout.write(
        `[visual:prune] dropped ${dropped.length} cluster${dropped.length === 1 ? '' : 's'} · retain ${options.retain}\n`,
      );
    }
    await writeArchiveIndex(options.out);
    process.stdout.write(`[visual:archive] skim ${path.join(options.out, 'archive', 'index.html')}\n`);
    return 0;
  }

  if (options.rebuildGerms) {
    const dir = await resolvePackDir(options.out, options.outExplicit);
    const manifest = await readPriorManifest(dir);
    if (!manifest) {
      console.error(`[visual:germs] no manifest.json in ${path.relative(ROOT, dir) || dir}`);
      return 1;
    }
    const { germs, summary } = await writeGermOutputs(dir, manifest);
    await writeFile(path.join(dir, 'index.html'), galleryHtml(manifest, germs));
    process.stdout.write(
      `[visual:germs] ${summary.germs} germs from ${path.relative(ROOT, dir)} · ${summary.read} read in the page · gallery ${path.join(dir, 'index.html')}\n`,
    );
    await recordLedger(options, dir, manifest, germs, { replace: false });
    return 0;
  }

  if (typeof WebSocket === 'undefined') {
    console.error('[visual:capture] Node 22+ WebSocket required');
    process.exit(2);
  }

  const invalidFlows = options.flows.filter((f) => !FLOWS.includes(f));
  if (invalidFlows.length) {
    throw new Error(`Unknown flows: ${invalidFlows.join(', ')}. Use ${FLOWS.join(', ')}`);
  }
  const invalidAspects = options.aspects.filter((id) => !SOCIAL_ASPECTS[id]);
  if (invalidAspects.length) {
    throw new Error(`Unknown aspects: ${invalidAspects.join(', ')}. Use ${Object.keys(SOCIAL_ASPECTS).join(', ')}`);
  }
  const invalidLenses = options.lenses.filter((id) => !VISIBILITY_LENSES[id]);
  if (invalidLenses.length) {
    throw new Error(`Unknown lenses: ${invalidLenses.join(', ')}. Use ${Object.keys(VISIBILITY_LENSES).join(', ')}`);
  }
  if (!['jpeg', 'png'].includes(options.format)) {
    throw new Error('format must be jpeg or png');
  }

  const packRoot = options.out;
  let runLayout = null;
  if (!options.outExplicit && (options.stills || options.walk || options.profile)) {
    const profileName = options.profile
      || (options.walk && options.checks ? 'survey'
        : options.walk ? 'walk'
          : options.checks ? 'checks'
            : 'ambient');
    runLayout = captureRunLayout(packRoot, {
      profile: profileName,
      params: {
        viewports: options.viewports,
        stills: options.stills,
        checks: options.checks,
        walk: options.walk,
        routes: options.walkRoutes,
        seed: wander?.seed || null,
      },
    });
    options.out = runLayout.dir;
    process.stderr.write(`[visual:capture] run ${runLayout.rel}\n`);
  }

  if (options.retryErrors) {
    const retryIds = await loadLatestErrorIds(packRoot);
    if (!retryIds.length) {
      process.stderr.write('[visual:capture] no named misses in the latest pack\n');
      return 0;
    }
    options.ids = options.ids?.length
      ? options.ids.filter((id) => retryIds.includes(id))
      : retryIds;
    process.stderr.write(`[visual:capture] retry ${options.ids.join(', ')}\n`);
  }

  const qaViewports = pickViewports(options.viewports, { fallback: [...DEFAULT_QA_VIEWPORTS] });
  const changedFiles = options.changed ? gitChangedFiles() : null;
  const plan = buildCapturePlan({
    componentFixtures: COMPONENT_FIXTURES,
    ecologyFixtures: REGION_ECOLOGY_FIXTURES,
    flows: options.flows,
    viewports: qaViewports,
    aspects: options.aspects,
    ids: options.ids,
    maxNavs: options.maxNavs || 0,
    themeViewport: options.themeViewport || null,
    seats: options.seats,
    includeComponents: !options.noComponents,
    includeEcology: options.ecology,
    includeSocial: options.social || options.precipitate,
    includeQa: !options.socialOnly,
    includeStills: options.stills,
    includeChecks: options.checks,
    includeWalk: options.walk,
    walkRoutes: options.walkRoutes || DEFAULT_WALK_ROUTES,
    maxSlices: options.maxSlices || 8,
    stillRecipes: VIEWPORT_STILL_RECIPES,
    format: options.format,
    changedFiles,
    lenses: options.lenses,
    wander,
  });

  if (!plan.jobs.length) throw new Error('No capture jobs selected');

  // Every known subject on a route, so a still can name what holds it and what it holds.
  const germSources = germSubjectSources();
  const subjectsByRoute = routeSubjectSelectors(germSources);
  for (const job of plan.jobs) {
    if (!job.specimenRoute || job.canvas === 'card') continue;
    job.germSubjects = subjectsByRoute.get(routePath(job.specimenRoute)) || [];
  }

  const cost = estimatePlanCost(plan.jobs);
  process.stderr.write(
    `[visual:capture] ${plan.summary.jobs} jobs · ${cost.learn}\n`,
  );

  if (options.dryPlan) {
    if (options.json) {
      process.stdout.write(`${JSON.stringify({ run: runLayout, wander, summary: plan.summary, cost, jobs: plan.jobs }, null, 2)}\n`);
    } else {
      if (runLayout) process.stdout.write(`run = \`${runLayout.rel}\`\n`);
      if (wander) process.stdout.write(`seed = \`${wander.seed}\`\n`);
      process.stdout.write(formatCapturePlanSpw(plan, { cost }));
    }
    return 0;
  }

  const prior = options.keep ? await readPriorManifest(options.out) : null;
  const priorFingerprints = new Set((prior?.captures || []).map((c) => c.fingerprint).filter(Boolean));
  const existingFiles = options.keep ? await existingCaptureFiles(options.out) : new Set();

  const hashedJobs = [];
  for (const job of plan.jobs) {
    const hashes = await hashSources(job);
    job.fingerprint = fingerprintJob(job, hashes);
    hashedJobs.push(job);
  }
  const runnable = hashedJobs.filter((job) => !shouldSkipJob(job, { priorFingerprints, existingFiles }));
  const skipped = hashedJobs.length - runnable.length;
  if (skipped) process.stderr.write(`[visual:capture] skip ${skipped} unchanged\n`);

  const chromePath = await resolveChrome(options.chrome);
  if (!chromePath) throw new Error('Chrome/Chromium not found; set CHROME_PATH or --chrome');

  let base = options.base ? options.base.replace(/\/$/, '') : null;
  let devChild = null;
  let chromeChild = null;
  let userDataDir = null;
  const debugPort = 9333 + Math.floor(Math.random() * 400);
  const shutdown = installShutdown([
    () => killProcessTree(chromeChild),
    () => killProcessTree(devChild),
  ]);

  const capturesDir = path.join(options.out, 'captures');
  if (!options.keep) await rm(capturesDir, { recursive: true, force: true }).catch(() => {});
  await mkdir(capturesDir, { recursive: true });

  const captures = [];
  const errors = [];
  const errorArtifacts = [];
  const snippetCache = new Map();
  const captureHashes = new Map();

  try {
    if (!base) {
      const port = options.port > 0 ? options.port : await pickFreePort();
      process.stderr.write(`[visual:capture] starting dev-server on ${port}…\n`);
      const spawned = spawnDevServer(port);
      devChild = spawned.child;
      base = await spawned.ready;
    } else {
      await waitForHttp(base);
    }
    process.stderr.write(`[visual:capture] base ${base}\n`);
    process.stderr.write(`[visual:capture] out ${options.out} · ${options.format}\n`);

    userDataDir = await createChromeProfileDir('spw-visual-cap-');
    chromeChild = await openChrome(chromePath, userDataDir, debugPort);
    let target = await newPageTarget(debugPort);
    let session = new CdpSession(target.webSocketDebuggerUrl);
    await session.open();

    async function recoverChrome(reason = 'chrome wedged') {
      process.stderr.write(`  ~ ${reason}, restart chrome\n`);
      try { session.close(); } catch { /* ignore */ }
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
      killProcessTree(chromeChild);
      await sleep(400);
      try {
        chromeChild = await openChrome(chromePath, userDataDir, debugPort);
      } catch {
        userDataDir = await createChromeProfileDir('spw-visual-cap-');
        chromeChild = await openChrome(chromePath, userDataDir, debugPort);
      }
      target = await newPageTarget(debugPort);
      session = new CdpSession(target.webSocketDebuggerUrl);
      await session.open();
    }

    async function recoverPage(reason = 'target closed') {
      process.stderr.write(`  ~ ${reason}, new page target\n`);
      try { session.close(); } catch { /* ignore */ }
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
      try {
        target = await newPageTarget(debugPort);
        session = new CdpSession(target.webSocketDebuggerUrl);
        await session.open();
      } catch (err) {
        if (!isChromeSessionError(err)) throw err;
        await recoverChrome('page target failed');
      }
    }

    async function failJobs(jobs, err) {
      for (const job of jobs) {
        const kind = classifyCaptureFailure(err, job);
        const artifact = await writeErrorArtifact(options.out, kind, job, {
          message: `${job.id}@${job.viewportId}/${job.aspect || 'qa'} ${job.flow}: ${err.message}`,
          attention: err.attention || null,
        });
        errorArtifacts.push(artifact);
        errors.push(artifact.message);
        process.stderr.write(`  ! ${kind} ${artifact.file}\n`);
      }
    }

    try {
      const runnableSet = new Set(runnable);
      const groups = plan.groups.map((group) => ({
        ...group,
        jobs: group.jobs.filter((job) => runnableSet.has(job)),
      })).filter((group) => group.jobs.length);

      for (const group of groups) {
        try {
        const viewport = resolveJobViewport(group.jobs[0], qaViewports);

        async function navSpecimen(job, jobViewport) {
          const specimenUrl = captureQuery(new URL(routeHref(group.route || job.specimenRoute, base), `${base}/`).href, job);
          const scriptOff = captureScriptOff(job.conditions || {});
          await applyScriptExecution(session, job.conditions || {});
          await applyEmulatedMedia(session, job.conditions || {});
          // Scripts off never reports runtime-ready; settle once, briefly, and read the HTML.
          await navigateAndProbe(session, {
            url: specimenUrl,
            viewport: jobViewport,
            settleMs: scriptOff ? 1500 : captureRecoverSettleMs(options.settleMs),
            timeoutMs: options.timeoutMs,
            retries: 1,
            partialGraceMs: scriptOff ? 0 : 2000,
            observationMs: scriptOff ? 0 : undefined,
          });
          // With execution disabled, timers and rAF never fire, so the measure
          // probes (which await them) hang to their timeout. The parser has
          // already skipped the page's scripts, and they do not run on re-enable
          // (checked: inline, module and defer), so the page stays JS-off.
          if (scriptOff) await applyScriptExecution(session, {});
          await awaitCaptureTheme(session, job.conditions || {}, evaluateTimeoutMsFor(job));
          await layOutFramesForReal(session);
        }

        async function shotWithRecover(job, jobViewport) {
          const run = () => captureJob(session, job, {
            base,
            viewport: jobViewport,
            format: options.format,
            quality: options.quality,
            snippetCache,
          });
          try {
            return await run();
          } catch (firstErr) {
            if (isChromeSessionError(firstErr) && group.canvas === 'specimen') {
              await recoverChrome('chrome wedged');
              await navSpecimen(job, jobViewport);
              return await run();
            }
            if (!isTargetGoneError(firstErr) || group.canvas !== 'specimen') throw firstErr;
            await recoverPage('target closed');
            await navSpecimen(job, jobViewport);
            return await run();
          }
        }

        if (group.canvas === 'specimen') {
          process.stderr.write(`[visual:capture] nav ${group.key}\n`);
          try {
            await navSpecimen(group.jobs[0], viewport);
          } catch (navErr) {
            process.stderr.write(`  ! nav ${group.key}: ${navErr.message}\n`);
            if (isChromeSessionError(navErr)) {
              try { await recoverChrome('chrome wedged'); } catch (restartErr) {
                await failJobs(group.jobs, restartErr);
                continue;
              }
              try {
                await navSpecimen(group.jobs[0], viewport);
              } catch (retryErr) {
                await failJobs(group.jobs, retryErr);
                continue;
              }
            } else {
              await failJobs(group.jobs, navErr);
              continue;
            }
          }
        }

        for (const job of group.jobs) {
          const jobViewport = resolveJobViewport(job, qaViewports);
          try {
            if (job.walk) {
              try {
                await applyCapturePrepare(session, job);
              } catch {
                // walk still proceeds
              }
              const slices = await capturePageWalk(session, job, {
                viewport: jobViewport,
                format: options.format,
                quality: options.quality,
              });
              for (const slice of slices) {
                const abs = path.join(options.out, slice.file);
                if (isBlankStill(slice.buffer, job, null)) {
                  const artifact = await writeErrorArtifact(options.out, 'blank', { ...job, file: slice.file }, {
                    buffer: slice.buffer,
                    message: `Blank: ${slice.file} (${slice.buffer.length}B)`,
                  });
                  errorArtifacts.push(artifact);
                  errors.push(artifact.message);
                  process.stderr.write(`  ! blank ${artifact.file} (${slice.buffer.length}B)\n`);
                  continue;
                }
                await mkdir(path.dirname(abs), { recursive: true });
                await writeFile(abs, slice.buffer);
                captures.push({
                  id: `${job.id}--${String(slice.y).padStart(5, '0')}`,
                  fixtureId: job.fixtureId,
                  label: job.label,
                  kind: job.kind,
                  track: job.track,
                  flow: job.flow,
                  walk: true,
                  viewport: job.viewportId,
                  file: slice.file,
                  scrollY: slice.y,
                });
                process.stderr.write(`  ${job.track} ${job.id} y=${slice.y} ${job.viewportId} -> ${slice.file}\n`);
              }
              continue;
            }
            let shot = await shotWithRecover(job, jobViewport);
            if (isBlankStill(shot.buffer, job, shot.clip) && group.canvas === 'specimen') {
              process.stderr.write(`  ~ blank, recapture ${job.id}\n`);
              await recoverPage('blank still');
              await navSpecimen(job, jobViewport);
              shot = await captureJob(session, job, {
                base,
                viewport: jobViewport,
                format: options.format,
                quality: options.quality,
                snippetCache,
              });
            }
            const abs = path.join(options.out, job.file);
            if (isBlankStill(shot.buffer, job, shot.clip)) {
              const artifact = await writeErrorArtifact(options.out, 'blank', job, {
                buffer: shot.buffer,
                message: `Blank: ${job.file} (${shot.buffer.length}B)`,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! blank ${artifact.file} (${shot.buffer.length}B)\n`);
              continue;
            }
            if (isMissedSpecimen(job, shot.box)) {
              const artifact = await writeErrorArtifact(options.out, 'miss', job, {
                buffer: shot.buffer,
                message: `Miss: ${job.file} clipped shell chrome instead of ${job.selector}`,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! miss ${artifact.file}\n`);
              continue;
            }
            await mkdir(path.dirname(abs), { recursive: true });
            await writeFile(abs, shot.buffer);
            if (captureHashes.has(shot.sha256)) {
              const twin = captureHashes.get(shot.sha256);
              const artifact = await writeErrorArtifact(options.out, 'collision', job, {
                buffer: shot.buffer,
                message: `Collision: ${job.file} identical to ${twin}`,
                twin,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! collision ${artifact.file} twin of ${twin}\n`);
            }
            captureHashes.set(shot.sha256, job.file);
            captures.push({
              id: job.id,
              fixtureId: job.fixtureId,
              label: job.label,
              kind: job.kind,
              track: job.track,
              flow: job.flow,
              viewport: job.viewportId,
              aspect: job.aspect,
              ratioLabel: shot.ratioLabel,
              seat: job.seat,
              media: job.media,
              wonder: job.wonder,
              synergy: job.synergy || null,
              sizeReason: job.sizeReason,
              sizeToken: job.sizeToken,
              lens: job.lens || null,
              pretext: shot.pretext,
              measurementError: shot.measurementError,
              composition: shot.composition,
              captureOccupancy: shot.captureOccupancy,
              attention: shot.stillAttention || null,
              subjectFit: shot.subjectFit || null,
              still: Boolean(job.still),
              chapter: job.chapter || reviewChapterFor(job),
              liminality: job.liminality || null,
              captureExpression: shot.captureExpression,
              componentExpression: shot.componentExpression,
              germContext: shot.germContext || null,
              hint: shot.hint,
              prompt: shot.prompt,
              prompts: shot.prompts,
              file: job.file,
              fingerprint: job.fingerprint,
              sha256: shot.sha256,
              clip: shot.clip,
              semantics: shot.semantics,
              textPreview: shot.textPreview,
              selector: job.selector,
              specimenRoute: job.specimenRoute,
              prepare: job.prepare,
              conditions: job.conditions,
              publish: job.publish,
              alt: [
                job.label,
                job.track,
                job.aspect || job.viewportId,
                job.wonder,
              ].filter(Boolean).join(' — '),
              ms: shot.ms,
            });
            process.stderr.write(`  ${job.track} ${job.id} ${job.aspect || job.viewportId} ${job.flow} ${shot.ms}ms -> ${job.file}\n`);
          } catch (err) {
            const kind = classifyCaptureFailure(err, job);
            const artifact = await writeErrorArtifact(options.out, kind, job, {
              message: `${job.id}@${job.viewportId}/${job.aspect || 'qa'} ${job.flow}: ${err.message}`,
              attention: err.attention || null,
            });
            errorArtifacts.push(artifact);
            errors.push(artifact.message);
            process.stderr.write(`  ! ${kind} ${artifact.file}\n`);
            if (group.canvas === 'specimen' && (kind === 'gone' || kind === 'failed')) {
              try {
                if (isChromeSessionError(err)) await recoverChrome('chrome wedged');
                else await recoverPage(kind === 'gone' ? 'target closed' : 'capture failed');
              } catch { /* ignore */ }
            }
          }
        }
        } catch (groupErr) {
          process.stderr.write(`[visual:capture] group ${group.key}: ${groupErr.message}\n`);
          if (isChromeSessionError(groupErr)) {
            try { await recoverChrome('group crashed'); } catch { /* ignore */ }
          }
          const pending = group.jobs.filter((job) => !captures.some((c) => c.id === job.id && c.viewport === job.viewportId));
          await failJobs(pending, groupErr);
        }
      }
    } finally {
      session.close();
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
    }

    const manifest = {
      at: new Date().toISOString(),
      kind: 'visual-capture-pack',
      run: runLayout,
      profile: options.profile || runLayout?.profile || null,
      tracks: {
        qa: 'Device-reason viewports and media queries — packing proof',
        social: 'Unique content-fit cards and named feed crops — posting / intrigue',
      },
      base,
      chrome: chromePath,
      format: options.format,
      flows: options.flows,
      viewports: qaViewports.map((v) => ({ id: v.id, width: v.width, height: v.height })),
      aspects: options.aspects,
      wander,
      summary: plan.summary,
      skipped,
      captures,
      errors,
      errorArtifacts,
      counts: {
        captures: captures.length,
        errors: errorArtifacts.length,
        skipped,
        byTrack: {
          qa: captures.filter((c) => c.track === 'qa').length,
          social: captures.filter((c) => c.track === 'social').length,
        },
      },
    };

    const captureIndex = buildCaptureIndex({ captures, errorArtifacts });
    manifest.index = captureIndex;
    await mkdir(options.out, { recursive: true });
    await writeFile(path.join(options.out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    await writeFile(
      path.join(options.out, 'attention-receipt.json'),
      `${JSON.stringify(attentionReceipt({ errorArtifacts, captures }), null, 2)}\n`,
    );
    await writeFile(path.join(options.out, 'index.json'), `${JSON.stringify(captureIndex, null, 2)}\n`);
    const { germs, summary: germSummary } = await writeGermOutputs(options.out, manifest);
    // A full profile run replaces its ledger; --ids, --changed and retries update their own germs.
    await recordLedger(options, options.out, manifest, germs, {
      replace: !options.ids?.length && !options.changed && !options.retryErrors,
    });
    await writeFile(path.join(options.out, 'index.html'), galleryHtml(manifest, germs));
    if (runLayout) {
      await writeFile(
        path.join(options.out, 'profile.json'),
        `${JSON.stringify({
          profile: runLayout.profile,
          runId: runLayout.runId,
          day: runLayout.day,
          stills: options.stills,
          checks: options.checks,
          walk: options.walk,
          routes: options.walkRoutes || null,
          viewports: options.viewports,
          ...(wander ? { seed: wander.seed, count: wander.n, wander } : {}),
        }, null, 2)}\n`,
      );
      await writeRunPointer(packRoot, runLayout, {
        at: manifest.at,
        stills: captures.length,
        errors: errorArtifacts.length,
      });
      await writeRunsIndex(packRoot);
    } else {
      const archiveStamp = await archiveKeptPack(options.out, manifest, captures, errorArtifacts);
      if (archiveStamp) {
        process.stderr.write(`[visual:capture] archived archive/${archiveStamp}\n`);
      }
    }
    if (options.prune) {
      const dropped = await pruneArchivePacks(options.out, options.retain);
      if (dropped.length) {
        process.stderr.write(`[visual:capture] pruned ${dropped.length} older archive pack${dropped.length === 1 ? '' : 's'}\n`);
      }
    }
    await writeFile(
      path.join(options.out, 'pipeline.json'),
      `${JSON.stringify({
        kind: 'visual-capture-pipeline-pointer',
        at: manifest.at,
        gallery: 'index.html',
        archive: 'archive/',
        manifest: 'manifest.json',
        precipitate: 'precipitate.json',
        review: 'review.json',
        germs: 'germs.json',
        germsSpw: 'germs.spw',
        capturesDir: 'captures/',
        publishHints: {
          qa: 'device-reason packing, layout QA, agent briefs',
          social: 'unique component cards, feed crops, OG stills',
          ecology: 'seat tropes, leftover wrap, years packing',
        },
      }, null, 2)}\n`,
    );

    const stills = (options.precipitate ? captures : captures.filter((c) => c.track === 'social')).map((c) => ({
      id: c.fixtureId || c.id,
      kind: c.kind,
      track: c.track,
      flow: c.flow,
      aspect: c.aspect || 'fit',
      ratioLabel: c.ratioLabel,
      seat: c.seat,
      file: c.file,
      sha256: c.sha256,
      selector: c.selector,
      expression: c.captureExpression,
      componentExpression: c.componentExpression,
      semantics: c.semantics,
      composition: c.composition,
      pretext: c.pretext,
      measurementError: c.measurementError,
      occupancy: c.captureOccupancy,
      attention: c.attention,
      wonder: c.wonder,
      prompt: c.prompt || c.wonder,
      prompts: c.prompts,
      sizeReason: c.sizeReason,
      sizeToken: c.sizeToken,
      synergy: c.synergy,
      alt: c.alt,
    }));
    await writeFile(
      path.join(options.out, 'precipitate.json'),
      `${JSON.stringify({
        kind: 'visual-precipitate',
        at: manifest.at,
        format: options.format,
        note: 'Named stills + hashes. Binaries stay in the gitignored pack. Do not commit goldens.',
        stills,
      }, null, 2)}\n`,
    );

    const review = captures
      .filter((c) => c.hint)
      .map((c) => ({
        id: c.fixtureId || c.id,
        track: c.track,
        flow: c.flow,
        viewport: c.viewport,
        aspect: c.aspect,
        sizeReason: c.sizeReason,
        sizeToken: c.sizeToken,
        wrap: c.pretext?.wrap || null,
        widthClass: c.pretext?.widthClass || null,
        occupancy: c.captureOccupancy?.occupancy || null,
        occupancyReason: c.captureOccupancy?.reason || null,
        attention: c.attention?.verdict || null,
        attentionReason: c.attention?.reason || null,
        expression: c.captureExpression,
        hint: c.hint,
        prompt: c.prompt || c.wonder,
        next: 'smallest honest patch, then npm run visual:capture -- --changed --keep',
      }));
    await writeFile(
      path.join(options.out, 'review.json'),
      `${JSON.stringify({
        kind: 'visual-review-loop',
        at: manifest.at,
        loop: ['capture', 'review gallery + hints', 'enhance smallest surface', '--changed recapture', 'precipitate lock'],
        open: review.length,
        items: review,
      }, null, 2)}\n`,
    );

    if (options.json) {
      process.stdout.write(`${JSON.stringify(manifest, null, 2)}\n`);
    } else {
      process.stdout.write(
        `[visual:capture] ${captures.length} stills · ${skipped} skipped · ${errors.length} errors · gallery ${path.join(options.out, 'index.html')}\n`,
      );
      if (germSummary.germs) {
        const linked = germSummary.germs - germSummary.connected.alone;
        process.stdout.write(
          `[visual:germs] ${germSummary.germs} germs · ${linked} linked to another still · ${germSummary.writtenBy} lean on runtime-written attributes · ${path.join(options.out, 'germs.json')}\n`,
        );
      }
      if (errors.length) {
        for (const err of errors) process.stderr.write(`  ! ${err}\n`);
      }
    }
    return errors.length ? 1 : 0;
  } catch (error) {
    console.error('[visual:capture] fatal', error);
    try {
      await mkdir(options.out, { recursive: true });
      await writeFile(
        path.join(options.out, 'attention-receipt.json'),
        `${JSON.stringify(attentionReceipt({
          errorArtifacts: [{
            id: 'capture',
            kind: classifyCaptureFailure(error),
            message: error?.message || String(error),
          }],
        }), null, 2)}\n`,
      );
    } catch { /* the log line above is the remaining record */ }
    return 1;
  } finally {
    shutdown();
    killProcessTree(chromeChild);
    killProcessTree(devChild);
    if (userDataDir) await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

function routeHref(route, base) {
  if (!route) return `${base}/`;
  return route.startsWith('http') ? route : route;
}

// Exit once stdout drains: a piped --json plan is longer than one pipe buffer.
main().then((code) => {
  process.exitCode = code ?? 0;
  process.stdout.write('', () => process.exit(process.exitCode));
});
