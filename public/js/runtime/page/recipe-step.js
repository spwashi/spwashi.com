/**
 * A recipe step still on the clock, on whatever page the reader went to.
 *
 * site.js loads this only when a step is stored, so a page with nothing on the
 * stove pays for one key lookup. It hangs one ticket from the header, the way
 * a kitchen hangs an order, and paints one sheet behind the page.
 * Look: css/ornament/recipe-paint.css.
 */
import { ensureRecipePaintStyles } from '/public/js/kernel/deferred-styles.js';
import { annotateFloatingChromeElement } from '/public/js/kernel/dom-contracts.js';
import {
  clock, isOver, onSteps, paintNow, readSteps, secondsLeft, start, takeOff,
} from '/public/js/semantic/recipe-steps.js';

/** These two are drawn on the frames, not on the sheet behind them. */
const ON_FRAMES = new Set(['edges', 'highlights']);

let running = null;

/** Two soft notes. A page the reader has not touched yet may not make a sound, and stays quiet. */
function ring() {
  if (!navigator.userActivation?.hasBeenActive || !window.AudioContext) return;
  const audio = new AudioContext();
  [[660, 0], [880, 0.28]].forEach(([pitch, at]) => {
    const note = audio.createOscillator();
    const loud = audio.createGain();
    note.frequency.value = pitch;
    loud.gain.setValueAtTime(0.0001, audio.currentTime + at);
    loud.gain.exponentialRampToValueAtTime(0.16, audio.currentTime + at + 0.02);
    loud.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + 1.1);
    note.connect(loud).connect(audio.destination);
    note.start(audio.currentTime + at);
    note.stop(audio.currentTime + at + 1.2);
  });
  window.setTimeout(() => void audio.close(), 2000);
}

export function showRecipeStep() {
  if (running) return running;
  ensureRecipePaintStyles();
  const ends = new AbortController();
  const title = document.title;

  const sheet = document.createElement('div');
  sheet.className = 'recipe-sheet';
  sheet.setAttribute('aria-hidden', 'true');
  document.body.prepend(sheet);

  const ticket = document.createElement('aside');
  ticket.className = 'recipe-ticket';
  ticket.setAttribute('aria-label', 'On the stove');
  const name = document.createElement('a');
  const time = document.createElement('span');
  time.className = 'recipe-ticket__time';
  time.setAttribute('role', 'timer');
  const said = document.createElement('span');
  said.className = 'recipe-ticket__said';
  said.setAttribute('role', 'status');
  const next = document.createElement('button');
  next.type = 'button';
  const off = document.createElement('button');
  off.type = 'button';
  off.textContent = 'Take it off';
  ticket.append(name, time, said, next, off);
  document.body.append(ticket);
  annotateFloatingChromeElement(ticket, { role: 'recipe-ticket', slot: 'top-right-ticket', mutator: 'recipe-step' });

  let tick = 0;
  let painted = '';
  let wasOver = isOver(readSteps());

  const paint = (state) => {
    const on = paintNow(state);
    const now = JSON.stringify(on);
    if (now === painted) return;
    painted = now;
    sheet.style.setProperty('--underpainting', String(on.underpainting || 0));
    sheet.style.setProperty('--glazing', String(on.glazing || 0));
    sheet.style.setProperty('--scumbling', String(on.scumbling || 0));
    sheet.style.setProperty('--contrast', String(on.contrast || 0));
    sheet.style.setProperty('--saturation', String(on.saturation || 0));
    document.body.dataset.recipePaint = state.running.paint;
    document.body.dataset.recipeFrames = Object.keys(on).filter((one) => ON_FRAMES.has(one)).join(' ');
  };

  const draw = (state) => {
    window.clearTimeout(tick);
    if (!state) { stop(); return; }
    const over = isOver(state);
    paint(state);
    name.href = state.href;
    name.textContent = state.running.name;
    time.textContent = over ? '' : clock(secondsLeft(state));
    said.textContent = over ? 'is done' : '';
    next.hidden = !(over && state.running.next);
    if (!next.hidden) next.textContent = `Next: ${state.running.next.name}`;
    document.title = `${over ? 'Done' : clock(secondsLeft(state))} · ${title}`;
    if (over && !wasOver && state.ring) ring();
    wasOver = over;
    if (!over) tick = window.setTimeout(() => draw(readSteps()), 1000 - (Date.now() % 1000) + 8);
  };

  function stop() {
    window.clearTimeout(tick);
    ends.abort();
    sheet.remove();
    ticket.remove();
    delete document.body.dataset.recipePaint;
    delete document.body.dataset.recipeFrames;
    document.title = title;
    running = null;
  }

  next.addEventListener('click', () => {
    const state = readSteps();
    if (!state?.running.next) return;
    start({ ...state, ...state.running.next }, state.minutes);
  }, { signal: ends.signal });
  off.addEventListener('click', takeOff, { signal: ends.signal });
  onSteps(draw, ends.signal);
  running = { stop };
  draw(readSteps());
  return running;
}
