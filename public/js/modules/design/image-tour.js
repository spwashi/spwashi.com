/**
 * image-tour.js — a day's tour of the pictures the site shows.
 *
 * Reads public/data/image-tour.json (scripts/generate-image-tour.mjs) and
 * redraws a strip of pictures for today, each linking to the page that keeps
 * it. While the newest pieces are recent they lead the tour, rotating by day
 * among themselves; on quieter weeks the tour walks older work instead. The
 * strip's static items stay the reading with scripts off.
 *
 * The line under a strip says whose five these are, and its button names the
 * room the next five come from. The day deals the rooms. A room met again
 * shows five others, and the way around leads back to today's.
 *
 * A place in the strip keeps its picture and its words, and is given something
 * new to show: on Home a new node or a changed link restyles the page for
 * about 85 ms, a picture's source and its words about 1. The links follow when
 * the page is idle, or as soon as a hand reaches for one.
 *
 * A host may name its salt (data-image-tour-salt) so two pages tour
 * differently on the same day, and its length (data-image-tour-count).
 */

import { onIdle } from '../../kernel/browser-primitives.js';
import { dayNumber, dayWindow, orderForDay } from '../../kernel/day-seed.js';

const HOST_SELECTOR = '[data-image-tour]';
const LINE = '.turn-line';
const SOURCE = new URL('../../../data/image-tour.json', import.meta.url).href;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A picture that has not come by now is shown as it comes. */
const LONGEST = 5000;
/** A wait this short needs no sign. */
const NOTICED = 150;
/** Signs that someone is about to ask for the next five, and not only passing. */
const REACHES = ['pointerover', 'focusin', 'touchstart'];

let mounted = null;

const dateWords = (iso) => {
  const [, month, day] = iso.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}`;
};

const daysSince = (iso, today) => {
  const [year, month, day] = iso.split('-').map(Number);
  return dayNumber(today) - dayNumber(new Date(year, month - 1, day));
};

const distinct = (list, count) => {
  const seen = new Set();
  return list.filter((piece) => (seen.has(piece.src) ? false : (seen.add(piece.src), true))).slice(0, count);
};

/** Today's pieces: the newest batch while it is recent, rotating by day; older work otherwise. */
export function tourForDay(feed, today = new Date(), { salt = 'image-tour', count = 5 } = {}) {
  const pieces = Array.isArray(feed?.pieces) ? feed.pieces.filter((piece) => piece.added) : [];
  if (!pieces.length) return { mode: 'empty', pieces: [] };
  const recentDays = Number(feed.recentDays) || 21;
  const recent = pieces.filter((piece) => daysSince(piece.added, today) <= recentDays);
  const older = pieces.filter((piece) => daysSince(piece.added, today) > recentDays);
  const rotate = (pool) => dayWindow(pool, today, Math.min(pool.length, count * 2), salt).map(({ item }) => item);
  if (recent.length) {
    const newest = recent[0].added;
    const lead = recent.filter((piece) => piece.added === newest);
    const rest = recent.filter((piece) => piece.added !== newest).concat(older);
    return { mode: 'recent', since: newest, pieces: distinct([...rotate(lead), ...rotate(rest)], count) };
  }
  return { mode: 'tour', pieces: distinct(rotate(pieces), count) };
}

/** The way through the rooms: today's five, then five from each room in turn. Asked for a stop, it says which room and which five. */
export function walkForDay(feed, today = new Date(), { salt = 'image-tour', count = 5 } = {}) {
  const inRoom = (route) => feed.pieces.filter((piece) => piece.href.split(/[?#]/)[0] === route);
  const rooms = (feed?.rooms ?? [])
    .map(({ route, name }) => ({ name, pieces: orderForDay(inRoom(route), today, { salt: `${salt}:${route}`, count }) }))
    .filter(({ pieces }) => pieces.length >= count);
  const stops = [{ name: '', pieces: tourForDay(feed, today, { salt, count }).pieces }, ...orderForDay(rooms, today, { salt: `${salt}:rooms` })];
  return (stop) => {
    const { name, pieces } = stops[stop % stops.length];
    const from = name ? Math.floor(stop / stops.length) * count : 0;
    return { name, pieces: pieces.slice(0, count).map((_, seat) => pieces[(from + seat) % pieces.length]) };
  };
}

/** One place in the strip. */
function seatFor(piece) {
  const li = document.createElement('li');
  const link = document.createElement('a');
  const img = Object.assign(document.createElement('img'), { alt: '', loading: 'lazy', decoding: 'async', width: piece.width, height: piece.height });
  const label = document.createElement('span');
  const meta = document.createElement('span');
  meta.className = 'folio-strip__no';
  const when = document.createTextNode('');
  const words = document.createTextNode('');
  meta.append(when);
  label.append(meta, words);
  link.append(img, label);
  li.append(link);
  const seat = {
    li,
    show({ src, kind, added, label: said }) {
      img.src = src;
      when.data = `${kind} · ${dateWords(added)}`;
      words.data = ` ${said}`;
    },
    lead({ href }) { link.href = href; },
  };
  seat.show(piece);
  seat.lead(piece);
  return seat;
}

/** The line under the strip, and the button that asks for the next five. */
function turnByHand({ host, line, seats, walk, signal }) {
  const said = line.querySelector('p');
  const [five, room] = [said.firstChild, said.querySelector('b').firstChild];
  const button = line.querySelector('button');
  const nextRoom = button.querySelector('i').firstChild;
  const inHand = new Map();
  let at = 0;
  let linked = 0;
  let presses = 0;
  let turning = false;

  const nameOf = (stop) => walk(stop).name || 'today';
  const say = () => {
    const { name } = walk(at);
    five.data = name ? 'Five from ' : 'Five for ';
    room.data = nameOf(at);
    nextRoom.data = nameOf(at + 1);
  };

  /** Ask for a stop's pictures before they are needed, and keep hold of them. */
  const sendFor = (stop) => {
    if (!inHand.has(stop)) inHand.set(stop, walk(stop).pieces.map(({ src }) => Object.assign(new Image(), { src })));
    return Promise.all(inHand.get(stop).map((img) => img.decode().catch(() => {})));
  };

  const link = () => {
    if (linked === at) return;
    linked = at;
    seats.forEach((seat, i) => seat.lead(walk(at).pieces[i]));
    host.setAttribute('aria-label', `${five.data}${room.data}`);
  };

  const step = async () => {
    const slow = setTimeout(() => { button.style.opacity = '0.6'; }, NOTICED);
    await Promise.race([sendFor(at + 1), new Promise((resolve) => { setTimeout(resolve, LONGEST); })]);
    clearTimeout(slow);
    button.style.opacity = '';
    if (signal.aborted) return;
    inHand.delete(at);
    at += 1;
    seats.forEach((seat, i) => seat.show(walk(at).pieces[i]));
    host.scrollLeft = 0;
    say();
    onIdle(link, 600);
    if (!navigator.connection?.saveData) sendFor(at + 1);
  };

  /** Presses are counted, so three quick ones walk three rooms. */
  button.addEventListener('click', async () => {
    presses += 1;
    if (turning) return;
    turning = true;
    while (presses && !signal.aborted) {
      presses -= 1;
      await step();
    }
    turning = false;
  }, { signal });

  for (const reach of REACHES) {
    host.addEventListener(reach, link, { passive: true, signal });
    line.addEventListener(reach, () => {
      said.setAttribute('role', 'status'); // from here on the words change because someone asked
      sendFor(at + 1);
    }, { passive: true, signal, once: true });
  }

  say();
  button.hidden = false;
}

export async function initImageTour() {
  const host = document.querySelector(HOST_SELECTOR);
  if (!host || mounted) return () => {};
  const authored = [...host.children];
  const authoredLabel = host.getAttribute('aria-label');
  const line = host.nextElementSibling?.matches(LINE) ? host.nextElementSibling : null;
  const authoredLine = line?.innerHTML;
  const over = new AbortController();
  mounted = { host };
  try {
    const response = await fetch(host.dataset.imageTourSrc || SOURCE);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const feed = await response.json();
    const today = new Date();
    const asked = { salt: host.dataset.imageTourSalt || 'image-tour', count: Number(host.dataset.imageTourCount) || 5 };
    const tour = tourForDay(feed, today, asked);
    if (tour.pieces.length) {
      const seats = tour.pieces.map(seatFor);
      host.replaceChildren(...seats.map(({ li }) => li));
      host.setAttribute('aria-label', tour.mode === 'recent'
        ? `Today's tour, led by pieces from ${dateWords(tour.since)}`
        : "Today's tour of older pieces");
      host.dataset.imageTourState = tour.mode;
      if (line) turnByHand({ host, line, seats, walk: walkForDay(feed, today, asked), signal: over.signal });
    }
  } catch {
    host.dataset.imageTourState = 'failed';
  }
  return () => {
    over.abort();
    host.replaceChildren(...authored);
    if (authoredLabel) host.setAttribute('aria-label', authoredLabel);
    if (line) line.innerHTML = authoredLine;
    delete host.dataset.imageTourState;
    mounted = null;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'image-tour',
  mount: () => initImageTour(),
  describes: 'tour[image]{recent.rotate; room.next}<source> a day of pictures from across the site, newest first while recent, each linking where it lives; a button names the room the next five come from',
});
