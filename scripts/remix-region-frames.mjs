#!/usr/bin/env node
/**
 * Compose December Midjourney studies into transparent, deterministic rims.
 *   node scripts/remix-region-frames.mjs [directory containing seed archives]
 *
 * Each print has the same 72-pixel slicing boundary and a clear center.
 * CSS can paint it as a border image on a tall region without stretching a
 * corner. The source masters stay in their original archives.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { even, tile, seam, pigments } from './lib/render-cuts.mjs';

export const SLICE = 72;
export const formats = Object.freeze({
  pocket: [480, 600],
  fold: [640, 480],
  broadsheet: [960, 540],
  ribbon: [960, 320]
});

const families = {
  rings: { archive: 'seed - What settles.zip', key: '12371d3f-2691-4dcb-bfdb-c8dc0497d530_2.png', title: 'Precipitate rings', ink: [0.91, 0.66, 0.27], owner: 'home, return', shape: 'Concentric arcs with gold breaks at a turn.' },
  cells: { archive: 'seed - What settles.zip', key: 'd5aa640d-d0ab-464c-a261-21137c236068_2.png', title: 'Cellular light', ink: [0.69, 0.86, 0.72], owner: 'topic hubs, comparison', shape: 'Staggered hexagonal seams across a dark cellular ground.' },
  nacre: { archive: 'seed - Living materials.zip', key: 'e33b7d88-7242-47f8-abb8-1395eeee8cbc_1.png', title: 'Nacre laminae', ink: [0.82, 0.81, 0.95], owner: 'design, composition', shape: 'Curved layers with alternating bands of pearly light.' },
  husk: { archive: 'seed - Trades and wraps.zip', key: '3a5655b6-05a5-4081-8fd2-8b01c367a128_0.png', title: 'Husk folds', ink: [0.90, 0.74, 0.40], owner: 'recipes, ordered practice', shape: 'Mirrored diagonal ribs form a succession of folds.' },
  gall: { archive: 'seed - Living materials.zip', key: '9ade1cd1-9a66-4111-a55d-a587043dbd35_1.png', title: 'Gall chambers', ink: [0.86, 0.65, 0.33], owner: 'RPG Wednesday, consequences', shape: 'Staggered circular cavities gather toward the corners.' },
  wing: { archive: 'seed - Living materials.zip', key: 'd2597cb6-8a65-4aad-b211-ef24dc53a47c_3.png', title: 'Wing venation', ink: [0.77, 0.89, 0.68], owner: 'software, inspectable relations', shape: 'Angular fans and narrow veins mark a boundary.' }
};

const clamp = (x) => Math.max(0, Math.min(1, x));
const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const wrap = (x, n) => ((x % n) + n) % n;
const pulse = (x, period, width) => 1 - smooth(0, width, Math.abs(wrap(x + period / 2, period) - period / 2));

function sample(pic, u, v, channel) {
  const a = wrap(u, pic.w), b = wrap(v, pic.h);
  const x = Math.floor(a), y = Math.floor(b);
  const X = (x + 1) % pic.w, Y = (y + 1) % pic.h;
  const fx = a - x, fy = b - y;
  const at = (i, j) => pic.px[(j * pic.w + i) * 3 + channel];
  return (at(x, y) * (1 - fx) + at(X, y) * fx) * (1 - fy)
    + (at(x, Y) * (1 - fx) + at(X, Y) * fx) * fy;
}

function edgeAt(x, y, w, h) {
  const d = Math.min(x, y, w - 1 - x, h - 1 - y);
  if (d === y) return { d, s: x, length: w, face: 0 };
  if (d === w - 1 - x) return { d, s: y, length: h, face: 1 };
  if (d === h - 1 - y) return { d, s: w - 1 - x, length: w, face: 2 };
  return { d, s: h - 1 - y, length: h, face: 3 };
}

// The rim is a spatial projection of a material study, with one lamp. A
// different aspect changes the path length and number of cells, not the seed.
function motif(kind, s, d, turn, face) {
  const r = Math.hypot(turn * .68, d + 8);
  const wave = Math.sin(s / 37 + face * 1.4);
  if (kind === 'rings') {
    return { u: s * 1.4 + 21 * Math.sin(r / 20), v: d * 3 + r * 1.1,
      edge: 5 * Math.sin(r / 12) + 3 * wave, highlight: pulse(r, 14, 1.8) };
  }
  if (kind === 'cells') {
    const row = Math.round(d / 17), dx = wrap(s + (row % 2) * 11 + 11, 22) - 11, dy = d - row * 17;
    const hex = Math.max(Math.abs(dx), Math.abs(dx * .5 + dy * .866), Math.abs(dx * .5 - dy * .866));
    return { u: s * 1.35 + row * 7, v: d * 1.7 + 10 * wave, edge: 3 * wave + (row % 2) * 4,
      highlight: 1 - smooth(0, 2.4, Math.abs(hex - 10)) };
  }
  if (kind === 'nacre') {
    const phase = d + 9 * Math.sin(s / 58) + 5 * Math.cos(r / 19);
    return { u: s * 1.1 + phase * .6, v: phase * 4, edge: 9 * Math.sin(s / 49) + 3 * wave,
      highlight: pulse(phase, 12.5, 1.7) * .75 + .15 * Math.cos(s / 24) };
  }
  if (kind === 'husk') {
    const fold = wrap(s, 38), angle = Math.floor(s / 38) % 2 ? -1 : 1;
    const crease = d + angle * fold * .48;
    return { u: fold * 3 + d * 1.25, v: crease * 3 + face * 19, edge: 5 * (1 - Math.abs(2 * fold / 38 - 1)) + 2 * wave,
      highlight: pulse(crease, 13, 1.2) };
  }
  if (kind === 'gall') {
    const row = Math.round(d / 24);
    const radius = Math.hypot(wrap(s + row * 16 + 17, 34) - 17, d - row * 24);
    return { u: s * 1.7 + 7 * Math.sin(radius / 3), v: d * 2.2 + row * 18, edge: 7 * Math.cos(s / 19),
      highlight: pulse(radius + 2, 14, 2.1) };
  }
  const theta = Math.atan2(d + 8, turn + 8);
  const rib = theta * 65 + d * .6;
  return { u: s * 1.25 + 14 * Math.sin(rib / 7), v: r * 2 + d,
    edge: 6 * Math.sin(s / 32) + 3 * Math.sin(rib / 5), highlight: pulse(rib, 8, 1.3) };
}

export function remixFrame(pic, kind, w, h, ink = families[kind]?.ink) {
  if (!families[kind] || w <= SLICE * 2 || h <= SLICE * 2) throw new RangeError('Unknown family or insufficient clear field');
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const { d, s, length, face } = edgeAt(x, y, w, h);
      if (d >= SLICE) continue;
      const turn = Math.min(s, length - 1 - s);
      const corner = Math.exp(-((turn / 53) ** 2));
      const field = motif(kind, s, d, turn, face);
      const thickness = 25 + corner * 34 + field.edge;
      const radius = 6;
      const rounded = Math.hypot(Math.max(0, radius - Math.min(x, w - 1 - x)), Math.max(0, radius - Math.min(y, h - 1 - y)));
      const outer = 1 - smooth(radius - 1, radius + .6, rounded);
      const alpha = outer * (1 - smooth(thickness - 6, thickness + 1, d));
      if (alpha <= 0) continue;
      const light = clamp(1 - .72 * x / w - .64 * y / h);
      const glint = clamp(field.highlight) * (.22 + .16 * light) + pulse(d - 3 - corner * 4, 19, 1.1) * .16;
      const shade = .83 + .17 * light;
      const at = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const raw = sample(pic, field.u + face * 49, field.v + face * 28, c);
        const deep = raw * shade * (0.88 + .12 * Math.cos(d * .27));
        rgba[at + c] = Math.round(clamp(deep * (1 - glint) + ink[c] * glint) * 255);
      }
      rgba[at + 3] = Math.round(alpha * 255);
    }
  }
  return rgba;
}

// A corner can be reused without a continuous frame. Fade both arms before
// the crop ends, so it belongs beside a paragraph or a short card.
export function cutCorner(frame, w, h, end = false, size = 192) {
  const result = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const sx = end ? w - size + x : x;
    const sy = end ? h - size + y : y;
    const from = (sy * w + sx) * 4;
    const to = (y * size + x) * 4;
    const along = end ? Math.max(size - 1 - x, size - 1 - y) : Math.max(x, y);
    result[to] = frame[from];
    result[to + 1] = frame[from + 1];
    result[to + 2] = frame[from + 2];
    result[to + 3] = Math.round(frame[from + 3] * (1 - smooth(size * .47, size - 2, along)));
  }
  return result;
}

function command(name, args, input) {
  const run = spawnSync(name, args, { input, maxBuffer: 128 * 1024 * 1024 });
  if (run.status !== 0) throw new Error(String(run.stderr || run.error || name));
  return run.stdout;
}

function readSource(folder, spec) {
  const archive = join(folder, spec.archive);
  const name = execFileSync('unzip', ['-Z1', archive], { encoding: 'utf8' }).split('\n').find((line) => line.endsWith(spec.key));
  if (!name) throw new Error('Missing source: ' + spec.key);
  const png = execFileSync('unzip', ['-p', archive, name], { maxBuffer: 128 * 1024 * 1024 });
  const args = ['png:-', '-auto-orient', '-alpha', 'off', '-colorspace', 'sRGB', '-resize', '384x384>'];
  const [w, h] = String(command('magick', [...args, '-format', '%w %h', 'info:'], png)).trim().split(' ').map(Number);
  const rgb = command('magick', [...args, '-depth', '8', 'rgb:-'], png);
  return { name, pic: { w, h, px: Float32Array.from(rgb, v => v / 255) } };
}

function saveWebp(data, w, h, dest) {
  const png = command('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', 'png:-'], data);
  command('cwebp', ['-quiet', '-metadata', 'none', '-q', '74', '-m', '6', '-alpha_q', '90', '-o', dest, '--', '-'], png);
}

function main(folder) {
  const dir = 'public/images/assets/motifs';
  mkdirSync(dir, { recursive: true });
  for (const [kind, spec] of Object.entries(families)) {
    const source = readSource(folder, spec);
    const texture = tile(even(source.pic, .55), .18);
    const stems = [];
    const variants = [];
    for (const [format, [w, h]] of Object.entries(formats)) {
      const stem = `regional-remix-${kind}-${format}`;
      const dest = join(dir, stem + '.webp');
      saveWebp(remixFrame(texture, kind, w, h), w, h, dest);
      stems.push('"' + stem + '"');
      variants.push(`    { tier: "${format}", size: "${w}x${h}", format: "webp", bytes: ${statSync(dest).size} }`);
      console.log(dest, w, h, statSync(dest).size);
    }
    const [foldW, foldH] = formats.fold;
    const frame = remixFrame(texture, kind, foldW, foldH);
    for (const [position, end] of [['opening', false], ['closing', true]]) {
      const stem = `regional-remix-${kind}-${position}`;
      const dest = join(dir, stem + '.webp');
      saveWebp(cutCorner(frame, foldW, foldH, end), 192, 192, dest);
      stems.push('"' + stem + '"');
      variants.push(`    { tier: "${position}", size: "192x192", format: "webp", bytes: ${statSync(dest).size} }`);
      console.log(dest, 192, 192, statSync(dest).size);
    }
    const colors = pigments(texture, 4).map(p => `oklch(${p.L.toFixed(3)} ${p.C.toFixed(3)} ${p.h.toFixed(0)})`).join(' · ');
    writeFileSync(join(dir, `regional-remix-${kind}.spw`), `#>asset_metadata\n#:layer #!design\n\n^"spirit"{\n  name: "regional-remix-${kind}"\n  title: "${spec.title}"\n  description: "${spec.shape}"\n}\n\n^"provenance"{\n  generator: "Midjourney, algorithmic remix"\n  source: "${source.name}"\n  collection: "${spec.archive}"\n  method: "Seam-cut texture, edge coordinates, analytic material mask, directional light"\n  script: ~"../../../../scripts/remix-region-frames.mjs"\n  imported_on: "2026-12-22"\n}\n\n^"usage"{\n  surface: "motifs"\n  role: "regional-frame-edge"\n  region: "${spec.owner}"\n  atlas: ~"../../../../design/components/index.html"\n  slice: ${SLICE}\n  pigments: "${colors}"\n  files: #[${stems.join(', ')}][reg=set]\n}\n\n^"optimization"{\n  variants: [\n${variants.join(',\n')}\n  ]\n}\n`);
    console.log(kind, 'source seam ratio', seam(texture).toFixed(3));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main(process.argv[2] || join(homedir(), 'Downloads'));
}
