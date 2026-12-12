// workers/lib/clean-still.js: the capture mode that clears a page for a still, wherever a unit carries it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STILL_MODES, nextStillMode, stillLabel } from '../../lib/clean-still.js';
import { carriers, othersOf } from './carriers.mjs';

test('the clean-still ring steps studio -> plate -> pure -> studio with clear labels', () => {
  assert.deepEqual(STILL_MODES, ['', 'plate', 'pure']);
  assert.equal(nextStillMode(''), 'plate');
  assert.equal(nextStillMode('plate'), 'pure');
  assert.equal(nextStillMode('pure'), '');
  assert.equal(stillLabel(''), 'Still');
  assert.equal(stillLabel('plate'), 'Still: plate');
  assert.equal(stillLabel('pure'), 'Still: pure');
});

test('each unit that carries the still mounts it and says what a still hides', () => {
  const units = carriers('clean-still.js');
  assert.ok(units.length > 0, 'some unit carries the still');
  for (const { unit, rel } of units) {
    assert.ok(othersOf(unit, '.js', rel).some((file) => /mountCleanStill\(/.test(file.text)), `${unit.id} mounts the still`);
    assert.ok(othersOf(unit, '.css', 'clean-still.css').some((file) => /:root\[data-still/.test(file.text)), `${unit.id} says what a still hides`);
  }
});
