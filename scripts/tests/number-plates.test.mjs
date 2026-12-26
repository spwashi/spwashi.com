import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { PLATES, SOLD, baking, drawPlate, ringing, sayAlarms, sayPairs, sayRoom } from '../../public/js/modules/topics/number-plates.js';

/* Three questions about numbers. The page carries each drawing at rest and
   scripts/tests/math-plates.test.mjs holds it to the script. Here: the sums
   behind them, and the words beside them. */

const read = (page) => readFile(new URL(`../../${page}/index.html`, import.meta.url), 'utf8');
const PAGES = { alarms: 'topics/math/probability', room: 'topics/math/forecasting', pairs: 'topics/software/visualization' };
const near = (actual, expected, within) => assert.ok(Math.abs(actual - expected) <= within, `${actual} is not within ${within} of ${expected}`);
const section = (html, id) => html.match(new RegExp(`<section class="spw-frame" id="${id}"[\\s\\S]*?\\n            </section>`))[0];
const offered = (html, name) => [...html.matchAll(new RegExp(`<input type="radio" name="${name}" value="(\\d+)"( checked)?>`, 'g'))].map(([, value, on]) => ({ value: Number(value), on: Boolean(on) }));
const every = (a, b) => a.flatMap((one) => b.map((other) => [one.value, other.value]));

/** How much of a bell curve lies above this many steps. */
const above = (steps) => {
  let sum = 0;
  for (let x = steps; x < 9; x += 0.0005) sum += Math.exp(-(x * x) / 2) * 0.0005;
  return sum / Math.sqrt(2 * Math.PI);
};

test('an alarm is trusted as far as Bayes says it may be', async () => {
  const html = section(await read(PAGES.alarms), 'alarms');
  for (const [fire, toast] of every(offered(html, 'fire'), offered(html, 'toast'))) {
    const { fires, fooled, alarms, quiet, sure } = ringing({ fire, toast });
    assert.equal(fires + fooled + quiet, 1000);
    assert.equal(alarms, fires + fooled);
    const rare = 1 / fire;
    near(sure, rare / (rare + ((1 - rare) / toast)), 0.005);
    const told = Number(sayAlarms({ fire, toast }).match(/about (\d+) times? in 100/)[1]);
    near(told, 100 * sure, 0.5);
  }
});

test('the room left keeps the bakery short as often as it was asked to', async () => {
  const html = section(await read(PAGES.room), 'room');
  const step = Math.sqrt(SOLD.slice(1).reduce((sum, loaves, week) => sum + ((loaves - SOLD[week]) ** 2), 0) / (SOLD.length - 1));
  for (const [ahead, short] of every(offered(html, 'ahead'), offered(html, 'short'))) {
    const { middle, bake, room } = baking({ ahead, short });
    assert.equal(middle, SOLD.at(-1));
    assert.equal(bake, middle + room);
    const loaf = 0.5 / (step * Math.sqrt(ahead));
    near(above(room / (step * Math.sqrt(ahead))), 1 / short, (loaf / Math.sqrt(2 * Math.PI)) + 0.0005);
  }
  near(baking({ ahead: 4, short: 100 }).room, 2 * baking({ ahead: 1, short: 100 }).room, 1);
});

test('length, area and color carry the same two numbers', () => {
  for (const ratio of [2.5, 3, 4.5, 7]) {
    const wide = [...drawPlate('pair-length', { ratio }).matchAll(/ width="([\d.]+)"/g)].map(([, w]) => Number(w));
    const round = [...drawPlate('pair-area', { ratio }).matchAll(/ r="([\d.]+)"/g)].map(([, r]) => Number(r) ** 2);
    const dark = [...drawPlate('pair-color', { ratio }).matchAll(/ opacity="([\d.]+)"/g)].map(([, o]) => Number(o));
    for (const [small, large] of [wide, round, dark]) near(large / small, ratio, 0.06 * ratio);
  }
});

test('the second number says how far off each guess was, and does not invent a winner', () => {
  assert.match(sayPairs(4, { length: 3.5, area: 2.5, color: 2 }), /4 times the first\. You were closest on length and farthest on color\.$/);
  assert.match(sayPairs(4, { length: 4, area: 4, color: 4 }), /You had every one\.$/);
  assert.match(sayPairs(4, { length: 2, area: 8 }), /You were as far off on each\.$/);
  for (const said of [{}, { area: 3 }]) assert.match(sayPairs(2.5, said), /2\.5 times the first\.$/);
});

test('the words beside a drawing at rest are the ones it would say', async () => {
  for (const [name, say] of [['alarms', sayAlarms], ['room', sayRoom]]) {
    const html = section(await read(PAGES[name]), name);
    const words = say(PLATES[name].rest);
    assert.equal(html.match(/role="status">([^<]*)</)[1], words);
    assert.equal(html.match(/<desc[^>]*>([^<]*)</)[1], words);
  }
  assert.match(await read(PAGES.pairs), new RegExp(`<noscript><p>The second is ${PLATES['pair-length'].rest.ratio} times the first, every time\\.</p></noscript>`));
});

test('the choices open on the drawing at rest, and none draws a broken number', async () => {
  for (const name of ['alarms', 'room']) {
    const html = section(await read(PAGES[name]), name);
    const [one, other] = Object.keys(PLATES[name].rest);
    for (const key of [one, other]) assert.deepEqual(offered(html, key).filter(({ on }) => on).map(({ value }) => value), [PLATES[name].rest[key]]);
    for (const [a, b] of every(offered(html, one), offered(html, other))) assert.doesNotMatch(drawPlate(name, { [one]: a, [other]: b }), /NaN|Infinity|undefined/);
  }
});

test('no two things on a page share an id', async () => {
  for (const page of Object.values(PAGES)) {
    const ids = [...(await read(page)).matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], page);
  }
});
