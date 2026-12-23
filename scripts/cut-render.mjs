#!/usr/bin/env node
/**
 * cut-render.mjs — cut one render into a part a page can use.
 *
 *   node scripts/cut-render.mjs tile    <image> <out.webp> [--size=640] [--keep=0.15] [--share=0.24] [--quality=62]
 *   node scripts/cut-render.mjs frame   <image> <out dir>  --rows=from,to [--name=stage] [--size=1232]
 *   node scripts/cut-render.mjs sticker <image> <out dir>  [--name=parcel] [--size=420] [--least=0.004] [--near= --far= --light=] [--box=x,y,w,h]
 *   node scripts/cut-render.mjs pigment <image> [--n=6]
 *
 * tile     the picture meets itself on every side; prints how visible the join is (1 is invisible)
 * frame    a head, a stretch that repeats and a foot, so a painted frame stands any height
 * sticker  parts each figure from a plain ground and saves it with a clear background
 * pigment  names the colors the picture is mostly made of, in oklch
 *
 * Sources are read and never changed. Uses ImageMagick and cwebp, already here.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import * as C from './lib/render-cuts.mjs';

const [mode, src, out, ...rest] = process.argv.slice(2);
const flag = (name, otherwise) => { const hit = [out, ...rest].find((a) => a?.startsWith(`--${name}=`)); return hit ? hit.slice(name.length + 3) : otherwise; };
const usage = 'usage: cut-render.mjs tile|frame|sticker|pigment <image> <out> [--options]   (see the file header)';
if (!mode || !src || !['tile', 'frame', 'sticker', 'pigment'].includes(mode)) { console.error(usage); process.exit(1); }

const magick = (args, input) => {
  const r = spawnSync('magick', args, { input, maxBuffer: 1 << 29 });
  if (r.status !== 0) { console.error(String(r.stderr || r.error).trim()); process.exit(1); }
  return r.stdout;
};
const read = (file, size, box) => {
  const cropping = box ? ['-crop', `${box[2]}x${box[3]}+${box[0]}+${box[1]}`, '+repage'] : [];
  const sizing = size ? ['-resize', `${size}x${size}>`] : [];
  const args = [file, '-auto-orient', '-alpha', 'off', '-colorspace', 'sRGB', ...cropping, ...sizing];
  const [w, h] = String(magick([...args, '-format', '%w %h', 'info:'])).trim().split(/\s+/).map(Number);
  const raw = magick([...args, '-depth', '8', 'rgb:-']);
  return { w, h, px: Float32Array.from(raw, (v) => v / 255) };
};
const write = (pic, file, quality, alpha = null) => {
  mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const bands = alpha ? 4 : 3, buf = Buffer.alloc(pic.w * pic.h * bands);
  for (let i = 0; i < pic.w * pic.h; i += 1) {
    for (let c = 0; c < 3; c += 1) buf[i * bands + c] = Math.round(Math.min(1, Math.max(0, pic.px[i * 3 + c])) * 255);
    if (alpha) buf[i * 4 + 3] = Math.round(alpha[i] * 255);
  }
  const png = magick(['-size', `${pic.w}x${pic.h}`, '-depth', '8', alpha ? 'rgba:-' : 'rgb:-', 'png:-'], buf);
  if (file.endsWith('.webp')) {
    const r = spawnSync('cwebp', ['-quiet', '-metadata', 'none', '-q', String(quality), '-m', '6', '-alpha_q', '85', '-o', file, '--', '-'], { input: png });
    if (r.status !== 0) { console.error(String(r.stderr)); process.exit(1); }
  } else magick(['png:-', file], png);
};
const say = (c) => `oklch(${c.L.toFixed(3)} ${c.C.toFixed(3)} ${c.h.toFixed(0)}) ${(c.share * 100).toFixed(0)}%`;

if (mode === 'pigment') {
  for (const c of C.pigments(read(src, 420), Number(flag('n', 6)))) console.log(say(c));
} else if (mode === 'tile') {
  const share = Number(flag('share', 0.24)), size = Number(flag('size', 640));
  const got = C.tile(C.even(read(src, Math.round(size / (1 - share))), Number(flag('keep', 0.15))), share);
  write(got, out, Number(flag('quality', 62)));
  console.log(`${out}  ${got.w}x${got.h}  join ${C.seam(got).toFixed(2)}  ${C.pigments(got, 4).map(say).join(' · ')}`);
} else if (mode === 'frame') {
  const pic = C.evenMiddle(read(src, Number(flag('size', 0)) || null));
  const [from, to] = flag('rows', '').split(',').map((v) => Math.round(Number(v) < 1 ? Number(v) * pic.h : Number(v)));
  if (!(from > 0 && to > from && to < pic.h)) { console.error('frame needs --rows=from,to: two rows in the plain part of the sides (pixels, or shares of the height)'); process.exit(1); }
  const got = C.grow(pic, from, to, Number(flag('share', 0.34)));
  for (const [part, cut] of Object.entries(got)) { const file = path.join(out, `${flag('name', 'frame')}-${part}.webp`); write(cut, file, Number(flag('quality', 72))); console.log(`${file}  ${cut.w}x${cut.h}`); }
} else {
  const box = flag('box', '') ? flag('box').split(',').map(Number) : null;
  const pic = read(src, null, box);
  const opts = { near: Number(flag('near', 0.045)), far: Number(flag('far', 0.075)), light: Number(flag('light', 0.3)), seeds: flag('seeds', '') ? flag('seeds').split(';').map((s) => s.split(',').map(Number)) : [] };
  const alpha = C.fill(C.lift(pic, opts), pic.w, pic.h);
  const { label, boxes } = C.pieces(alpha, pic.w, pic.h, { least: Number(flag('least', 0.004)), join: Number(flag('join', 0)) });
  // Read them the way a page is read: rows first, then left to right.
  const tall = Math.max(1, ...boxes.map((b) => b.h)) * 0.6;
  boxes.sort((a, b) => (Math.abs(a.y + a.h / 2 - b.y - b.h / 2) > tall ? a.y - b.y : a.x - b.x));
  const size = Number(flag('size', 420)), name = flag('name', path.basename(src).slice(0, 24));
  boxes.forEach((b, n) => {
    const pad = 3, x = Math.max(0, b.x - pad), y = Math.max(0, b.y - pad), w = Math.min(pic.w - x, b.w + 2 * pad), h = Math.min(pic.h - y, b.h + 2 * pad);
    const part = C.crop(pic, x, y, w, h), a = new Float32Array(w * h);
    for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) { const at = (y + j) * pic.w + x + i; a[j * w + i] = label[at] === b.id || (!label[at] && alpha[at] > 0) ? alpha[at] : 0; }
    const full = path.join(out, `${name}-${n + 1}.png`); write(part, full, 90, a);
    const small = full.replace(/\.png$/, '.webp'); const png = magick([full, '-resize', `${size}x${size}>`, 'png:-']);
    spawnSync('cwebp', ['-quiet', '-metadata', 'none', '-q', flag('quality', '74'), '-m', '6', '-alpha_q', '85', '-o', small, '--', '-'], { input: png });
    spawnSync('rm', [full]);
    console.log(`${small}  ${w}x${h}`);
  });
}
