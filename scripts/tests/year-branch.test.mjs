import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import {
  LAST_DAY, WORDS, along, dateOf, dayFor, daysToGo, isOpen, limb, readDay, readGift, readTie, tieExpression, tieSearch, yearGone, yearWindow,
} from '../../public/js/semantic/year-branch.js';
import { flowers, petals, weight, yearOfWork } from '../generate-year-branch.mjs';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const page = read('newyear/index.html');
const on = (year, month, day) => new Date(year, month - 1, day, 21, 30);

test('one flower opens each morning, from January 1 to Lunar New Year', () => {
  assert.deepEqual([[2026, 12, 23], [2026, 12, 31], [2027, 1, 1], [2027, 1, 31], [2027, 2, 1], [2027, 2, 6], [2027, 6, 1]].map((date) => dayFor(on(...date))), [0, 0, 1, 31, 32, 37, 37]);
  assert.equal(daysToGo(on(2026, 12, 23)), 9);
  assert.deepEqual([1, 31, 32, LAST_DAY].map(dateOf), ['January 1', 'January 31', 'February 1', 'February 6']);
});

test('a day says what it is and when it opens', () => {
  const now = on(2026, 12, 23);
  assert.deepEqual(readDay(0, now), { title: 'December 23', line: 'Bare. The first flower opens in 9 days.' });
  assert.equal(readDay(0, on(2026, 12, 31)).line, 'Bare. The first flower opens tomorrow.');
  assert.equal(readDay(17, now).line, 'Opens in 25 days.');
  assert.equal(readDay(17, on(2027, 1, 17)).line, 'Opened today.');
  assert.equal(readDay(17, on(2027, 1, 20)).line, 'Opened.');
  assert.match(readDay(37, on(2027, 2, 9)).line, /^Lunar New Year\..*Nigeria\.$/);
});

test('the year in the ring is cut as far as it has gone', () => {
  assert.deepEqual([[2026, 12, 23], [2026, 12, 31], [2027, 3, 1]].map((date) => yearGone(on(...date))), [357, 365, 365]);
  assert.equal(yearWindow(365).left, '');
  assert.match(yearWindow(357).left, /^M13 26\.8L/);
});

test('an address names a day and a word, and nothing a stranger wrote', () => {
  for (let day = 1; day <= LAST_DAY; day += 1) {
    for (const word of Object.keys(WORDS)) assert.deepEqual(readTie(tieSearch({ day, word })), { day, word });
  }
  for (const search of ['', '?tie=', '?tie=jan-0.1', '?tie=jan-32.1', '?tie=jan-05.1', '?tie=feb-7.1', '?tie=jan-5.0', '?tie=jan-5.13', '?tie=jan-5.practice', '?tie=mar-1.1', '?tie=jan-5.1%20hello']) {
    assert.equal(readTie(search), null, search);
  }
  assert.equal(tieExpression({ day: 32, word: 'match-pace' }), '~year[feb_1]{ match_pace }');
});

test('a word stays folded until its day', () => {
  const tie = readTie('?tie=jan-17.5');
  assert.equal(isOpen(tie, on(2027, 1, 16)), false);
  assert.equal(isOpen(tie, on(2027, 1, 17)), true);
  assert.doesNotMatch(readGift(tie, on(2027, 1, 16)).line, /practice/);
  assert.match(readGift(tie, on(2027, 1, 17)).line, /practice/);
});

test('addresses already handed out keep their words: the list only grows', () => {
  assert.deepEqual(Object.keys(WORDS).slice(0, 12), ['every-day', 'i-love-you', 'daydreaming', 'healing', 'practice', 'making-stuff', 'feedback', 'match-pace', 'read-some', 'music', 'hundreds', 'fifty-thousand']);
  const offered = [...page.matchAll(/name="year-word" value="([a-z-]+)"><img class="cutout" src="([^"]+)"/g)];
  assert.deepEqual(offered.map(([, word]) => word), Object.keys(WORDS));
  for (const [, word, src] of offered) assert.ok(src.endsWith(`cutout-${word}-thumb.webp`), word);
});

test('the page holds the drawing, and the bead runs where the branch does', () => {
  execFileSync(process.execPath, ['scripts/generate-year-branch.mjs', '--check'], { cwd: new URL('../..', import.meta.url) });
  const [first, last] = [limb(along(0)).x, limb(along(LAST_DAY)).x];
  const css = read('public/css/routes/surfaces/newyear.css');
  assert.ok(css.includes(`inset-inline-start: calc(${first.toFixed(1)} * var(--unit) - var(--thumb) / 2)`), `the bead starts at ${first.toFixed(1)}`);
  assert.ok(css.includes(`inline-size: calc(${(last - first).toFixed(1)} * var(--unit) + var(--thumb))`), `the bead runs ${(last - first).toFixed(1)}`);
});

test('a redraw moves nothing that did not change', () => {
  const drawn = flowers();
  assert.equal(drawn.length, LAST_DAY);
  for (const flower of drawn) assert.ok(page.includes(`style="--i: ${flower.day + 1}" d="${petals(flower)}"`), `day ${flower.day + 1}`);
  const work = yearOfWork(['2026-04-07', '2026-04-07', '2025-12-31'], 2026, on(2026, 12, 23));
  assert.deepEqual([work.length, work[96], work[0], work.at(-1)], [365, 2, 0, null]);
  assert.deepEqual([1, 3, 40, 400].map(weight), [3, 4, 8, 8]);
});
