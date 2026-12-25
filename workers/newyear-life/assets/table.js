// The page around an invitation: write it, send it, and read the one you were sent.
import { dayKey } from './card.js';
import { copy, save } from './hand.js';
import { packTable, sayWhen, tableNote, unpackTable } from './note.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#table');
const said = $('#said');
const parts = { dish: $('#dish'), day: $('#day'), time: $('#time'), bring: $('#bring'), ask: $('#ask'), from: $('#from') };

const table = () => Object.fromEntries(Object.entries(parts).map(([name, input]) => [name, input.value]));
const link = () => `${location.origin}${location.pathname}#${packTable(table())}`;

const place = (id, text) => { $(id).textContent = text; $(id).closest('[data-part]').hidden = !text; };
const lay = () => {
  const now = table();
  $('#shown-dish').textContent = now.dish.trim() || 'Something warm';
  $('#shown-when').textContent = sayWhen(now);
  place('#shown-bring', now.bring.trim());
  place('#shown-ask', now.ask.trim());
  place('#shown-from', now.from.trim());
};

const show = (invited) => {
  form.dataset.state = invited ? 'invited' : 'writing';
  $('#heading').textContent = invited ? 'You’re invited' : 'Set a table';
  $('#lede').hidden = invited;
  $('#asks').hidden = invited;
  $('#send').hidden = invited;
  $('#answer').hidden = !invited;
  lay();
};

/** The nearest Saturday that leaves people two days to plan. */
const soon = () => {
  const day = new Date();
  day.setDate(day.getDate() + 2);
  while (day.getDay() !== 6) day.setDate(day.getDate() + 1);
  return dayKey(day);
};

const arrive = () => {
  const sent = unpackTable(location.hash);
  if (sent) for (const [name, input] of Object.entries(parts)) input.value = sent[name];
  show(Boolean(sent));
};

form.addEventListener('input', () => { said.textContent = ''; lay(); });
form.addEventListener('submit', (event) => {
  event.preventDefault();
  history.replaceState(null, '', link());
  copy(link(), said, 'Copied. Send it to whoever you want there.');
});
for (const button of [$('#calendar'), $('#keep')]) button.addEventListener('click', () => {
  if (!form.reportValidity()) return;
  save('table.ics', 'text/calendar', tableNote(link(), table()));
  said.textContent = 'Saved a calendar note. Open the file to add it.';
});
$('#own').addEventListener('click', () => {
  history.replaceState(null, '', location.pathname);
  form.reset();
  parts.day.value = soon();
  show(false);
  parts.dish.focus();
});

parts.day.min = dayKey(new Date());
parts.day.value = soon();
const questions = [...$('#questions').options].map((option) => option.value);
parts.ask.value = questions[new Date().getMonth()] ?? '';
parts.ask.defaultValue = parts.ask.value;
addEventListener('hashchange', arrive);
arrive();
