// The set's text size (workers/lib/text-scale.js): spwashi.com's pinch and ladder, on every page of every unit that carries it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TEXT_KEY, TEXT_STEPS } from '../../lib/text-scale.js';
import { peerScriptPath } from '../../lib/peer-kit.js';
import path from 'node:path';
import { ROOT, carriers, pagesOf } from './carriers.mjs';

const read = (rel) => readFileSync(new URL(rel, import.meta.url), 'utf8');

test('the ladder is spwashi.com\'s, and the head and the styles name every step of it', () => {
  const site = /FONT_SCALE_STEPS = Object\.freeze\((\[[^\]]+\])\)/.exec(read('../../../public/js/runtime/attention/shared.js'));
  assert.deepEqual(TEXT_STEPS, JSON.parse(site[1].replace(/'/g, '"')));
  const head = read('../../lib/text-scale-head.js');
  const css = read('../../lib/text-scale.css');
  for (const step of TEXT_STEPS.filter((s) => s !== '100')) {
    assert.ok(head.includes(`"${step}"`), `the head keeps ${step}`);
    assert.ok(css.includes(`html[data-text-scale="${step}"] { font-size: ${step}%; --text-scale: ${Number(step) / 100}; }`), `the styles size ${step}`);
  }
  assert.ok(head.includes(JSON.stringify(TEXT_KEY)), 'the head reads where the step is kept');
});

test('each unit that carries the text size sets it before the body paints, on every page, and names the gesture it binds', () => {
  const pinch = peerScriptPath('pinch-text-scale');
  assert.match(pinch, /^\/peer\/pinch-text-scale\.[0-9a-f]{10}\.js$/);
  const units = carriers('text-scale-head.js');
  assert.ok(units.length >= 3, `${units.length} units carry the text size`);
  for (const { unit } of units) {
    assert.ok(existsSync(path.join(ROOT, unit.dir, 'assets', pinch)), `${unit.id} carries ${pinch}`);
    for (const page of pagesOf(unit)) {
      assert.ok(page.text.includes(`<link rel="modulepreload" id="text-pinch" href="${pinch}">`), `${unit.id}/${page.rel} names ${pinch}`);
      const head = page.text.indexOf('/text-scale-head.js');
      assert.ok(head > -1 && head < page.text.indexOf('<body'), `${unit.id}/${page.rel} sets the kept size before the body paints`);
    }
  }
});
