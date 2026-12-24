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
 */

import { dayKey, dealForDay } from '../../kernel/day-seed.js';

const DECK = new URL('../../../data/wonder-doors.json', import.meta.url).href;
const ASSETS = new URL('../../../images/assets/', import.meta.url).href;
const SIZES = '(min-width: 60rem) 20rem, 92vw';
const SHOWN = 3;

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

  const lookAhead = () => { nextWords.textContent = `next: ${deal(turn + 1)[0].question}`; };
  const show = () => {
    turn += 1;
    row.replaceChildren(...deal(turn).map(doorNode));
    host.dataset.doorsKey = `${dayKey(today)}.${turn}`;
    lookAhead();
  };
  const turnTable = () => {
    show();
    said.textContent = `Three new questions. ${deal(turn).map(({ question }) => question).join(' ')}`;
  };

  const unseen = row.getBoundingClientRect().top > window.innerHeight;
  if (unseen && !row.querySelector('details[open]')) show();
  else lookAhead();
  button.addEventListener('click', turnTable);
  row.after(button, said);

  return () => {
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
