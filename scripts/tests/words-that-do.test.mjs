/**
 * A word that does what it says stays rare and stays a word.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const KINDS = ['held', 'open', 'up', 'onward', 'apart', 'rest', 'room'];
const css = readFileSync('public/css/typography/words-that-do.css', 'utf8');
const pages = execFileSync('git', ['ls-files', '*index.html'], { encoding: 'utf8' }).split('\n')
  .filter((file) => file && !/^(workers|dist|\.tmp)/.test(file))
  .map((file) => ({ file, html: readFileSync(file, 'utf8') }));
const WORD = /<(?:span|em) class="word-([a-z]+)">([^<]*)</g;

test('every mark is drawn, so a copy or a screen reader gets the sentence alone', () => {
  for (const [, mark] of css.matchAll(/content:\s*([^;]+);/g)) assert.match(mark, /\/ ""$/, mark);
});

test('a page uses only the seven, one to a heading, and never inside a paragraph', () => {
  let count = 0;
  for (const { file, html } of pages) {
    for (const [, kind, word] of html.matchAll(WORD)) {
      count += 1;
      assert.ok(KINDS.includes(kind), `${file}: word-${kind}`);
      assert.match(word, /^\w+$/, `${file}: one whole word, not "${word}"`);
    }
    for (const [heading] of html.matchAll(/<h[1-6]\b[\s\S]*?<\/h[1-6]>/g)) {
      assert.ok((heading.match(WORD) || []).length <= 1, `${file}: ${heading}`);
    }
    for (const [paragraph] of html.matchAll(/<p\b[\s\S]*?<\/p>/g)) assert.doesNotMatch(paragraph, /class="word-/, file);
  }
  assert.ok(count > 0);
});
