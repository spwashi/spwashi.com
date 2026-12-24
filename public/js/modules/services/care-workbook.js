/**
 * The care workbook: six practices, twice, and one sitting to read them back.
 *
 * The rhythm is the handle's own six practices in their own order. The first
 * time through they are with yourself, the second with someone else, and the
 * thirteenth page reads the twelve. There are no dates, no streak and no page
 * a person can miss: the next page is the one after the last line kept.
 *
 * Writing is never stored. A person keeps one line, in the care arc that
 * /care/ already reads, so the two pages show the same record. The pages work
 * on paper and with scripts off; this module fills in the line, finds the
 * page where someone stopped, and copies.
 *
 * The card asks the same six once more, and one set of answers reads three
 * ways: a journal page, a character, or a person's work. CSS switches the
 * labels from the chosen radio; the module only copies what is showing.
 */

import { copyWithFallback } from '../../kernel/copy.js';
import { createCareArc } from './care-arc.js';
import { composeCareHandle, handlePart } from './care-handle.js';

export const WORKBOOK_PAGES = 13;
export const WORKBOOK_SLOT = 'workbook';

/** What a page would keep, given the word being carried. */
export function workbookLine({ word = '', mode = 'notice', witness = 'myself' } = {}) {
  if (mode !== 'read_back') {
    const { expression, sentence } = composeCareHandle({ state: word, practice: mode, witness });
    return { source: expression, line: sentence };
  }
  const said = String(word).replace(/\s+/g, ' ').trim().slice(0, 48) || 'not sure yet';
  return { source: `^${handlePart(said) || 'not_sure_yet'}[read_back]<${witness}>`, line: `Reading it back, the word I would keep is ${said}.` };
}

/** Workbook lines only, oldest first. */
export function workbookRecords(records = []) {
  return records
    .filter((r) => r?.from?.slot === WORKBOOK_SLOT && Number.isInteger(r.from.page))
    .sort((a, b) => a.keptAt - b.keptAt);
}

/** The lines of the current time through; a finished one stays until page 1 is kept again. */
export function currentRound(records = []) {
  const kept = workbookRecords(records);
  const ends = kept.flatMap((r, i) => (r.from.page === WORKBOOK_PAGES ? [i] : []));
  const last = ends.at(-1);
  if (last === undefined) return kept;
  if (last < kept.length - 1) return kept.slice(last + 1);
  return kept.slice((ends.at(-2) ?? -1) + 1);
}

/** The page after the last one kept. After the thirteenth, the first. */
export function nextPage(records = []) {
  const last = workbookRecords(records).at(-1);
  return last ? (last.from.page % WORKBOOK_PAGES) + 1 : 1;
}

/** The card as plain lines: its name, then each answered row under its mark. */
export function cardText({ name = '', rows = [] } = {}) {
  const said = rows.filter((row) => row.answer?.trim());
  return [name.trim(), ...said.map((row) => `${row.mark} ${row.label}: ${row.answer.trim()}`)].filter(Boolean).join('\n');
}

const NOT_KEPT = Object.freeze({
  unavailable: 'This browser is not saving. Copy the line, or write it down.',
  unwritable: 'This browser would not save that. Copy the line, or write it down.',
  unreadable: 'Lines kept here before could not be read, so nothing was changed.',
});

const HOST_SELECTOR = '[data-care-workbook]';

export function initCareWorkbook(host = document.querySelector(HOST_SELECTOR)) {
  if (!host) return () => {};
  const pages = [...host.querySelectorAll('[data-care-page]')];
  const word = host.querySelector('[data-care-word]');
  const keptList = host.querySelector('[data-care-kept]');
  const shelf = host.querySelector('[data-care-shelf]');
  const shelfCount = host.querySelector('[data-care-shelf-count]');
  const scripted = host.querySelectorAll('[data-care-scripted]');
  if (!pages.length || !word) return () => {};

  const ledger = createCareArc();
  ledger.migrate();
  const abort = new AbortController();
  const { signal } = abort;

  const lineFor = (page) => workbookLine({ word: word.value, mode: page.dataset.carePageMode, witness: page.dataset.carePageFor });
  const say = (page, text) => { page.querySelector('[data-care-page-said]').textContent = text; };

  const showLines = () => pages.forEach((page) => {
    page.querySelector('[data-care-page-line]').textContent = lineFor(page).source;
  });

  const showKept = () => {
    const { records } = ledger.read();
    const round = currentRound(records);
    const total = workbookRecords(records).length;
    const done = new Set(round.map((r) => r.from.page));
    pages.forEach((page) => page.toggleAttribute('data-care-page-kept', done.has(Number(page.dataset.carePage))));
    if (keptList) {
      keptList.replaceChildren(...round.filter((r) => r.from.page !== WORKBOOK_PAGES).map((r) => {
        const li = document.createElement('li');
        li.value = r.from.page;
        li.textContent = r.line;
        return li;
      }));
      keptList.hidden = keptList.childElementCount === 0;
    }
    if (shelf) shelf.hidden = total === 0;
    if (shelfCount) shelfCount.textContent = total === 1 ? '1 line is kept here.' : `${total} lines are kept here.`;
  };

  const keep = (page) => {
    const number = Number(page.dataset.carePage);
    const entry = lineFor(page);
    const result = ledger.keep({
      ...entry,
      choice: { state: word.value.trim(), practice: page.dataset.carePageMode, witness: page.dataset.carePageFor },
      from: { route: '/care/workbook/', slot: WORKBOOK_SLOT, page: number },
    });
    if (!result.ok) { say(page, NOT_KEPT[result.reason] || NOT_KEPT.unwritable); return; }
    showKept();
    say(page, number === WORKBOOK_PAGES
      ? 'Kept. Page 1 is there when you want to go around again.'
      : `Kept. Page ${number + 1} is next, whenever you are.`);
  };

  const copy = async (page) => {
    const question = page.querySelector('.care-page__question').textContent.trim();
    const wrote = page.querySelector('textarea').value.trim();
    try {
      await copyWithFallback([question, wrote, lineFor(page).source].filter(Boolean).join('\n\n'));
      say(page, 'Copied.');
    } catch {
      say(page, 'This browser would not copy. Select the words and copy them.');
    }
  };

  const copyCard = async (form) => {
    const as = form.elements['six-as'].value;
    const said = form.querySelector('[data-six-said]');
    const text = cardText({
      name: form.elements['six-heading'].value,
      rows: [...form.querySelectorAll('.six-card__row')].map((row) => ({
        mark: row.querySelector('.care-page__glyph').textContent,
        label: row.querySelector(`[data-six-as="${as}"]`).textContent,
        answer: row.querySelector('textarea').value,
      })),
    });
    if (!text) { said.textContent = 'Nothing is written on it yet.'; return; }
    try {
      await copyWithFallback(text);
      said.textContent = 'Copied.';
    } catch {
      said.textContent = 'This browser would not copy. Select the words and copy them.';
    }
  };

  const forget = () => {
    for (const { id } of workbookRecords(ledger.read().records)) ledger.forget(id);
    showKept();
    pages.forEach((page) => say(page, ''));
    word.focus();
  };

  host.addEventListener('click', (event) => {
    const button = event.target.closest?.('[data-care-ask]');
    if (!button) return;
    const page = button.closest('[data-care-page]');
    if (button.dataset.careAsk === 'keep') keep(page);
    else if (button.dataset.careAsk === 'copy') copy(page);
    else if (button.dataset.careAsk === 'copy-card') copyCard(button.form);
    else if (button.dataset.careAsk === 'forget') forget();
    else if (button.dataset.careAsk === 'print') globalThis.print?.();
  }, { signal });
  word.addEventListener('input', showLines, { signal });
  host.addEventListener('submit', (event) => event.preventDefault(), { signal });
  globalThis.addEventListener?.('storage', showKept, { signal });

  const { records } = ledger.read();
  if (!word.value) word.value = workbookRecords(records).at(-1)?.choice?.state || '';
  scripted.forEach((el) => { el.hidden = false; });
  showLines();
  showKept();
  const waiting = nextPage(records);
  if (waiting !== 1) pages.forEach((page) => { page.open = Number(page.dataset.carePage) === waiting; });

  return () => {
    abort.abort();
    scripted.forEach((el) => { el.hidden = true; });
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'care-workbook',
  // The loader names no element for a single-host module.
  mount: (_ctx, root) => initCareWorkbook(root?.matches?.(HOST_SELECTOR) ? root : undefined),
  describes: 'care[workbook]{notice; name; hold; share; practice; rest}<read_back> open the page after the last line kept, show the line a page would keep, and copy or print the writing without storing it',
  contract: Object.freeze({
    story: 'Six practices twice through and one sitting to read them back; the next page is the one after the last line kept, and only that line is stored.',
    wonder: ['orientation', 'locality'],
    host: '[data-care-workbook]',
    value: 'A workbook rhythm with no dates, no streak and nothing to miss.',
  }),
});

export const spwModule = SPW_MODULE_EXPORT;
