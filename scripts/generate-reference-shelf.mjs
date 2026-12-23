#!/usr/bin/env node
/**
 * generate-reference-shelf.mjs — every scan and render a prompt may point at.
 *
 * Midjourney takes a picture by its address, and the address has to end in
 * .webp, .png or .jpg. This walks the .spw notes beside the pictures and keeps,
 * for each one, the largest file that qualifies, a thumb, what the note says is
 * drawn or written on it, and for a render the words it was made with. The
 * reference tray on /tools/midjourney/ reads the result.
 *
 * Only files git tracks are listed, since only those have an address. Codes that
 * belong to one account (a profile, a moodboard) are cut from the recipe words.
 *
 *   npm run image:shelf                      write public/data/reference-shelf.json
 *   npm run image:shelf -- --check           fail if it is stale; write nothing
 *   npm run image:shelf -- --cast=<file>     also carry lore.land's cast into
 *                                            public/data/lore-cast.json
 */

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readProvenance } from './lib/image-provenance-records.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = 'public/data/reference-shelf.json';
const CAST_OUT = 'public/data/lore-cast.json';
const SCANNED = /\/assets\/(?:folios|panels|primes|pads|worktable|scraps|cutouts)\//;
/* One figure on its own is the easiest thing to draw from, and a plain tile the
   easiest surface to take, so each kind opens with those. */
const FIRST = [/\/cutouts\//, /\/folios\//, /\/primes\//, /\/pads\//, /\/grounds\//, /\/illustrations\//];
const rank = (piece) => { const at = FIRST.findIndex((rule) => rule.test(piece.file)); return at < 0 ? FIRST.length : at; };
/* Bullets, link cards and the slices of a sheet are parts of a page, not references. */
const LEFT_OUT = [/\/renders\/_raw\//, /\/captures\//, /\/logo/, /\/app-icon/, /\/icon-/, /\/held-/, /\/motifs\/ornament-scaffold/, /\/dot-\d/, /og-card/, /r\dc\d/];
const TAKEN = ['webp', 'png', 'jpg', 'jpeg'];
/* Largest first. A tool sees more in a bigger picture, and `full` stays under 700 KB. */
const TIERS = ['-full', '-hero', '-display', '', '-thumb'];

const oneLine = (text) => text.replace(/\s+/g, ' ').trim();
const field = (text, name) => oneLine(new RegExp(`^\\s*${name}\\s*[:=]\\s*"([^"]*)"`, 'm').exec(text)?.[1] ?? '');
const clip = (text, most) => (text.length > most ? `${text.slice(0, most).replace(/\s+\S*$/, '')}…` : text);

/** The words a render was made with, up to its first parameter. */
export function recipeWords(prompt = '') {
  return oneLine(prompt.split(/\s--[a-z]/i)[0].replace(/https?:\/\/\S+/g, '')).replace(/[,.\s]+$/, '');
}

/** 'cutout-brain-play' → 'Brain play'. A folder's own prefix says nothing the shelf does not already say. */
export function labelFrom(stem, title = '') {
  if (title) return title;
  const words = path.posix.basename(stem).replace(/^(?:folio|panel|pad|prime|cutout|ground|scrap)-/, '').replace(/[-_]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function dimensions(text, tier) {
  const name = tier.slice(1) || 'dimensions';
  const found = new RegExp(`${name}\\s*:\\s*\\{[^}]*?width:\\s*(\\d+)[^}]*?height:\\s*(\\d+)`).exec(text)
    || /dimensions\s*:\s*\{[^}]*?width:\s*(\d+)[^}]*?height:\s*(\d+)/.exec(text);
  return found ? [Number(found[1]), Number(found[2])] : [0, 0];
}

/** One shelf entry from a note and the tracked files around it, or null when nothing beside it can be addressed. */
export function readEntry(note, text, tracked, homes = new Map()) {
  const stem = note.replace(/\.spw$/, '');
  let file = '';
  let tier = '';
  for (const candidate of TIERS) {
    const kind = TAKEN.find((extension) => tracked.has(`${stem}${candidate}.${extension}`));
    if (!kind) continue;
    file = `${stem}${candidate}.${kind}`;
    tier = candidate;
    break;
  }
  if (!file) return null;
  const thumb = ['-thumb.webp', '-display.webp', '-thumb.png'].map((end) => `${stem}${end}`).find((name) => tracked.has(name)) || file;
  const [width, height] = dimensions(text, tier);
  // How a picture was made is read from its folder or its note. A note that does not say leaves it a picture.
  const kind = SCANNED.test(`/${stem}`) ? 'scan'
    : /\/images\/renders\//.test(`/${stem}`) || readProvenance(text)?.kind === 'generated' ? 'render' : 'picture';
  const recipe = kind === 'render' ? recipeWords(field(text, 'prompt') || field(text, 'midjourney_prompt')) : '';
  const words = ['words', 'alt_text', 'description'].map((name) => field(text, name)).find((said) => said && !/^none\b/i.test(said));
  const tags = [...(/\btags\s*:\s*\[([^\]]*)\]/.exec(text)?.[1] ?? '').matchAll(/"([^"]+)"/g)]
    .map((match) => match[1]).filter((tag) => !/^(?:folio|release-|scan|display|asset)/.test(tag)).slice(0, 8);
  return {
    id: path.posix.basename(stem),
    kind,
    label: labelFrom(stem, field(text, 'title')),
    file: `/${file}`,
    thumb: `/${thumb}`,
    ...(width ? { width, height } : {}),
    ...(words ? { words: clip(words, 220) } : {}),
    ...(recipe ? { recipe: clip(recipe, 260) } : {}),
    ...(tags.length ? { tags } : {}),
    ...(homes.has(stem) ? { home: homes.get(stem) } : {}),
  };
}

export function buildShelf() {
  const tracked = new Set(execFileSync('git', ['ls-files', 'public/images'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\n').filter(Boolean));
  const tour = JSON.parse(readFileSync(path.join(ROOT, 'public/data/image-tour.json'), 'utf8'));
  const homes = new Map(tour.pieces.map((piece) => [
    piece.src.slice(1).replace(/\.[a-z]+$/i, '').replace(/-(?:thumb|display|hero|full)$/, ''), piece.href,
  ]));
  const pieces = [...tracked]
    .filter((file) => file.endsWith('.spw') && !LEFT_OUT.some((rule) => rule.test(`/${file}`)))
    .map((note) => readEntry(note, readFileSync(path.join(ROOT, note), 'utf8'), tracked, homes))
    .filter(Boolean)
    .sort((a, b) => rank(a) - rank(b) || a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
  return {
    about: 'Scans and renders a prompt can point at, each with an address an image model accepts. Written by scripts/generate-reference-shelf.mjs.',
    count: pieces.length,
    pieces,
  };
}

const COLOR_WORDS = [
  ['cream', '#f3e8d2'], ['white', '#fbfbf8'], ['pale grey', '#d5d5d2'], ['grey', '#8b8b8b'], ['charcoal', '#3c3c40'], ['ink black', '#1b1b20'],
  ['tan', '#d3ae86'], ['brown', '#8a5a32'], ['dark brown', '#4a2f20'], ['rust', '#a8481f'], ['burnt orange', '#c86d2c'], ['amber', '#d99a2b'],
  ['gold', '#c4a03a'], ['pale yellow', '#efe0a0'], ['olive', '#7a7a3a'], ['moss green', '#5f7d46'], ['pale green', '#b9d0ae'], ['deep green', '#24503a'],
  ['teal', '#1f7a78'], ['pale blue', '#b7cfe0'], ['blue', '#3f6fae'], ['navy', '#22304f'], ['violet', '#6b4a96'], ['lilac', '#bfaad4'],
  ['plum', '#5f2f52'], ['rose', '#cf7f8f'], ['pink', '#efc0c8'], ['red', '#b3262e'], ['maroon', '#6a1f2a'],
];

function oklab(hex) {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** An image model follows "burnt orange" more surely than "#c86d2c". */
export function colorWord(hex) {
  const at = oklab(hex);
  const far = (other) => oklab(other).reduce((sum, value, index) => sum + ((value - at[index]) * (index ? 1.6 : 1)) ** 2, 0);
  return COLOR_WORDS.reduce((best, word) => (far(word[1]) < far(best[1]) ? word : best))[0];
}

/** lore.land publishes its cast for others to build from; this keeps what a picture needs. */
export function carryCast(source) {
  const people = Array.isArray(source.characters) ? source.characters : Object.values(source.characters || {});
  return {
    about: 'The cast of lore.land as a picture needs it: who they are, how they carry themselves and their colors. Carried from the world data lore.land publishes.',
    from: 'https://lore.land/characters/',
    count: people.length,
    cast: people.map(({ id, name, line, traits = [], palette = {}, href = '' }) => ({
      id, name, line, traits,
      colors: [...new Set(['a', 'b', 'accent'].map((key) => palette[key]).filter(Boolean).map(colorWord))],
      home: href ? new URL(href, 'https://lore.land/').href : 'https://lore.land/characters/',
    })),
  };
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1]);
if (isMain) {
  const shelf = buildShelf();
  const next = `${JSON.stringify(shelf, null, 1)}\n`;
  const target = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) {
    if (!existsSync(target) || readFileSync(target, 'utf8') !== next) {
      console.error(`[image:shelf] ${OUT} is stale; run npm run image:shelf`);
      process.exitCode = 1;
    } else console.log(`[image:shelf] ${shelf.count} pictures, current`);
  } else {
    writeFileSync(target, next);
    const kinds = shelf.pieces.reduce((all, { kind }) => ({ ...all, [kind]: (all[kind] || 0) + 1 }), {});
    console.log(`[image:shelf] ${shelf.count} pictures: ${Object.entries(kinds).map(([kind, count]) => `${count} ${kind}s`).join(', ')}`);
    const cast = process.argv.find((argument) => argument.startsWith('--cast='))?.slice(7);
    if (cast) {
      const carried = carryCast(JSON.parse(readFileSync(cast, 'utf8')));
      writeFileSync(path.join(ROOT, CAST_OUT), `${JSON.stringify(carried, null, 1)}\n`);
      console.log(`[image:shelf] carried ${carried.count} of the cast to ${CAST_OUT}`);
    }
  }
}
