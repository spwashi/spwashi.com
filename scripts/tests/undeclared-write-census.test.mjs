import assert from 'node:assert/strict';
import test from 'node:test';

import { writesAttribute } from '../undeclared-write-census.mjs';

test('a write is setAttribute, a dataset assignment, or a key handed to a write helper', () => {
  const name = 'data-spw-region-preview';
  assert.ok(writesAttribute(name, "button.setAttribute('data-spw-region-preview', 'true');"));
  assert.ok(writesAttribute(name, 'target.dataset.spwRegionPreview = "true";'));
  assert.ok(writesAttribute(name, "node.dataset['spwRegionPreview'] = 'true';"));
  assert.ok(writesAttribute(name, "writeDatasetValue(target, 'spwRegionPreview', 'true');"));
  assert.ok(writesAttribute(name, "writer(el, 'spwRegionPreview', snapshot.preview);"));
  assert.ok(writesAttribute(name, "write('spwRegionPreview', value, 'spwRegionPreviewResolved');"));
});

test('reads, comparisons and removals are not writes', () => {
  const name = 'data-spw-region-preview';
  assert.equal(writesAttribute(name, "if (target.dataset.spwRegionPreview === 'true') open();"), false);
  assert.equal(writesAttribute(name, "const on = readDatasetValue(el, 'spwRegionPreview');"), false);
  assert.equal(writesAttribute(name, "document.querySelectorAll('[data-spw-region-preview=\"true\"]');"), false);
  assert.equal(writesAttribute(name, 'delete node.dataset.spwRegionPreview;'), false);
  assert.equal(writesAttribute(name, "el.getAttribute('data-spw-region-preview');"), false);
});

test('a longer name that starts the same is not the attribute', () => {
  assert.equal(writesAttribute('data-spw-region-preview', "writeDatasetValue(root, 'spwRegionPreviewing', 'true');"), false);
  assert.equal(writesAttribute('data-spw-region-preview', "root.setAttribute('data-spw-region-previewing', 'true');"), false);
});
