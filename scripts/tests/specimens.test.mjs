import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KINDS, catalogue } from '../specimens.mjs';

test('a list of any length has one shape, and an address is the nearest named place', () => {
  const card = (items) => `<section id="shelf"><a class="frame-card"><span class="frame-card-sigil">x</span>${'<p>y</p>'.repeat(items)}</a></section>`;
  const [found] = catalogue([{ route: '/a/', html: card(1) }, { route: '/b/', html: card(4) }]);
  assert.equal(found.kind, 'card');
  assert.equal(found.shapes.length, 1);
  assert.equal(found.usual.shape, 'span.frame-card-sigil p');
  assert.deepEqual(found.usual.at, ['/a/#shelf', '/b/#shelf']);
});

test('every specimen on the design page is a kind the catalogue knows, and holds one', () => {
  const page = readFileSync(new URL('../../design/specimens/index.html', import.meta.url), 'utf8');
  const shown = page.split('<section class="specimen"').slice(1);
  assert.ok(shown.length >= 12);
  for (const part of shown) {
    const name = /data-specimen="([^"]+)"/.exec(part)[1];
    assert.ok(Object.values(KINDS).includes(name), name);
    assert.match(part.slice(part.indexOf('</h3>')), new RegExp(`class="[^"]*(?<![\\w-])${name}(?![\\w-])`), name);
  }
});
