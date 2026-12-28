import assert from 'node:assert/strict';
import test from 'node:test';

import { formatKinChipLabel } from '../../public/js/runtime/attention/section-handle.js';
import { formatSatchelPlace } from '../../public/js/interface/state-inspector.js';
import { harvestRoomGatherables } from '../../public/js/interface/cauldron/chrome.js';

test('nearby-section buttons name where they go', () => {
  assert.equal(formatKinChipLabel('~', 'Living concepts'), '~ Living concepts');
  assert.equal(formatKinChipLabel('&', '#>support_ladder Support Ladder', 12), '& support_ladd…');
  assert.equal(formatKinChipLabel('#', 'How To Back The Work', 14), '# How To Back…');
  assert.equal(formatKinChipLabel('%', ''), '%');
});

test('satchel place reads section, route, lens, and held count', () => {
  assert.equal(formatSatchelPlace({ route: '/now/', section: 'support-ladder', lens: 'studio', heldCount: 2 }), '#support-ladder · /now/ · studio lens · 2 held');
  assert.equal(formatSatchelPlace({ route: '/', lens: 'all' }), '/ · cauldron empty');
});

function el(attrs = {}, text = '', { chrome = false } = {}) {
  return {
    textContent: text,
    getAttribute: (name) => attrs[name] ?? null,
    hasAttribute: (name) => name in attrs,
    closest: (selector) => (chrome && selector.includes('floating-chrome') ? {} : null),
  };
}

test('the shelf leads with the section line, skips repeats, bare heads and chrome, and caps', () => {
  const children = [
    el({ 'data-spw-semantic-expression': 'home' }, 'home'),
    el({ 'data-spw-concept': 'spwashi' }, 'Spwashi'),
    el({ 'data-spw-living-term': '' }, 'build software'),
    el({ 'data-spw-concept': 'spwashi' }, 'Spwashi again'),
    el({ 'data-spw-semantic-expression': 'rail{x}' }, 'rail', { chrome: true }),
    el({ 'data-spw-semantic-expression': 'nav[section]{scope}' }, 'build software'),
    el({ 'data-spw-semantic-expression': 'rung[reading]{guides}' }, 'A long panel body that should not become a label'),
    el({ 'data-spw-concept': 'extra' }, 'Extra'),
  ];
  const room = { ...el({ 'data-spw-semantic-expression': 'home[reading]{craft}' }, 'room'), querySelectorAll: () => children };
  const found = harvestRoomGatherables(room);
  assert.equal(found[0].element, room, 'an entry keeps the element it came from');
  assert.deepEqual(found.map(({ expression, label }) => ({ expression, label })), [
    { expression: 'home[reading]{craft}', label: 'home[reading]{craft}' },
    { expression: 'spwashi', label: 'spwashi' },
    { expression: 'build software', label: 'build software' },
    { expression: 'rung[reading]{guides}', label: 'rung[reading]{guides}' },
  ]);
  assert.deepEqual(harvestRoomGatherables(null), []);
});

test('a named living term is offered after the room line, ahead of metadata', () => {
  const children = [
    el({ 'data-spw-semantic-expression': 'kernel[entry]{orient}' }),
    el({ 'data-spw-living-term': '', 'data-spw-concept': 'software' }, 'build software'),
  ];
  const room = { ...el({ 'data-spw-semantic-expression': 'home{art}' }), querySelectorAll: () => children };
  assert.deepEqual(harvestRoomGatherables(room, 2).map(item => item.expression), ['home{art}', 'software']);
});
