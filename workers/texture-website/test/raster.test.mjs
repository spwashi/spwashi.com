import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { MATERIALS } from '../src/vocabulary.js';
import { materialPng, TILE } from '../src/raster.js';

function indexes(png) {
  const idat = [];
  for (let offset = 8; offset < png.length;) {
    const length = png.readUInt32BE(offset);
    if (png.toString('ascii', offset + 4, offset + 8) === 'IDAT') {
      idat.push(png.subarray(offset + 8, offset + 8 + length));
    }
    offset += length + 12;
  }
  const rows = inflateSync(Buffer.concat(idat));
  const stride = 1 + TILE / 2;
  return (x, y) => {
    const byte = rows[y * stride + 1 + Math.floor(x / 2)];
    return x % 2 ? byte & 15 : byte >> 4;
  };
}

for (const slug of ['terrazzo', 'salt-bloom', 'ink-tide', 'caustic-ripples']) {
  test(`${slug} is deterministic and its wrapped edges stay continuous`, () => {
    const material = MATERIALS.find((item) => item.slug === slug);
    assert.ok(material);
    const output = materialPng(material);
    assert.deepEqual(output, readFileSync(new URL(`../assets/${slug}.png`, import.meta.url)));
    const pixel = indexes(output);
    let seam = 0;
    let interior = 0;
    for (let i = 0; i < TILE; i += 1) {
      seam += Math.abs(pixel(0, i) - pixel(TILE - 1, i)) + Math.abs(pixel(i, 0) - pixel(i, TILE - 1));
      interior += Math.abs(pixel(0, i) - pixel(1, i)) + Math.abs(pixel(i, 0) - pixel(i, 1));
    }
    assert.ok(seam <= interior * 2 + TILE * 0.3, 'the wrap does not introduce a hard edge');
  });
}
