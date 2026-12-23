import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  CAST, CHAPTERS, GENRES, cardAttributes, cardParts, cardSearch, chapterOn, opensOn, pairOf, readCard, toMarkup, visitOf,
} from '../../public/js/semantic/title-cards.js';
import { drawDoor, drawTreatment } from '../generate-film-treatment.mjs';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const book = JSON.parse(read('public/data/lore-chapters.json'));
const page = read('topics/film/treatment/index.html');
const on = (month, day, year = 2027) => new Date(year, month - 1, day, 21, 30);
const words = (parts) => toMarkup({ tag: 'p', attributes: {}, children: parts }).replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

test('every genre is cast once in each book', () => {
  assert.equal(CHAPTERS, 26);
  for (const half of [CAST.slice(0, 13), CAST.slice(13)]) assert.deepEqual([...half].sort(), Object.keys(GENRES).sort());
  for (let chapter = 1; chapter <= CHAPTERS; chapter += 1) {
    assert.equal(pairOf(pairOf(chapter)), chapter);
    assert.equal(CAST[pairOf(chapter) - 1], CAST[chapter - 1]);
    assert.notEqual(visitOf(pairOf(chapter)), visitOf(chapter));
  }
});

test('twenty-six fortnights are a year, less one day', () => {
  assert.deepEqual([1, 14, 26, 27].map((chapter) => opensOn(chapter).iso), ['2027-01-01', '2027-07-02', '2027-12-17', '2027-12-31']);
  assert.deepEqual([on(12, 31, 2026), on(1, 1), on(1, 14), on(1, 15), on(7, 1), on(7, 2), on(12, 30), on(12, 31), on(1, 1, 2028)].map(chapterOn), [0, 1, 1, 2, 13, 14, 26, 27, 27]);
});

test('an address names a card, and nothing a stranger wrote', () => {
  for (const card of [{ chapter: 8, genre: 'horror' }, { chapter: 8, genre: 'western' }, { chapter: 26, genre: 'science' }]) assert.deepEqual(readCard(cardSearch(card)), card);
  assert.equal(cardSearch({ chapter: 8, genre: 'horror' }), '?chapter=8');
  assert.deepEqual(readCard('?chapter=3&as=toString'), { chapter: 3, genre: 'western' });
  for (const search of ['', '?chapter=0', '?chapter=27', '?chapter=2.5', '?chapter=<b>']) assert.equal(readCard(search), null);
});

test('a title keeps every word in every genre', () => {
  for (const { number, title, happens } of book.chapters) {
    for (const genre of Object.keys(GENRES)) {
      const said = words(cardParts({ title, line: happens, genre, visit: visitOf(number) })).replace(/’/g, "'");
      for (const word of title.split(' ')) assert.ok(said.includes(word.replace(/’/g, "'")), `${genre} drops “${word}” from “${title}”`);
    }
  }
});

test('markup is escaped', () => {
  const card = toMarkup({ tag: 'a', attributes: { ...cardAttributes({ chapter: 1, title: 'A "<b>" & a', genre: 'noir' }) }, children: ['<i>'] });
  assert.ok(!card.includes('<b>') && !card.includes('<i>'), card);
});

test('the pages hold the chapters as lore.land published them', () => {
  assert.equal(drawTreatment(page, book), page, 'run npm run film:treatment');
  const hub = read('topics/film/index.html');
  assert.equal(drawDoor(hub, book), hub, 'run npm run film:treatment');
  assert.equal((page.match(/class="film-wall__chapter"/g) ?? []).length, CHAPTERS);
});
