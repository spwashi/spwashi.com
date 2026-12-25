#!/usr/bin/env node
/**
 * audit-unread-properties — custom properties somebody writes and nobody reads.
 * A script that sets one costs a style pass and changes nothing on the page;
 * a sheet that declares one tells its reader a story that is not true.
 *
 *   npm run audit:unread-properties              both lists
 *   npm run audit:unread-properties -- scripts   only the ones a script writes
 *
 * A read is var(--x), a container style(--x) query, or getPropertyValue('--x').
 * A name built from pieces ('--op-' + name) cannot be followed, so a name that
 * starts with such a piece is left out. kernel/shared.js reads its names from a
 * table for the canvases, so every name quoted there counts as read.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KINDS = /\.(css|js|mjs|ts|mts|html|svg)$/;
const SKIP = /^(public\/css\/bundles\/|public\/js\/(generated|typed)\/|public\/data\/|\.agents\/|scripts\/)/;

export function unreadProperties(files) {
  const read = new Set();
  const pieces = new Set();
  const written = new Map();
  const declared = new Map();
  const note = (map, name, file) => map.set(name, (map.get(name) || new Set()).add(file));
  for (const [file, text] of files) {
    const code = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const match of code.matchAll(/(?:var|style)\(\s*(--[\w-]+)|getPropertyValue\(\s*['"`](--[\w-]+)|readRoot\w*\(\s*['"`](--[\w-]+)/g)) read.add(match[1] || match[2] || match[3]);
    if (file.endsWith('kernel/shared.js')) for (const match of code.matchAll(/'(--[\w-]+)'/g)) read.add(match[1]);
    for (const match of code.matchAll(/['"`](--[\w-]*-)(?:\$\{|['"`]\s*\+)/g)) pieces.add(match[1]);
    if (/\.(css|html|svg)$/.test(file)) for (const match of code.matchAll(/(?:^|[{;"'\s])(--[\w-]+)\s*:/g)) note(declared, match[1], file);
    else for (const match of code.matchAll(/(?:setProperty|writeStyle\w*)\(\s*(?:[\w.]+\s*,\s*)?['"`](--[\w-]+)['"`]|['"`](--[\w-]+)['"`]\s*:/g)) note(written, match[1] || match[2], file);
  }
  const unread = (map) => [...map].filter(([name]) => !read.has(name) && ![...pieces].some((piece) => name.startsWith(piece))).sort(([a], [b]) => a.localeCompare(b));
  return { written: unread(written), declared: unread(declared).filter(([name]) => !written.has(name)) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const names = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n').filter((file) => KINDS.test(file) && !SKIP.test(file) && fs.existsSync(path.join(ROOT, file)));
  const { written, declared } = unreadProperties(names.map((file) => [file, fs.readFileSync(path.join(ROOT, file), 'utf8')]));
  const show = (title, rows) => { console.log(`\n${title}`); for (const [name, files] of rows) console.log(`  ${name.padEnd(44)} ${[...files].slice(0, 2).join('  ')}`); };
  show('written by a script', written);
  if (process.argv[2] !== 'scripts') show('declared in a sheet or a page', declared);
  console.log(`\n${written.length} written by a script and ${declared.length} declared in a sheet, read by nothing`);
}
