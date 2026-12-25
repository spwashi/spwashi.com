// The page around twelve lines: write them, sort old notes into them, keep them.
import { copy, save } from './hand.js';
import { MONTH_NAMES, packYear, sortByMonth, unpackYear, yearText } from './note.js';

const $ = (selector) => document.querySelector(selector);
const said = $('#said');
const year = $('#which');
const rows = MONTH_NAMES.map((name) => {
  const row = $(`#${name.toLowerCase()}`);
  return { row, words: row.querySelector('textarea'), found: row.querySelector('ul'), shown: $(`#shown-${name.toLowerCase()}`) };
});

const whole = () => ({ year: Number(year.value) || new Date().getFullYear(), lines: rows.map(({ words }) => words.value) });
const link = () => `${location.origin}${location.pathname}#${packYear(whole())}`;
const empty = () => rows.every(({ words }) => !words.value.trim());

const lay = () => {
  $('#shown-year').textContent = whole().year;
  for (const { words, shown } of rows) {
    shown.textContent = words.value.trim();
    shown.parentElement.toggleAttribute('data-empty', !words.value.trim());
  }
};

// The address keeps up with the writing, a moment behind it.
let later = 0;
const keep = () => {
  clearTimeout(later);
  later = setTimeout(() => history.replaceState(null, '', empty() ? location.pathname : link()), 500);
};
const changed = () => { said.textContent = ''; lay(); keep(); };

const offer = ({ found, words }, notes) => {
  found.replaceChildren(...notes.map((note) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: note });
    button.addEventListener('click', () => {
      words.value = [words.value.trim(), note].filter(Boolean).join('; ').slice(0, words.maxLength);
      button.closest('li').remove();
      changed();
    });
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));
};

$('#sort').addEventListener('click', () => {
  const sorted = sortByMonth($('#notes').value);
  const total = sorted.months.flat().length;
  sorted.months.forEach((notes, i) => offer(rows[i], notes));
  if (sorted.year) year.value = sorted.year;
  changed();
  said.textContent = total
    ? `${total} ${total === 1 ? 'note' : 'notes'} sorted${sorted.elsewhere ? `, and ${sorted.elsewhere} from other years left out` : ''}. Press one to put it in its month.`
    : 'No dates found. Start a line with one, like March 14 or 2026-03-14.';
  if (total) rows.find(({ found }) => found.children.length).row.scrollIntoView({ block: 'start' });
});

$('#lines').addEventListener('input', changed);
$('#lines').addEventListener('submit', (event) => event.preventDefault());
const orAsk = (act) => () => {
  if (empty()) { said.textContent = 'Write one line first.'; rows[0].words.focus(); return; }
  history.replaceState(null, '', link());
  act();
};
$('#copy').addEventListener('click', orAsk(() => copy(yearText(whole()), said, 'Copied, as plain text.')));
$('#file').addEventListener('click', orAsk(() => { save(`${whole().year}.txt`, 'text/plain', yearText(whole())); said.textContent = 'Saved as a text file.'; }));
$('#print').addEventListener('click', orAsk(() => print()));
$('#link').addEventListener('click', orAsk(() => copy(link(), said, 'Copied. The link holds every line.')));

const arrive = () => {
  const held = unpackYear(location.hash);
  if (held) {
    year.value = held.year;
    held.lines.forEach((words, i) => { rows[i].words.value = words; });
  }
  lay();
};
// Until spring, the year being summed up is the one that just ended.
const today = new Date();
year.value = today.getMonth() < 2 ? today.getFullYear() - 1 : today.getFullYear();
addEventListener('hashchange', arrive);
arrive();
