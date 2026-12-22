/**
 * crossing.js — what a long jump passes over, felt.
 *
 * A jump past LONG_JUMP_SCREENS arrives at once (kernel/landing.js). Alone,
 * that hides how much lay between, so the sections passed over stand in the
 * viewport as pleats for a moment and fold shut one by one, in the order the
 * jump met them, toward the place the reader left.
 *
 * How hard it crunches depends on the reader. A section counts for its words,
 * less whatever part of it they have already stopped on: stopping means the
 * page was still for READ_MS, so a stretch that only flew past is still
 * unread. Going back over read ground barely creases; skipping eight thousand
 * unread words takes most of a second. The scale is logarithmic because felt
 * size is: twice the reading is one step more, not twice the wait.
 *
 *   watchReading(doc)               remember what the reader stops on, and
 *                                   where an in-page link was followed from
 *   measureCrossing(target, …)      what lies between, as weighed pleats
 *   foldCrossing(crossing, doc)     draw it; returns a cancel function
 *
 * The pleats are paint over a page that has already landed: they take no
 * press, no focus and no layout, nothing is announced, and a wheel, touch,
 * key or press removes them at once. Reduce motion never sees them, and if
 * effects/crossing.css has not arrived the jump is simply quick.
 */

import { ensureCrossingStyles } from './deferred-styles.js';
import { prefersReducedMotion } from './dom-contracts.js';
import { afterScrollRest } from './scroll-rest.js';

export const LONG_JUMP_SCREENS = 1.5;
export const READ_MS = 1200;
/** What a fully read section still weighs: it is passed over, only lightly. */
export const READ_SHARE = 0.12;
/** Below this many weighed words there is nothing worth folding. */
export const MIN_WEIGHT = 80;
export const MAX_PLEATS = 9;
export const FOLD_MS = Object.freeze([200, 780]);

const PIECES = 'main section[id], main .spw-frame';
const HEADINGS = 'h1, h2, h3, h4';
const LIGHT_WORDS = 250;
const HEAVY_WORDS = 10000;
const DEPARTURE_MS = 2000;
const STYLE_ID = 'spw-crossing-styles';
const CANCEL_EVENTS = Object.freeze(['wheel', 'touchstart', 'keydown', 'pointerdown']);

/** Per section, the span of it that has been on screen while still, as fractions of its height. */
const read = new WeakMap();
let departure = null;

const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));

/** The page's outermost sections; a frame inside a section is part of it. */
export function piecesOf(doc) {
  const all = [...(doc?.querySelectorAll?.(PIECES) || [])];
  return all.filter((piece) => !piece.parentElement?.closest?.(PIECES));
}

/** Widen what has been read of a piece by the part now on screen. */
export function noteRead(piece, screenHeight) {
  const { top, height } = piece.getBoundingClientRect();
  if (!height) return;
  const from = clamp(-top / height);
  const to = clamp((screenHeight - top) / height);
  if (to <= from) return;
  const known = read.get(piece);
  read.set(piece, known ? { from: Math.min(known.from, from), to: Math.max(known.to, to) } : { from, to });
}

export function readShareOf(piece) {
  const span = read.get(piece);
  return span ? span.to - span.from : 0;
}

/** 0 to 1: how heavy a weight of words feels. */
export function crunchOf(weight) {
  return clamp(Math.log2(1 + weight / LIGHT_WORDS) / Math.log2(1 + HEAVY_WORDS / LIGHT_WORDS));
}

/**
 * Join the lightest neighbours until few enough remain to be seen. A joined
 * pleat keeps the heavier one's name.
 */
export function joinPleats(pleats, limit = MAX_PLEATS) {
  const joined = pleats.map((pleat) => ({ ...pleat }));
  while (joined.length > limit) {
    let at = 0;
    for (let index = 1; index < joined.length - 1; index += 1) {
      if (joined[index].weight + joined[index + 1].weight < joined[at].weight + joined[at + 1].weight) at = index;
    }
    const [a, b] = [joined[at], joined[at + 1]];
    joined.splice(at, 2, { title: (b.weight > a.weight ? b : a).title, weight: a.weight + b.weight });
  }
  return joined;
}

/**
 * What a jump from one scroll position to another passes over. Down the page
 * that is from the bottom of the screen left to the top of the one reached;
 * up the page, the reverse.
 */
export function measureCrossing(doc, { from, to }) {
  const view = doc.defaultView;
  const screen = view.innerHeight;
  const down = to > from;
  const [start, end] = down ? [from + screen, to] : [to + screen, from];
  const pleats = [];
  let words = 0;
  if (end > start) {
    for (const piece of piecesOf(doc)) {
      const rect = piece.getBoundingClientRect();
      const top = rect.top + view.scrollY;
      const crossed = rect.height ? clamp((Math.min(end, top + rect.height) - Math.max(start, top)) / rect.height) : 0;
      if (!crossed) continue;
      const count = (piece.textContent.match(/\S+/g) || []).length * crossed;
      words += count;
      const weight = count * (1 - (1 - READ_SHARE) * readShareOf(piece));
      if (weight < 1) continue;
      pleats.push({ title: (piece.querySelector(HEADINGS)?.textContent || '').replace(/\s+/g, ' ').trim(), weight });
    }
  }
  const weight = pleats.reduce((sum, pleat) => sum + pleat.weight, 0);
  return { down, words: Math.round(words), weight: Math.round(weight), crunch: crunchOf(weight), pleats: joinPleats(pleats) };
}

/**
 * The fold as geometry: each pleat's height, and keyframes that keep every
 * pleat attached to the one closing before it. A pleat's height and its share
 * of the time both follow the square root of its weight, so a long section
 * reads as heavier without swallowing the rest. The easing resists, then
 * gives; one easing for a whole step keeps the edges together.
 */
export function foldFrames({ pleats, down }, height) {
  const roots = pleats.map((pleat) => Math.sqrt(pleat.weight));
  const total = roots.reduce((sum, root) => sum + root, 0) || 1;
  const easing = 'cubic-bezier(.7, 0, .9, .5)';
  const order = down ? pleats.map((_, index) => index) : pleats.map((_, index) => pleats.length - 1 - index);
  const frames = new Array(pleats.length);
  const sign = down ? -1 : 1;
  const steps = [];
  let closed = 0;
  for (const index of order) {
    const share = roots[index] / total;
    steps.push({ offset: closed, shift: sign * closed * height });
    frames[index] = {
      height: share * height,
      origin: down ? 'top' : 'bottom',
      keyframes: [
        ...steps.map(({ offset, shift }) => ({ offset: clamp(offset), transform: `translateY(${shift.toFixed(1)}px) scaleY(1)`, easing })),
        { offset: clamp(closed + share), transform: `translateY(${(sign * closed * height).toFixed(1)}px) scaleY(0)` },
        ...(closed + share < 0.999 ? [{ offset: 1, transform: `translateY(${(sign * closed * height).toFixed(1)}px) scaleY(0)` }] : []),
      ],
    };
    closed += share;
  }
  return frames;
}

/** Stand the pleats up and fold them shut. Returns a cancel function. */
export function foldCrossing(crossing, doc) {
  const view = doc.defaultView;
  if (crossing.weight < MIN_WEIGHT || !crossing.pleats.length || prefersReducedMotion(doc)) return () => {};
  if (!doc.getElementById(STYLE_ID)?.sheet) return () => {};
  const duration = FOLD_MS[0] + (FOLD_MS[1] - FOLD_MS[0]) * crossing.crunch;
  const strip = doc.createElement('div');
  strip.className = 'spw-crossing';
  strip.setAttribute('aria-hidden', 'true');
  const drawn = foldFrames(crossing, view.innerHeight).map((frame, index) => {
    const pleat = doc.createElement('span');
    pleat.className = 'spw-crossing-pleat';
    pleat.textContent = crossing.pleats[index].title;
    // One pixel under the next pleat, so fractional heights leave no seam.
    pleat.style.height = `${frame.height + 1}px`;
    pleat.style.transformOrigin = frame.origin;
    strip.append(pleat);
    return { pleat, frame };
  });
  doc.body.append(strip);
  const folds = drawn.map(({ pleat, frame }) => pleat.animate(frame.keyframes, { duration, fill: 'forwards' }));
  const clear = () => {
    for (const type of CANCEL_EVENTS) view.removeEventListener(type, clear, true);
    for (const fold of folds) fold.cancel();
    strip.remove();
  };
  for (const type of CANCEL_EVENTS) view.addEventListener(type, clear, { capture: true, passive: true });
  Promise.all(folds.map((fold) => fold.finished)).then(clear, () => {});
  return clear;
}

/** Where a jump began: the link just followed, or else the page as it stands. */
export function takeDeparture(view) {
  const recent = departure && view.performance.now() - departure.at < DEPARTURE_MS ? departure.y : view.scrollY;
  departure = null;
  return recent;
}

/** Remember what the reader stops on, and where they followed an in-page link from. */
export function watchReading(doc = globalThis.document) {
  const view = doc.defaultView;
  if (!prefersReducedMotion(doc)) ensureCrossingStyles();
  let cancel = null;
  const note = () => {
    cancel = null;
    if (doc.hidden) return;
    for (const piece of piecesOf(doc)) noteRead(piece, view.innerHeight);
  };
  const wait = () => { cancel ??= afterScrollRest(note, READ_MS); };
  // The browser starts its own glide toward a fragment before hashchange.
  const onClick = (event) => {
    const link = event.target?.closest?.('a[href*="#"]');
    if (link?.hash && link.pathname === view.location.pathname) departure = { y: view.scrollY, at: view.performance.now() };
  };
  view.addEventListener('scroll', wait, { passive: true });
  doc.addEventListener('click', onClick, { capture: true, passive: true });
  wait();
  return () => {
    cancel?.();
    view.removeEventListener('scroll', wait);
    doc.removeEventListener('click', onClick, true);
  };
}
