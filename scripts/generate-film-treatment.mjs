#!/usr/bin/env node
/**
 * generate-film-treatment.mjs: lay lore.land's chapters out as title cards.
 *
 *   node scripts/generate-film-treatment.mjs                   draw the cards into the page again
 *   node scripts/generate-film-treatment.mjs --from=<checkout> read the chapters from lore.land's own repository first
 *   node scripts/generate-film-treatment.mjs --check           say whether the page still matches
 *
 * lore.land owns the words. This keeps what a film needs of each chapter in
 * public/data/lore-chapters.json: its title, what happens, and where the
 * chapter opens (the camera, the light). Casting and dates are in
 * public/js/semantic/title-cards.js.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAST, CHAPTERS, GENRES, cardAttributes, cardParts, opensOn, toMarkup, visitOf } from '../public/js/semantic/title-cards.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'public/data/lore-chapters.json');
const PAGE = path.join(ROOT, 'topics/film/treatment/index.html');
const HUB = path.join(ROOT, 'topics/film/index.html');
/** The four cards that stand outside, on the film page. */
const OUTSIDE = [15, 14, 9, 25];
const LORE = 'https://lore.land';
const flag = (name) => process.argv.find((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));

function readBook(checkout) {
  const content = path.join(checkout, 'book/content');
  const read = (file) => JSON.parse(readFileSync(path.join(content, file), 'utf8'));
  const { books, chapters } = read('catalog.json');
  return {
    note: 'Carried from the published book at lore.land, which owns these words. Refresh with npm run film:treatment -- --from=<checkout>.',
    books: books.map(({ number, title, first, last }) => ({ number, title, first, last })),
    chapters: chapters.map(({ number, title, inWhich, href }) => {
      const chapter = read(`chapters/${String(number).padStart(2, '0')}.json`);
      const { vantage, light } = chapter.sections[0].scene;
      return { number, title, happens: `In which ${inWhich}.`, story: chapter.logline, camera: vantage, light, href };
    }),
  };
}

const text = (words) => toMarkup(String(words));
const upper = (words) => words.charAt(0).toUpperCase() + words.slice(1);

/** One card, in the element that holds it. */
function card(entry, tag, more = {}) {
  const chapter = entry.number;
  const genre = CAST[chapter - 1];
  return toMarkup({
    tag,
    attributes: { ...cardAttributes({ chapter, title: entry.title, genre }), ...more },
    children: cardParts({ title: entry.title, line: entry.happens, genre, visit: visitOf(chapter) }),
  });
}

function item(entry) {
  const opens = opensOn(entry.number);
  const last = entry.number === CHAPTERS;
  const day = opensOn(CHAPTERS + 1);
  return `                    <li class="film-wall__chapter" id="chapter-${entry.number}" data-happens="${text(entry.happens)}" data-camera="${text(upper(entry.camera))}." data-light="${text(upper(entry.light))}." data-read="${LORE}${entry.href}">
                        <h3>${card(entry, 'a', { href: `?chapter=${entry.number}#screen` })}${last ? `<span class="film-wall__over"><time datetime="${day.iso}">${day.said}</time></span>` : ''}</h3>
                        <p class="film-wall__when"><time datetime="${opens.iso}">${opens.said}</time> <span>${GENRES[CAST[entry.number - 1]]}</span></p>
                        <p class="film-wall__story">${text(entry.story)}</p>
                    </li>`;
}

function put(page, name, inner) {
  const [open, close] = [`<!-- ${name}: scripts/generate-film-treatment.mjs -->`, `<!-- /${name} -->`];
  const [start, end] = [page.indexOf(open), page.indexOf(close)];
  if (start < 0 || end < start) throw new Error(`no place on the page for ${name}`);
  const margin = page.slice(0, end).match(/[ \t]*$/)[0].length;
  return `${page.slice(0, start + open.length)}\n${inner}\n${page.slice(end - margin)}`;
}

export function drawTreatment(page, { books, chapters }) {
  const screen = put(page, 'screen', `                                ${card(chapters[0], 'div', { 'aria-hidden': 'true' })}`);
  return books.reduce((drawn, { number, first, last }) => put(drawn, `book-${number}`, chapters.slice(first - 1, last).map(item).join('\n')), screen);
}

export const drawDoor = (page, { chapters }) => put(page, 'title-cards', OUTSIDE.map((number) => `                ${card(chapters[number - 1], 'a', { href: `/topics/film/treatment/?chapter=${number}#screen` })}`).join('\n'));

function run() {
  const from = flag('from');
  if (from) writeFileSync(DATA, `${JSON.stringify(readBook(from.slice('--from='.length)), null, 1)}\n`);
  const book = JSON.parse(readFileSync(DATA, 'utf8'));
  const stale = [[PAGE, drawTreatment], [HUB, drawDoor]].filter(([file, draw]) => {
    const before = readFileSync(file, 'utf8');
    const after = draw(before, book);
    if (after !== before && !flag('check')) writeFileSync(file, after);
    return after !== before;
  }).map(([file]) => path.relative(ROOT, file));
  if (flag('check') && stale.length) {
    console.error(`[film:treatment] ${stale.join(' and ')} differ from the chapters; run npm run film:treatment`);
    process.exit(1);
  }
  console.log(`[film:treatment] ${CHAPTERS} cards ${stale.length ? `drawn in ${stale.join(' and ')}` : 'in place'}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run();
