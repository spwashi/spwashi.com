#!/usr/bin/env node
/**
 * set-small-words.mjs — set the small words of a page title small.
 *
 *   node scripts/set-small-words.mjs <page.html …>           show each title, small words in (parentheses)
 *   node scripts/set-small-words.mjs <page.html …> --write   wrap them in <span class="small-words">
 *   node scripts/set-small-words.mjs --all [--write]         every authored page
 *
 * The rule is the creator's: on the sheet that says "ROLES are not JOBS" the
 * words that carry the sentence are large and the words that join them are
 * small. A sentence lands on its last word, so that one stays large, and so does
 * a verb that ends its clause ("what things are and ..."). A title with more
 * small words than large is left alone. Only plain text directly inside an <h1>
 * is touched, the words never change, and running it twice changes nothing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const SMALL = new Set(`a an the and or but nor of in on at to for as by with from into onto over than that this these those
  is are am was were be been being isn't aren't not it its it's i i'm i'll i've you your we our they their who whose which
  can could will would may might should has have had do does did if so when where how while like between
  through someone something`.split(/\s+/).filter(Boolean));

const key = (word) => word.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z']/g, '');

const VERB = new Set('is are am was were be do does did has have had'.split(' '));
const JOINS = new Set(['and', 'or', 'but']);

/** Which words of a title step back: one true or false for each word. */
export function weigh(words) {
  return words.map((word, i) => {
    const next = words[i + 1];
    if (!SMALL.has(key(word)) || next === undefined || /[.!?]$/.test(word)) return false;
    return !(VERB.has(key(word)) && JOINS.has(key(next)));
  });
}

/** Set one title's inner HTML. Text inside other elements is left as it is. */
export function setTitle(inner) {
  if (/class="small-words"/.test(inner)) return inner;
  const pieces = inner.split(/(<[^>]+>)/);
  const words = [], runs = [];
  let depth = 0;
  for (const piece of pieces) {
    if (piece.startsWith('<')) {
      if (/^<\//.test(piece)) depth -= 1; else if (!/\/>$|^<(br|img|wbr)\b/.test(piece)) depth += 1;
      continue;
    }
    for (const word of piece.split(/\s+/).filter(Boolean)) { words.push(word); runs.push(depth === 0); }
  }
  const small = weigh(words).map((is, i) => is && runs[i]);
  const count = small.filter(Boolean).length;
  if (!count || count > words.length - count) return inner;
  let at = 0;
  return pieces.map((piece) => {
    if (piece.startsWith('<') || !piece.trim()) return piece;
    let open = false;
    const set = piece.split(/(\s+)/).map((part) => {
      if (!part || /^\s+$/.test(part)) {
        const close = part && open && !small[at];
        if (close) open = false;
        return (close ? '</span>' : '') + part;
      }
      const start = small[at] && !open;
      if (start) open = true;
      at += 1;
      return (start ? '<span class="small-words">' : '') + part;
    }).join('');
    return open ? set.replace(/(\s*)$/, '</span>$1') : set;
  }).join('');
}

export const setPage = (html) => html.replace(/(<h1\b[^>]*>)([\s\S]*?)(<\/h1>)/g, (whole, open, inner, close) => open + setTitle(inner) + close);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2), write = args.includes('--write');
  const files = args.includes('--all')
    ? execFileSync('git', ['ls-files', '*.html'], { encoding: 'utf8' }).split('\n').filter((f) => f && !/^(cms|workers|scripts|public|dist)\//.test(f))
    : args.filter((a) => !a.startsWith('--'));
  if (!files.length) { console.error('usage: set-small-words.mjs <page.html …> | --all [--write]'); process.exit(1); }
  let changed = 0;
  for (const file of files) {
    const before = readFileSync(file, 'utf8'), after = setPage(before);
    if (after === before) continue;
    changed += 1;
    const title = after.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<span class="small-words">([\s\S]*?)<\/span>/g, '($1)').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    console.log(`${file}  ${title}`);
    if (write) writeFileSync(file, after);
  }
  console.log(`${changed} title${changed === 1 ? '' : 's'} ${write ? 'set' : 'would change'}, ${files.length} pages read`);
}
