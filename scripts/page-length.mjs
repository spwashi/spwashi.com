#!/usr/bin/env node
/**
 * Which pages are too long to be a room.
 *
 *   npm run audit:page-length             the long ones, longest first
 *   npm run audit:page-length -- <path>   one page, section by section
 *
 * Counts the words inside <main>, hidden panels included, and changes nothing.
 * The rule and the scrolls that earn their length: .spw/conventions/page-length.spw
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const LIMIT = 2500;
/* Long because scrolling is what they are for. */
export const SCROLLS = new Set(['/design/folios/october-2026/', '/design/folios/', '/topics/film/treatment/', '/newyear/']);

const words = (markup) => markup
  .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<[^>]+>/g, ' ')
  .split(/\s+/).filter(Boolean).length;

const mainOf = (source) => source.slice(Math.max(0, source.indexOf('<main')), source.includes('</main>') ? source.indexOf('</main>') : undefined);

export function readLengths() {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*index.html'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((file) => file && !/^(workers|_partials|public|scripts|dist|docs|src|\.)/.test(file));
  return files.map((file) => ({ route: `/${file.replace(/index\.html$/, '')}`, words: words(mainOf(readFileSync(path.join(ROOT, file), 'utf8'))) }))
    .sort((a, b) => b.words - a.words);
}

export function readSections(route) {
  const main = mainOf(readFileSync(path.join(ROOT, route.replace(/^\/|\/$/g, ''), 'index.html'), 'utf8'));
  const found = [];
  const open = [];
  for (const tag of main.matchAll(/<(\/?)section\b([^>]*)>/g)) {
    if (!tag[1]) open.push([tag.index, /\bid="([^"]+)"/.exec(tag[2])?.[1] || '(no id)']);
    else {
      const [from, id] = open.pop();
      if (!open.length) found.push({ id, words: words(main.slice(from, tag.index)) });
    }
  }
  return found;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const route = process.argv.slice(2).find((arg) => arg.startsWith('/'));
  if (route) for (const section of readSections(route)) console.log(`${String(section.words).padStart(6)}  #${section.id}`);
  else {
    const pages = readLengths();
    const long = pages.filter((page) => page.words > LIMIT);
    for (const page of long) console.log(`${String(page.words).padStart(6)}  ${page.route}${SCROLLS.has(page.route) ? '  a scroll on purpose' : ''}`);
    console.log(`[page-length] ${long.filter((page) => !SCROLLS.has(page.route)).length} of ${pages.length} pages are over ${LIMIT} words`);
  }
}
