#!/usr/bin/env node
/**
 * The topic labs' drawings live once: the math ones in public/js/modules/math/plates.js,
 * the three about reading numbers in public/js/modules/topics/number-plates.js.
 * The pages carry each one at rest so a reader has it before any script runs.
 *
 *   node scripts/math-plates.mjs           says which pages have drifted
 *   node scripts/math-plates.mjs --write   draws them again
 */
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BOOKS = await Promise.all(['math/plates.js', 'topics/number-plates.js'].map((file) => import(new URL(`../public/js/modules/${file}`, import.meta.url))));
const TOPICS = ['topics/math', 'topics/software'];

const LAB = /data-math-visual="([^"]+)"[\s\S]*?(<svg\b[^>]*>)([\s\S]*?)(\n[ \t]*<\/svg>)/g;
const NAMED = /^([\s\S]*?<\/desc>)?/;

/** Give one page's labs their resting drawings back. Returns the page as it should read. */
export const atRest = (html) => html.replace(LAB, (whole, name, open, inner, close) => {
  const book = BOOKS.find(({ PLATES }) => PLATES[name]);
  if (!book) return whole;
  const indent = (close.match(/[ \t]*(?=<\/svg>)/)?.[0] ?? '') + '    ';
  const drawing = book.drawPlate(name).split('\n').map((row) => `${indent}${row}`).join('\n');
  return whole.replace(`${open}${inner}${close}`, () => `${open}${inner.match(NAMED)[0].trimEnd()}\n${drawing}${close}`);
});

export async function driftedPages({ write = false } = {}) {
  const drifted = [];
  const rooms = await Promise.all(TOPICS.map(async (topic) => (await readdir(path.join(ROOT, topic), { withFileTypes: true }))
    .filter((entry) => entry.isDirectory()).map(({ name }) => path.join(topic, name, 'index.html'))));
  for (const file of rooms.flat()) {
    const html = await readFile(path.join(ROOT, file), 'utf8').catch(() => '');
    const drawn = atRest(html);
    if (drawn === html) continue;
    drifted.push(file);
    if (write) await writeFile(path.join(ROOT, file), drawn);
  }
  return drifted;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const write = process.argv.includes('--write');
  const drifted = await driftedPages({ write });
  console.log(drifted.length ? `${write ? 'drew again' : 'drifted from its drawings'}: ${drifted.join(', ')}` : 'topic plates: every page matches its drawings');
  if (drifted.length && !write) process.exitCode = 1;
}
