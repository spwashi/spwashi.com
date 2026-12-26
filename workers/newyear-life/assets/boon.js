// The page around a wish: write one, send it, and make the next from the one you were sent.
import { copy, save } from './hand.js';
import { MONTH_NAMES, boonNote, nextBoon, packBoon, sayHands, unpackBoon } from './note.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#boon');
const said = $('#said');
const parts = { thanks: $('#thanks'), wish: $('#wish'), from: $('#from') };
const wishes = [...$('#wishes').querySelectorAll('button')].map((button) => button.textContent);
/** A month page sends its own wish here by name: /boon/#march. */
const wishOf = (hash) => wishes[MONTH_NAMES.findIndex((name) => hash === `#${name.toLowerCase()}`)] ?? wishes[new Date().getMonth()];
let hands = 1;

const boon = () => ({ ...Object.fromEntries(Object.entries(parts).map(([name, input]) => [name, input.value])), hands });
const link = () => `${location.origin}${location.pathname}#${packBoon(boon())}`;
const fill = (values) => { for (const [name, input] of Object.entries(parts)) input.value = values[name] ?? ''; };

/** One ring for each person it has come through. The newest is outermost, and the drawing grows with them. */
const MOST_RINGS = 12;
const drawRings = () => {
  const count = Math.min(hands, MOST_RINGS);
  const radius = (i) => 9 + i * 5.5;
  const reach = radius(count) + 2;
  for (const [name, value] of Object.entries({ viewBox: `${-reach} ${-reach} ${reach * 2} ${reach * 2}`, width: reach * 2, height: reach * 2 })) $('#rings').setAttribute(name, value);
  $('#rings').replaceChildren(...Array.from({ length: count + 1 }, (_, i) => {
    const ring = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    for (const [name, value] of Object.entries({ r: i ? radius(i) : 5, class: i === 0 ? 'seed' : i === count ? 'newest' : 'ring' })) ring.setAttribute(name, value);
    return ring;
  }));
};

const place = (id, text) => { $(id).textContent = text; $(id).closest('[data-part]').hidden = !text; };
const lay = () => {
  $('#shown-wish').textContent = parts.wish.value.trim() || 'May …';
  place('#shown-thanks', parts.thanks.value.trim());
  place('#shown-from', parts.from.value.trim());
};

const show = (received) => {
  form.dataset.state = received ? 'invited' : 'writing';
  $('#heading').textContent = received ? 'This is for you' : 'Pass one on';
  for (const id of ['#lede', '#asks', '#send']) $(id).hidden = received;
  $('#answer').hidden = !received;
  place('#shown-hands', received ? sayHands(hands) : '');
  drawRings();
  lay();
};

const arrive = () => {
  const sent = unpackBoon(location.hash);
  hands = sent?.hands ?? 1;
  if (sent) fill(sent);
  else parts.wish.value = wishOf(location.hash);
  show(Boolean(sent));
};

form.addEventListener('input', () => { said.textContent = ''; lay(); });
$('#wishes').addEventListener('click', ({ target }) => {
  if (!target.closest('button')) return;
  parts.wish.value = target.textContent;
  target.closest('details').open = false;
  said.textContent = '';
  lay();
  parts.wish.focus();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  history.replaceState(null, '', link());
  copy(link(), said, 'Copied. Send it to someone.');
});
for (const button of [$('#return'), $('#keep')]) button.addEventListener('click', () => {
  if (!form.reportValidity()) return;
  save('boon.ics', 'text/calendar', boonNote(link(), boon()));
  said.textContent = 'Saved a calendar note for this day next year. Open the file to add it.';
});
$('#onward').addEventListener('click', () => {
  const next = nextBoon(boon());
  history.replaceState(null, '', location.pathname);
  hands = next.hands;
  fill({ ...next, wish: wishOf('') });
  show(false);
  parts.wish.focus();
});

addEventListener('hashchange', arrive);
arrive();
