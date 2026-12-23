import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setPage, setTitle } from '../set-small-words.mjs';

const read = (html) => setTitle(html).replace(/<span class="small-words">([\s\S]*?)<\/span>/g, '($1)');
const plain = (html) => html.replace(/<[^>]+>/g, '');

test('joining words step back and neighbours share one span', () => {
  assert.equal(read('Make a page feel like a book someone can touch.'), 'Make (a) page feel (like a) book (someone can) touch.');
  assert.equal(read("I'm Spwashi."), "(I'm) Spwashi.");
});

test('a sentence lands on its last word, and so does a clause on its verb', () => {
  assert.equal(read('What a Visitor Waits For'), 'What (a) Visitor Waits For');
  assert.equal(read('Say one of these. I\'ll answer out loud.'), "Say one (of) these. (I'll) answer out loud.");
  assert.equal(read('Stop asking what things are and start asking how they compose.'), 'Stop asking what things are (and) start asking (how they) compose.');
});

test('a title with more small words than large is left alone', () => {
  for (const title of ['You are offline.', 'Who May Do What', 'Services']) assert.equal(setTitle(title), title);
});

test('markup inside a title is untouched, and nothing but spans is added', () => {
  const title = 'Give <a href="/x/">the river</a> a name';
  assert.equal(read(title), 'Give <a href="/x/">the river</a> (a) name');
  const page = '<main><h1 id="t">\n  The kitchen is where abstraction has to smell right.\n</h1><p>is where a</p></main>';
  assert.equal(plain(setPage(page)), plain(page));
  assert.equal(setPage(setPage(page)), setPage(page));
});
