import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { askedFor, heldBy, nextOf } from '../../public/js/modules/film/after-show.js';

/* Questions to talk over after a movie, and nine jobs on one shot of another.
   Each one owns a picture, a light and an address, and leads somewhere that
   exists. The home page holds the movie's first answer and a door to each of
   the others. */

const room = readFileSync('topics/film/after/index.html', 'utf8');
const crew = readFileSync('topics/film/crew/index.html', 'utf8');
const home = readFileSync('index.html', 'utf8').match(/id="after-the-movie"[\s\S]*?<\/section>/)[0];
const styles = readFileSync('public/css/components/after-show.css', 'utf8');
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const asksOf = (page) => [...page.matchAll(/<details class="after-q" data-after="(\w+)"([^>]*)>([\s\S]*?)<\/details>/g)]
  .map(([, key, rest, body]) => ({ key, rest, body, words: plain(body.match(/<summary>([\s\S]+?)<\/summary>/)[1]) }));
const questions = asksOf(room);
const jobs = asksOf(crew);
const STAGES = [
  { name: 'after', shared: 'after-the-movie', asks: questions, out: /^https:\/\/newyear\.life\/[a-z]+\/$/ },
  { name: 'crew', shared: 'one-shot', asks: jobs, out: /^https:\/\/(?:texture\.website|attention\.productions)\/[a-z~/-]+\?[a-z0-9=&;.\/-]+$/ },
];
/* The list of published pictures, not the files: the pre-push checkout leaves most of the files out. */
const pictures = new Set(JSON.parse(readFileSync('public/data/image-resources.json', 'utf8')).images.map((image) => image.path));

test('one question is open and the rest take turns', () => {
  for (const { name, shared, asks } of STAGES) {
    assert.ok(asks.length > 3, name);
    assert.equal(new Set(asks.map(({ key }) => key)).size, asks.length, name);
    assert.ok(asks.every(({ rest }) => rest.includes(`name="${shared}"`)), 'a shared name lets one open at a time');
    assert.equal(asks.filter(({ rest }) => / open\b/.test(rest)).length, 1, name);
  }
  assert.equal(jobs.length, 9, 'the page says nine');
  assert.ok(jobs.every(({ words }) => /^[A-Z][a-z ]+: [A-Z].*\?$/.test(words)), 'a row says whose job it is, then asks');
});

test('every question has its own light, address, picture and way on', () => {
  for (const { asks } of STAGES) for (const { key } of asks.slice(1)) assert.ok(styles.includes(`main [data-after="${key}"][open]) { --after-light:`), `${key} has no light`);
  for (const { name, asks, out } of STAGES) for (const { key, body } of asks) {
    assert.ok(body.includes(`id="${name}-${key}"`), `#${name}-${key} goes nowhere`);
    for (const [, path] of body.matchAll(/(\/public\/images\/[^" ,]+\.webp)/g)) assert.ok(pictures.has(path), `${key} asks for ${path}`);
    assert.match(body, /<img [^>]*alt="[^"]{20,}"/, `${key} does not say what its picture shows`);
    const [, href] = body.match(/class="after-q__way" href="([^"]+)"/);
    if (!href.startsWith('/')) { assert.match(href, out); continue; }
    const [address, id] = href.split('#');
    const [path] = address.split('?');
    const file = `${path.slice(1)}index.html`;
    assert.ok(existsSync(file), `${key} leads to ${href}`);
    if (id) assert.ok(readFileSync(file, 'utf8').includes(`id="${id}"`), `${href} has no such place`);
  }
});

test('the home page asks the first question and opens a door on each of the others', () => {
  const doors = [...home.matchAll(/<a class="after-door" data-after="(\w+)" href="([^"]+)">([^<]+)</g)].map(([, key, href, words]) => ({ key, href, words }));
  const [first, ...rest] = questions;
  assert.ok(home.includes(`<h3>${first.words}</h3>`));
  assert.deepEqual(doors, rest.map(({ key, words }) => ({ key, href: `/topics/film/after/#after-${key}`, words })));
});

test('the button goes round, and a link names one question', () => {
  assert.deepEqual([-1, 0, 5, 6].map((open) => nextOf(7, open)), [0, 1, 6, 0]);
  assert.deepEqual(['#after-room', '#crew-props', '#after-the-movie', '#room', ''].map(askedFor), ['room', 'props', null, null, null]);
  assert.equal(heldBy(393, -190), -583, 'a row that would leave by the top is brought back');
  assert.equal(heldBy(700, 420), 0, 'a row still in view lets the stage stay where it is');
});
