/**
 * A walk through the parts of this page that are awake, one at a time, each
 * outlined where it works. It reads the module registry the page already
 * keeps, so it shows what is running here and now and nothing else.
 *
 * Started from the footer line that counts the parts (runtime/arrival/
 * module-effects.js). Nothing is stored. Look: ornament/part-walk.css.
 */

import { ensurePartWalkStyles } from '/public/js/kernel/deferred-styles.js';
import { annotateFloatingChromeElement } from '/public/js/kernel/dom-contracts.js';

/** "attention-section-handle" is a file name; "attention section handle" is words. */
export const partName = (id = '') => id.replace(/[-_]+/g, ' ').trim();

const isPlace = (root) => Boolean(root?.isConnected && root.matches && !root.matches('html, body, main'));

/** The attributes a part says it writes: "flourish:data-spw-charge" gives "[data-spw-charge]". */
const marksOf = (updates) => [updates].flat().join(' ').match(/data-spw-[\w-]+/g)?.map((name) => `[${name}]`) || [];

/** Where a part works: its own element, else what it asked for, else what carries its marks. */
function placesOf(record, find) {
  if (isPlace(record.root)) return [record.root];
  const asked = record.selector ? find(record.selector).filter(isPlace) : [];
  return asked.length ? asked : marksOf(record.updates).flatMap((mark) => find(mark)).filter(isPlace);
}

/** Inside the page's own words, in reading order; the header, footer and floating pieces have no walk. */
const inMain = (selector) => {
  try { return [...document.querySelectorAll('main')].flatMap((main) => [...main.querySelectorAll(selector)]); } catch { return []; }
};

/**
 * The parts awake, from the registry's records: those with a place on the page
 * in reading order, then those that work on the whole of it.
 */
export function partsAwake(records, find = inMain) {
  const parts = new Map();
  for (const record of records) {
    if (record?.status !== 'mounted') continue;
    const id = record.baseId || record.id;
    if (!id) continue;
    const part = parts.get(id) || { id, name: partName(id), line: record.describes || '', places: [] };
    part.places = [...new Set([...part.places, ...placesOf(record, find)])];
    parts.set(id, part);
  }
  const all = [...parts.values()];
  const before = (a, b) => (a.compareDocumentPosition(b) & 4 ? -1 : 1);
  for (const part of all) part.places.sort(before);
  return {
    placed: all.filter((part) => part.places.length).sort((a, b) => (a.places[0] === b.places[0] ? 0 : before(a.places[0], b.places[0]))),
    whole: all.filter((part) => !part.places.length),
  };
}

const shown = (element) => element.getClientRects().length > 0;

let ends = null;

export function startPartWalk(registry, from) {
  ends?.();
  ensurePartWalkStyles();
  const { placed, whole } = partsAwake(registry.values());
  const stops = placed.filter((part) => part.places.some(shown));
  if (whole.length) stops.push({ id: '', name: 'The whole page', line: '', places: [], rest: whole.map((part) => part.name) });
  let at = -1;
  const back = window.scrollY;

  const card = document.createElement('aside');
  card.className = 'part-walk';
  card.setAttribute('aria-label', 'Parts awake on this page');
  const said = document.createElement('div');
  said.className = 'part-walk__said';
  said.setAttribute('role', 'status');
  const count = document.createElement('span');
  count.className = 'part-walk__count';
  const name = document.createElement('strong');
  const line = document.createElement('code');
  const where = document.createElement('span');
  said.append(count, name, line, where);
  const press = (words, act) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = words;
    button.addEventListener('click', act);
    card.append(button);
    return button;
  };
  card.append(said);
  const previous = press('Back', () => stop(at - 1));
  const next = press('Next', () => stop(at + 1));
  press('Done', () => ends());

  const clear = () => document.querySelectorAll('.is-this-part').forEach((element) => element.classList.remove('is-this-part'));

  function stop(to) {
    at = Math.max(0, Math.min(stops.length - 1, to));
    const part = stops[at];
    clear();
    const seen = part.places.filter(shown);
    seen.forEach((element) => element.classList.add('is-this-part'));
    seen[0]?.scrollIntoView({ block: seen[0].offsetHeight > window.innerHeight * 0.7 ? 'start' : 'center', behavior: 'instant' });
    count.textContent = `${at + 1} of ${stops.length}`;
    name.textContent = part.name;
    line.textContent = part.line;
    line.hidden = !part.line;
    where.textContent = part.rest ? part.rest.join(', ') : seen.length > 1 ? `in ${seen.length} places, the first is here` : '';
    previous.disabled = at === 0;
    next.disabled = at === stops.length - 1;
  }

  const onKey = (event) => { if (event.key === 'Escape') ends(); };
  document.addEventListener('keydown', onKey);
  ends = () => {
    ends = null;
    clear();
    card.remove();
    document.removeEventListener('keydown', onKey);
    window.scrollTo({ top: back, behavior: 'instant' });
    from?.focus({ preventScroll: true });
  };

  document.body.append(card);
  annotateFloatingChromeElement(card, { role: 'part-walk', slot: 'bottom-center', mutator: 'part-walk' });
  stop(0);
  next.focus({ preventScroll: true });
  return ends;
}
