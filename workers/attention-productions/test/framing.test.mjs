// Framing on every screen: another screen's shape inside the frame, the frame filling the screen, and the page's own order.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LADDERS, RATIOS } from '../src/vocabulary.js';
import { FIRST_SHOT, addressOf, cropSays, cropWithin, geometryOf, promptOf, readShot, spwOf } from '../src/compose.js';

const DAY = '2026-12-26';
const page = readFileSync(new URL('../assets/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../assets/attention.css', import.meta.url), 'utf8');
const again = (shot) => readShot(...addressOf(shot).split('?').map((part, i) => (i ? `?${part}` : part)), DAY);

test('a crop is the largest box of its ratio in the middle of the frame, for every pair of ratios', () => {
  for (const ratio of LADDERS.ratio) {
    const { frame } = geometryOf({ ...FIRST_SHOT, ratio });
    for (const word of LADDERS.ratio) {
      const box = cropWithin(frame, word);
      const pair = `${word} in ${ratio}`;
      assert.ok(Math.abs(box.w / box.h - RATIOS[word].w / RATIOS[word].h) < 0.02, `${pair} keeps its shape`);
      assert.ok(Math.abs(box.w - frame.w) < 0.2 || Math.abs(box.h - frame.h) < 0.2, `${pair} touches two sides`);
      assert.ok(box.w <= frame.w + 0.1 && box.h <= frame.h + 0.1, `${pair} stays inside`);
      assert.ok(Math.abs(box.x + box.w / 2 - (frame.x + frame.w / 2)) < 0.2 && Math.abs(box.y + box.h / 2 - (frame.y + frame.h / 2)) < 0.2, `${pair} is from the middle`);
    }
  }
  assert.equal(cropWithin(geometryOf(FIRST_SHOT).frame, ''), null);
  assert.equal(cropWithin(geometryOf(FIRST_SHOT).frame, 'imax'), null, 'an alias is read by the address, not drawn as itself');
});

test('what a crop keeps is said plainly: how much of the frame, and what becomes of the focus', () => {
  const wide = { ...FIRST_SHOT, ratio: 'widescreen', crop: 'vertical' };
  assert.equal(cropSays({ ...wide, focus: 'center', shot: 'establishing' }), 'A vertical crop from the middle keeps 32% of the frame, and the focus with it.');
  assert.equal(cropSays({ ...wide, focus: 'left third', shot: 'close-up' }), 'A vertical crop from the middle keeps 32% of the frame and cuts through the focus.');
  assert.equal(cropSays({ ...wide, ratio: 'scope', focus: 'right third', shot: 'establishing' }), 'A vertical crop from the middle keeps 24% of the frame and loses the focus.');
  assert.equal(cropSays({ ...wide, ratio: 'vertical' }), 'This frame is vertical already.');
  assert.match(cropSays(FIRST_SHOT), /The prompt keeps its own ratio/);
  // A ring held between two words is measured where the hand has it, not where the word would put it.
  assert.match(cropSays({ ...wide, shot: 'establishing' }, geometryOf(wide, 2, { at: [0.9, 0.5] })), /loses the focus|cuts through/);
});

test('the crop travels in the address and nowhere else', () => {
  const shot = readShot('/a-ripple', '?ratio=scope&crop=vertical', DAY);
  assert.equal(shot.crop, 'vertical');
  assert.equal(again(shot).crop, 'vertical');
  assert.equal(readShot('/a-ripple', '?ratio=scope', DAY).crop, null);
  assert.doesNotMatch(addressOf({ ...shot, crop: null }), /crop=/);
  assert.equal(readShot('/a-ripple', '?crop=reel', DAY).crop, 'vertical', "a neighbour's word finds its shape");
  assert.equal(readShot('/a-ripple', '?crop=nonsense', DAY).crop, null);
  assert.equal(promptOf(shot).midjourney, promptOf({ ...shot, crop: null }).midjourney);
  assert.equal(spwOf(shot), spwOf({ ...shot, crop: null }));
});

test('the page reads in the order a hand works: the frame, its subject, its words, then what the shot writes', () => {
  const order = ['class="finder"', 'id="subject-input"', 'class="ladders"', 'id="prompt"'].map((mark) => page.indexOf(mark));
  assert.ok(order.every((at) => at > 0));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  // Both need the script, so both wait for it.
  assert.match(page, /<button[^>]*id="fill"[^>]*hidden>/);
  assert.match(page, /<button[^>]*id="tilt"[^>]*hidden>/);
});

test('the frame is pinned beside its words on every screen, and its box takes no shape from the shot', () => {
  assert.match(css, /\.finder \{ position: sticky;/);
  const struts = [...css.matchAll(/\.finder::before \{([^}]*)\}/g)].map((m) => m[1]).filter((rule) => /aspect-ratio|max-height/.test(rule));
  assert.ok(struts.length >= 4, 'one box for each arrangement');
  assert.match(css, /\.viewfinder \{\s*position: absolute;/, 'the drawing fills the box and never sizes it');
  // A still hides every guide, so nothing of the tool enters a picture.
  for (const guide of ['.well', '.viewfinder .crop', '.viewfinder .ring', '.viewfinder .lamp', '.viewfinder .beat']) assert.ok(css.includes(`:root[data-still] ${guide}`), guide);
});
