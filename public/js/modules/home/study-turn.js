/**
 * modules/home/study-turn.js — two pictures that share something, turned by hand.
 *
 * Under the name on Home stand a painting and a material. The line beneath
 * says what both have, and the button names what the next two share, so a
 * press is a choice and leaves something to look for. The pairs are written in
 * the page, in <template data-home-studies>. The day deals their order, the
 * same for every reader, and the pair at rest comes last, so the way around
 * leads back to it.
 *
 * Nothing turns by itself: the pair is on screen when the page opens. An
 * address with a word in it, /?both=a+spiral, has already asked.
 *
 * A seat keeps its one picture, with its mark and its words, and is given
 * something new to show. A stand-in holds the old picture above it until the
 * new one can be seen, then opens from the middle, as the doors do.
 *
 * On Home a new node, a class or a changed link restyles the page for about
 * 85 ms. A picture's source, its words and its own style cost 1. So a turn
 * changes only those, and the links follow once the picture is still, or as
 * soon as a hand reaches for one.
 */

import { onIdle } from '../../kernel/browser-primitives.js';
import { orderForDay } from '../../kernel/day-seed.js';

const HOST = '.home-opening-studies';
const PAIRS = 'template[data-home-studies]';
/** What an address asks for: /?both=a+spiral */
const ASKED = 'both';
/** Long enough for both stand-ins to open over the pictures under them. */
const OPENED = 900;
/** A picture that has not come by now is shown as it is, by its words. */
const LONGEST = 5000;
/** A wait this short needs no sign. */
const NOTICED = 150;
/** Signs that someone is about to turn the pair, and not only passing it. */
const REACHES = ['pointerover', 'focusin', 'touchstart'];

const after = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const seen = (img) => img.decode().catch(() => {});
/** Change the words in place. A new text node would cost as much as a new element. */
const write = (el, text) => { el.firstChild.data = text; };

/** What a link shows: its own words, or its <strong>, and its picture in each format it has. */
function artOf(link) {
  const img = link.querySelector('img');
  return {
    picture: link.querySelector('picture'),
    href: link.getAttribute('href'),
    name: (link.querySelector('strong') ?? link).textContent.trim(),
    avif: link.querySelector('source')?.getAttribute('srcset') ?? '',
    srcset: img.getAttribute('srcset') ?? '',
    src: img.getAttribute('src'),
    alt: img.getAttribute('alt') ?? '',
  };
}

/** What two pictures share, and the two links. A line of the template and the pair at rest are read the same way. */
export const pairOf = (both, links) => ({ both: both.trim(), art: [...links].map(artOf) });

/** The way around: the pair at rest, then the others as the day deals them. */
export const wayAround = (rest, others, today) => [rest, ...orderForDay(others, today, { salt: 'home-studies' })];

/** Ask for a pair's pictures before they are needed, in the format this browser would choose, and keep hold of them. */
function sendFor(pair) {
  pair.inHand ??= pair.art.map(({ picture }) => document.importNode(picture, true).querySelector('img'));
  return Promise.all(pair.inHand.map(seen));
}

/** One of the two places. Its picture stays; what it shows changes. */
function seatOf(card) {
  const img = card.querySelector('img');
  const source = card.querySelector('source');
  const was = document.createElement('img');
  was.className = 'home-opening-studies__was';
  was.alt = '';
  was.setAttribute('aria-hidden', 'true');
  card.querySelector('figure').append(was);

  return {
    was,
    /** Lay the old picture over the seat, whole. */
    async cover() {
      was.src = img.currentSrc || img.src;
      await seen(was);
      was.style.transition = 'none';
      was.style.setProperty('--open', '0');
      was.style.visibility = 'visible';
      void was.offsetWidth;
      was.style.transition = '';
    },
    async show({ avif, srcset, src, alt }) {
      if (source) source.srcset = avif;
      img.srcset = srcset;
      img.src = src;
      img.alt = alt;
      await seen(img);
    },
    open() { was.style.setProperty('--open', '1'); },
    clear() { was.style.visibility = ''; },
  };
}

export function initStudyTurn() {
  const host = document.querySelector(HOST);
  const line = host?.querySelector(`${HOST}__both`);
  const button = line?.querySelector('button');
  const list = host?.querySelector(PAIRS);
  if (!button || !list) return () => {};

  const word = line.querySelector('b');
  const nextWord = button.querySelector('i');
  const cards = [...host.querySelectorAll(':scope > a')];
  const names = cards.map((card) => card.querySelector('strong'));
  const pairs = wayAround(
    { ...pairOf(word.textContent, cards), inHand: [] }, // the page brought these two with it
    [...list.content.querySelectorAll('p')].map((row) => pairOf(row.querySelector('b').textContent, row.querySelectorAll('a'))),
    new Date(),
  );
  const over = new AbortController();
  const { signal } = over;

  let seats = null;
  let at = 0;
  let presses = 0;
  let turning = false;
  let stillness = 0;
  let linked = 0; // the pair the two links lead to

  const next = () => pairs[(at + 1) % pairs.length];
  const sendAhead = () => { sendFor(next()); };

  const link = () => {
    if (linked === at) return;
    linked = at;
    cards.forEach((card, seat) => card.setAttribute('href', pairs[at].art[seat].href));
  };

  const say = () => {
    const { both, art } = pairs[at];
    write(word, both);
    write(nextWord, next().both);
    names.forEach((name, seat) => write(name, art[seat].name));
  };

  const address = () => {
    const here = new URL(window.location.href);
    if (at) here.searchParams.set(ASKED, pairs[at].both);
    else here.searchParams.delete(ASKED);
    window.history.replaceState(window.history.state, '', here);
  };

  const step = async () => {
    const slow = setTimeout(() => { button.style.opacity = '0.6'; }, NOTICED);
    await Promise.race([sendFor(next()), after(LONGEST)]);
    clearTimeout(stillness);
    await Promise.all(seats.map((seat) => seat.cover()));
    at = (at + 1) % pairs.length;
    await Promise.race([Promise.all(seats.map((seat, i) => seat.show(pairs[at].art[i]))), after(LONGEST)]);
    clearTimeout(slow);
    button.style.opacity = '';
    say();
    address();
    seats.forEach((seat) => seat.open());
    stillness = setTimeout(() => {
      seats.forEach((seat) => seat.clear());
      link();
    }, OPENED);
    if (!navigator.connection?.saveData) sendAhead();
  };

  /** Presses are counted, so three quick ones walk three pairs and each is seen. */
  const press = async () => {
    presses += 1;
    if (turning) return;
    turning = true;
    while (presses && !signal.aborted) {
      presses -= 1;
      await step();
    }
    turning = false;
  };

  const ready = () => {
    if (seats || signal.aborted) return;
    seats = cards.map(seatOf);
    write(nextWord, next().both);
    button.hidden = false;
    button.addEventListener('click', press, { signal });
    for (const reach of REACHES) {
      host.addEventListener(reach, ({ target }) => {
        if (target.closest?.('a')) link();
        else sendAhead();
      }, { passive: true, signal });
    }
  };

  const asked = new URLSearchParams(window.location.search).get(ASKED);
  const opens = pairs.findIndex(({ both }) => both === asked);
  if (opens > 0) {
    at = opens;
    ready();
    say();
    link();
    seats.forEach((seat, i) => seat.show(pairs[at].art[i]));
  } else onIdle(ready, 1500);

  return () => {
    over.abort();
    clearTimeout(stillness);
    if (!seats) return;
    at = 0;
    say();
    link();
    seats.forEach((seat, i) => { seat.show(pairs[0].art[i]); seat.was.remove(); });
    button.hidden = true;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'study-turn',
  mount: () => initStudyTurn(),
  describes: 'pair[both]{turn; look}<painting material> two pictures that share something, turned by a button that names what the next two share',
});
