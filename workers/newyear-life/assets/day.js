// A month's page, for one breath: its day comes up in the window, goes over, and sets.
// Then the light comes back and the page is as it was.
import { heightOf, holdable, makeBreath } from './breath.js';

const opened = document.querySelector('.opened');
const window_ = opened.querySelector('.window');
const sun = opened.querySelector('.sun');
const path = opened.querySelector('.now');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const [half, high, minutes] = ['half', 'high', 'minutes'].map((name) => Number(sun.dataset[name]));
let back = 0;

const place = (day) => {
  sun.setAttribute('cx', 200 - half * Math.cos(Math.PI * day));
  sun.setAttribute('cy', 118 - high * Math.sin(Math.PI * day));
  path.setAttribute('stroke-dashoffset', 1 - day);
};
const draw = (day) => {
  if (!still.matches) place(day);
  window_.style.setProperty('--dark', (0.92 * (1 - heightOf(day))).toFixed(3));
};
/** Noon, as printed. */
const rest = () => {
  place(0.5);
  path.removeAttribute('stroke-dasharray');
  window_.style.setProperty('--dark', 0);
};

const breath = makeBreath({
  minutes: () => minutes,
  draw,
  turn(phase) {
    opened.dataset.phase = phase;
    clearTimeout(back);
    if (phase === 'in' && !still.matches) path.setAttribute('stroke-dasharray', 1);
    if (phase === 'gone') rest();
    if (phase === 'rest') back = setTimeout(rest, 1400);
  },
});
holdable(opened.querySelector('button'), breath, [window_]);
