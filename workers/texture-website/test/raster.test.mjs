import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MATERIALS } from '../src/vocabulary.js';
import { materialPng, TILE } from '../src/raster.js';
import { indexes, sameImage } from './png.mjs';

for (const slug of ['terrazzo', 'salt-bloom', 'ink-tide', 'caustic-ripples']) {
  test(`${slug} is deterministic and its wrapped edges stay continuous`, () => {
    const material = MATERIALS.find((item) => item.slug === slug);
    assert.ok(material);
    const output = materialPng(material);
    assert.ok(sameImage(output, readFileSync(new URL(`../assets/${slug}.png`, import.meta.url))), `${slug}.png holds the image raster.js draws`);
    const pixel = indexes(output, TILE);
    let seam = 0;
    let interior = 0;
    for (let i = 0; i < TILE; i += 1) {
      seam += Math.abs(pixel(0, i) - pixel(TILE - 1, i)) + Math.abs(pixel(i, 0) - pixel(i, TILE - 1));
      interior += Math.abs(pixel(0, i) - pixel(1, i)) + Math.abs(pixel(i, 0) - pixel(i, 1));
    }
    assert.ok(seam <= interior * 2 + TILE * 0.3, 'the wrap does not introduce a hard edge');
  });
}
