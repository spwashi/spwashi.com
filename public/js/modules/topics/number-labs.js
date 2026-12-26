/**
 * modules/topics/number-labs.js — hands for the three drawings in number-plates.js.
 *
 * Probability and Forecasting ask by choice: a few words to pick from, one
 * drawing, one sentence. A choice goes into the address, so a picture can be
 * sent as it stands: /topics/math/probability/?fire=1000&toast=10#alarms
 *
 * Visualization asks for three guesses and then says what was true. The day
 * deals the numbers, and each round deals others.
 */

import { orderForDay } from '/public/js/kernel/day-seed.js';
import { PLATES, drawPlate, sayAlarms, sayPairs, sayRoom } from '/public/js/modules/topics/number-plates.js';

/** Draw again under the title and description the page gave the drawing. */
function redraw(svg, name, state) {
  const named = [...svg.children].filter(({ localName }) => localName === 'title' || localName === 'desc');
  svg.innerHTML = drawPlate(name, state);
  svg.prepend(...named);
}

function choices(name, say) {
  const lab = document.querySelector(`[data-math-visual="${name}"]`);
  if (!lab) return;
  const svg = lab.querySelector('svg');
  const says = lab.querySelector('[role="status"]');
  const picks = [...lab.querySelectorAll('input[type="radio"]')];
  const chosen = () => Object.fromEntries(picks.filter((pick) => pick.checked).map((pick) => [pick.name, Number(pick.value)]));

  const show = () => {
    const state = chosen();
    redraw(svg, name, state);
    says.textContent = say(state);
    svg.querySelector('desc').textContent = say(state);
  };

  const asked = new URLSearchParams(window.location.search);
  for (const pick of picks) if (asked.get(pick.name) === pick.value) pick.checked = true;
  // A reload can bring back earlier choices too, so ask what is checked, not what was asked.
  if (Object.entries(chosen()).some(([key, value]) => PLATES[name].rest[key] !== value)) show();

  lab.addEventListener('change', () => {
    show();
    const here = new URL(window.location.href);
    for (const [key, value] of Object.entries(chosen())) here.searchParams.set(key, value);
    here.hash = lab.closest('section').id;
    window.history.replaceState(window.history.state, '', here);
  });
}

const RATIOS = [2.5, 3, 3.5, 4, 4.5, 5, 6, 7];

function pairs() {
  const lab = document.querySelector('[data-number-lab="pairs"]');
  if (!lab) return;
  const says = lab.querySelector('[role="status"]');
  const asks = says.textContent;
  const button = lab.querySelector('button');
  const [toAnswer, toNext] = [button.textContent, button.dataset.then];
  const deal = orderForDay(RATIOS, new Date(), { salt: 'pairs' });
  const rows = [...lab.querySelectorAll('[data-math-visual]')].map((row) => ({
    way: row.dataset.way,
    plate: row.dataset.mathVisual,
    svg: row.querySelector('svg'),
    guess: row.querySelector('input'),
    said: row.querySelector('.number-lab__said'),
    made: false,
  }));
  let round = 0;
  let told = false;

  const word = (row) => {
    row.said.textContent = row.made ? `${row.guess.value} times` : 'how many times?';
  };

  const begin = () => {
    told = false;
    for (const row of rows) {
      redraw(row.svg, row.plate, { ratio: deal[round % deal.length] });
      row.made = false;
      row.guess.value = row.guess.min;
      row.guess.disabled = false;
      word(row);
    }
    says.textContent = asks;
    button.textContent = toAnswer;
  };

  const tell = () => {
    told = true;
    const ratio = deal[round % deal.length];
    for (const row of rows) {
      row.guess.disabled = true;
      row.said.textContent = row.made ? `you said ${row.guess.value}, it is ${ratio}` : `it is ${ratio} times`;
    }
    says.textContent = sayPairs(ratio, Object.fromEntries(rows.filter((row) => row.made).map((row) => [row.way, Number(row.guess.value)])));
    button.textContent = toNext;
  };

  for (const row of rows) {
    row.guess.addEventListener('input', () => {
      row.made = true;
      word(row);
    });
  }
  button.addEventListener('click', () => {
    if (told) {
      round += 1;
      begin();
    } else tell();
  });
  begin();
}

choices('alarms', sayAlarms);
choices('room', sayRoom);
pairs();
