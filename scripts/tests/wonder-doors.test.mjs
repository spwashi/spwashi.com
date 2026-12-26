import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DOOR, DOOR_PAGES, deckText, plain, readDoors } from '../generate-wonder-doors.mjs';
import { inSeason, orderForDay } from '../../public/js/kernel/day-seed.js';
import { doorsForPage, threeFrom, wordOf } from '../../public/js/modules/home/door-turn.js';

/* A door asks a question and answers it with a line from the room behind it.
   When the room changes its words, the door has to change too. */

const level = (text) => text.replace(/[’']/g, "'");
const doors = DOOR_PAGES.flatMap(readDoors);
/* The list of published pictures, not the files: the pre-push checkout leaves most of the files out. */
const pictures = new Set(JSON.parse(readFileSync('public/data/image-resources.json', 'utf8')).images.map((image) => image.path));

test('every page with doors shows three, and says where else its row may go', () => {
  for (const page of DOOR_PAGES) {
    const html = readFileSync(`${page}index.html`, 'utf8');
    const row = html.match(/<ul class="wonder-doors__row"[\s\S]*?<\/ul>/)?.[0] ?? '';
    assert.equal(row.match(DOOR)?.length, 3, `/${page}`);
    const reach = html.match(/data-doors-to="([^"]+)"/)?.[1] ?? '';
    assert.ok(doorsForPage(doors, `/${page}`, reach).length > 3, `/${page} has nothing to turn to`);
  }
});

test('a door answers with a line the room really says', () => {
  for (const { page, question, answer, href, name, picture } of doors) {
    const [path, id] = href.split('#');
    const file = `${path.slice(1)}index.html`;
    assert.ok(existsSync(file), `${page} "${question}" opens ${href}`);
    const room = readFileSync(file, 'utf8');
    assert.ok(answer && level(plain(room)).includes(level(answer)), `${page} "${question}" says a line ${href} does not have`);
    if (id) assert.ok(room.includes(`id="${id}"`), `${href} has no such place`);
    assert.ok(name, `${page} "${question}" does not name its room`);
    assert.ok(pictures.has(`/public/images/assets/${picture.base}-display.webp`), `${page} "${question}" has no picture`);
  }
});

test('no question is asked twice', () => {
  const asked = doors.map(({ question }) => question);
  assert.equal(new Set(asked).size, asked.length);
});

test('the deck is what the pages say', () => {
  assert.equal(readFileSync('public/data/wonder-doors.json', 'utf8'), deckText(), 'run npm run wonder:doors');
});

test('every door written on a page is in the deck', () => {
  for (const page of DOOR_PAGES) {
    const written = readFileSync(`${page}index.html`, 'utf8').match(/<details class="wonder-door"/g).length;
    assert.equal(readDoors(page).length, written, `/${page} has a door the deck cannot read`);
  }
});

test('a door that belongs to a time of year leads while it lasts, and not for long', () => {
  const home = readFileSync('index.html', 'utf8');
  const rooms = [...home.match(/<template data-home-wonder-doors>[\s\S]*?<\/template>/)[0].matchAll(/<a href="([^"]+)"(?: data-door-days="([^"]*)")?>/g)]
    .map(([, href, days]) => ({ question: href, days }));
  const day = '\\d\\d-\\d\\d';
  const reads = new RegExp(`^(?:${day}(?:/${day})?|\\d{4}-${day}(?:/\\d{4}-${day})?)$`);
  for (const { question, days } of [...doors, ...rooms]) {
    if (days === undefined) continue;
    assert.match(days, reads, question);
    const once = /^\d{4}/.test(days);
    const from = once ? new Date(days.slice(0, 4), 0, 1) : new Date(2027, 2, 1);
    const long = Array.from({ length: once ? 800 : 365 }, (_, ahead) => new Date(from.getFullYear(), from.getMonth(), 1 + ahead))
      .filter((date) => inSeason(days, date)).length;
    assert.ok(long > 0, `${question} never has its day`);
    assert.ok(long <= 31, `${question} leads for ${long} days; past a month it is only the same door again`);
  }
});

test('Home offers words, and each one has more than two rows of questions behind it', () => {
  const asks = readFileSync('index.html', 'utf8').match(/<p class="wonder-doors__words"[\s\S]*?<\/p>/)[0];
  const words = [...asks.matchAll(/<a href="\/(?:\?wonder=(\w+))?#wonder-doors"( aria-current="true")?>(\w+)</g)];
  assert.deepEqual(words.map(([, word, lit, says]) => [word ?? '', Boolean(lit), says]), [
    ['', true, 'today'], ['why', false, 'why'], ['how', false, 'how'], ['when', false, 'when'], ['who', false, 'who'], ['what', false, 'what'],
  ]);
  for (const [, word] of words.slice(1)) {
    const asked = doors.filter(({ question }) => wordOf(question) === word);
    assert.ok(asked.length >= 6, `only ${asked.length} doors ask ${word}`);
  }
  assert.deepEqual(['Whose job is it?', 'You notice something. Then what?', 'How can a page prove how it was built?', 'Where do bones go?'].map(wordOf), ['who', 'what', 'how', '']);
});

test('turning goes through everything before it comes back', () => {
  const list = [...'abcdefg'];
  assert.deepEqual([0, 1, 2].map((turn) => threeFrom(list, turn).join('')), ['abc', 'def', 'gab']);
  assert.deepEqual(threeFrom(['one', 'two'], 4), ['one', 'two']);
  const today = new Date(2026, 11, 26);
  const order = orderForDay(doors, today, { salt: 'doors:/', count: 3 });
  assert.equal(new Set(order).size, doors.length);
  const ripe = doors.filter(({ days }) => inSeason(days, today)).length;
  assert.ok(ripe > 6 && order.slice(0, ripe).every(({ days }) => inSeason(days, today)));
});
