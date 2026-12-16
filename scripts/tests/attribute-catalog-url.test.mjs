import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readCatalogState, stepIndex, writeCatalogState } from '../attribute-cloud/catalog-url.js';

test('a catalog address round-trips its state', () => {
  const state = { query: 'menu', focus: 'workers', usage: 'unset', limit: '150', unit: 'quest', selected: 'data-spw-menu-mode' };
  assert.deepEqual(readCatalogState(writeCatalogState(state)), state);
});

test('defaults stay out of the address', () => {
  assert.equal(writeCatalogState({ focus: 'all', limit: '60', selected: 'aria-label' }), '?view=catalog&attr=aria-label');
  assert.equal(writeCatalogState({}), '?view=catalog');
});

test('other views and plain visits carry no catalog state', () => {
  assert.equal(readCatalogState(''), null);
  assert.equal(readCatalogState('?view=compare&q=x'), null);
  assert.deepEqual(readCatalogState('?view=catalog'), { query: '', focus: 'all', usage: '', limit: '60', unit: '', selected: '' });
});

test('arrow keys step within the visible attributes', () => {
  assert.equal(stepIndex('ArrowRight', 0, 3), 1);
  assert.equal(stepIndex('ArrowDown', 2, 3), 2);
  assert.equal(stepIndex('ArrowUp', 0, 3), 0);
  assert.equal(stepIndex('End', 0, 3), 2);
  assert.equal(stepIndex('Home', 2, 3), 0);
  assert.equal(stepIndex('Enter', 1, 3), -1);
  assert.equal(stepIndex('ArrowRight', 0, 0), -1);
});
