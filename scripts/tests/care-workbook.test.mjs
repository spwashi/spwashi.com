/**
 * The care workbook: thirteen pages, and where the next sitting starts.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { createCareArc } from '../../public/js/modules/services/care-arc.js';
import { CARE_PRACTICES } from '../../public/js/modules/services/care-handle.js';
import { WORKBOOK_PAGES, cardText, currentRound, nextPage, workbookLine, workbookRecords } from '../../public/js/modules/services/care-workbook.js';

const html = readFileSync(new URL('../../care/workbook/index.html', import.meta.url), 'utf8');
const kept = (...pages) => pages.map((page, i) => ({ id: `${i}`, source: 'x', keptAt: i, from: { slot: 'workbook', page } }));

describe('care workbook', () => {
  it('starts at the first page and waits at the one after the last kept', () => {
    assert.equal(nextPage([]), 1);
    assert.equal(nextPage(kept(1, 2, 3)), 4);
    assert.equal(nextPage(kept(1, 5)), 6, 'a skipped page is not owed');
    assert.equal(nextPage(kept(1, 13)), 1);
  });

  it('reads back one time through, and starts clean on the next', () => {
    const pages = (list) => currentRound(list).map((r) => r.from.page);
    assert.deepEqual(pages(kept(1, 2)), [1, 2]);
    assert.deepEqual(pages(kept(1, 2, 13)), [1, 2, 13]);
    assert.deepEqual(pages(kept(1, 2, 13, 1)), [1]);
    assert.deepEqual(pages(kept(1, 13, 1, 2, 13)), [1, 2, 13]);
  });

  it('shares the arc with the handle and never counts the handle’s own steps', () => {
    const data = new Map();
    const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) };
    let t = 0;
    const arc = createCareArc({ storage, now: () => (t += 1) });
    arc.keep({ ...workbookLine({ word: 'tense' }), from: { slot: 'workbook', page: 1 } });
    arc.keep({ source: '?unsure[notice]<myself>' });
    const { records } = arc.read();
    assert.equal(records.length, 2);
    assert.equal(workbookRecords(records).length, 1);
    assert.equal(nextPage(records), 2);
  });

  it('writes a line for every page, with a word or without one', () => {
    assert.equal(workbookLine({ word: 'Tense', mode: 'hold', witness: 'friend' }).source, '~tense[hold]<friend>');
    assert.equal(workbookLine({ mode: 'read_back' }).source, '^not_sure_yet[read_back]<myself>');
    assert.equal(workbookLine({ word: 'steady', mode: 'read_back' }).line, 'Reading it back, the word I would keep is steady.');
  });

  it('prints the six practices twice, in the handle’s order, and then the thirteenth', () => {
    const modes = [...html.matchAll(/data-care-page="(\d+)" data-care-page-mode="(\w+)" data-care-page-for="(\w+)"/g)];
    const six = Object.keys(CARE_PRACTICES);
    assert.equal(modes.length, WORKBOOK_PAGES);
    assert.deepEqual(modes.map((m) => Number(m[1])), Array.from({ length: 13 }, (_, i) => i + 1));
    assert.deepEqual(modes.map((m) => m[2]), [...six, ...six, 'read_back']);
    assert.deepEqual(modes.map((m) => m[3]), [...Array(6).fill('myself'), ...Array(6).fill('friend'), 'myself']);
  });

  it('reads one card three ways and copies only what was answered', () => {
    const rows = html.match(/<li class="six-card__row">[\s\S]*?<\/li>/g);
    assert.equal(rows.length, 6);
    // Two fields once shared a name, and the copied card lost the one above the rows.
    const names = [...html.matchAll(/<(?:input type="text"|textarea)[^>]*? name="(six-[a-z]+)"/g)].map((m) => m[1]);
    assert.deepEqual(names, ['six-heading', ...Object.keys(CARE_PRACTICES).map((name) => `six-${name}`)]);
    for (const row of rows) for (const as of ['journal', 'character', 'work']) assert.match(row, new RegExp(`data-six-as="${as}">[^<]+<`));
    assert.equal(cardText({ name: ' the baker ', rows: [{ mark: '~', label: 'Is caught between', answer: 'patience and dinner' }, { mark: '.', label: 'Leaves alone', answer: ' ' }] }),
      'the baker\n~ Is caught between: patience and dinner');
    assert.equal(cardText(), '');
  });
});
