#!/usr/bin/env node
/**
 * grow-lines.mjs — grow lines from a drawing along the bright threads of a picture, as SVG paths.
 *
 *   node scripts/grow-lines.mjs <plan.json> [--out=<file.svg.html>]
 *
 * The plan names, in the units of `box` ([width, height]):
 *   ground   the picture whose bright parts are followed (any image, any size; it is read at the box's shape)
 *   over     a cutout laid on top (with a clear background) and its `overAt` [x, y, width]; lines go round it
 *   starts   one [x, y] for each line; the place on the drawing it leaves from
 *   ends     one [x, y] for each line, in the same order; where a reader can go next
 *   small    how many smaller branches to add, and `apart`, the least room between their ends
 *
 * Prints one <g> for each start. The same plan always gives the same lines. Uses ImageMagick; changes no picture.
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import * as G from './lib/grow-lines.mjs';

const [file, ...rest] = process.argv.slice(2);
if (!file) { console.error('usage: grow-lines.mjs <plan.json> [--out=<file>]   (see the file header)'); process.exit(1); }
const plan = JSON.parse(readFileSync(file, 'utf8'));
const { ground, over, overAt, box: [W, H], starts, ends, small = 60, apart = 90, step = 5, widths = [3, 5, 8, 12] } = plan;
const w = Math.round(W / step), h = Math.round(H / step);
const raw = (args) => { const r = spawnSync('magick', args, { maxBuffer: 1 << 28 }); if (r.status !== 0) { console.error(String(r.stderr)); process.exit(1); } return r.stdout; };

const gray = Float32Array.from(raw([ground, '-alpha', 'off', '-resize', `${w}x${h}^`, '-gravity', 'center', '-extent', `${w}x${h}`, '-colorspace', 'Gray', '-depth', '8', 'gray:-']), (v) => v / 255);
let blocked = null;
if (over) {
  const [x, y, wide] = overAt.map((v) => Math.round(v / step));
  blocked = raw(['-size', `${w}x${h}`, 'xc:none', '(', over, '-resize', `${wide}x`, ')', '-geometry', `+${x}+${y}`, '-composite', '-alpha', 'extract', '-threshold', '40%', '-depth', '8', 'gray:-']);
}
const at = ([x, y]) => [Math.min(w - 1, Math.round(x / step)), Math.min(h - 1, Math.round(y / step))];
const ridge = G.ridges(gray, w, h), home = G.wayHome(ridge, w, h, starts.map(at), { blocked });
ends.forEach((end, n) => { const [x, y] = at(end); if (home.owner[y * w + x] !== n) console.error(`end ${n} is nearer to start ${home.owner[y * w + x]}; move one of them`); });
const twigs = G.tips(ridge, w, h, { count: small, apart: apart / step, keep: (x, y) => !blocked?.[y * w + x] && x > 2 && y > 2 && x < w - 3 && y < h - 3 });
const lines = G.strokes(home, w, [...ends.map((e) => [...at(e), 12]), ...twigs]);
const tier = (flow) => (flow >= 14 ? 3 : flow >= 12 ? 2 : flow >= 3 ? 1 : 0);
const html = starts.map((_, n) => {
  const mine = lines.filter((l) => l.owner === n);
  return `<g>${widths.map((width, t) => { const d = mine.filter((l) => tier(l.flow) === t).map((l) => G.pathOf(l.points, step)).join(''); return d && `<path stroke-width="${width}" d="${d}"/>`; }).join('')}</g>`;
}).join('\n');
const out = rest.find((a) => a.startsWith('--out='))?.slice(6);
if (out) { writeFileSync(out, `${html}\n`); console.log(`${lines.length} strokes, ${(html.length / 1024).toFixed(1)} KB → ${out}`); } else console.log(html);
