import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../lib/grow-lines.mjs';

const w = 60, h = 60;
/** A dark field with a bright bent road from the top to the bottom. */
const field = () => { const g = new Float32Array(w * h).fill(0.1); for (let y = 0; y < h; y += 1) g[y * w + (y < 30 ? 15 : 40)] = 1; for (let x = 15; x <= 40; x += 1) g[30 * w + x] = 1; return g; };
const trail = (home, x, y) => { const got = []; for (let i = y * w + x; i >= 0; i = home.back[i]) got.push([i % w, (i / w) | 0]); return got; };

test('a line keeps to the bright road and goes round the straight way', () => {
  const home = G.wayHome(G.ridges(field(), w, h), w, h, [[15, 0]]);
  const way = trail(home, 40, 59), on = way.filter(([x, y]) => (y < 30 ? x === 15 : x === 40) || y === 30);
  assert.deepEqual(way.at(-1), [15, 0]);
  assert.ok(on.length / way.length > 0.9, `${on.length} of ${way.length} on the road`);
});

test('every place on the way home belongs to the start it leads to', () => {
  const starts = [[5, 5], [30, 5], [55, 5]], home = G.wayHome(G.ridges(field(), w, h), w, h, starts);
  for (const [x, y] of [[3, 55], [30, 58], [58, 40], [20, 31]]) {
    const n = home.owner[y * w + x], way = trail(home, x, y);
    assert.deepEqual(way.at(-1), starts[n]);
    assert.ok(way.every(([a, b]) => home.owner[b * w + a] === n));
  }
});

test('no line enters what is laid on top', () => {
  const blocked = new Uint8Array(w * h); for (let x = 0; x < 50; x += 1) for (let y = 20; y < 24; y += 1) blocked[y * w + x] = 255;
  const home = G.wayHome(G.ridges(field(), w, h), w, h, [[15, 0]], { blocked });
  assert.ok(trail(home, 5, 50).every(([x, y]) => !blocked[y * w + x]));
});

test('strokes part at the forks and the trunk carries both lines', () => {
  const home = G.wayHome(new Float32Array(w * h), w, h, [[30, 0]]);
  const got = G.strokes(home, w, [[30, 40, 1], [30, 20, 1]]);
  assert.equal(Math.max(...got.map((s) => s.flow)), 2);
  assert.ok(got.every((s) => s.owner === 0 && s.points.length >= 2));
});

test('tips keep their distance and a path starts and ends where its line does', () => {
  const got = G.tips(G.ridges(field(), w, h), w, h, { count: 9, apart: 10 });
  got.forEach(([a, b], i) => got.slice(i + 1).forEach(([x, y]) => assert.ok((a - x) ** 2 + (b - y) ** 2 >= 100)));
  const d = G.pathOf([[0, 0], [1, 1], [2, 2], [2, 9], [8, 9]], 5);
  assert.match(d, /^M0 0/); assert.match(d, /40 45$/);
});
