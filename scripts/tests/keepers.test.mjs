import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Five keepers, told three ways: an egg to pick, a life that came of it, and a
   floor in a house that goes dark. No script holds them together, so this does. */

const page = readFileSync('play/rpg-wednesday/keepers/index.html', 'utf8');
const eggs = readFileSync('play/rpg-wednesday/eggs/index.html', 'utf8');
const styles = readFileSync('public/css/routes/keepers.css', 'utf8');
const KEEPERS = ['ants', 'river', 'pine', 'ground', 'company'];

const panels = new Map([...page.matchAll(/<section class="keeper" id="(\w+)" data-keeper="(\w+)">([\s\S]*?)<\/section>/g)]
  .map(([, id, key, body]) => [key, { id, body }]));
const floors = new Map([...page.matchAll(/<input type="radio" name="gone" value="(\w+)">[\s\S]*?<p>([\s\S]*?)<\/p>/g)]
  .map(([, key, lines]) => [key, new Map([...lines.matchAll(/<span(?: class="floor__out")? data-gone="(\w*)">([^<]+)<\/span>/g)].map(([, gone, line]) => [gone, line]))]));

test('every egg on the shelf has a life, a move and a light', () => {
  assert.deepEqual([...page.matchAll(/name="keeper" value="(\w+)"/g)].map(([, key]) => key), KEEPERS);
  for (const key of KEEPERS) {
    const { id, body } = panels.get(key);
    assert.equal(id, key, `#${key} goes nowhere`);
    assert.match(body, /<strong>Once a session:<\/strong>/, `${key} has no move`);
    assert.ok(styles.includes(`main [name="keeper"][value="${key}"]:checked)`), `picking ${key} leaves the page dark`);
    assert.ok(styles.includes(`main [data-keeper="${key}"]:target)`), `a link to #${key} leaves the page dark`);
    assert.ok(styles.includes(`.keepers:has([value="${key}"]:checked) [data-keeper="${key}"]`), `picking ${key} says nothing`);
  }
});

test('each life opens the character lab with a question the lab can hold', () => {
  for (const [key, { body }] of panels) {
    const link = new URL(body.match(/href="(\/play\/rpg-wednesday\/character\/\?[^"]+)"/)[1].replaceAll('&amp;', '&'), 'https://spwashi.com');
    assert.ok(link.searchParams.get('trope').length <= 80 && link.searchParams.get('hook').length <= 280, `${key} runs past the lab`);
    assert.ok(link.searchParams.get('hook').endsWith('?'), `${key} asks nothing`);
  }
});

test('whichever light goes out, every floor has a line of its own for it', () => {
  assert.deepEqual([...floors.keys()].sort(), [...KEEPERS].sort());
  for (const [floor, lines] of floors) assert.deepEqual([...lines.keys()].sort(), ['', ...KEEPERS].sort(), `${floor} goes quiet`);
  const said = [...floors.values()].flatMap((lines) => [...lines.values()]);
  assert.equal(new Set(said).size, said.length, 'two floors say the same thing');
  for (const key of KEEPERS) {
    assert.ok(styles.includes(`.house:has([value="${key}"]:checked) .house__picture::after`), `${key} goes and no floor goes dark`);
    assert.ok(styles.includes(`.house:has([value="${key}"]:checked) [data-gone="${key}"]`), `${key} goes and nobody says so`);
  }
});

test('the egg page sends each family to its keeper', () => {
  const sent = [...eggs.matchAll(/href="\/play\/rpg-wednesday\/keepers\/#(\w+)"/g)].map(([, key]) => key);
  assert.deepEqual(sent, KEEPERS);
});
