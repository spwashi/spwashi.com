/**
 * One step of a recipe, running on a clock the reader set.
 *
 * The soup card names seven steps and then seven painting words, in the same
 * order: sweat is the underpainting, finish is the final highlights. So each
 * step paints, and what a finished step painted stays, the way the first
 * gesture stays under the last one. The picture is the whole site
 * (css/ornament/recipe-paint.css), on every page, until the pot comes off.
 *
 * The end time is kept in this browser, not a count, so a closed tab or
 * another page loses nothing. Forgotten soup is thrown out after KEPT_HOURS.
 */
import { progression } from '../kernel/progression.js';
import { STORAGE_KEYS, readJson, writeJson } from '../kernel/storage-utils.js';

/** What a step may paint, in the order the soup card gives them. */
export const PAINTS = Object.freeze([
  'underpainting', 'glazing', 'scumbling', 'edges', 'contrast', 'saturation', 'highlights',
]);
export const KEPT_HOURS = 12;
export const LONGEST_MINUTES = 240;

const listeners = new Set();
const tell = () => listeners.forEach((hear) => hear(readSteps()));

export const minutesFrom = (value) => Math.min(LONGEST_MINUTES, Math.max(1, Math.round(Number(value)) || 1));
export const isOver = (state, now = Date.now()) => Boolean(state?.running) && now >= state.running.endsAt;
export const secondsLeft = (state, now = Date.now()) => (state?.running ? Math.max(0, Math.ceil((state.running.endsAt - now) / 1000)) : 0);

/** 4:05, or 1:04:05 past the hour. */
export function clock(seconds) {
  const two = (n) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(seconds % 60)}` : `${m}:${two(seconds % 60)}`;
}

/** Parts of the running step that are painted: one as soon as it starts, all of them when it is over. */
export function partsPainted(state, now = Date.now(), parts = progression().parts) {
  if (!state?.running) return 0;
  const { startsAt, endsAt } = state.running;
  if (now >= endsAt) return parts;
  return 1 + Math.floor((Math.max(0, now - startsAt) / (endsAt - startsAt)) * (parts - 1));
}

/** Every paint and how much of it is on, 0 to 1. */
export function paintNow(state, now = Date.now(), parts = progression().parts) {
  const on = Object.fromEntries((state?.finished || []).map((paint) => [paint, 1]));
  if (state?.running) on[state.running.paint] = partsPainted(state, now, parts) / parts;
  return on;
}

/** Pure: the state after a step is started. A step that had run out leaves its paint behind; one cut short does not. */
export function startStep(state, step, minutes, now = Date.now()) {
  const finished = new Set(state?.recipe === step.recipe ? state.finished : []);
  if (state?.recipe === step.recipe && isOver(state, now)) finished.add(state.running.paint);
  finished.delete(step.paint);
  return {
    recipe: step.recipe,
    href: step.href,
    ring: Boolean(step.ring),
    minutes: minutesFrom(minutes),
    finished: [...finished],
    running: {
      name: step.name, step: step.step, paint: step.paint, next: step.next || null,
      startsAt: now, endsAt: now + minutesFrom(minutes) * 60_000,
    },
  };
}

/** Pure: what is worth keeping of what was stored. */
export function keptSteps(stored, now = Date.now()) {
  const running = stored?.running;
  if (!running || !PAINTS.includes(running.paint) || !(running.endsAt > running.startsAt)) return null;
  if (now - running.endsAt > KEPT_HOURS * 3_600_000) return null;
  // The address is stored text: only a page of this site may be linked.
  const href = /^\/(?!\/)/.test(stored.href || '') ? stored.href : '/recipes/';
  return { ...stored, href, finished: (stored.finished || []).filter((paint) => PAINTS.includes(paint)) };
}

export const readSteps = () => keptSteps(readJson(STORAGE_KEYS.RECIPE_STEP, null));

export function start(step, minutes) {
  writeJson(STORAGE_KEYS.RECIPE_STEP, startStep(readSteps(), step, minutes));
  tell();
}

export function takeOff() {
  localStorage.removeItem(STORAGE_KEYS.RECIPE_STEP);
  tell();
}

/** Hear every change, from this tab or another. */
export function onSteps(hear, signal) {
  listeners.add(hear);
  signal?.addEventListener('abort', () => listeners.delete(hear), { once: true });
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEYS.RECIPE_STEP || event.key === null) hear(readSteps());
  }, { signal });
}
