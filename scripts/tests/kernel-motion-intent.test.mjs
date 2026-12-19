import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';
import { deferTouchPress } from '../../public/js/kernel/touch-intent.js';
import { afterScrollRest, isScrollMoving } from '../../public/js/kernel/scroll-rest.js';

const down = (pointerType, pointerId, target = 'chip') => ({ type: 'pointerdown', pointerType, pointerId, target });
const lift = (type, pointerId) => ({ type, pointerId });

test('mouse and pen press on contact; a finger waits for its release', () => {
  const pressed = [];
  const press = deferTouchPress((event) => pressed.push(event));
  press.down(down('mouse', 1));
  press.down(down('pen', 2));
  assert.equal(pressed.length, 2, 'a mouse or pen down is already deliberate');

  const touch = down('touch', 3, 'card');
  press.down(touch);
  assert.equal(pressed.length, 2, 'a finger on contact is only a guess');
  press.end(lift('pointerup', 3));
  assert.equal(pressed.at(-1), touch, 'the tap replays its own pointerdown, target and all');
});

test('a touch that becomes a scroll never presses', () => {
  const pressed = [];
  const press = deferTouchPress((event) => pressed.push(event));
  press.down(down('touch', 4));
  press.end(lift('pointercancel', 4));
  press.end(lift('pointerup', 4));
  assert.equal(pressed.length, 0);
});

test('another finger lifting does not release a held touch', () => {
  const pressed = [];
  const press = deferTouchPress((event) => pressed.push(event));
  press.down(down('touch', 5));
  press.end(lift('pointerup', 6));
  assert.equal(pressed.length, 0, 'pointer ids keep two fingers apart');
  press.end(lift('pointerup', 5));
  assert.equal(pressed.length, 1);
});

test('work held for rest waits while the page moves, and runs once it is still', async () => {
  const scroll = () => window.dispatchEvent({ type: 'scroll' });
  const ran = [];

  scroll();
  assert.equal(isScrollMoving(), true, 'a scroll event starts motion');
  afterScrollRest(() => ran.push('flush'), 30);
  for (let step = 0; step < 4; step += 1) {
    await sleep(15);
    scroll();
  }
  assert.deepEqual(ran, [], 'nothing lands mid-flick');
  await sleep(90);
  assert.deepEqual(ran, ['flush'], 'it lands once the scroll has been still for the rest window');
  assert.equal(isScrollMoving(30), false);

  const cancel = afterScrollRest(() => ran.push('late'), 20);
  cancel();
  await sleep(50);
  assert.deepEqual(ran, ['flush'], 'a cancelled hold never runs');
});

test('either voice asks for less motion: the site setting or the system', async () => {
  const { prefersReducedMotion } = await import('../../public/js/kernel/dom-contracts.js');
  const page = (setting, systemReduces) => ({
    documentElement: { dataset: setting ? { spwReduceMotion: setting } : {} },
    defaultView: { matchMedia: (query) => ({ matches: systemReduces && query === '(prefers-reduced-motion: reduce)' }) },
  });
  assert.equal(prefersReducedMotion(page('on', false)), true, 'the setting alone is enough');
  assert.equal(prefersReducedMotion(page('off', true)), true, 'the system alone is enough; off means not asked here');
  assert.equal(prefersReducedMotion(page(undefined, true)), true);
  assert.equal(prefersReducedMotion(page('off', false)), false, 'motion runs only when neither asks');
});
