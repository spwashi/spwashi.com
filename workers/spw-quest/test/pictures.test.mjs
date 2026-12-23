// Read a picture: ten pictures, two lines each, and every word of a line found in its picture (src/pictures.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import worker from '../src/index.js';
import { PICTURES, asks, lineOf, wordsOf } from '../src/pictures.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';

const folder = new URL('../assets/pictures/read/', import.meta.url);
const get = (p) => worker.fetch(new Request(`https://spw.quest${p}`, { headers: { Accept: 'text/html' } }), { ASSETS: { fetch: async () => new Response('', { status: 404 }) } });
/** Width and height of a lossy WebP, from its frame header. */
const sizeOf = (file) => {
  const bytes = readFileSync(new URL(file, folder));
  assert.equal(bytes.toString('latin1', 12, 16), 'VP8 ', file);
  return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff, bytes.length];
};
const corners = (polygon) => { const n = polygon.split(' ').map(Number); return n.flatMap((x, i) => (i % 2 ? [] : [[x, n[i + 1]]])); };
const inside = (p, x, y) => p.reduce((hit, [ax, ay], i) => { const [bx, by] = p.at(i - 1); return (ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax ? !hit : hit; }, false);

test('every picture is there at the size the page gives it, is light enough, and says where it came from', () => {
  const notes = readFileSync(new URL('../pictures.spw', import.meta.url), 'utf8');
  for (const { id, size, shows } of PICTURES) {
    const [width, height, bytes] = sizeOf(`${id}.webp`);
    assert.deepEqual([width, height], size, id);
    assert.ok(bytes < 200_000, `${id} is ${bytes} bytes`);
    assert.ok(shows.length > 60, `${id} is described`);
    assert.match(notes, new RegExp(`\\n    ${id}: +\\{ id: "[0-9a-f]{8}"`), `${id} is in pictures.spw`);
  }
  assert.deepEqual(sizeOf('reel.webp').slice(0, 2), [240 * PICTURES.length, 180]);
  assert.deepEqual(readdirSync(folder).sort(), [...PICTURES.map(({ id }) => `${id}.webp`), 'reel.webp'].sort());
});

test('every line reads without an error, and the two lines of a picture differ', () => {
  for (const { id, readings } of PICTURES) {
    assert.equal(readings.length, 2, id);
    const [one, other] = readings.map(lineOf);
    assert.notEqual(one, other, id);
    for (const line of [one, other]) assert.deepEqual((parse(line).diagnostics || []).filter((d) => (d.severity || 'error') === 'error'), [], line);
  }
});

test('every word has its place, every place its word, and an open word has none', () => {
  for (const { id, places, readings } of PICTURES) {
    const words = readings.flatMap(wordsOf);
    for (const { text, places: at } of words) {
      assert.equal(at.length === 0, text.startsWith('?'), `${id}: ${text}`);
      for (const place of at) assert.ok(places[place], `${id}: ${text} is at ${place}`);
    }
    assert.deepEqual(Object.keys(places).filter((place) => !words.some((word) => word.places.includes(place))), [], `${id} keeps no place that no word names`);
  }
});

test('a place stays in its picture, and the places of one word do not overlap, or the overlap would go dark', () => {
  for (const { id, places, readings } of PICTURES) {
    for (const [name, polygons] of Object.entries(places)) for (const polygon of polygons) {
      const at = corners(polygon);
      assert.ok(at.length >= 3 && at.flat().every((n) => n >= 0 && n <= 100), `${id}: ${name}`);
    }
    for (const { text, places: at } of readings.flatMap(wordsOf)) {
      const polygons = at.flatMap((place) => places[place]).map(corners);
      for (let x = 0.5; polygons.length > 1 && x < 100; x += 1) for (let y = 0.5; y < 100; y += 1) {
        assert.ok(polygons.filter((polygon) => inside(polygon, x, y)).length < 2, `${id}: ${text} overlaps itself at ${x} ${y}`);
      }
    }
  }
});

test('one brace asks the same thing of every picture', () => {
  assert.deepEqual(['who@`what`', '[`how`]', '(`when`)', '<`where`>', '{`a`, `b`}', '{`a`; `b`}', '{`a` ~> `b`}', '{`a`{`b`}}', '%`a`', '$`a`', '`a`'].map(asks),
    ['who looks at what', 'how', 'where or when', 'where it leads', 'what is in it', 'what comes first', 'what leads to what', 'what is inside what', 'what is measured', 'what carries it', 'what it is about']);
});

test('it works before any script: one picture shown, one reading, a button to a word, and a rule to light it', async () => {
  const page = await (await get('/')).text();
  const stage = page.slice(page.indexOf('<section id="pictures"'), page.indexOf('<section class="whole-line"'));
  const keys = [...stage.matchAll(/<input type="radio" name="picture" value="([a-z]+)" autocomplete="off"( checked)?>/g)];
  assert.deepEqual(keys.map((key) => key[1]), PICTURES.map(({ id }) => id));
  assert.equal(keys.filter((key) => key[2]).length, 1);
  const ids = new Set([...stage.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
  for (const [, to] of stage.matchAll(/<label for="([^"]+)"/g)) assert.ok(ids.has(to), `${to} is a button`);
  for (const { id, readings } of PICTURES) {
    assert.ok(page.includes(`.gallery:has(.reel [value="${id}"]:checked) .view[data-picture="${id}"]`), id);
    readings.forEach((reading, r) => wordsOf(reading).forEach((word, i) => {
      assert.ok(ids.has(`part-${id}-${r}-${i + 1}`), `${id}: ${word.text}`);
      assert.ok(page.includes(`.view:has(.line[data-by="${r}"] [data-n="${i + 1}"]:checked) g[data-by="${r}"] path:nth-child(${i + 1})`), `${id}: ${word.text} lights`);
    }));
  }
});
