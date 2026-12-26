/**
 * modules/film/after-show.js — the next picture waits in the wings.
 *
 * The questions are native <details>, so the section works without this. A
 * shut <details> never fetches its lazy picture, though, and the stage stood
 * empty for a beat after every pick. This sends for the rest, quietly, unless
 * the reader is saving data.
 *
 * It adds one button under the stage, which names the question it will open, so
 * turning is a choice. A link such as #after-room or #crew-props opens the
 * question it points at. And opening a question folds the one above it, which on a phone carried
 * the chosen row off the top of the screen, so this holds the row in place.
 */

const HOST = '.after-room';
const QUESTION = '.after-q';

/** The place after this one; past the last comes the first. With nothing open, the first. */
export const nextOf = (count, open) => (open + 1) % count;

/** How far to scroll so a chosen row stays under the finger: only when it would leave by the top. */
export const heldBy = (before, after, edge = 64) => (after < edge ? after - before : 0);

/** The question a link points at: #after-room is `room`, #crew-props is `props`. Anything else is null. */
export const askedFor = (hash = '') => hash.match(/^#(?:after|crew)-([a-z]+)$/)?.[1] ?? null;

const el = (tag, attrs, ...children) => {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  node.append(...children);
  return node;
};

export function initAfterShow() {
  const host = document.querySelector(HOST);
  const stage = host?.querySelector('.after-show__stage');
  const questions = [...(stage?.querySelectorAll(QUESTION) ?? [])];
  if (questions.length < 2) return () => {};

  if (!navigator.connection?.saveData) {
    for (const image of stage.querySelectorAll(`${QUESTION}:not([open]) img[loading="lazy"]`)) {
      image.fetchPriority = 'low';
      image.loading = 'eager';
    }
  }

  const words = (question) => question.querySelector('summary').textContent.replace(/\s+/g, ' ').trim();
  const open = () => questions.findIndex((question) => question.open);
  const next = () => questions[nextOf(questions.length, open())];
  const ahead = el('span', { class: 'after-show__next' });
  const button = el('button', { type: 'button', class: 'after-show__turn' }, 'Next: ', ahead);
  const said = el('span', { class: 'after-show__said', role: 'status' });

  const look = () => { ahead.textContent = words(next()); };
  const turn = () => {
    const question = next();
    question.open = true;
    said.textContent = words(question);
  };
  const follow = () => {
    const asked = questions.find((question) => question.dataset.after === askedFor(window.location.hash));
    if (asked) asked.open = true;
  };

  const hold = (event) => {
    const row = event.target.closest?.(`${QUESTION} > summary`);
    if (!row) return;
    const before = row.getBoundingClientRect().top;
    // The rows have moved by the next frame, and nothing has been painted yet.
    requestAnimationFrame(() => {
      const by = heldBy(before, row.getBoundingClientRect().top);
      if (by) window.scrollBy({ top: by, behavior: 'instant' });
    });
  };

  look();
  follow();
  stage.addEventListener('click', hold);
  button.addEventListener('click', turn);
  stage.addEventListener('toggle', look, true);
  window.addEventListener('hashchange', follow);
  stage.append(button, said);

  return () => {
    window.removeEventListener('hashchange', follow);
    stage.removeEventListener('click', hold);
    stage.removeEventListener('toggle', look, true);
    button.remove();
    said.remove();
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'after-show',
  mount: () => initAfterShow(),
  describes: 'show[after]{fetch; turn; hold}<talk> the shut questions send for their pictures early, one button names the question it opens, and a chosen row stays put',
});
