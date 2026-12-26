#!/usr/bin/env node
/**
 * wonder-doors.json — every door on the site, as one deck.
 *
 * Read from the pages, never written by hand. A page's first three doors are
 * its row; the rest wait in <template class="wonder-doors__more">. The module
 * modules/home/door-turn.js deals from this file by the day. A door that
 * belongs to a time of year says so, data-door-days="12-01/01-06", and leads
 * while it lasts.
 *
 *   npm run wonder:doors             write public/data/wonder-doors.json
 *   npm run wonder:doors -- --check  exit 1 when it is stale
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = 'public/data/wonder-doors.json';
export const DOOR = /<details class="wonder-door"(?: data-door-days="([^"]*)")?>([\s\S]*?)<\/details>/g;
export const DOOR_PAGES = ['', 'about/', 'topics/', 'play/', 'design/folios/', 'services/', 'now/', 'settings/', 'recipes/'];
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&nbsp;': ' ' };

export const plain = (html) => html
  .replace(/<!--[\s\S]*?-->|<[^>]+>/g, '')
  .replace(/&(?:amp|lt|gt|quot|#39|rsquo|nbsp);/g, (entity) => ENTITIES[entity])
  .replace(/\s+/g, ' ')
  .trim();

export function readDoors(page) {
  const html = readFileSync(path.join(ROOT, `${page}index.html`), 'utf8');
  return [...html.matchAll(DOOR)].map(([, days, door]) => {
    const img = door.match(/<img [^>]*>/)?.[0] ?? '';
    const attr = (name) => img.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
    const way = door.match(/wonder-door__way" href="([^"]+)">Go in: ([\s\S]*?)<\/a>/);
    return {
      page: `/${page}`,
      days,
      question: plain(door.match(/wonder-door__question">([\s\S]*?)<\/span>/)?.[1] ?? ''),
      answer: plain(door.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)?.[1] ?? ''),
      href: way?.[1] ?? '',
      name: plain(way?.[2] ?? ''),
      picture: {
        base: attr('src')?.match(/assets\/(.+)-display\.webp$/)?.[1] ?? '',
        width: Number(attr('width')),
        height: Number(attr('height')),
        thumb: Number(attr('srcset')?.match(/-thumb\.webp (\d+)w/)?.[1]) || undefined,
        avif: /type="image\/avif"/.test(door) || undefined,
        look: attr('style')?.match(/--door-look:([^;]+)/)?.[1],
      },
    };
  });
}

export const deckText = () => `${JSON.stringify({
  about: 'Every door on the site, read from the pages by scripts/generate-wonder-doors.mjs; modules/home/door-turn.js deals three a day.',
  doors: DOOR_PAGES.flatMap(readDoors),
}, null, 1)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = path.join(ROOT, OUT);
  const text = deckText();
  if (process.argv.includes('--check')) {
    const fresh = existsSync(file) && readFileSync(file, 'utf8') === text;
    console.log(fresh ? '[wonder-doors] current' : '[wonder-doors] stale; run npm run wonder:doors');
    process.exit(fresh ? 0 : 1);
  }
  writeFileSync(file, text);
  console.log(`[wonder-doors] ${OUT}: ${JSON.parse(text).doors.length} doors`);
}
