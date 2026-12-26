/**
 * modules/home/door-turn.js — the doors turn with the day, or with a word.
 *
 * Every page with a row of doors writes three of its own, and those are the
 * row when nothing runs. All the doors on the site are also one deck,
 * public/data/wonder-doors.json (scripts/generate-wonder-doors.mjs). A row
 * says which rooms it may open in data-doors-to; the day deals it three, and
 * a door that belongs to these days (data-door-days) leads.
 *
 * A row may offer words, as Home does: "I wonder why". Each is a link to this
 * page with the word in its address, so it can be sent to someone, and before
 * this file arrives it works as any link does. Nothing is tagged: the word is
 * read out of the question. It rewrites one slot of the tag, ?[why]{open}.
 *
 * The row never changes while someone is looking. It turns on arrival only
 * when it is still below the screen and nobody has opened a door. After that
 * it turns when asked, and the button says which question comes next. An
 * address with a word in it has already asked.
 *
 * The next three pictures are sent for when someone reaches for the row. A
 * card keeps the picture it had until the new one can cover it, so a slow
 * line shows yesterday's picture and never an empty frame.
 */

import { onIdle } from '../../kernel/browser-primitives.js';
import { dayKey, orderForDay } from '../../kernel/day-seed.js';

const DECK = new URL('../../../data/wonder-doors.json', import.meta.url).href;
const ASSETS = new URL('../../../images/assets/', import.meta.url).href;
const SIZES = '(min-width: 60rem) 20rem, 92vw';
const SHOWN = 3;
const PICTURE = '.wonder-door__picture';
const WORDS = '.wonder-doors__words a';
/** The question an address asks for: /?wonder=why */
const ASKED = 'wonder';
/** Long enough for the last card's curtain to open over the picture under it. */
const COVERED = 900;
/** Signs that someone is about to turn the table, and not only passing it. */
const REACHES = ['pointerover', 'focusin', 'touchstart'];

/** The word a question asks with, the first one in it. Whose is who. */
export const wordOf = (question = '') => /\b(why|how|when|who|what)(?:se)?\b/i.exec(question)?.[1].toLowerCase() ?? '';

/** Three from a list, turn after turn, around and around. */
export const threeFrom = (list, turn) => list.slice(0, SHOWN).map((_, seat) => list[(turn * SHOWN + seat) % list.length]);

/** The doors a page may show: its own, and any that open a room it names. */
export function doorsForPage(deck = [], page = '/', reach = '') {
  const rooms = reach.split(/\s+/).filter(Boolean);
  return deck.filter((door) => door.href.split('#')[0] !== page
    && (door.page === page || rooms.some((room) => door.href.startsWith(room))));
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) if (value != null) node.setAttribute(key, String(value));
  node.append(...children);
  return node;
}

function picture({ base, width, height, thumb, avif, look }) {
  const src = (size, type) => `${ASSETS}${base}-${size}.${type}`;
  const set = (type) => (thumb ? `${src('thumb', type)} ${thumb}w, ${src('display', type)} ${width}w` : src('display', type));
  const img = el('img', {
    srcset: thumb ? set('webp') : null, sizes: thumb ? SIZES : null, width, height, alt: '', loading: 'lazy', decoding: 'async',
    style: look ? `--door-look:${look}` : null, src: src('display', 'webp'),
  });
  return avif ? el('picture', {}, el('source', { type: 'image/avif', srcset: set('avif'), sizes: SIZES }), img) : img;
}

function doorNode({ question, answer, href, name, picture: view }) {
  return el('li', {}, el('details', { class: 'wonder-door' },
    el('summary', {},
      el('span', { class: 'wonder-door__question' }, question),
      el('span', { class: 'wonder-door__picture' }, picture(view))),
    el('div', { class: 'wonder-door__inside' },
      el('blockquote', { cite: href }, answer),
      el('a', { class: 'wonder-door__way', href }, `Go in: ${name}`))));
}

/** What a card shows now: its own picture, or the one still standing in for it. */
export function pictureShown(card) {
  const frame = card?.querySelector(PICTURE);
  const img = frame?.querySelector('img');
  if (img?.complete && img.naturalWidth) return { was: `url("${img.currentSrc}")`, look: getComputedStyle(img).objectPosition };
  const kept = (name) => frame?.style.getPropertyValue(name) || '';
  return { was: kept('--door-was'), look: kept('--door-was-look') };
}

/** Leave the old picture up, and open the new one over it once it can be seen. */
function coverWhenReady(card, { was, look }) {
  const door = card.querySelector('.wonder-door');
  const frame = card.querySelector(PICTURE);
  if (was) {
    frame.style.setProperty('--door-was', was);
    if (look) frame.style.setProperty('--door-was-look', look);
  }
  door.classList.add('wonder-door--turned', 'wonder-door--waiting');
  const open = () => {
    door.classList.remove('wonder-door--waiting');
    setTimeout(() => frame.removeAttribute('style'), COVERED);
  };
  frame.querySelector('img').decode().then(open, open);
}

export function initDoorTurn() {
  const host = document.querySelector('.wonder-doors[data-doors-to]');
  const row = host?.querySelector('.wonder-doors__row');
  if (!row) return () => {};

  const page = window.location.pathname.replace(/index\.html$/, '');
  const today = new Date();
  const authored = [...row.children];
  const words = [...host.querySelectorAll(WORDS)];
  const slot = host.querySelector('.wonder-doors__word');
  const atRest = slot?.textContent;
  const over = new AbortController();
  const { signal } = over;
  const wordIn = (link) => new URL(link.href).searchParams.get(ASKED) ?? '';

  let doors = []; // everything this row may show, in the order the day deals it
  let word = ''; // the kind somebody asked for, or the day's own
  let turn = -1; // the page's own three
  let ahead = null; // the next three, made early so their pictures are in hand

  const nextWords = el('span', { class: 'wonder-doors__next' });
  const button = el('button', { type: 'button', class: 'wonder-doors__turn' }, el('span', {}, 'Turn the table'), ' ', nextWords);
  const said = el('span', { class: 'wonder-doors__said', role: 'status' });

  const deal = (at) => threeFrom(word ? doors.filter(({ question }) => wordOf(question) === word) : doors, at);
  const lookAhead = () => { nextWords.textContent = `next: ${deal(turn + 1)[0]?.question ?? 'today’s'}`; };

  let deck = null;
  /** True once there is something to turn to. Asked twice, it fetches once. */
  const ready = () => (deck ??= fetch(DECK)
    .then((response) => (response.ok ? response.json() : { doors: [] }))
    .then((all) => {
      const mine = doorsForPage(all.doors, page, host.dataset.doorsTo);
      if (signal.aborted || mine.length <= SHOWN) return false;
      doors = orderForDay(mine, today, { salt: `doors:${page}`, count: SHOWN });
      row.after(button, said);
      return true;
    })
    .catch(() => false));

  const show = (cards) => {
    turn += 1;
    row.replaceChildren(...(cards || deal(turn).map(doorNode)));
    host.dataset.doorsKey = `${dayKey(today)}.${word && `${word}.`}${turn}`;
    lookAhead();
  };
  const sendAhead = () => {
    if (ahead) return;
    ahead = deal(turn + 1).map(doorNode);
    for (const card of ahead) card.querySelector('img').loading = 'eager';
  };
  const turnTable = () => {
    sendAhead();
    const cards = ahead;
    ahead = null;
    cards.forEach((card, seat) => coverWhenReady(card, pictureShown(row.children[seat])));
    show(cards);
    if (!navigator.connection?.saveData) sendAhead();
  };
  const turnAndSay = () => {
    turnTable();
    said.textContent = `Three new questions. ${deal(turn).map(({ question }) => question).join(' ')}`;
  };

  const mark = () => {
    for (const link of words) {
      if (wordIn(link) === word) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (slot) slot.textContent = word || atRest;
  };
  /** A word deals its own kind, and the same word again deals three more. */
  const wonder = async (event) => {
    const link = event.target.closest?.(WORDS);
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (!(await ready())) return;
    if (wordIn(link) !== word) {
      word = wordIn(link);
      turn = -1;
      ahead = null;
      mark();
      const here = new URL(window.location.href);
      if (word) here.searchParams.set(ASKED, word);
      else here.searchParams.delete(ASKED);
      here.hash = host.id;
      window.history.replaceState(window.history.state, '', here);
    }
    turnAndSay();
  };

  const asked = new URLSearchParams(window.location.search).get(ASKED);
  if (asked && words.some((link) => wordIn(link) === asked)) word = asked;
  mark();

  host.addEventListener('click', wonder, { signal });
  button.addEventListener('click', turnAndSay, { signal });
  for (const reach of REACHES) {
    host.addEventListener(reach, async () => { if (await ready()) sendAhead(); }, { passive: true, signal });
  }

  const arrive = async () => {
    if (!(await ready()) || signal.aborted || turn >= 0) return;
    if (word) turnTable();
    else if (row.getBoundingClientRect().top > window.innerHeight && !row.querySelector('details[open]')) show();
    else lookAhead();
  };
  if (word) arrive();
  else onIdle(arrive, 1500);

  return () => {
    over.abort();
    button.remove();
    said.remove();
    row.replaceChildren(...authored);
    word = '';
    mark();
    delete host.dataset.doorsKey;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'door-turn',
  mount: () => initDoorTurn(),
  describes: 'doors[day]{deal; turn; ask}<guess> three doors a day from one deck, turned only out of sight or when asked, by a button or by a word',
});
