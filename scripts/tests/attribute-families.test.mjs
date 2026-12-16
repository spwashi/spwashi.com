import assert from 'node:assert/strict';
import test from 'node:test';

import { arrange, familyOf, familySizes, stemOf, usageOf } from '../attribute-cloud/families.js';

const ref = (kind, extra = {}) => ({ kind, syntax: 'x', write: false, ...extra });
const entry = (name, count) => [name, Array.from({ length: count }, () => ref('css'))];

test('a family never spans data-spw-, data- and aria-', () => {
  assert.equal(stemOf('data-spw-mode'), 'data-spw-');
  assert.equal(stemOf('data-mode'), 'data-');
  assert.equal(stemOf('aria-expanded'), 'aria-');
  assert.equal(familyOf('data-spw-care-handle'), 'data-spw-care');
  assert.equal(familyOf('data-care'), 'data-care');
  assert.notEqual(familyOf('data-spw-mode'), familyOf('data-mode'));
  assert.equal(familyOf('aria-label'), 'aria-');
  assert.equal(familyOf('aria-labelledby'), familyOf('aria-expanded'));
});

test('markup and script writes set; selectors and lookups read; Spw only mentions', () => {
  assert.equal(usageOf([ref('css')]), 'unset');
  assert.equal(usageOf([ref('js', { syntax: 'querySelector' })]), 'unset');
  assert.equal(usageOf([ref('html')]), 'unread');
  assert.equal(usageOf([ref('js', { syntax: 'dataset write', write: true })]), 'unread');
  assert.equal(usageOf([ref('html'), ref('css')]), '');
  assert.equal(usageOf([ref('js', { write: true }), ref('js', { syntax: 'dataset read' })]), '');
  assert.equal(usageOf([ref('spw')]), '');
  assert.equal(usageOf([ref('spw'), ref('css')]), 'unset');
});

test('an attribute keeps its family heading when the screen shows only it', () => {
  const sizes = familySizes(['data-spw-care-a', 'data-spw-care-b', 'data-spw-lone', 'data-lone']);
  const blocks = arrange([entry('data-spw-care-b', 3)], sizes);
  assert.deepEqual(blocks.map(([family, list]) => [family, list.map(([name]) => name)]), [['data-spw-care', ['data-spw-care-b']]]);
  const loose = arrange([entry('data-spw-lone', 2), entry('data-lone', 5)], sizes);
  assert.deepEqual(loose.map(([family, list]) => [family, list[0][0]]), [['', 'data-lone'], ['', 'data-spw-lone']]);
});

test('families read busiest first, members by count then name', () => {
  const names = ['data-spw-a-x', 'data-spw-a-y', 'data-spw-b-x', 'data-spw-b-y'];
  const blocks = arrange([entry('data-spw-a-x', 2), entry('data-spw-a-y', 2), entry('data-spw-b-x', 1), entry('data-spw-b-y', 9)], familySizes(names));
  assert.deepEqual(blocks.map(([family, list]) => [family, list.map(([name]) => name)]),
    [['data-spw-b', ['data-spw-b-y', 'data-spw-b-x']], ['data-spw-a', ['data-spw-a-x', 'data-spw-a-y']]]);
});
