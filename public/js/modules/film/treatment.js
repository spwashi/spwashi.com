/**
 * treatment.js: put a chapter on the screen, and play it as something else.
 *
 * Every chapter is already on the page as a card in a wall. Choosing one hangs
 * it on the stage, larger, with its story beside it. Choosing a genre sets the
 * same words again. The address is the card, so a recast chapter can be passed
 * on. In 2027 the screen opens on the chapter whose fortnight it is.
 */

import { copyWithFallback } from '../../kernel/copy.js';
import { landOn } from '../../kernel/landing.js';
import { CAST, CHAPTERS, GENRES, cardAttributes, cardParts, cardSearch, chapterOn, opensOn, pairOf, readCard, toNode, visitOf } from '../../semantic/title-cards.js';

const HOST_SELECTOR = '[data-film-treatment]';
const publicPage = () => document.querySelector('link[rel="canonical"]')?.href || location.href.split(/[?#]/)[0];
const upper = (words) => words.charAt(0).toUpperCase() + words.slice(1);

export function initFilmTreatment(host = document.querySelector(HOST_SELECTOR), now = new Date()) {
  if (!host || host.dataset.filmState) return () => {};
  const find = (selector) => host.querySelector(selector);
  const screen = find('.painted-stage__screen');
  const stage = find('.painted-stage');
  const controls = find('[data-film-controls]');
  const copy = find('[data-film-ask="copy"]');
  const said = find('[data-film-said]');
  const wall = [...host.querySelectorAll('.film-wall__chapter')];
  if (!screen || !controls || wall.length !== CHAPTERS) return () => {};

  const { signal, abort } = (() => { const leaving = new AbortController(); return { signal: leaving.signal, abort: () => leaving.abort() }; })();
  const authored = screen.firstElementChild;
  const genres = [...controls.querySelectorAll('[data-film-genre]')];
  const showing = chapterOn(now);
  let card = readCard(location.search) ?? { chapter: Math.min(CHAPTERS, Math.max(1, showing)) };
  card.genre ??= CAST[card.chapter - 1];

  /** What a chapter's place on the wall says about it. */
  function entry(chapter) {
    const place = wall[chapter - 1];
    return {
      place,
      title: place.querySelector('.title-card').dataset.title,
      story: place.querySelector('.film-wall__story').textContent,
      ...place.dataset,
    };
  }

  function write(name, words) {
    const slot = find(`[data-film-${name}]`);
    if (slot) slot.textContent = words;
  }

  function writeCast() {
    const slot = find('[data-film-cast]');
    const { chapter, genre } = card;
    const cast = CAST[chapter - 1];
    if (genre !== cast) {
      slot.textContent = `Recast as ${GENRES[genre]}. On the wall it plays as ${GENRES[cast]}.`;
      return;
    }
    const other = document.createElement('a');
    other.href = `?chapter=${pairOf(chapter)}#screen`;
    other.textContent = `chapter ${pairOf(chapter)}`;
    const [mine, theirs] = visitOf(chapter) === 'sampled' ? ['sampled', 'Returned'] : ['returned', 'Sampled'];
    slot.replaceChildren(`${upper(GENRES[genre])}, ${mine}. ${theirs} in `, other, '.');
  }

  function show(next, { address = true } = {}) {
    card = next;
    const { chapter, genre } = card;
    const { place, title, story, happens, camera, light, read } = entry(chapter);
    const attributes = cardAttributes({ chapter, title, genre });
    screen.replaceChildren(toNode({
      tag: 'div',
      attributes: { ...attributes, 'aria-hidden': 'true' },
      children: cardParts({ title, line: happens, genre, visit: visitOf(chapter) }),
    }));
    write('title', title);
    write('when', `Chapter ${chapter} · ${opensOn(chapter).said}`);
    write('happens', happens);
    write('story', story);
    write('camera', camera);
    write('light', light);
    writeCast();
    const book = find('[data-film-read]');
    book.href = read;
    book.textContent = `<read_chapter_${chapter}>`;
    find('[data-film-shot]').search = new URLSearchParams({ scene: `${camera} ${light}`.slice(0, 400), shape: '16x9' });
    controls.querySelector('[data-film-ask="before"]').textContent = `chapter ${chapter === 1 ? CHAPTERS : chapter - 1}`;
    controls.querySelector('[data-film-ask="after"]').textContent = `chapter ${chapter === CHAPTERS ? 1 : chapter + 1}`;
    genres.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.filmGenre === genre)));
    wall.forEach((item) => item.toggleAttribute('data-on-screen', item === place));
    said.hidden = true;
    if (address) history.replaceState(history.state, '', `${location.pathname}${cardSearch(card)}${location.hash}`);
  }

  const turnTo = (chapter) => show({ chapter, genre: CAST[chapter - 1] });
  const step = (by) => turnTo(((card.chapter - 1 + by + CHAPTERS) % CHAPTERS) + 1);

  async function pass() {
    const address = `${publicPage()}${cardSearch(card)}`;
    try {
      await copyWithFallback(address);
      said.textContent = 'Copied. The link opens on this card.';
    } catch {
      said.textContent = address;
    }
    said.hidden = false;
  }

  host.addEventListener('click', (event) => {
    const plain = !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    const chosen = event.target.closest?.('a[href^="?chapter="]');
    if (chosen && plain) {
      event.preventDefault();
      show(readCard(new URL(chosen.href).search));
      if (chosen.closest('.film-wall')) landOn(stage);
      return;
    }
    const genre = event.target.closest?.('[data-film-genre]')?.dataset.filmGenre;
    if (genre) show({ chapter: card.chapter, genre });
    const ask = event.target.closest?.('[data-film-ask]')?.dataset.filmAsk;
    if (ask === 'before') step(-1);
    if (ask === 'after') step(1);
    if (ask === 'copy') pass();
  }, { signal });

  controls.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  }, { signal });

  let mark = null;
  if (showing >= 1 && showing <= CHAPTERS) {
    mark = document.createElement('b');
    mark.textContent = 'now showing';
    wall[showing - 1].querySelector('.film-wall__when').append(mark);
  }

  controls.hidden = false;
  if (copy) copy.hidden = false;
  show(card, { address: false });
  host.dataset.filmState = 'open';

  return () => {
    abort();
    mark?.remove();
    controls.hidden = true;
    if (copy) copy.hidden = true;
    if (authored) screen.replaceChildren(authored);
    wall.forEach((item) => item.removeAttribute('data-on-screen'));
    delete host.dataset.filmState;
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'film-treatment',
  mount: (_ctx, root) => initFilmTreatment(root?.matches?.(HOST_SELECTOR) ? root : undefined),
  describes: 'film[genre]{chapter} hang a chapter on the stage, set its title as another kind of film, and pass the card on by address',
});
