import test from 'node:test';
import assert from 'node:assert/strict';
import { initBundleComposers } from '../../public/js/modules/services/bundle-composer.js';

class ComposerHost extends Element {
  constructor(value) {
    super();
    this.dataset = {};
    this.input = { value, checked: false, dataset: { lane: 'engineering', label: value, min: '100', max: '100' }, closest: () => null };
  }
  matches(selector) { return selector === '[data-bundle-composer]'; }
  querySelectorAll(selector) { return selector === 'input[type="checkbox"][name="skill"]' ? [this.input] : []; }
  querySelector() { return null; }
  addEventListener() {}
  removeEventListener() {}
}

test('visible composer host honors the incoming bundle and cleans up only itself', () => {
  const previous = window.location.search;
  window.location.search = '?bundle=diagnostic';
  const first = new ComposerHost('diagnostic');
  const second = new ComposerHost('logo');
  try {
    const disposeFirst = initBundleComposers({}, first);
    assert.equal(first.input.checked, true);
    assert.equal(first.dataset.bundleComposer, 'ready');
    window.location.search = '?bundle=logo';
    const disposeSecond = initBundleComposers({}, second);
    assert.equal(second.input.checked, true);
    disposeFirst();
    assert.equal(first.dataset.bundleComposer, undefined);
    assert.equal(second.dataset.bundleComposer, 'ready');
    disposeSecond();
    assert.equal(second.dataset.bundleComposer, undefined);
  } finally {
    window.location.search = previous;
  }
});
