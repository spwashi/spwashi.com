/**
 * trope-deck.test.mjs: the page writes the deck's controls, so they have to match its cards.
 *
 * The script used to build one filter for each kind it found. The page holds
 * them now, so nothing moves when the script arrives, and a new trope or a new
 * kind has to be counted here instead.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const page = readFileSync(new URL('../../play/rpg-wednesday/tropes/index.html', import.meta.url), 'utf8');
const all = (pattern) => [...page.matchAll(pattern)].map((match) => match[1]);

const cards = all(/<article[^>]*\bdata-rpg-trope\b[^>]*\bdata-rpg-trope-kind="([^"]+)"/g);

test('every kind of trope has a filter, and every filter has tropes', () => {
  const picks = all(/<button[^>]*\bdata-rpg-trope-pick="([^"]+)"/g);
  assert.equal(picks[0], 'all');
  assert.deepEqual(picks.slice(1).sort(), [...new Set(cards)].sort());
  assert.deepEqual(all(/\bdata-rpg-trope-group="([^"]+)"/g).sort(), [...new Set(cards)].sort());
});

test('the line above the list counts the cards below it', () => {
  const [said] = all(/data-rpg-trope-status>All (\d+) tropes/g);
  assert.equal(Number(said), cards.length);
});

test('one filter starts pressed, and it is the one that shows everything', () => {
  assert.deepEqual(all(/data-rpg-trope-pick="([^"]+)"[^>]*aria-pressed="true"/g), ['all']);
});
