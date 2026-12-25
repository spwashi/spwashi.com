import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PACES, progression } from '../../public/js/kernel/progression.js';
import { chargeOf } from '../../public/js/semantic/cauldron/uses.js';
import {
  KEPT_HOURS, PAINTS, clock, isOver, keptSteps, minutesFrom, paintNow, partsPainted, secondsLeft, startStep,
} from '../../public/js/semantic/recipe-steps.js';

const PARTS = 8;
const T = 1_800_000_000_000;
const MIN = 60_000;
const sweat = { recipe: 'soup', href: '/recipes/box/#soup-sequence', step: 'sweat', name: 'Sweat aromatics', paint: 'underpainting', next: { step: 'bloom', name: 'Bloom spices', paint: 'glazing' } };
const bloom = { recipe: 'soup', href: sweat.href, ...sweat.next };

test('a step paints as soon as it starts, fills in eighths, and is whole when it is over', () => {
  const state = startStep(null, sweat, 8, T);
  assert.equal(partsPainted(state, T), 1);
  assert.equal(partsPainted(state, T + 4 * MIN), 4);
  assert.equal(partsPainted(state, T + 8 * MIN - 1), PARTS - 1);
  assert.equal(partsPainted(state, T + 8 * MIN), PARTS);
  assert.equal(isOver(state, T + 8 * MIN), true);
  assert.equal(clock(secondsLeft(state, T + 3 * MIN + 55_000)), '4:05');
  assert.equal(clock(3845), '1:04:05');
});

test('what a finished step painted stays under the next, and a step cut short leaves nothing', () => {
  const first = startStep(null, sweat, 5, T);
  assert.deepEqual(paintNow(startStep(first, bloom, 5, T + 6 * MIN), T + 6 * MIN), { underpainting: 1, glazing: 1 / PARTS });
  assert.deepEqual(paintNow(startStep(first, bloom, 5, T + 2 * MIN), T + 2 * MIN), { glazing: 1 / PARTS });
  const other = startStep(startStep(first, bloom, 5, T + 6 * MIN), { ...sweat, recipe: 'stew' }, 5, T + 7 * MIN);
  assert.deepEqual(other.finished, []);
});

test('forgotten soup is thrown out, and stored text cannot point off the site', () => {
  const state = startStep(null, sweat, 5, T);
  assert.ok(keptSteps(state, T + KEPT_HOURS * 60 * MIN));
  assert.equal(keptSteps(state, T + (KEPT_HOURS * 60 + 6) * MIN), null);
  assert.equal(keptSteps({ ...state, href: '//elsewhere.example/' }, T).href, '/recipes/');
  assert.equal(keptSteps({ ...state, href: 'javascript:1' }, T).href, '/recipes/');
  assert.equal(keptSteps({ running: { paint: 'neon' } }, T), null);
  assert.deepEqual(['', '0', '7.4', '9999'].map(minutesFrom), [1, 1, 7, 240]);
});

test('the soup card writes its seven steps in the order it paints them', () => {
  const page = readFileSync(new URL('../../recipes/box/index.html', import.meta.url), 'utf8');
  const [, list] = page.match(/<ol[^>]*data-recipe-steps="soup"[^>]*>([\s\S]*?)<\/ol>/);
  assert.deepEqual([...list.matchAll(/data-paint="(\w+)"/g)].map((m) => m[1]), [...PAINTS]);
  assert.match(page, /sweat aromatics,\s+bloom spices, deglaze fond, build stock, simmer until textures agree, brighten with acid/);
});

test('one pace turns both: how soon a line is charged, and how finely a step paints', () => {
  const at = (pace) => progression({ dataset: { spwProgressionPace: pace } });
  assert.equal(at('nonsense'), PACES.even);
  assert.deepEqual(['slow', 'even', 'quick'].map((pace) => chargeOf(4, at(pace).uses)), [0.25, 0.5, 1]);
  const state = startStep(null, sweat, 8, T);
  assert.deepEqual(['slow', 'even', 'quick'].map((pace) => paintNow(state, T, at(pace).parts).underpainting), [1 / 4, 1 / 8, 1 / 16]);
});
