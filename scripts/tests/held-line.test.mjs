import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildLineIndex, roomName } from '../lib/line-index.mjs';
import { indexLines, nextLine, plainWord, readLine } from '../../public/js/interface/cauldron/held-line.js';
import { heldCard, heldNextLine } from '../../public/js/interface/cauldron/held-card.js';
import { USES_KEPT, chargeOf, countUse } from '../../public/js/semantic/cauldron/uses.js';

const page = (h1, ...lines) => `<h1>${h1}</h1>${lines.map(([id, line]) => `<section id="${id}"><p data-spw-semantic-expression="${line}"></p></section>`).join('')}`;
const shapes = {
  'batch[base]{portion; share}': { subject: 'batch', parts: ['portion', 'share'], projection: '' },
  'batch[late]{rest}<table>': { subject: 'batch', parts: ['rest'], projection: 'table' },
  '?glass{share}': { subject: '?glass', parts: ['share'], projection: '' },
  'rain[hear]': { subject: 'rain', parts: [], projection: '' },
  'nav[to]{home}': { subject: 'nav', parts: ['home'], projection: '' },
};
const built = buildLineIndex([
  { route: '/recipes/', html: page('The kitchen is where abstraction has to smell right.', ['pot', 'batch[base]{portion; share}'], ['way', 'nav[to]{home}']) },
  { route: '/recipes/table/', html: page('The table', ['late', 'batch[late]{rest}&lt;table&gt;'], ['pot', 'batch[base]{portion; share}'], ['glass', '?glass{share}']) },
  { route: '/workers/x/', html: page('No', ['r', 'rain[hear]']) },
  { route: '/weather/', html: page('Weather', ['r', 'rain[hear]']) },
], shapes);
const index = indexLines(built);
const day = new Date(2026, 11, 24);

test('each line stands once in the index, with every room that says it', () => {
  assert.equal(built.lines.length, 4);
  assert.deepEqual(index.byLine.get('batch[base]{portion; share}').at, ['/recipes/#pot', '/recipes/table/#pot']);
  assert.deepEqual(index.byLine.get('rain[hear]').at, ['/weather/#r'], 'a peer site is not a room here');
  assert.equal(built.rooms['/recipes/'], 'Recipes', 'a sentence is not a name');
  assert.equal(built.rooms['/recipes/table/'], 'The table');
  assert.equal(roomName('', '/'), 'Home');
});

test('a held line says how much company it has, and nothing it cannot count', () => {
  assert.deepEqual(readLine('batch[base]{portion; share}', index), { word: 'batch', company: 'one of 2 lines about batch', said: 'said in 2 rooms' });
  assert.deepEqual(readLine('rain[hear]', index), { word: 'rain', company: 'the only line about rain', said: '' });
  assert.equal(readLine('my[own]{line}', index), null);
  assert.equal(plainWord('#>home_frame'), 'home frame');
});

test('the next line is kin by word, then by what it holds, and is never one already held', () => {
  assert.deepEqual(nextLine(['batch[base]{portion; share}'], index, day), { how: 'about', key: 'batch', line: 'batch[late]{rest}<table>', href: '/recipes/table/#late', room: 'The table' });
  assert.equal(nextLine(['batch[base]{portion; share}', 'batch[late]{rest}<table>'], index, day).line, '?glass{share}');
  assert.equal(nextLine(['rain[hear]'], index, day), null);
  assert.match(heldNextLine([{ expression: 'batch[base]{portion; share}' }], index, day), /Also about batch, in The table: .*batch\[late\]/);
});

test('a card says how often its line was used, and only when it was', () => {
  const card = (uses) => heldCard({ expression: 'rain[hear]' }, { uses, lines: index });
  assert.match(card(0), /the only line about rain/);
  assert.doesNotMatch(card(0), /used/);
  assert.match(card(1), /used once/);
  assert.match(card(12), /used 12 times/);
});

test('use is counted by line, once per act, and the least used are let go first', () => {
  assert.deepEqual(countUse({ a: 2 }, ['a', 'b', 'b', '']), { a: 3, b: 1 });
  const full = Object.fromEntries(Array.from({ length: USES_KEPT }, (_, i) => [`l${i}`, i + 2]));
  const next = countUse(full, ['l0', 'fresh']);
  assert.equal(Object.keys(next).length, USES_KEPT);
  assert.equal(next.l0, 3);
  assert.equal(chargeOf(0), 0);
  assert.equal(chargeOf(100), 1);
});

test('every address in the index is a page here', () => {
  const { lines } = JSON.parse(readFileSync('public/data/spw-lines.json', 'utf8'));
  assert.ok(lines.length > 900);
  for (const route of new Set(lines.flatMap(({ at }) => at.map((href) => href.split('#')[0])))) {
    assert.ok(existsSync(`${route.slice(1)}index.html`), route);
  }
});
