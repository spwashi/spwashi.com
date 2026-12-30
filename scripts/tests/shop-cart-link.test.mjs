import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { expressionReading } from '../../public/js/semantic/expression-places.js';
import { CART_KEY, cartExpression, formatSelection, initShopCartLinks, mergeCartTokens } from '../../public/js/modules/services/shop-cart-link.js';
import { CART_KEY as COMPOSER_CART_KEY, BundleComposer } from '../../public/js/modules/services/bundle-composer.js';
import { addedExpression, cartStateExpression, discoveryForLanes, heldExpression, inferPosture, suggestCompanions, toSpwId } from '../../public/js/modules/services/cart-store.js';
import { formatSpwReading, paintSpw } from '../../public/js/semantic/spw-inline-paint.js';
import { formatTierExpression } from '../../public/js/modules/services/configurator.js';

test('formatTierExpression emits parseable Spw in company for service configurator tiers', () => {
  const expr = formatTierExpression('premium', undefined, { time: 1, scope: 2, depth: 2, tenure: 2 });
  assert.equal(expr, '=configure[advisory]{ time:months, scope:full, depth:architectural, tenure:ongoing }<quote>');
  assert.equal(formatSpwReading(expr), 'configure, in company');
  const result = parse(expr, { eventPolicy: 'none' });
  assert.ok(result.success, expr);
  assert.deepEqual(result.errors, [], expr);
  assert.deepEqual(result.warnings, [], expr);
});

test('paintSpw highlights inline Spw and populates shape colloquialism cleanly', () => {
  const code = { innerHTML: '', title: '' };
  const shape = { hidden: true, textContent: '' };
  const label = paintSpw(code, 'day[42]{ read ~> capture ~> film }', { shapeEl: shape });
  assert.equal(label, 'day, a path');
  assert.equal(formatSpwReading('day[42]{ read ~> capture ~> film }'), 'day, a path');
  assert.equal(code.title, 'day, a path');
  assert.match(code.innerHTML, /spw-role-/);
  assert.equal(shape.hidden, false);
  assert.equal(shape.textContent, 'day, a path');
});

test('inferPosture and discoveryForLanes classify regional state machines cleanly', () => {
  assert.equal(inferPosture([]), 'empty');
  assert.equal(inferPosture(['art', 'media']), 'creative');
  assert.equal(inferPosture(['design', 'engineering']), 'technical');
  assert.equal(inferPosture(['art', 'design']), 'hybrid');
  const trail = discoveryForLanes(['art', 'design']);
  assert.equal(trail.posture, 'hybrid');
  assert.equal(trail.links.length, 2);
});

test('suggestCompanions ranks unpicked pairings without repeating held items', () => {
  assert.deepEqual(suggestCompanions([]), []);
  const fromLink = suggestCompanions(['text-link-kit']);
  assert.deepEqual(fromLink, ['phone-feel', 'sunlight-type', 'search-ai-ready']);
  const combined = suggestCompanions(['text-link-kit', 'phone-feel']);
  assert.equal(combined[0], 'sunlight-type');
  assert.equal(combined.includes('text-link-kit'), false);
  assert.equal(combined.includes('phone-feel'), false);
});

test('shop-cart-link and bundle-composer share one CART_KEY, formatSelection, and toSpwId', () => {
  assert.equal(CART_KEY, COMPOSER_CART_KEY);
  assert.equal(formatSelection(new Map([['trace', 2], ['zero', 0], ['plate', 1]])), 'trace:2,plate');
  assert.equal(toSpwId('page-check'), 'page_check');
  assert.equal(toSpwId('share-images'), 'share_images');
});

test('shop gallery expressions parse cleanly and match the services catalog', () => {
  const shopHtml = readFileSync(new URL('../../shop/index.html', import.meta.url), 'utf8');
  const servicesHtml = readFileSync(new URL('../../services/index.html', import.meta.url), 'utf8');
  const extract = (html) => new Map([...html.matchAll(/<label class="bundle-skill">.*?<\/label>/g)].map(([line]) => [
    line.match(/value="([^"]+)"/)[1],
    line.match(/data-min="(\d+)"/)?.[1] || 'quoted',
  ]));
  assert.deepEqual([...extract(shopHtml)], [...extract(servicesHtml)]);
  for (const [, raw] of shopHtml.matchAll(/data-spw-semantic-expression="([^"]+)"/g)) {
    const expr = raw.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
    const result = parse(expr, { eventPolicy: 'none' });
    assert.ok(result.success, expr);
    assert.deepEqual(result.errors, [], expr);
  }
});

test('mergeCartTokens adds and increments shared cart tokens cleanly', () => {
  assert.equal(mergeCartTokens('', 'page-check,fix'), 'page-check,fix');
  assert.equal(mergeCartTokens('trace', 'trace:2,plate'), 'trace:3,plate');
  assert.equal(mergeCartTokens('page-check,fix:2', 'fix,handoff'), 'page-check,fix:3,handoff');
});

test('cartExpression, cartStateExpression, addedExpression, and heldExpression emit parseable Spw', () => {
  assert.equal(cartExpression(''), '^cart[]{}');
  const samples = [
    cartExpression('page-check,fix:2'),
    cartStateExpression('empty', 'empty'),
    cartStateExpression('forming', 'technical'),
    cartStateExpression('composed', 'hybrid'),
    addedExpression('page-check,fix:2'),
    heldExpression('!add[plate]', 2),
  ];
  assert.deepEqual(samples, [
    '^cart{ page[check], fix:2 }',
    '.empty',
    '~forming[@technical]',
    '^composed[@hybrid]',
    '*added{ page_check, fix:2 }',
    '!add[plate](held:2)',
  ]);
  assert.equal(expressionReading(samples[0]).how, 'in company');
  assert.equal(expressionReading(samples[4]).how, 'in company');
  for (const expr of samples) {
    const result = parse(expr, { eventPolicy: 'none' });
    assert.ok(result.success, expr);
    assert.deepEqual(result.errors, [], expr);
    assert.deepEqual(result.warnings, [], expr);
  }
});

test('initShopCartLinks skips controls inside [data-bundle-composer]', () => {
  const inside = { dataset: { cartAdd: 'trace' }, hidden: true, closest: (sel) => (sel === '[data-bundle-composer]' ? {} : null) };
  const root = {
    matches: () => false,
    querySelectorAll: (sel) => (sel === '[data-cart-add]' ? [inside] : []),
  };
  const dispose = initShopCartLinks({}, root);
  assert.equal(inside.hidden, true);
  assert.equal(inside.dataset.shopCartReady, undefined);
  dispose();
});

test('BundleComposer updates state pill and restores cleared cart on undo', () => {
  const pill = { innerHTML: '', title: '' };
  const stripTags = (html) => String(html).replace(/<[^>]+>/g, '');
  const input = { value: 'trace', checked: true, dataset: { lane: 'small', label: 'Issue trace', min: '75', max: '75' }, closest: () => null };
  const host = Object.assign(new Element(), {
    dataset: {},
    matches: (sel) => sel === '[data-bundle-composer]',
    querySelectorAll: (sel) => (sel === 'input[type="checkbox"][name="skill"]' ? [input] : []),
    querySelector: (sel) => (sel === '[data-cart-state-pill]' ? pill : null),
    addEventListener() {},
    removeEventListener() {},
  });
  const composer = new BundleComposer(host);
  input.checked = true;
  composer.update('change');
  assert.equal(host.dataset.bundleState, 'forming');
  assert.equal(host.dataset.bundlePosture, 'technical');
  assert.equal(stripTags(pill.innerHTML), '~forming[@technical]');

  composer.handleClick({
    preventDefault() {},
    target: {
      closest: (sel) => (sel === '[data-bundle-action]' ? Object.assign(new HTMLElement(), { dataset: { bundleAction: 'clear' } }) : null),
    },
  });
  assert.equal(input.checked, false);
  assert.equal(host.dataset.bundlePosture, 'empty');
  assert.equal(stripTags(pill.innerHTML), '.empty');

  composer.handleClick({
    preventDefault() {},
    target: {
      closest: (sel) => (sel === '[data-bundle-action]' ? Object.assign(new HTMLElement(), { dataset: { bundleAction: 'undo' } }) : null),
    },
  });
  assert.equal(input.checked, true);
  assert.equal(host.dataset.bundlePosture, 'technical');
  assert.equal(stripTags(pill.innerHTML), '~forming[@technical]');
  composer.destroy();
});
