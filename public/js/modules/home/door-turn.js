/**
 * modules/home/door-turn.js — the doors turn with the day.
 *
 * Every page with a row of doors writes three of its own, and those are the
 * row when nothing runs. All the doors on the site are also one deck,
 * public/data/wonder-doors.json (scripts/generate-wonder-doors.mjs). A row
 * says which rooms it may open in data-doors-to; the day deals it three.
 *
 * The row never changes while someone is looking. It turns on arrival only
 * when it is still below the screen and nobody has opened a door. After that
 * it turns when asked, and the button says which question comes next.
 *
 * The next three pictures are sent for when someone reaches for the row. A
 * card keeps the picture it had until the new one can cover it, so a slow
 * line shows yesterday's picture and never an empty frame.
 */

import { dayKey, dealForDay } from '../../kernel/day-seed.js';

const DECK = new URL('../../../data/wonder-doors.json', import.meta.url).href;
const ASSETS = new URL('../../../images/assets/', import.meta.url).href;
const SIZES = '(min-width: 60rem) 20rem, 92vw';
const SHOWN = 3;
const PICTURE = '.wonder-door__picture';
/** Long enough for the last card's curtain to open over the picture under it. */
const COVERED = 900;
/** Signs that someone is about to turn the table, and not only passing it. */
const REACHES = ['pointerover', 'focusin', 'touchstart'];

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
  const set = (type) => (thumb ? `${src('thumb', type)} ${thumb}w, ${src('display', type)} ${width}w` : null);
  const img = el('img', {
    srcset: set('webp'), sizes: thumb ? SIZES : null, width, height, alt: '', loading: 'lazy', decoding: 'async',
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

export async function initDoorTurn() {
  const host = document.querySelector('.wonder-doors[data-doors-to]');
  const row = host?.querySelector('.wonder-doors__row');
  if (!row) return () => {};
  let deck;
  try {
    const response = await fetch(DECK);
    if (!response.ok) return () => {};
    deck = (await response.json()).doors;
  } catch { return () => {}; }

  const page = window.location.pathname.replace(/index\.html$/, '');
  const doors = doorsForPage(deck, page, host.dataset.doorsTo);
  if (doors.length <= SHOWN) return () => {};

  const today = new Date();
  const authored = [...row.children];
  const deal = (turn) => dealForDay(doors, today, SHOWN, { salt: `doors:${page}`, turn });
  let turn = -1; // the page's own three
  const nextWords = el('span', { class: 'wonder-doors__next' });
  const button = el('button', { type: 'button', class: 'wonder-doors__turn' }, el('span', {}, 'Turn the table'), nextWords);
  const said = el('span', { class: 'wonder-doors__said', role: 'status' });

  let ahead = null; // the next three, made early so their pictures are in hand

  const lookAhead = () => { nextWords.textContent = `next: ${deal(turn + 1)[0].question}`; };
  const show = (cards) => {
    turn += 1;
    row.replaceChildren(...(cards || deal(turn).map(doorNode)));
    host.dataset.doorsKey = `${dayKey(today)}.${turn}`;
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
    said.textContent = `Three new questions. ${deal(turn).map(({ question }) => question).join(' ')}`;
  };

  const unseen = row.getBoundingClientRect().top > window.innerHeight;
  if (unseen && !row.querySelector('details[open]')) show();
  else lookAhead();
  button.addEventListener('click', turnTable);
  for (const reach of REACHES) host.addEventListener(reach, sendAhead, { passive: true });
  row.after(button, said);

  return () => {
    for (const reach of REACHES) host.removeEventListener(reach, sendAhead);
    button.remove();
    said.remove();
    row.replaceChildren(...authored);
    delete host.dataset.doorsKey;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'door-turn',
  mount: () => initDoorTurn(),
  describes: 'doors[day]{deal.turn}<guess> three doors a day from one deck, turned only out of sight or when asked',
});
