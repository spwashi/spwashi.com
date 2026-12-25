#!/usr/bin/env node
/**
 * comb — one module, one page and one .spw file for today, in an order that
 * reaches all of them before any comes back (.agents/plans/comb-the-tree).
 *
 *   npm run comb                      today's three
 *   npm run comb -- 2027-03-01        another day's
 *   npm run comb -- week              the next seven days, a line each
 *   npm run comb -- /recipes/         a page's sentences, oldest first; only
 *                                     the new ones once it has been read
 *   npm run comb -- hedges [route]    sentences that soften what they say
 *   npm run comb -- unread            pages the creator has not read yet
 *   npm run comb -- read /recipes/    write down that the creator read it, at
 *                                     this commit (the one form that writes)
 *
 * Git knows how old a sentence is. It cannot know whose it is: one name signs
 * every commit here. So a reading is written down by hand, in READ below.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dayKey, pickForDay } from '../public/js/kernel/day-seed.js';
import { dated, hedgeIn, pageSentences, selectorNeedle } from './lib/comb.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const READ = path.join(ROOT, '.agents/plans/comb-the-tree/read.json');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');
const day = (stamp) => new Date(Number(stamp) * 1000).toISOString().slice(0, 10);

const tracked = git('ls-files', '*index.html', '.spw/conventions/*.spw', '.spw/language/*.spw').trim().split('\n');
const pages = tracked.filter((file) => file.endsWith('index.html') && !/^(public|scripts|workers|design\/catalog|\.)/.test(file)).sort();
const laws = tracked.filter((file) => file.endsWith('.spw')).sort();
const routeOf = (file) => `/${file.replace(/index\.html$/, '')}`;
const pageOf = (route) => pages.find((file) => routeOf(file) === `/${route.replace(/^\/|\/$/g, '')}/`.replace('//', '/'));
const readings = () => (fs.existsSync(READ) ? JSON.parse(fs.readFileSync(READ, 'utf8')) : {});
const lastTouched = (file) => git('log', '-1', '--format=%as', '--', file).trim() || 'not committed yet';

/** The day each line of a file was written; moves inside the file do not count as writing. */
function lineDays(file) {
  return git('blame', '-w', '-M', '--line-porcelain', '--', file).split('\n')
    .filter((line) => line.startsWith('author-time ')).map((line) => day(line.slice(12)));
}

const wrap = (text, width = 92) => (text.length > width ? `${text.slice(0, width - 1)}…` : text);

function threeFor(date) {
  const { modules } = JSON.parse(read('public/data/runtime-atlas.json'));
  return { module: pickForDay(modules, date, 'module'), page: pickForDay(pages, date, 'page'), law: pickForDay(laws, date, 'law') };
}

function showDay(date) {
  const { module, page, law } = threeFor(date);
  const needle = selectorNeedle(module.selector);
  const on = needle ? pages.filter((file) => read(file).includes(needle)).map(routeOf) : [];
  const writes = module.writes.flatMap((group) => group.names);
  const sentences = dated(pageSentences(read(page)), lineDays(page));
  const oldest = [...sentences].sort((a, b) => a.day.localeCompare(b.day)).slice(0, 3);
  console.log(`${dayKey(date)}

module  ${module.id}
  says it does   ${wrap(module.describes)}
  is on          ${on.length ? `${on.slice(0, 4).join('  ')}${on.length > 4 ? `  and ${on.length - 4} more` : ''}` : needle ? 'no page writes its handle; a script does' : 'every page'}
  writes         ${writes.length ? wrap(writes.join(', ')) : 'nothing on the page'}
  wakes          ${module.when}, and brings ${Math.round(module.bytes / 1024)} KB of source in ${module.closure} files
  last changed   ${lastTouched(module.file)}   ${module.file}
  ask            Turn it off in your head. What does a visitor lose?

page    ${routeOf(page)}
  sentences      ${sentences.length}, ${readings()[routeOf(page)] ? `read by the creator on ${readings()[routeOf(page)].day}` : 'not read by the creator yet'}
${oldest.map((item) => `  ${item.day}     ${wrap(item.text)}   ${page}:${item.line}`).join('\n')}
  ask            Is each one still true, and does it sound like the creator?

law     ${law}
  last changed   ${lastTouched(law)}
  ask            Does the module or the page above keep it? Change whichever is wrong.`);
}

function showPage(route) {
  const file = pageOf(route);
  if (!file) throw new Error(`No page at ${route}`);
  const seen = readings()[routeOf(file)];
  const all = dated(pageSentences(read(file)), lineDays(file)).sort((a, b) => a.day.localeCompare(b.day));
  const known = seen ? new Set(pageSentences(git('show', `${seen.commit}:${file}`)).map((item) => item.text)) : new Set();
  const fresh = all.filter((item) => !known.has(item.text));
  for (const item of fresh) console.log(`${item.day}  ${file}:${item.line}\n  ${item.text}`);
  console.log(`\n${fresh.length} of ${all.length} sentences ${seen ? `are new since the creator read this page on ${seen.day}` : 'on a page the creator has not read yet'}`);
}

function showHedges(route) {
  const files = route ? [pageOf(route)] : pages;
  let count = 0;
  for (const file of files) {
    const hits = pageSentences(read(file)).map((item) => ({ ...item, word: hedgeIn(item.text) })).filter((item) => item.word);
    count += hits.length;
    if (hits.length) console.log(`\n${routeOf(file)}`);
    for (const item of hits) console.log(`  ${item.word.padEnd(12)} ${item.text}   :${item.line}`);
  }
  console.log(`\n${count} sentences on ${files.length} ${files.length === 1 ? 'page' : 'pages'}`);
}

function markRead(route) {
  const file = pageOf(route);
  if (!file) throw new Error(`No page at ${route}`);
  if (git('status', '--porcelain', '--', file).trim()) throw new Error(`${file} has uncommitted changes; commit it first, so the reading points at the words that were read`);
  const next = { ...readings(), [routeOf(file)]: { day: dayKey(new Date()), commit: git('rev-parse', '--short=9', 'HEAD').trim() } };
  fs.writeFileSync(READ, `${JSON.stringify(Object.fromEntries(Object.entries(next).sort()), null, 2)}\n`);
  console.log(`${routeOf(file)} read. From now on, npm run comb -- ${routeOf(file)} shows only what is new.`);
}

const [ask = '', rest = ''] = process.argv.slice(2);
if (!ask || /^\d{4}-\d{2}-\d{2}$/.test(ask)) showDay(ask ? new Date(`${ask}T12:00:00`) : new Date());
else if (ask === 'week') {
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(); date.setDate(date.getDate() + offset);
    const { module, page, law } = threeFor(date);
    console.log(`${dayKey(date)}  ${module.id}  ·  ${routeOf(page)}  ·  ${path.basename(law)}`);
  }
} else if (ask === 'hedges') showHedges(rest);
else if (ask === 'unread') {
  const seen = readings();
  const left = pages.map(routeOf).filter((route) => !seen[route]);
  console.log(`${left.join('\n')}\n\n${left.length} of ${pages.length} pages`);
} else if (ask === 'read') markRead(rest);
else showPage(ask);
