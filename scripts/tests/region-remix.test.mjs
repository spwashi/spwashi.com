import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blank } from '../lib/render-cuts.mjs';
import { formats, remixFrame, cutCorner, SLICE } from '../remix-region-frames.mjs';

const pic = blank(64, 64);
for (let y = 0; y < pic.h; y++) for (let x = 0; x < pic.w; x++) {
  const i = (y * pic.w + x) * 3;
  pic.px[i] = x / pic.w;
  pic.px[i + 1] = y / pic.h;
  pic.px[i + 2] = .4 + .3 * Math.sin((x + y) / 4);
}
const alpha = (data, w, x, y) => data[(y * w + x) * 4 + 3];

test('every regional ratio preserves the same fully clear reading field', () => {
  for (const [w, h] of Object.values(formats)) {
    const data = remixFrame(pic, 'rings', w, h);
    assert.equal(data.length, w * h * 4);
    assert.equal(alpha(data, w, Math.floor(w / 2), 4), 255);
    for (let y = SLICE; y < h - SLICE; y++) {
      for (let x = SLICE; x < w - SLICE; x++) assert.equal(alpha(data, w, x, y), 0);
    }
  }
});

test('each material is deterministic and contributes distinct edge geometry', () => {
  const [w, h] = formats.pocket;
  const seen = [];
  for (const kind of ['rings', 'cells', 'nacre', 'husk', 'gall', 'wing']) {
    const result = remixFrame(pic, kind, w, h);
    assert.deepEqual(result, remixFrame(pic, kind, w, h));
    for (const prior of seen) assert.notDeepEqual(result, prior);
    seen.push(result);
  }
});

test('the opening and closing corner preserve alpha and taper along the arms', () => {
  const [w, h] = formats.fold;
  const print = remixFrame(pic, 'nacre', w, h);
  const opening = cutCorner(print, w, h);
  const closing = cutCorner(print, w, h, true);
  assert.equal(opening.length, 192 * 192 * 4);
  assert.ok(alpha(opening, 192, 20, 4) > 200);
  assert.equal(alpha(opening, 192, 191, 4), 0);
  assert.ok(alpha(closing, 192, 170, 187) > 200);
  assert.equal(alpha(closing, 192, 0, 187), 0);
});
