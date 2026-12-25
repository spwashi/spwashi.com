/**
 * A recipe's written steps, made startable.
 *
 * The page writes an ordered list: `<ol data-recipe-steps="soup">`, each
 * `<li data-step data-paint>` in the recipe's own order. Without this file it
 * is a list to read. With it, each step is a button that starts the clock.
 * No cooking time is suggested: the reader knows their pot.
 */
import { clock, isOver, minutesFrom, onSteps, readSteps, secondsLeft, start, takeOff } from '/public/js/semantic/recipe-steps.js';
import { showRecipeStep } from '/public/js/runtime/page/recipe-step.js';

function mountList(list, signal) {
  const items = [...list.querySelectorAll('li[data-step]')];
  const stored = readSteps();

  const setup = document.createElement('p');
  setup.className = 'recipe-steps__setup';
  const minutes = document.createElement('input');
  Object.assign(minutes, { type: 'number', min: '1', max: '240', step: '1', inputMode: 'numeric', value: String(stored?.minutes || 5) });
  const ring = document.createElement('input');
  ring.type = 'checkbox';
  ring.checked = Boolean(stored?.ring);
  const labelled = (field, before, after) => {
    const label = document.createElement('label');
    label.append(before, field, after);
    return label;
  };
  setup.append(labelled(minutes, 'Press a step to start ', ' minutes.'), labelled(ring, '', ' Ring when it is done'));
  list.before(setup);

  const steps = items.map((item) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...item.childNodes);
    const time = document.createElement('span');
    time.className = 'recipe-steps__time';
    button.append(time);
    item.append(button);
    return { item, button, time, name: item.querySelector('[data-step-name]')?.textContent.trim() || item.dataset.step };
  });
  const asStep = ({ item, name }) => ({ step: item.dataset.step, paint: item.dataset.paint, name });
  const card = list.closest('[id]');

  let tick = 0;
  const draw = (state = readSteps()) => {
    window.clearTimeout(tick);
    const mine = state?.recipe === list.dataset.recipeSteps ? state : null;
    const over = isOver(mine);
    for (const { item, button, time } of steps) {
      const on = mine?.running.step === item.dataset.step;
      const done = mine?.finished.includes(item.dataset.paint) || (on && over);
      item.dataset.state = done ? 'done' : on ? 'on' : '';
      button.setAttribute('aria-pressed', on && !over ? 'true' : 'false');
      time.textContent = done ? 'done' : on ? clock(secondsLeft(mine)) : '';
    }
    if (mine && !over) tick = window.setTimeout(draw, 1000 - (Date.now() % 1000) + 8);
  };

  steps.forEach((step, index) => step.button.addEventListener('click', () => {
    if (step.item.dataset.state === 'on') { takeOff(); return; }
    const following = steps[index + 1];
    minutes.value = String(minutesFrom(minutes.value));
    start({
      ...asStep(step),
      recipe: list.dataset.recipeSteps,
      href: `${window.location.pathname}#${card?.id || ''}`,
      ring: ring.checked,
      next: following ? withNext(steps, index + 1) : null,
    }, minutes.value);
    showRecipeStep();
  }, { signal }));

  /** Each step carries the ones after it, so another page can go on without this list. */
  function withNext(all, at) {
    return all[at] ? { ...asStep(all[at]), next: withNext(all, at + 1) } : null;
  }

  onSteps(draw, signal);
  signal.addEventListener('abort', () => window.clearTimeout(tick), { once: true });
  draw();
}

export function initRecipeSteps(ctx, root) {
  const ends = new AbortController();
  // One mount for the page: the loader hands a single module no root.
  const from = root || document;
  const lists = from.matches?.('[data-recipe-steps]') ? [from] : [...from.querySelectorAll('[data-recipe-steps]')];
  lists.forEach((list) => mountList(list, ends.signal));
  return () => ends.abort();
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'recipe-steps',
  mount: initRecipeSteps,
  describes: 'step[clock]{minutes; paint}<site> each written step starts a clock the reader sets, and paints the site while it runs',
  timingArc: 'visible-feature',
  effectScope: ['local-dom', 'listeners', 'storage'],
});
