import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FOLD_MS, MAX_PLEATS, MIN_WEIGHT, READ_SHARE,
  crunchOf, foldCrossing, foldFrames, joinPleats, measureCrossing, noteRead, readShareOf,
} from '../../public/js/kernel/crossing.js';

// Sections of 1000px stacked down a page under an 800px screen.
function page(wordCounts, { sheet = true } = {}) {
  const view = { scrollY: 0, innerHeight: 800, listeners: new Map(),
    addEventListener(type, fn) { view.listeners.set(type, fn); }, removeEventListener(type) { view.listeners.delete(type); } };
  const pieces = wordCounts.map((count, index) => ({
    parentElement: { closest: () => null },
    textContent: 'word '.repeat(count),
    querySelector: () => ({ textContent: `  Section\n ${index + 1} ` }),
    getBoundingClientRect: () => ({ top: index * 1000 - view.scrollY, height: 1000 }),
  }));
  const element = () => ({ style: {}, children: [], attributes: {}, setAttribute(name, value) { this.attributes[name] = value; },
    append(child) { this.children.push(child); }, remove() { this.removed = true; },
    animate(keyframes, options) { this.fold = { keyframes, options, finished: new Promise(() => {}), cancel() { this.cancelled = true; } }; return this.fold; } });
  const body = element();
  const doc = { defaultView: view, documentElement: { dataset: {} }, body, querySelectorAll: () => pieces,
    getElementById: () => (sheet ? { sheet: {} } : null), createElement: element };
  return { view, pieces, doc, body };
}

test('a jump weighs only what lies between the two screens, in either direction', () => {
  const { doc, view } = page([100, 200, 300, 400, 500]);
  const down = measureCrossing(doc, { from: 0, to: 4000 });
  assert.equal(down.down, true);
  assert.equal(down.words, 100 * 0.2 + 200 + 300 + 400, 'from the foot of the screen left to the head of the one reached');
  assert.deepEqual(down.pleats.map((pleat) => pleat.title), ['Section 1', 'Section 2', 'Section 3', 'Section 4']);
  view.scrollY = 4000;
  const up = measureCrossing(doc, { from: 4000, to: 0 });
  assert.equal(up.down, false);
  assert.equal(up.words, down.words, 'the same ground, wherever the page is scrolled when it is weighed');
});

test('ground the reader has stopped on weighs almost nothing; ground that flew past weighs in full', () => {
  const { doc, view, pieces } = page([0, 1000, 1000, 1000, 0]);
  const fresh = measureCrossing(doc, { from: 0, to: 4000 });
  view.scrollY = 1000;
  noteRead(pieces[1], view.innerHeight);
  assert.equal(readShareOf(pieces[1]), 0.8);
  view.scrollY = 1200;
  noteRead(pieces[1], view.innerHeight);
  assert.equal(readShareOf(pieces[1]), 1, 'two stops add up to the whole section');
  assert.equal(readShareOf(pieces[3]), 0);
  const again = measureCrossing(doc, { from: 0, to: 4000 });
  assert.equal(again.words, fresh.words);
  assert.equal(again.weight, Math.round(2000 + 1000 * READ_SHARE));
  assert.ok(again.crunch < fresh.crunch);
});

test('the crunch grows by steps, not in proportion, and stays in range', () => {
  assert.equal(crunchOf(0), 0);
  assert.equal(crunchOf(1e6), 1);
  const [a, b, c] = [crunchOf(1000), crunchOf(2000), crunchOf(4000)];
  assert.ok(b > a && c > b);
  assert.ok(Math.abs((c - b) - (b - a)) < 0.04, 'each doubling is about one more step');
});

test('more sections than can be seen are joined lightest first, keeping order, weight and the heavier name', () => {
  const pleats = Array.from({ length: 14 }, (_, index) => ({ title: `s${index}`, weight: index === 6 ? 1 : 100 + index }));
  const joined = joinPleats(pleats);
  assert.equal(joined.length, MAX_PLEATS);
  assert.equal(joined.reduce((sum, pleat) => sum + pleat.weight, 0), pleats.reduce((sum, pleat) => sum + pleat.weight, 0));
  assert.ok(!joined.some((pleat) => pleat.title === 's6'));
  const order = joined.map((pleat) => Number(pleat.title.slice(1)));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('pleats fill the screen, close in the order they were met, and stay attached as they close', () => {
  const pleats = [{ title: 'a', weight: 100 }, { title: 'b', weight: 400 }, { title: 'c', weight: 900 }];
  const down = foldFrames({ pleats, down: true }, 600);
  assert.deepEqual(down.map((frame) => frame.height), [100, 200, 300]);
  assert.ok(down.every((frame) => frame.origin === 'top'));
  const closes = (frame) => frame.keyframes.find((key) => key.transform.endsWith('scaleY(0)'));
  assert.deepEqual(down.map((frame) => Math.round(closes(frame).offset * 600)), [100, 300, 600]);
  assert.match(closes(down[2]).transform, /translateY\(-300\.0px\)/, 'the last pleat closes at the top, where the reader left');
  const up = foldFrames({ pleats, down: false }, 600);
  assert.ok(closes(up[2]).offset < closes(up[1]).offset && closes(up[1]).offset < closes(up[0]).offset);
  assert.match(closes(up[0]).transform, /translateY\(500\.0px\)/);
  for (const frame of [...down, ...up]) {
    const offsets = frame.keyframes.map((key) => key.offset);
    assert.deepEqual(offsets, [...offsets].sort((a, b) => a - b));
    assert.equal(offsets.at(-1) > 0.998, true, 'holds shut to the end');
  }
});

test('a fold is unannounced paint that takes longer for more, and any input clears it', () => {
  const light = page([]);
  const heavy = page([]);
  const pleats = [{ title: 'a', weight: 100 }];
  foldCrossing({ down: true, weight: 300, crunch: 0.2, pleats }, light.doc);
  const cancel = foldCrossing({ down: true, weight: 9000, crunch: 1, pleats }, heavy.doc);
  const [slight, long] = [light, heavy].map((world) => world.body.children[0].children[0].fold.options.duration);
  assert.ok(slight < long);
  assert.equal(long, FOLD_MS[1]);
  const strip = heavy.body.children[0];
  assert.equal(strip.attributes['aria-hidden'], 'true');
  heavy.view.listeners.get('wheel')();
  assert.equal(strip.removed, true);
  assert.equal(heavy.view.listeners.size, 0);
  cancel();
});

test('nothing folds under Reduce motion, for a trifle, or before the sheet arrives', () => {
  const crossing = { down: true, weight: 4000, crunch: 0.8, pleats: [{ title: 'a', weight: 4000 }] };
  const reduced = page([]);
  reduced.doc.documentElement.dataset.spwReduceMotion = 'on';
  const bare = page([], { sheet: false });
  const trifle = page([]);
  foldCrossing(crossing, reduced.doc);
  foldCrossing(crossing, bare.doc);
  foldCrossing({ ...crossing, weight: MIN_WEIGHT - 1 }, trifle.doc);
  for (const world of [reduced, bare, trifle]) assert.equal(world.body.children.length, 0);
});
