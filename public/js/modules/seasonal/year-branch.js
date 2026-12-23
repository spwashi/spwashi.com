/**
 * year-branch.js: turn the days between two new years.
 *
 * The page carries the whole branch, bare. This opens as many flowers as there
 * have been days, and puts a bead on the branch that the reader can move. A
 * word picked from the creator's cut pieces rides with the bead until it is
 * where they want it, and the address of that knot can be handed on: whoever
 * opens it finds the word folded until its day.
 *
 * The bead is a range input, so keys and screen readers have it as well. What a
 * day says, and where the branch runs, are worked out in semantic/year-branch.js.
 */

import { copyWithFallback } from '../../kernel/copy.js';
import {
  LAST_DAY, WORDS, along, dateOf, dayFor, isOpen, limb, readDay, readGift, readTie, tieExpression, tieSearch, yearGone, yearWindow,
} from '../../semantic/year-branch.js';

const HOST_SELECTOR = '[data-year-branch]';
const STEP = 80;
const PUBLIC_PAGE = () => document.querySelector('link[rel="canonical"]')?.href || location.href.split(/[?#]/)[0];

/** Where a flower sits on the drawing's own grid, so a knot can be hung there. */
export function middleOf(path) {
  const { x, y, width, height } = path.getBBox();
  return { x: x + width / 2, y: y + height / 2 };
}

export function initYearBranch(host = document.querySelector(HOST_SELECTOR), now = new Date()) {
  if (!host || host.dataset.yearBranchState) return () => {};
  const find = (selector) => host.querySelector(selector);
  const plot = find('.year-branch__plot');
  const bead = find('.year-branch__turn');
  const reading = find('.year-branch__reading output');
  const line = find('.year-branch__knot');
  const ties = find('.year-branch__ties');
  const slices = [find('.year-branch__year'), find('.year-branch__left')];
  const flowers = [...host.querySelectorAll('.year-branch__day')];
  if (!plot || !bead || !reading || flowers.length !== LAST_DAY) return () => {};

  const authored = [...reading.childNodes];
  const drawn = slices.map((slice) => slice?.getAttribute('d'));
  const leaving = new AbortController();
  const { signal } = leaving;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const today = dayFor(now);
  let day = today;
  let tie = readTie(location.search);
  let given = Boolean(tie);
  let playing = 0;

  const knot = document.createElement('button');
  knot.type = 'button';
  knot.className = 'year-branch__tie';
  knot.hidden = true;
  plot.append(knot);

  function hang() {
    knot.hidden = !tie;
    if (!tie) return;
    const place = middleOf(flowers[tie.day - 1]);
    const folded = given && !isOpen(tie, now);
    knot.style.setProperty('--x', place.x.toFixed(2));
    knot.style.setProperty('--y', place.y.toFixed(2));
    knot.toggleAttribute('data-folded', folded);
    knot.setAttribute('aria-label', folded ? `A word tied to ${dateOf(tie.day)}, folded until then` : `${WORDS[tie.word]}, tied to ${dateOf(tie.day)}`);
    if (folded) {
      const slip = document.createElement('span');
      slip.textContent = dateOf(tie.day).replace(/^\D+/, '');
      knot.replaceChildren(slip);
      return;
    }
    const piece = ties?.querySelector(`input[value="${tie.word}"] ~ img`)?.cloneNode();
    if (!piece) return;
    piece.removeAttribute('style'); // the provenance mark is anchored to the one it was cut from
    piece.alt = '';
    piece.loading = 'eager';
    knot.replaceChildren(piece);
  }

  function say(news = given && tie?.day === day ? readGift(tie, now) : readDay(day, now)) {
    const title = document.createElement('b');
    title.textContent = news.title;
    const words = document.createElement('span');
    words.textContent = news.line;
    reading.replaceChildren(title, words);
  }

  /** The knot's own line: what it is in Spw, a way to hand it on, a way to undo it. */
  function tell() {
    const own = Boolean(tie) && !given;
    if (!line) return;
    line.hidden = !own;
    line.querySelector('code').textContent = own ? tieExpression(tie) : '';
  }

  function turn(to, { carry = false } = {}) {
    day = Math.min(LAST_DAY, Math.max(0, to));
    bead.value = String(day);
    bead.setAttribute('aria-valuetext', day ? dateOf(day) : 'Before the first flower');
    plot.style.setProperty('--day', String(day));
    plot.style.setProperty('--rise', limb(along(day)).y.toFixed(2));
    if (carry && tie && !given && day) { tie = { ...tie, day }; hang(); }
    say();
    tell();
  }

  function stop() { clearInterval(playing); playing = 0; }

  function play() {
    if (still.matches) { turn(LAST_DAY); return; }
    turn(0);
    playing = setInterval(() => { if (day >= LAST_DAY) stop(); else turn(day + 1); }, STEP);
  }

  function untie() {
    tie = null;
    ties?.querySelectorAll('input:checked').forEach((input) => { input.checked = false; });
    hang();
    say();
    tell();
  }

  async function copy() {
    const address = `${PUBLIC_PAGE()}${tieSearch(tie)}`;
    const title = dateOf(tie.day);
    try {
      await copyWithFallback(address);
      say({ title, line: 'Copied. Whoever opens the link finds it folded until then.' });
    } catch {
      say({ title, line: address });
    }
  }

  bead.addEventListener('input', () => { stop(); turn(bead.valueAsNumber, { carry: true }); }, { signal });
  flowers.forEach((flower, index) => flower.addEventListener('click', () => { stop(); turn(index + 1, { carry: true }); }, { signal }));
  knot.addEventListener('click', () => { stop(); turn(tie.day); }, { signal });

  host.addEventListener('click', (event) => {
    const ask = event.target.closest?.('[data-year-ask]')?.dataset.yearAsk;
    if (!ask) return;
    stop();
    if (ask === 'today') turn(today);
    if (ask === 'play') play();
    if (ask === 'untie') untie();
    if (ask === 'copy' && tie) copy();
  }, { signal });

  ties?.addEventListener('change', (event) => {
    if (!event.target.matches('input[name="year-word"]')) return;
    stop();
    tie = { day: day || 1, word: event.target.value };
    given = false;
    hang();
    turn(tie.day);
    knot.scrollIntoView({ block: 'nearest', behavior: still.matches ? 'auto' : 'smooth' });
  }, { signal });

  const { been, left } = yearWindow(yearGone(now));
  [been, left].forEach((d, index) => slices[index]?.setAttribute('d', d));
  if (ties) ties.disabled = false;
  hang();
  turn(today);
  if (given) say(readGift(tie, now));
  host.dataset.yearBranchState = 'open';

  return () => {
    leaving.abort();
    stop();
    knot.remove();
    if (line) line.hidden = true;
    if (ties) ties.disabled = true;
    reading.replaceChildren(...authored);
    slices.forEach((slice, index) => slice?.setAttribute('d', drawn[index]));
    plot.style.setProperty('--day', '0');
    plot.style.removeProperty('--rise');
    delete host.dataset.yearBranchState;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'year-branch',
  mount: (_ctx, root) => initYearBranch(root?.matches?.(HOST_SELECTOR) ? root : undefined),
  describes: 'year[day]{word} open a flower for each day from January 1 to Lunar New Year, move a bead along the branch, and tie a cut word to a day',
});
