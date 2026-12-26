import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

import { driftedPages } from '../math-plates.mjs';
import { PLATES, choose, curve, drawPlate, solution, stepGrowth, surface, traceFlow } from '../../public/js/modules/math/plates.js';

const near = (actual, expected, within = 1e-3) => assert.ok(Math.abs(actual - expected) < within, `${actual} is not ${expected}`);

test('each topic page carries its labs at rest, exactly as the script draws them', async () => {
  assert.deepEqual(await driftedPages(), [], 'run node scripts/math-plates.mjs --write');
});

test('no two drawings on a page share an id', async () => {
  for (const topic of ['calculus', 'combinatorics', 'differential-equations', 'number-theory', 'numerical-methods', 'trigonometry', 'vector-calculus']) {
    const html = await readFile(new URL(`../../topics/math/${topic}/index.html`, import.meta.url), 'utf8');
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], topic);
  }
});

test('a lab opens with its controls where the resting drawing has them', async () => {
  const labs = {
    'number-theory': ['mod-clock'],
    trigonometry: ['trig-unit-circle'],
    calculus: ['calculus-relationships', 'integration-by-parts', 'partial-derivatives'],
    'differential-equations': ['diff-eq-slope-field'],
    'vector-calculus': ['vector-field-lab'],
    'numerical-methods': ['numerical-stepping-lab'],
    combinatorics: ['lattice-paths', 'boonhonk-count'],
  };
  assert.deepEqual(Object.values(labs).flat().sort(), Object.keys(PLATES).sort());
  for (const [topic, names] of Object.entries(labs)) {
    const html = await readFile(new URL(`../../topics/math/${topic}/index.html`, import.meta.url), 'utf8');
    for (const name of names) {
      const from = html.indexOf(`data-math-visual="${name}"`);
      const controls = html.slice(from, html.indexOf('<figure', from));
      const opening = [...controls.matchAll(/<input[^>]*\bvalue="([^"]+)"|<option value="([^"]+)"[^>]*\bselected/g)].map(([, typed, picked]) => typed ?? picked);
      assert.deepEqual(opening.map(String), Object.values(PLATES[name].rest).map((value, i) => (Number(opening[i]) === value ? opening[i] : String(value))), name);
    }
  }
});

test('no lab state draws a broken number', () => {
  const extremes = {
    'mod-clock': [{ modulus: 5, multiplier: 2 }, { modulus: 18, multiplier: 17 }],
    'trig-unit-circle': [0, 90, 180, 270, 359].map((degrees) => ({ degrees })),
    'calculus-relationships': [{ x: -5 }, { x: 5 }],
    'integration-by-parts': [{ a: 1 }, { a: 6 }],
    'partial-derivatives': [{ x: -2.5, y: 2.5 }, { x: 2.5, y: -2.5 }],
    'diff-eq-slope-field': [{ y0: -2.5 }, { y0: 2.5 }],
    'vector-field-lab': ['vortex', 'source', 'sink', 'saddle'].flatMap((type) => [[0, 0], [2.8, 2.3]].map(([x, y]) => ({ type, x, y, h: 0.2, steps: 80 }))),
    'numerical-stepping-lab': [{ h: 0.1, y0: 0.1 }, { h: 2.4, y0: 4.8 }],
    'lattice-paths': [{ right: 1, up: 6 }, { right: 6, up: 6 }],
    'boonhonk-count': ['boon', 'bane', 'bone', 'bonk', 'honk'].flatMap((first) => ['boon', 'bane', 'bone', 'bonk', 'honk'].map((second) => ({ first, second }))),
  };
  for (const name of Object.keys(PLATES)) {
    for (const state of [PLATES[name].rest, ...extremes[name]]) assert.doesNotMatch(drawPlate(name, state), /NaN|Infinity|undefined/, `${name} ${JSON.stringify(state)}`);
  }
});

test('the drawings and the readouts share one piece of mathematics', () => {
  const h = 1e-5;
  for (const x of [-4, 0.3, 2.7]) {
    near((curve.height(x + h) - curve.height(x - h)) / (2 * h), curve.slope(x));
    near((curve.area(x + 0.01) - curve.area(x - 0.01)) / 0.02, curve.height(x), 1e-2);
    near((solution(x + h, 1) - solution(x - h, 1)) / (2 * h), x - solution(x, 1));
    near((surface.height(x + h, 1) - surface.height(x - h, 1)) / (2 * h), surface.alongX(x, 1));
    near((surface.height(1, x + h) - surface.height(1, x - h)) / (2 * h), surface.alongY(1, x));
  }
  assert.equal(choose(6, 3), 20);
  assert.equal(choose(12, 6), 924);
  assert.equal(stepGrowth({ h: 0.5, y0: 0.5 }).diverged, false);
  assert.equal(traceFlow({ type: 'vortex', x: 1, y: 1, h: 0.05, steps: 40 }).length, 41);
});
