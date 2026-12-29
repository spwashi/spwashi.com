// One dated reading. A different medium changes the assignment, never the source.
import { dayKey, dayNumber } from '../../kernel/day-seed.js';
import { paintSpw } from '../../semantic/spw-inline-paint.js';
import { readings } from './readings-2027.js';

const start = new Date(2027, 0, 1);
const prompts = {
  still: 'Crop the screenshot to one detail. Write the question that made you stop.',
  voice: 'Read a line aloud, then look away. Record what you would tell a friend.',
  film: 'Make a two-shot clip. Show a prediction first, then the detail that changes it.',
  team: 'Trade screenshots with a teammate. Caption each other’s image before comparing notes.',
};

export function readingFor(date, medium) {
  const index = dayNumber(date) - dayNumber(start);
  if (!readings[index]) return null;
  const [href, title] = readings[index];
  const mode = Object.hasOwn(prompts, medium) ? medium : Object.keys(prompts)[index % 4];
  return { href, title, day: index + 1, mode, prompt: prompts[mode] };
}

function mount(host) {
  const date = host.querySelector('input');
  const medium = host.querySelector('select');
  const params = new URLSearchParams(location.search);
  date.value = params.get('reading') || dayKey();
  if (!date.validity.valid || !date.value) date.value = date.min;
  if (Object.hasOwn(prompts, params.get('medium'))) medium.value = params.get('medium');

  function display() {
    if (!date.value || !date.validity.valid) return;
    const entry = readingFor(new Date(date.value + 'T12:00:00'), medium.value);
    if (!entry) return;
    const [source, permalink] = host.querySelectorAll('a');
    source.href = entry.href;
    source.textContent = entry.title;
    host.querySelector('output').textContent = 'Day ' + entry.day + ' / 365';
    host.querySelector('p').textContent = entry.prompt;
    paintSpw(host.querySelector('code'), 'day[' + entry.day + ']{ read ~> capture ~> ' + entry.mode + ' }');
    host.querySelector('[name=previous]').disabled = date.value === date.min;
    host.querySelector('[name=next]').disabled = date.value === date.max;
    permalink.href = '/topics/?reading=' + date.value + '&medium=' + entry.mode + '#reading-year';
  }
  for (const button of host.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      if (!date.validity.valid || !date.value) date.value = date.min;
      else if (button.name === 'next') date.stepUp();
      else date.stepDown();
      display();
    });
  }
  host.addEventListener('change', display);
  display();
  host.hidden = false;
}

if (typeof document !== 'undefined') {
  const host = document.getElementById('reading-day');
  if (host) mount(host);
}
