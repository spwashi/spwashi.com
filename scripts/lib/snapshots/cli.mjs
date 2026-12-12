/** CLI argument parsing and help output for component-snapshots. */

import path from 'node:path';
import { ROOT } from '../chrome-headless-harness.mjs';

import { COMPONENT_FIXTURES } from '../../../public/js/kernel/component-fixtures.js';
import { REGION_ECOLOGY_FIXTURES } from '../../../public/js/kernel/region-ecology-fixtures.js';
import {
  DEFAULT_QA_FLOWS,
  DEFAULT_QA_VIEWPORTS,
  DEFAULT_ECOLOGY_VIEWPORTS,
  DEFAULT_SOCIAL_ASPECTS,
  parseSpwCaptureTokens,
  WANDER_DEFAULT_COUNT,
} from '../visual-capture-plan.mjs';
import { VIEWPORT_STILL_CHECKS, VIEWPORT_STILL_RECIPES, VIEWPORT_STILL_WANDERS } from '../viewport-still-recipes.mjs';
import {
  CAPTURE_PROFILES,
  DEFAULT_WALK_ROUTES,
  applyCaptureProfile,
  resolveCaptureProfile,
} from '../capture-profiles.mjs';

export const DEFAULT_PACK_ROOT = path.join(ROOT, 'design/components/captures');

export function parseArgs(argv) {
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

export function printHelp() {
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
