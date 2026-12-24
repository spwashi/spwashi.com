// The page around a folded card: write, fold, hand it over, open.
import { FIRST_OPENING, calendarNote, chargeOf, dayKey, isTime, packCard, readDay, restingLean, sayDay, unpackCard } from './card.js';

const $ = (selector) => document.querySelector(selector);
const card = $('#card');
const leaving = $('#leaving');
const carrying = $('#carrying');
const opens = $('#opens');
const fold = $('#fold');
const said = $('#said');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const MARKS = 39;
const marks = Array.from({ length: MARKS }, (_, i) => {
  const mark = document.createElement('i');
  mark.style.setProperty('--lean', `${restingLean(i)}deg`);
  return mark;
});
fold.append(...marks);

const showCharge = () => {
  const charge = chargeOf(leaving.value, carrying.value);
  fold.style.setProperty('--charge', charge.toFixed(3));
  card.toggleAttribute('data-charged', charge === 1);
};

/** Turn one element on the fold, unless the reader asked for stillness. */
const turn = async (element, from, to) => {
  if (still.matches || !element.animate) return;
  const axis = getComputedStyle(card).getPropertyValue('--fold-axis').trim() || 'Y';
  await element.animate([{ transform: `perspective(60rem) rotate${axis}(${from}deg)` }, { transform: `perspective(60rem) rotate${axis}(${to}deg)` }], { duration: 230, easing: from ? 'ease-out' : 'ease-in' }).finished.catch(() => {});
};

const words = () => ({ leaving: leaving.value, carrying: carrying.value, opens: readDay(opens.value) ? opens.value : FIRST_OPENING });
const link = () => `${location.origin}${location.pathname}#${packCard(words())}`;

const show = (state) => {
  card.dataset.state = state;
  const closed = state === 'closed';
  const time = isTime(words().opens);
  $('#cover').hidden = !closed;
  $('#faces').inert = closed;
  $('#writing').hidden = state !== 'open';
  $('#closed').hidden = !closed;
  $('#opened').hidden = state !== 'opened';
  leaving.readOnly = carrying.readOnly = state === 'opened';
  $('#when').textContent = sayDay(words().opens);
  $('#open').textContent = time ? 'Open it' : 'Open it early';
  showCharge();
};

const close = async () => {
  if (!leaving.value.trim() && !carrying.value.trim()) {
    said.textContent = 'Write on one side first.';
    leaving.focus();
    return;
  }
  said.textContent = '';
  history.replaceState(null, '', link());
  await turn($('#right'), 0, -90);
  show('closed');
  await turn($('#cover'), 90, 0);
  $('#copy').focus({ preventScroll: true });
};

const open = async (state = 'opened') => {
  said.textContent = '';
  await turn($('#cover'), 0, 90);
  show(state);
  await turn($('#right'), -90, 0);
};

card.addEventListener('submit', (event) => { event.preventDefault(); close(); });
card.addEventListener('input', showCharge);
$('#open').addEventListener('click', () => open());
$('#again').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname);
  if (isTime(opens.value)) {
    const later = new Date();
    later.setMonth(later.getMonth() + 3);
    opens.value = dayKey(later);
  }
  show('open');
  carrying.focus();
});
$('#copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(link());
    said.textContent = 'Copied. Send it, or keep it somewhere you’ll look.';
  } catch {
    said.textContent = 'This browser would not copy. The link is in the address bar.';
  }
});
$('#calendar').addEventListener('click', () => {
  const file = URL.createObjectURL(new Blob([calendarNote(link(), words().opens)], { type: 'text/calendar' }));
  const a = Object.assign(document.createElement('a'), { href: file, download: 'open-your-card.ics' });
  a.click();
  setTimeout(() => URL.revokeObjectURL(file), 4000);
  said.textContent = 'Saved a calendar note. Open the file to add it.';
});

const arrive = () => {
  const held = unpackCard(location.hash);
  if (held) {
    leaving.value = held.leaving;
    carrying.value = held.carrying;
    opens.value = held.opens;
  }
  show(held ? 'closed' : 'open');
};
addEventListener('hashchange', arrive);
opens.min = dayKey(new Date(Date.now() + 864e5));
document.documentElement.classList.add('ready');
arrive();
