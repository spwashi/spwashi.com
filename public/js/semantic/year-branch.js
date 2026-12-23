/**
 * year-branch.js: thirty-six days between two new years.
 *
 * Day 1 is January 1, 2027. Day 37 is February 6, Lunar New Year. Day 0 is any
 * day before that, while the branch is bare. One flower opens each morning.
 *
 * A visitor can tie one of the creator's cut words to a day and hand the page
 * on. The address holds the knot, and only words on this list can be tied, so
 * an address never puts a stranger's sentence on the page.
 *
 * The shape of the branch lives here too: scripts/generate-year-branch.mjs
 * draws it and modules/seasonal/year-branch.js moves a bead along it.
 * Nothing in this file touches the page.
 */

export const LAST_DAY = 37;
const JANUARY = 31;
const YEAR_DAYS = 365;
const START = Date.UTC(2027, 0, 1);

/** The drawing's grid is 100 by 40. The branch leaves the ring at its top. */
export const RING = Object.freeze({ x: 13, y: 26.8, r: 10.9 });

const ease = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };

/** A place on the branch, from the top of the ring (0) out to the right (1). */
export function limb(t) {
  return {
    x: RING.x + 83 * t,
    y: RING.y - RING.r - 5.2 * ease(t / 0.26) + 0.9 * Math.sin((t - 0.3) * 7.4) * ease((t - 0.24) / 0.2),
  };
}

/** The year in the ring, cut as far as it has gone: what has been, and the slice that is left. */
export function yearWindow(gone, r = 9.2) {
  const share = Math.min(1, Math.max(0, gone / YEAR_DAYS));
  const { x, y } = RING;
  const rim = (t) => [x + r * Math.sin(2 * Math.PI * t), y - r * Math.cos(2 * Math.PI * t)].map((v) => v.toFixed(2)).join(' ');
  const sweep = (from, to) => `A${r} ${r} 0 ${to - from > 0.5 ? 1 : 0} 1 ${rim(to)}`;
  if (share === 1) return { been: `M${rim(0)}${sweep(0, 0.5)}${sweep(0.5, 1)}z`, left: '' };
  return { been: `M${x} ${y}L${rim(0)}${sweep(0, share)}z`, left: `M${x} ${y}L${rim(share)}${sweep(share, 1)}z` };
}

/** How far out a day is. Days are evenly spaced, as a slider needs them to be. */
export const along = (day) => 0.128 + (day - 1) * 0.022;

/**
 * The cut words, as they are read aloud. An address names a word by its place
 * on this list, so a folded word stays folded: add to the end, never reorder.
 */
export const WORDS = Object.freeze({
  'every-day': 'do something every day',
  'i-love-you': 'i love you',
  'daydreaming': 'less stress, daydreaming',
  'healing': 'healing journey',
  'practice': 'practice',
  'making-stuff': 'making stuff is fun',
  'feedback': 'receive feedback, love intentionally',
  'match-pace': 'match pace',
  'read-some': 'read some',
  'music': 'music',
  'hundreds': 'meet hundreds of people',
  'fifty-thousand': '50,000 things in order',
});
const SLUGS = Object.freeze(Object.keys(WORDS));

/** What a day is known for. The rest speak for themselves. */
const KNOWN = Object.freeze({
  1: 'New Year’s Day.',
  13: 'A close: I show what came of the cycle.',
  26: 'A close: I show what came of the cycle.',
  37: 'Lunar New Year. The moon crosses the sun that day and leaves a ring, seen from Chile to Nigeria.',
});

const midnight = (date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
const hold = (day) => Math.min(LAST_DAY, Math.max(0, Math.round(Number(day)) || 0));
const inDays = (count) => (count === 1 ? 'tomorrow' : `in ${count} days`);

/** How many days there are until the first flower; zero or less once it has opened. */
export const daysToGo = (date) => Math.round((START - midnight(date)) / 864e5);

/** Which day of the branch a date is. */
export const dayFor = (date) => hold(1 - daysToGo(date));

/** How many days of 2026 have been, today among them. */
export const yearGone = (date) => Math.min(YEAR_DAYS, Math.max(0, YEAR_DAYS + 1 - daysToGo(date)));

export function dateOf(day) {
  const held = hold(day);
  if (!held) return '';
  return held > JANUARY ? `February ${held - JANUARY}` : `January ${held}`;
}

const waitFor = (day, now) => day + daysToGo(now) - 1;

/** What the page says about the day it is turned to. */
export function readDay(day, now) {
  const held = hold(day);
  if (!held) {
    const away = daysToGo(now);
    return {
      title: away > 0 ? now.toLocaleDateString('en-US', { month: 'long', day: 'numeric' }) : 'December 31',
      line: away > 0 ? `Bare. The first flower opens ${inDays(away)}.` : 'Bare. One night was left of the year.',
    };
  }
  const wait = waitFor(held, now);
  const state = wait > 0 ? `Opens ${inDays(wait)}.` : wait === 0 ? 'Opened today.' : KNOWN[held] ? '' : 'Opened.';
  return { title: dateOf(held), line: [KNOWN[held], state].filter(Boolean).join(' ') };
}

/** What a knot says to the person it was handed to. */
export function readGift({ day, word }, now) {
  const wait = waitFor(day, now);
  return {
    title: dateOf(day),
    line: wait > 0 ? `Someone tied a word here for you. It unfolds ${inDays(wait)}.` : `Someone tied “${WORDS[word]}” here for you.`,
  };
}

const slugOf = (day) => (day > JANUARY ? `feb-${day - JANUARY}` : `jan-${day}`);

/** `?tie=jan-17.5`, or nothing if any part of it is not on the list. */
export function readTie(search) {
  const [, month, number, place] = /^(jan|feb)-([1-9]\d?)\.([1-9]\d?)$/.exec(new URLSearchParams(search).get('tie') || '') || [];
  const word = SLUGS[Number(place) - 1];
  if (!word) return null;
  const day = Number(number) + (month === 'feb' ? JANUARY : 0);
  return day <= LAST_DAY && slugOf(day) === `${month}-${number}` ? { day, word } : null;
}

export const tieSearch = ({ day, word }) => `?tie=${slugOf(hold(day))}.${SLUGS.indexOf(word) + 1}`;

export const tieExpression = ({ day, word }) => `~year[${slugOf(hold(day)).replace('-', '_')}]{ ${word.replaceAll('-', '_')} }`;

/** A knot holds until its day arrives. */
export const isOpen = (tie, now) => Boolean(tie) && waitFor(tie.day, now) <= 0;
