import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { BundleComposer, block, parseSelection, summarize, initBundleComposers } from '../../public/js/modules/services/bundle-composer.js';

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

test('every project and preset fits the catalog and uses its item prices', () => {
  const html = readFileSync(new URL('../../services/index.html', import.meta.url), 'utf8');
  const catalog = new Map();
  for (const [line] of html.matchAll(/<label class="bundle-skill">.*?<\/label>/g)) {
    const id = line.match(/value="([^"]+)"/)[1];
    assert.ok(!catalog.has(id), id);
    catalog.set(id, {
      min: Number(line.match(/data-min="(\d+)"/)?.[1] || 0),
      limit: Number(line.match(/ max="(\d+)"/)?.[1] || 1),
    });
  }
  const gallery = [];
  for (const [, kind, selection] of html.matchAll(/data-(cart-add|bundle-preset)="([^"]+)"/g)) {
    const picks = parseSelection(selection);
    assert.equal(picks.size, selection.split(',').length);
    const items = Array.from(picks, ([id, qty]) => {
      const item = catalog.get(id);
      assert.ok(item && item.limit >= qty, id);
      return { ...item, qty };
    });
    if (kind === 'cart-add') gallery.push(summarize(items).min);
  }
  assert.deepEqual(gallery, [225, 360, 500, 420, 825, 1450]);
});

test('invalid quantity tokens cannot alter the estimate', () => {
  assert.deepEqual([...parseSelection('fix:0,clip:-1,caption:2x,preview:1.5,fix:3,logo')], [['fix', 3], ['logo', 1]]);
});

test('estimate separates one-time, monthly and custom work and exports as Spw', () => {
  const skills = [
    { id: 'page', lane: 'design', label: 'Page', qty: 2, min: 100, max: 125, open: true },
    { id: 'care', lane: 'design', label: 'Care', qty: 1, min: 200, unit: 'mo' },
    { id: 'art', lane: 'art', label: 'Art', qty: 1, quoted: true },
  ];
  const summary = summarize(skills);
  assert.deepEqual(summary.parts, ['$200–$250+', '$200/mo', '1 quoted']);
  const text = block(skills, summary);
  assert.match(text, /page:2 care art/);
  const result = parse(text, { eventPolicy: 'none' });
  assert.ok(result.success);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test('adding a project merges shared items and keeps unrelated quantities', () => {
  const cart = new ComposerHost('fix');
  const composer = new BundleComposer(cart);
  composer.selected = () => [{ id: 'fix', qty: 2 }, { id: 'clip', qty: 3 }];
  composer.qtyInputs.set('fix', { max: '12' });
  let result;
  composer.apply = (picks) => { result = picks; };
  composer.update = (reason) => assert.equal(reason, 'change');
  composer.addItems('page-check,fix');
  assert.deepEqual([...result], [['fix', 3], ['clip', 3], ['page-check', 1]]);
  composer.destroy();
});
