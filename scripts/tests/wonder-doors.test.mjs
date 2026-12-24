import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DOOR_PAGES, deckText, plain, readDoors } from '../generate-wonder-doors.mjs';
import { doorsForPage } from '../../public/js/modules/home/door-turn.js';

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
    assert.equal(row.match(/<details class="wonder-door">/g)?.length, 3, `/${page}`);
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
