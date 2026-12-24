import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

/* A door asks a question and answers it with a line from the room behind it.
   When the room changes its words, the door has to change too. */

const PAGES = ['', 'about/', 'topics/', 'play/', 'design/folios/', 'services/', 'now/', 'settings/'];
const ENTITIES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&nbsp;': ' ' };

const plain = (html) => html
  .replace(/<!--[\s\S]*?-->|<[^>]+>/g, '')
  .replace(/&(?:amp|lt|gt|quot|#39|rsquo|nbsp);/g, (entity) => ENTITIES[entity])
  .replace(/[’']/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

function readDoors(page) {
  const html = readFileSync(`${page}index.html`, 'utf8');
  return [...html.matchAll(/<details class="wonder-door">([\s\S]*?)<\/details>/g)].map(([, door]) => ({
    page: `/${page}`,
    question: plain(door.match(/wonder-door__question">([\s\S]*?)<\/span>/)?.[1] ?? ''),
    answer: plain(door.match(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/)?.[1] ?? ''),
    href: door.match(/wonder-door__way" href="([^"]+)"/)?.[1] ?? '',
  }));
}

const doors = PAGES.flatMap(readDoors);

test('every page in the menu keeps three doors', () => {
  for (const page of PAGES) assert.equal(readDoors(page).length, 3, `/${page}`);
});

test('a door answers with a line the room really says', () => {
  for (const { page, question, answer, href } of doors) {
    const [path, id] = href.split('#');
    const file = `${path.slice(1)}index.html`;
    assert.ok(existsSync(file), `${page} "${question}" opens ${href}`);
    const room = readFileSync(file, 'utf8');
    assert.ok(answer && plain(room).includes(answer), `${page} "${question}" says a line ${href} does not have`);
    if (id) assert.ok(room.includes(`id="${id}"`), `${href} has no such place`);
  }
});

test('no question is asked twice', () => {
  const asked = doors.map(({ question }) => question);
  assert.equal(new Set(asked).size, asked.length);
});
