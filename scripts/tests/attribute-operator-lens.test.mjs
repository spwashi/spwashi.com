import { test } from 'node:test';
import assert from 'node:assert/strict';
import { operatorLens, operatorTypes } from '../attribute-cloud/operator-lens.js';

const refs = values => values.map(value => ({ value }));

test('values that name operators read through the site registry', () => {
  const lens = operatorLens(refs(['wonder', 'probe', 'action', 'wonder', 'ref']));
  assert.deepEqual(lens.map(({ operator, count }) => [operator.type, operator.prefix, count]),
    [['wonder', '?', 3], ['action', '!', 1], ['potential', '~', 1]]);
});

test('a few alias matches among ordinary values are not an operator attribute', () => {
  assert.equal(operatorLens(refs(['panel', 'object', 'shell', 'route', 'note'])), null);
  assert.equal(operatorLens(refs(['wonder', 'action'])), null);
  assert.equal(operatorLens([{ path: 'a.css' }, { value: '' }]), null);
});

test('each operator type appears once', () => {
  const types = operatorTypes.map(operator => operator.type);
  assert.equal(new Set(types).size, types.length);
  assert.ok(types.includes('wonder') && types.includes('action'));
});

test('a value that opens with a sigil names the operator its sigil binds', () => {
  const lens = operatorLens(refs(['?topics{a}', '#>card{b}', '?route', 'wonder']));
  assert.deepEqual(lens.map(({ operator, count }) => [operator.type, count]), [['wonder', 3], ['frame', 1]]);
  assert.equal(operatorLens(refs(['{"a": 1}', '{"b": 2}', '[1, 2]'])), null, 'JSON opens no operator');
});
