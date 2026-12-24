/**
 * One held thing, drawn the same in the cauldron and the satchel (no DOM).
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { heldCard, heldFrom, heldMark, heldPiece } from '../../public/js/interface/cauldron/held-card.js';
import { heldSnippet, indexArt, nextArt } from '../../public/js/interface/cauldron/held-art.js';
import { readTape } from '../../public/js/interface/cauldron/tape.js';

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const soup = {
  expression: 'batch[base]{portion; share; freeze}',
  originLabel: 'One pot, several nights',
  provenance: { route: '/recipes/box/', anchor: 'batch-base', href: '/recipes/box/#batch-base' },
  capturedAt: NOW,
};

test('a card says its whole line and links back to where it was found', () => {
  const card = heldCard(soup, { index: 2, now: NOW });
  assert.match(card, />batch\[base\]\{portion; share; freeze\}</);
  assert.match(card, /<a class="held-card__from" href="\/recipes\/box\/#batch-base">from One pot, several nights<\/a>/);
  assert.match(card, /data-spw-cauldron-remove="2"/);
});

test('a thing with no picture wears its mark, or the braces it opens with', () => {
  assert.equal(heldMark({ expression: '?empty_glass{who_notices}' }).sign, '?');
  assert.equal(heldMark(soup).sign, '[]');
  assert.equal(heldMark({ expression: 'lantern' }).sign, '.');
});

test('a picture stands in for the mark, and says what it is', () => {
  const scan = { ...soup, payload: { image: { key: 'a', stem: '/public/images/assets/folios/folio-bone-box-launch', tier: 'thumb' } } };
  assert.match(heldCard(scan, { now: NOW }), /<img src="[^"]+folio-bone-box-launch-thumb\.webp"/);
  assert.match(heldCard(scan, { now: NOW }), /original, scanned/);
});

test('age is said in words, and only once there is one', () => {
  assert.equal(heldFrom(soup, NOW).age, '');
  assert.equal(heldFrom(soup, NOW + DAY).age, 'yesterday');
  assert.equal(heldFrom(soup, NOW + 3 * DAY).age, '3 days ago');
});

test('the closing brace is as full as the returns', () => {
  const tape = readTape({ first: NOW - 21 * DAY, met: 7, spaced: 2 }, NOW);
  assert.match(heldCard(soup, { tape, now: NOW }), /--held-wound: 0\.5"/);
});

test('what a page wrote cannot become markup', () => {
  const odd = { expression: '<img src=x onerror=alert(1)>', originLabel: '"><b>', capturedAt: NOW };
  for (const html of [heldCard(odd, { now: NOW }), heldPiece(odd, { now: NOW })]) {
    assert.doesNotMatch(html, /<img src=x|<b>/);
  }
});

const FOLIO = '/public/images/assets/folios/folio-bone-box-launch';
const rows = indexArt([
  { src: `${FOLIO}-thumb.webp`, label: 'Bone box launch', kind: 'scan', href: '/design/folios/', added: '2026-09-26' },
  { src: '/public/images/assets/panels/panel-eye-thumb.webp', label: 'Eye', kind: 'scan', href: '/play/#eye', added: '2026-10-01' },
  { src: '/public/images/assets/grounds/ground-rain-thumb.webp', label: 'Rain', kind: 'render', href: '/', added: '2026-12-01' },
]);
const bone = { ...soup, expression: 'bone[box]{launch}', payload: { image: { stem: FOLIO, tier: 'thumb', alt: 'A bone box, opened.' } } };

test('a held picture says its name, how it was made and since when', () => {
  const card = heldCard(bone, { now: NOW, art: rows });
  for (const word of ['Bone box launch', 'original, scanned', 'here since September 2026']) assert.ok(card.includes(word), word);
});

test('one picture, three modes: its line, a caption, a prompt', () => {
  assert.equal(heldSnippet(bone, 'line', rows), 'bone[box]{launch}');
  assert.equal(heldSnippet(bone, 'caption', rows), '“Bone box launch”, original, scanned. spwashi.com/recipes/box/');
  assert.equal(heldSnippet(bone, 'caption', new Map()), 'A bone box, opened, original, scanned. spwashi.com/recipes/box/');
  assert.equal(heldSnippet(bone, 'prompt', rows), 'A bone box, opened. bone[box]{launch}');
});

test('the next picture is one not held, made the same way, and the same all day', () => {
  const day = new Date(2026, 11, 24);
  const next = nextArt([bone], rows, day);
  assert.deepEqual([next.met, next.of, next.piece.label], [1, 3, 'Eye']);
  assert.equal(nextArt([soup], rows, day), null);
});
