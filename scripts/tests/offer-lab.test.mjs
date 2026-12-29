import test from 'node:test';
import assert from 'node:assert/strict';
import { estimateDay } from '../../public/js/modules/topics/offer-lab.js';

const day = { available: 240, coordination: 15, sketches: 2, portraits: 1, sketchPrice: 25, portraitPrice: 100 };

test('separate orders leave a quarter hour for delays', () => {
  assert.deepEqual(estimateDay(day), { orders: 3, minutes: 225, gross: 150, remaining: 15 });
});

test('one approval makes a third sketch fit without changing the price', () => {
  const more = { ...day, sketches: 3 };
  assert.equal(estimateDay(more).remaining, -30);
  assert.deepEqual(estimateDay({ ...more, grouped: true }), { orders: 2, minutes: 240, gross: 175, remaining: 0 });
});

test('no sketch means no sketch conversation', () => {
  assert.equal(estimateDay({ ...day, sketches: 0, grouped: true }).minutes, 135);
});
