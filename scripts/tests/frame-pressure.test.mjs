import test from 'node:test';
import assert from 'node:assert/strict';
import { createFramePressure, passCostOf, sliceBudgetFor } from '../../public/js/runtime/orchestration/frame-pressure.js';
import { createModuleScheduler } from '../../public/js/runtime/orchestration/scheduler.js';

test('a dearer pass earns a wider slice, inside its bounds', () => {
  assert.equal(sliceBudgetFor(0), 10);
  assert.equal(sliceBudgetFor(12), 10);
  assert.equal(sliceBudgetFor(60), 30);
  assert.equal(sliceBudgetFor(900), 48);
});

test('only the render share of a long frame counts as the pass', () => {
  const frame = { entryType: 'long-animation-frame', startTime: 100, duration: 200, renderStart: 220, styleAndLayoutStart: 240 };
  assert.equal(passCostOf(frame), 60);
  assert.equal(passCostOf({ entryType: 'longtask', startTime: 0, duration: 300 }), 0);
});

test('idle work waits out a long frame, and never past its limit', async () => {
  let clock = 0;
  const view = { setTimeout: (fn, ms) => { clock += ms; queueMicrotask(fn); } };
  const pressure = createFramePressure({ view, now: () => clock });
  clock = 1000;
  assert.equal(await pressure.whenQuiet({ quiet: 240 }), 0, 'a page already quiet does not wait');
  pressure.note({ entryType: 'longtask', startTime: 900, duration: 100 });
  assert.equal(await pressure.whenQuiet({ quiet: 240 }), 240);
  pressure.note({ entryType: 'longtask', startTime: clock, duration: 60000 });
  assert.equal(await pressure.whenQuiet({ quiet: 240, limit: 500 }), 500);
});

test('the immediate layer fetches every file before it mounts any, settings first', async () => {
  const log = [];
  const def = (id, ms) => ({ id, layer: 'core', load: () => new Promise((resolve) => setTimeout(() => { log.push(`load ${id}`); resolve({ id }); }, ms)) });
  const broken = { id: 'broken', layer: 'core', load: () => Promise.reject(new Error('gone')) };
  const scheduler = createModuleScheduler({
    mountWhen: { IMMEDIATE: 'immediate' }, regionStates: {}, html: null, pageStates: {}, setPageState() {}, getRoots: () => [], annotateModuleTrigger() {},
    shouldScheduleDefinition: () => true,
    mountDefinition: async (d, ctx, root, index, loaded) => { log.push(`mount ${d.id}${loaded ? '' : ' unloaded'}`); },
    beginMountBatch: () => log.push('begin'), endMountBatch: () => log.push('end'),
  });
  await scheduler.mountImmediateLayer([def('shell', 1), broken, def('site-settings', 12)], {}, { label: 'core' });
  assert.deepEqual(log, ['load shell', 'load site-settings', 'begin', 'mount site-settings', 'mount shell', 'mount broken unloaded', 'end']);
});
