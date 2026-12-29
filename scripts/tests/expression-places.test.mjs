/**
 * An expression's note names the line, and a place is a room that says it.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { expressionPlaces, expressionTitle, semanticNote } from '../../public/js/semantic/expression-places.js';

const catalog = {
  rooms: { '/recipes/': 'Recipes', '/': 'Home', '/topics/software/spw/': 'Spw Operator Atlas' },
  lines: [
    { line: 'recipe[cook]{mise; timing; execution}', word: 'recipe', holds: ['mise', 'timing', 'execution'], at: ['/recipes/#cook'] },
    { line: '#>spwashi{software, art}', word: '#>spwashi', holds: ['software', 'art'], at: ['/#home-frame'] },
    { line: 'season[art]{lantern}', word: 'season', holds: ['art'], at: ['/recipes/season/#lantern'] },
  ],
};

test('a path names who is at the seat, and a brace list names its relation', () => {
  assert.equal(
    expressionTitle('spwashi@home{ software, art ~> print }<tradition>'),
    'spwashi at home, a path.',
  );
  assert.equal(expressionTitle('recipe[cook]{mise; timing; execution}'), 'recipe, in order.');
  assert.equal(expressionTitle('practice[organization]{sprint, ledger, rhythm}'), 'practice, in company.');
  assert.equal(
    expressionTitle('recipe[cook]{mise; timing; execution}', { room: 'Recipes' }),
    'recipe, in order. Opens Recipes.',
  );
});

test('a place follows the line itself, and a shared ingredient is not a destination', () => {
  const places = expressionPlaces('recipe[cook]{mise; timing; execution}', catalog, '/');
  assert.equal(places[0].href, '/recipes/#cook');
  assert.equal(places[0].room, 'Recipes');

  const home = expressionPlaces('spwashi@home{ software, art ~> print }<tradition>', catalog, '/recipes/');
  assert.equal(home[0].href, '/#home-frame');
  assert.equal(home[0].room, 'Home');
  assert.equal(home.some((place) => place.href.includes('season')), false);

  const staying = expressionPlaces('recipe[cook]{mise; timing; execution}', catalog, '/recipes/#cook');
  assert.equal(staying.length, 0);
});

test('a floating note quotes the expression, and a generic kind does not grow a climate', () => {
  assert.equal(semanticNote({ expression: 'recipe[cook]{mise}', kind: 'frame', token: 'frame' }), 'recipe[cook]{mise}');
  assert.equal(semanticNote({ meaning: 'The recipe box', kind: 'frame' }), 'The recipe box');
  assert.equal(semanticNote({ kind: 'frame', token: 'routing', meaning: 'frame' }), 'routing on this frame.');
  assert.doesNotMatch(semanticNote({ kind: 'frame', token: 'frame', meaning: 'frame' }), /climate|semantic handle/);
});
