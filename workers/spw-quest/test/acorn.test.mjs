// The guide's opening: a mark on an acorn, in four pictures (src/acorn.js), and the figures its keys wear.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { ACORNS } from '../src/acorn.js';
import { OPERATORS } from '../src/guide.js';
import { STEPS } from '../src/steps.js';
import { FIGURES, figureSvg } from '../../lib/mark-figures.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';

const get = (p) => worker.fetch(new Request(`https://spw.quest${p}`, { headers: { Accept: 'text/html' } }), { ASSETS: { fetch: async () => new Response('', { status: 404 }) } });
/** Width and height of a lossy WebP, from its frame header. */
const sizeOf = (file) => {
  const bytes = readFileSync(new URL(`../assets/pictures/${file}`, import.meta.url));
  assert.equal(bytes.toString('latin1', 12, 16), 'VP8 ', file);
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff, bytes.length];
};

test('every mark has four captions: a word, the mark on it, the mark alone, the mark on another word, and each reads', () => {
  assert.deepEqual(Object.keys(ACORNS).sort(), OPERATORS.map((op) => op.name).sort());
  for (const { name, sigil } of OPERATORS) {
    const [word, marked, alone, larger] = ACORNS[name].lines;
    assert.match(word, /^[a-z]+$/, name);
    assert.ok(marked.includes(sigil) && marked.includes('acorn'), `${name}: ${marked}`);
    assert.equal(alone, sigil, name);
    assert.ok(larger.includes(sigil) && !larger.includes('acorn'), `${name}: ${larger}`);
    for (const line of [word, marked, larger]) assert.deepEqual((parse(line).diagnostics || []).filter((d) => (d.severity || 'error') === 'error'), [], line);
    assert.equal(ACORNS[name].shows.split('. ').length, 4, `${name} says what each of its four pictures shows`);
  }
});

test('every picture is there: four squares to a mark, one picture to a panel', () => {
  for (const { name } of OPERATORS) {
    const [width, height, bytes] = sizeOf(`${name}.webp`);
    assert.equal(width, 4 * height, name);
    assert.ok(bytes < 140_000, `${name} is ${bytes} bytes`);
  }
  for (const { id } of STEPS) assert.ok(sizeOf(`learn/${id}.webp`)[0] >= 900, id);
});

test('the opening works before any script: twelve keys, one pressed, each with its own story', async () => {
  const page = await (await get('/')).text();
  const keys = [...page.matchAll(/<input type="radio" name="mark" value="([a-z]+)" autocomplete="off"( checked)?>/g)];
  assert.deepEqual(keys.map((key) => key[1]), OPERATORS.map((op) => op.name));
  assert.equal(keys.filter((key) => key[2]).length, 1);
  for (const { name } of OPERATORS) {
    assert.ok(page.includes(`<div class="story" data-mark="${name}">`), name);
    assert.ok(page.includes(`.acorn:has([value="${name}"]:checked) .story[data-mark="${name}"] { display: block; }`), name);
    assert.ok(page.includes(`href="#op-${name}"`) && page.includes(`id="op-${name}"`), `${name} leads to its card`);
  }
});

test('the twelve figures stay in their box, and draw as one or two paths', () => {
  assert.deepEqual(Object.keys(FIGURES).sort(), OPERATORS.map((op) => op.name).sort());
  for (const [name, figure] of Object.entries(FIGURES)) {
    for (const [depth, path] of Object.entries(figure)) {
      assert.match(path, /^M[MLCAVHaZ0-9 .-]+$/, `${name} ${depth}`);
      // Absolute points only: an oval's own arc is relative and starts from one of these.
      for (const [, x, y] of path.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)) assert.ok(x >= -3 && x <= 103 && y >= -3 && y <= 103, `${name} ${depth}: ${x} ${y}`);
    }
    assert.match(figureSvg(name), /^<svg class="mark-figure" viewBox="0 0 100 100"[^>]*aria-hidden="true"/);
  }
  assert.equal(figureSvg('nothing'), '');
});
