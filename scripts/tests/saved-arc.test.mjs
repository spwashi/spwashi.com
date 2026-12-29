/**
 * A saved arc keeps an authored expression on the pin, and peers inside one
 * brace keep company with a comma. The discovery path is a connector.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { toSpwExpression } from '../../public/js/semantic/cauldron/storage.js';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { buildPinRecord, pinRecordKey, readPins, writePins } from '../../public/js/runtime/memory/pin-registry.js';

const DISCOVERY = 'components[discover]{ scan ~> region }';

function readsClean(text) {
  const out = parse(text, { eventPolicy: 'none' });
  assert.equal(out.completeness?.complete, true, text);
  assert.equal(out.completeness?.proseFallback, false, text);
  assert.equal((out.errors || []).length, 0, text);
  assert.equal((out.warnings || []).length, 0, text);
  return out;
}

function memoryStorage() {
  const mem = new Map();
  return {
    getItem: (key) => (mem.has(key) ? mem.get(key) : null),
    setItem: (key, value) => mem.set(key, String(value)),
    removeItem: (key) => mem.delete(key),
  };
}

test('a pin keeps an authored expression, and a blank one adds no field', () => {
  const previous = globalThis.localStorage;
  globalThis.localStorage = memoryStorage();
  document.title = 'Home';
  try {
    const kept = buildPinRecord({
      id: 'scan',
      semantic: { expression: `  ${DISCOVERY}  ` },
      wonder: 'touch',
      operator: '~',
      context: 'home',
    }, '/');
    assert.equal(kept.expression, DISCOVERY);

    const blank = buildPinRecord({ id: 'blank', semantic: { expression: '   ' } }, '/');
    const missing = buildPinRecord({ id: 'old' }, '/');
    assert.equal('expression' in blank, false);
    assert.equal('expression' in missing, false);

    const oldKey = pinRecordKey('/', 'old');
    const keptKey = pinRecordKey('/', kept.id);
    assert.equal(writePins({
      [oldKey]: missing,
      [keptKey]: kept,
    }), true);

    const pins = readPins();
    assert.equal('expression' in pins[oldKey], false);
    assert.equal(pins[keptKey].expression, DISCOVERY);
  } finally {
    globalThis.localStorage = previous;
  }
});

test('peers inside one brace keep company with a comma, and one field stays one field', () => {
  const peers = toSpwExpression({
    label: 'card',
    payload: {
      role: 'role',
      affordance: 'affordance',
      region: 'region',
      liminality: 'liminality',
      consequence: 'kept',
    },
  }).text;
  assert.equal(peers, 'card[role, affordance]{region, liminality}<kept>');
  readsClean(peers);

  assert.equal(toSpwExpression({ label: 'card', payload: { role: 'route' } }).text, 'card[route]');
  assert.equal(toSpwExpression({ label: 'card', payload: { region: 'margin' } }).text, 'card{margin}');
  assert.equal(toSpwExpression({ label: 'card', payload: { affordance: 'link' } }).text, 'card[link]');
});

test('the discovery path parses, and scan ~> stays a connector', () => {
  const out = readsClean(DISCOVERY);
  const identifiers = out.tokens.filter((token) => token.type === 'IDENTIFIER').map((token) => token.value);
  const connector = out.tokens.find((token) => token.value === '~>');
  assert.deepEqual(identifiers, ['components', 'discover', 'scan', 'region']);
  assert.equal(connector?.type, 'CONNECTOR');

  const html = readFileSync('index.html', 'utf8');
  assert.match(html, /data-spw-semantic-expression="components\[discover\]\{ scan ~&gt; region \}"/);
  assert.match(
    html,
    /id="home-component-discovery-title">Find the page region by the <span class="word-onward">scan<\/span> you want to touch\./,
  );
});

test('a deep link does not write an expression onto the element', () => {
  const source = readFileSync('public/js/interface/composition.js', 'utf8');
  assert.equal(source.includes('dataset.spwSemanticExpression ='), false);
});
