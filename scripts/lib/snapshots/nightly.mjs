/** Nightly climate rotation, 28-day still calendar, and smoke-route scheduling for visual capture. */

import { VIEWPORT_STILL_CHECKS, VIEWPORT_STILL_RECIPES, getViewportStillRecipe } from '../viewport-still-recipes.mjs';
import { captureScriptOff } from './geometry.mjs';

export const NIGHTLY_CLIMATE_IDS = Object.freeze([
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
]);

/** Four-climate cycle. Index 0 is dark. A month's week 1 passes 0. */
export function nightlyClimateId(dayOfYear) {
  const day = Number(dayOfYear);
  const index = Number.isFinite(day)
    ? ((Math.trunc(day) % NIGHTLY_CLIMATE_IDS.length) + NIGHTLY_CLIMATE_IDS.length) % NIGHTLY_CLIMATE_IDS.length
    : 0;
  return NIGHTLY_CLIMATE_IDS[index];
}

/**
 * Non-home stills for one UTC month, day 1 at index 0.
 * Days 1–26 are the distinct rooms. Days 27–31 re-prove the climates, then the dark topics register.
 */
export const NIGHTLY_MONTH_IDS = Object.freeze([
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
  'quest-opening',
  'town-opening',
  'research-opening',
  'now-opening',
  'membership-opening',
  'svg-storytelling-opening',
  'curriculum-opening',
  'software-opening',
  'math-opening',
  'topics-opening-dark',
  'folio-fold-rest',
  'folio-fold-open',
  'folio-growth-rest',
  'folio-growth-branch',
  'folio-prices',
  'about-years-dark',
  'about-boonhonk-ember',
  'recipes-hero-dark',
  'rpg-wrap-jobs',
  'rpg-boonhonk-dark',
  'rpg-boonhonk-vellum',
  'curriculum-memory-pin',
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
  'topics-opening-dark',
]);

function nightlyMonthDay(dayOfMonth) {
  const day = Number(dayOfMonth);
  if (!Number.isFinite(day) || day < 1) return 1;
  return Math.trunc(day);
}

/** The extra still for a UTC day of the month. Day 1 is the first roster id. */
export function nightlyMonthId(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const index = (day - 1) % NIGHTLY_MONTH_IDS.length;
  return NIGHTLY_MONTH_IDS[index];
}

/**
 * The roster slot a run takes. The queue keeps the last slot a scheduled run
 * finished (the ledger's rotation.day) and takes the one after it, so a run
 * GitHub starts late, or a day it skips, moves the roster on by one instead
 * of losing a room. With no slot kept yet, the UTC day of the month starts it.
 */
export function nightlyDueSlot(rotation, fallbackDay = 1) {
  const last = Number(rotation?.day);
  if (Number.isInteger(last) && last >= 1 && last <= NIGHTLY_MONTH_IDS.length) {
    return (last % NIGHTLY_MONTH_IDS.length) + 1;
  }
  return nightlyMonthDay(fallbackDay);
}

/**
 * about-opening every night, plus that day's still.
 * Days 7, 14, 21, and 28 also keep that week's climate still.
 */
export function nightlyAttentionIds(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const ids = ['about-opening', nightlyMonthId(day)];
  if (day % 7 === 0 && day <= 28) {
    const climate = nightlyClimateId(Math.ceil(day / 7) - 1);
    if (!ids.includes(climate)) ids.push(climate);
  }
  return ids;
}

/** Smoke always walks these five. The day's route is added beside them. */
export const NIGHTLY_SMOKE_ROUTES = Object.freeze([
  '/',
  '/settings/',
  '/topics/software/',
  '/tools/spw-parser/',
  '/about/',
]);

export function nightlySpecimenPath(route) {
  const path = String(route || '/').trim().split('#')[0].split('?')[0] || '/';
  return path.startsWith('/') ? path : `/${path}`;
}

/**
 * One state name from the recipe that already exists.
 * Dark and high contrast outrank a theme pack. A gesture on the still is not a second climate.
 */
export function nightlyStillState(recipe = {}) {
  const conditions = recipe.conditions || {};
  if (conditions.colorMode === 'dark') return 'dark';
  if (conditions.highContrast === 'on' || conditions.highContrast === true) return 'high-contrast';
  if (conditions.reducedMotion === 'reduce' || conditions.reducedMotion === true) return 'reduced-motion';
  if (captureScriptOff(conditions)) return 'js-off';
  if (conditions.forcedColors === 'active' || conditions.forcedColors === true) return 'forced-colors';
  if (conditions.displayMode === 'standalone') return 'standalone';
  if (conditions.themePack) return String(conditions.themePack);
  if (recipe.assertAttention === 'spend' || recipe.prepare?.focus) return 'focus';
  if (recipe.attention?.probe) return 'probe';
  if (recipe.attention?.section) return 'pin';
  return 'plain';
}

/** Core routes, plus one visit for the day's room when smoke can actually set that state. */
export function nightlySmokeRoutes({ route = '/', state = 'plain' } = {}) {
  const routes = [...NIGHTLY_SMOKE_ROUTES];
  const path = nightlySpecimenPath(route);
  if (path === '/') return routes;
  const query = state === 'dark'
    ? 'color-mode=dark'
    : state === 'high-contrast'
      ? 'high-contrast=on'
      : '';
  const target = query ? `${path}?${query}` : path;
  const coreHasPath = routes.some((entry) => nightlySpecimenPath(entry) === path);
  if ((!coreHasPath || query) && !routes.includes(target)) routes.push(target);
  return routes;
}

function nightlyMonthReading({ day, week, still, route, state, weekClose, climate }) {
  const sentence = `Day ${day}, week ${week}. The still is ${still} on ${route}, state ${state}.`;
  if (weekClose && climate && climate !== still) {
    return `${sentence} Week close also keeps ${climate}.`;
  }
  return sentence;
}

/** Calendar map for the notice. It names the room and the state. It does not judge ink. */
export function nightlyMonthReceipt(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const still = nightlyMonthId(day);
  const recipe = getViewportStillRecipe(still) || {};
  const state = nightlyStillState(recipe);
  const route = nightlySpecimenPath(recipe.specimenRoute || '/');
  const week = Math.ceil(day / 7);
  const weekClose = day % 7 === 0 && day <= 28;
  const climate = weekClose ? nightlyClimateId(Math.ceil(day / 7) - 1) : '';
  return {
    schema: 'month-receipt.v0',
    ok: true,
    failures: [],
    day,
    week,
    weekClose,
    ids: nightlyAttentionIds(day),
    still,
    state,
    route,
    smoke: { routes: nightlySmokeRoutes({ route, state }) },
    reading: nightlyMonthReading({ day, week, still, route, state, weekClose, climate }),
  };
}
