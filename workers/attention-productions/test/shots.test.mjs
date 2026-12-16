// attention.productions' shots under the set's pinch (workers/lib/pinch.js): in is a tighter shot, out a wider one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SHOT_DEPTH, stepShot } from '../src/compose.js';

test('on attention.productions, in is a tighter shot and out a wider one', () => {
  const at = (shot) => ({ shot });
  assert.equal(stepShot(at('wide'), 'in'), 'medium');
  assert.equal(stepShot(at('wide'), 'out'), 'establishing');
  assert.equal(stepShot(at('establishing'), 'out'), null, 'out past establishing is the set');
  assert.equal(stepShot(at('extreme close-up'), 'in'), null);
  assert.equal(stepShot(at('overhead'), 'in'), 'close-up', 'an angle stands at a medium\'s depth');
  // In and out undo each other at every depth but the two ends.
  for (const shot of SHOT_DEPTH) {
    const tighter = stepShot(at(shot), 'in');
    if (tighter) assert.equal(stepShot(at(tighter), 'out'), shot, `${shot} -> ${tighter} -> back`);
  }
  assert.deepEqual(SHOT_DEPTH.filter((shot) => !stepShot(at(shot), 'in') || !stepShot(at(shot), 'out')), ['establishing', 'extreme close-up']);
});
