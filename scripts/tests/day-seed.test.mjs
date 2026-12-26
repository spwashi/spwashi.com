import assert from 'node:assert/strict';
import test from 'node:test';

import { dayKey, dayNumber, dayWindow, dealForDay, inSeason, orderForDay, pickForDay } from '../../public/js/kernel/day-seed.js';

test('a day key and number follow the local calendar', () => {
  assert.equal(dayKey(new Date(2026, 8, 27, 23, 59)), '2026-09-27');
  assert.equal(dayNumber(new Date(2026, 8, 28, 0, 1)) - dayNumber(new Date(2026, 8, 27, 23, 59)), 1);
});

test('a pick is stable within a day and salted between surfaces', () => {
  const list = Array.from({ length: 31 }, (_, index) => `folio-${index}`);
  const morning = new Date(2026, 9, 3, 8);
  const night = new Date(2026, 9, 3, 22);
  assert.equal(pickForDay(list, morning, 'home'), pickForDay(list, night, 'home'));
  const differs = Array.from({ length: 14 }, (_, offset) => new Date(2026, 9, 1 + offset))
    .some((day) => pickForDay(list, day, 'home') !== pickForDay(list, day, 'now'));
  assert.ok(differs);
});

test('every item appears once per pass before any repeats', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  const day0 = dayNumber(new Date(2026, 9, 1));
  const start = new Date(2026, 9, 1 - (day0 % list.length));
  const seen = dayWindow(list, start, list.length, 'x').map((entry) => entry.item);
  assert.deepEqual([...seen].sort(), [...list].sort());
  assert.equal(pickForDay([], new Date()), null);
});

test('a rotation does not clump neighbors from the list', () => {
  // 83 items in id order, like the folio feed: a good pass scatters contiguous runs.
  const list = Array.from({ length: 83 }, (_, index) => index);
  for (const salt of ['folio-day', 'site-search-pieces', 'home']) {
    const firstTen = dayWindow(list, new Date(2026, 8, 27), 10, salt).map((entry) => entry.item);
    const spread = Math.max(...firstTen) - Math.min(...firstTen);
    assert.ok(spread > 40, `${salt}: first ten span ${spread}`);
  }
});

test('a deal shows different items, and a pass of deals shows them all', () => {
  for (const length of [4, 5, 6, 17, 40]) {
    const list = Array.from({ length }, (_, index) => index);
    const deals = Math.ceil(length / 3);
    const start = new Date(2026, 11, 24);
    const lead = deals - (dayNumber(start) % deals); // the next pass begins here
    const pass = Array.from({ length: deals }, (_, turn) => dealForDay(list, start, 3, { salt: 'doors', turn: lead + turn }));
    for (const deal of pass) assert.equal(new Set(deal).size, 3);
    assert.equal(new Set(pass.flat()).size, length);
  }
});

test("a turn shows tomorrow's deal", () => {
  const list = [...'abcdefgh'];
  assert.deepEqual(
    dealForDay(list, new Date(2026, 11, 24), 3, { salt: 'x', turn: 1 }),
    dealForDay(list, new Date(2026, 11, 25), 3, { salt: 'x' }),
  );
  assert.deepEqual(dealForDay(['only', 'two'], new Date(), 3).sort(), ['only', 'two']);
  assert.deepEqual(dealForDay([], new Date(), 3), []);
});

test('a stretch of days comes back every year, may cross New Year\u2019s, or happens once', () => {
  const on = (days, year, month, day) => inSeason(days, new Date(year, month - 1, day, 23));
  for (const [month, day, inside] of [[11, 30, false], [12, 1, true], [12, 31, true], [1, 1, true], [1, 6, true], [1, 7, false]]) {
    assert.equal(on('12-01/01-06', 2026, month, day), inside, `every year, ${month}-${day}`);
  }
  assert.ok(on('10-01/10-31', 2031, 10, 31));
  assert.ok(on('03-14', 2027, 3, 14) && !on('03-14', 2027, 3, 15), 'one day alone');
  assert.ok(on('2026-12-26/2027-01-13', 2027, 1, 13));
  assert.ok(!on('2026-12-26/2027-01-13', 2027, 12, 26), 'a full date does not come back');
  assert.ok(!on('', 2026, 12, 26) && !on(undefined, 2026, 12, 26));
});

test('what is in season leads the day, and everything is still there once', () => {
  const list = Array.from({ length: 20 }, (_, index) => ({ index, days: index < 7 ? '12-20/01-06' : undefined }));
  const leads = new Set();
  for (let day = 20; day <= 31; day += 1) {
    const order = orderForDay(list, new Date(2026, 11, day), { salt: 'doors:/', count: 3 });
    assert.equal(new Set(order).size, 20);
    assert.ok(order.slice(0, 7).every((item) => item.days), `December ${day}`);
    order.slice(0, 3).forEach((item) => leads.add(item.index));
  }
  assert.equal(leads.size, 7, 'each one in season leads on some day of its season');
  const summer = orderForDay(list, new Date(2027, 6, 2), { salt: 'doors:/', count: 3 });
  assert.equal(new Set(summer).size, 20);
  assert.ok(summer.slice(0, 7).some((item) => !item.days), 'out of season it waits its turn');
  assert.deepEqual(orderForDay([], new Date()), []);
});
