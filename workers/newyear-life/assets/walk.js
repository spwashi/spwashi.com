// The year in twelve breaths: one day from each month behind you, and one
// question to sit with while its light comes and goes. Nothing is asked for in
// writing, and nothing moves on until the reader does.
import { heightOf, holdable, makeBreath, monthsBehind } from './breath.js';

const HORIZON = 118;
const MIDDLE = 200;
const REST = 1400;
const CUES = { in: 'Breathe in', noon: 'Let go when you’re ready', out: 'Breathe out', rest: 'Rest here' };

/** `kept(n)` hears how many breaths are done; `write()` turns the card over. */
export function makeWalk({ kept, write }) {
  const $ = (selector) => document.querySelector(selector);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sky = $('#sky');
  const button = $('#breath');
  const lead = $('#lead');
  const onward = $('#onward');
  const paths = [...$('#paths').children];
  const months = [...$('#questions').children].map((row, i) => ({
    slug: row.dataset.slug, name: row.querySelector('b').textContent, asks: row.querySelector('span').textContent,
    minutes: Number(row.dataset.minutes), half: Number(paths[i].dataset.half), high: Number(paths[i].dataset.high), path: paths[i],
  }));
  const order = monthsBehind().map((i) => months[i]);
  const opening = [$('#month').textContent, $('#question').textContent, $('#cue').textContent];
  let done = 0;
  let led = false;
  let next = 0;
  let awake = null;

  const say = (month, question, cue) => { $('#month').textContent = month; $('#question').textContent = question; $('#cue').textContent = cue; };
  const month = () => order[Math.min(done, 11)];
  const dress = ({ slug }) => { sky.className = `sky ${slug}`; };
  const fetchAhead = (i) => { if (order[i]) new Image().src = `/ground/${order[i].slug}.webp`; };

  /** One light: where the sun is decides how much of the window it reaches. */
  const draw = (day, phase) => {
    const { half, high, path } = month();
    const height = heightOf(day);
    const at = still.matches ? 0.5 : day;
    const [x, y] = [MIDDLE - half * Math.cos(Math.PI * at), HORIZON - high * Math.sin(Math.PI * at)];
    for (const disc of [$('#sun'), $('#halo')]) { disc.setAttribute('cx', x); disc.setAttribute('cy', y); }
    const glow = still.matches ? height : phase === 'out' ? Math.min(1, height * 5) : 1;
    $('#sun').setAttribute('opacity', glow);
    $('#halo').setAttribute('opacity', glow * (0.35 + 0.65 * height));
    const light = $('#light');
    for (const [name, value] of [['cx', x], ['cy', y], ['r', 70 + 190 * height]]) light.setAttribute(name, value);
    light.children[0].setAttribute('stop-opacity', 0.94 * (1 - height));
    light.children[1].setAttribute('stop-opacity', 0.95 - 0.5 * height);
    path.setAttribute('stroke-dashoffset', still.matches ? 0 : 1 - day);
    // The question comes up with the light and then stays.
    if (phase === 'in') $('#question').style.opacity = Math.min(1, height * 1.6).toFixed(3);
  };

  const finish = () => {
    stop();
    say('That was the year', 'What are you leaving, and what are you carrying?', '');
    button.hidden = lead.hidden = true;
    onward.textContent = 'Write on the card';
    onward.classList.add('main');
    $('#over').hidden = false;
    onward.focus({ preventScroll: true });
  };

  const turn = (phase) => {
    const { name, asks, path } = month();
    sky.dataset.phase = phase;
    if (phase === 'in') {
      dress(month());
      for (const other of paths) other.classList.toggle('now', other === path);
      $('#question').style.opacity = 0;
      say(name, asks, CUES.in);
      fetchAhead(done + 1);
    } else if (phase === 'gone') {
      path.classList.remove('now');
      if (done) say(order[done - 1].name, order[done - 1].asks, CUES.rest); else say(...opening);
      $('#question').style.opacity = 1;
      draw(0, 'rest');
    } else {
      $('#question').style.opacity = 1;
      $('#cue').textContent = CUES[phase];
    }
    if (phase !== 'rest') return;
    path.classList.remove('now');
    path.classList.add('walked');
    done += 1;
    kept(done);
    next = setTimeout(() => {
      if (done === 12) { finish(); return; }
      draw(0, 'rest');
      if (led) breathe();
    }, REST);
  };

  const breath = makeBreath({ minutes: () => month().minutes, draw, turn });
  const breathe = () => { if (breath.press()) breath.release(); };

  function stop() {
    led = false;
    lead.textContent = 'Lead me';
    lead.setAttribute('aria-pressed', 'false');
    awake?.release().catch(() => {});
    awake = null;
  }
  lead.addEventListener('click', async () => {
    if (led) { stop(); return; }
    led = true;
    lead.textContent = 'Stop leading';
    lead.setAttribute('aria-pressed', 'true');
    if (breath.phase === 'rest') { clearTimeout(next); draw(0, 'rest'); breathe(); }
    // Two minutes without a touch, and a phone would go dark.
    awake = await navigator.wakeLock?.request('screen').catch(() => null) ?? null;
    if (!led) stop();
  });
  // Taking hold is taking over.
  const mine = {
    get phase() { return breath.phase; },
    press: () => { if (done > 11) return false; if (led) stop(); clearTimeout(next); return breath.press(); },
    release: () => breath.release(),
    cancel: () => breath.cancel(),
  };
  holdable(button, mine, [sky]);

  const start = () => {
    done = 0;
    kept(0);
    for (const path of paths) { path.classList.remove('now', 'walked'); path.setAttribute('stroke-dashoffset', 1); }
    button.hidden = lead.hidden = false;
    onward.textContent = 'Go to the card';
    onward.classList.remove('main');
    $('#over').hidden = true;
    say(...opening);
    dress(order[0]);
    draw(0, 'rest');
    fetchAhead(0);
  };
  onward.addEventListener('click', () => { stop(); clearTimeout(next); write(); });
  $('#over').addEventListener('click', () => { start(); button.focus({ preventScroll: true }); });
  start();
}
