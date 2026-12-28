// The set's pinch (workers/lib/pinch.js): factshift.center's thresholds and words. Where it is carried is carried.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { PINCH, PINCH_MODES, cueOf, getPinchMode, thresholdOf } from '../../lib/pinch.js';

const factshift = (file) => new URL(`../../factshift-center/app/src/js/${file}`, import.meta.url);
const app = existsSync(factshift('simulation/pinch.ts'));

test('the pinch steps where factshift.center\'s does, in its words', { skip: !app && 'the factshift.center app is not checked out here' }, () => {
  const pinch = readFileSync(factshift('simulation/pinch.ts'), 'utf8');
  const cue = readFileSync(factshift('ui/scale-cue.ts'), 'utf8');
  assert.match(pinch, new RegExp(`const SPREAD = ${PINCH.enter};`));
  assert.match(pinch, new RegExp(`const CLOSED = ${PINCH.up};`));
  assert.match(pinch, new RegExp(`Math\\.exp\\(-event\\.deltaY / ${PINCH.wheel}\\)`));
  for (const [sign, at, words] of [['>=', PINCH.enter, '#>enter · '], ['>=', PINCH.keep, '#>keep · '], ['<=', PINCH.up, '^up · '], ['<=', PINCH.near, '^near · ']]) {
    assert.ok(cue.includes(`scale ${sign} ${at}`), `scale ${sign} ${at}`);
    assert.ok(cue.includes(`\`${words}`), words);
  }
  assert.ok(cue.includes("`${base} → ${input.action}`") && cue.includes('×${(input.scale ?? 1).toFixed(2)}'), 'the cue reads @plane · ×1.60 → action');
});

test('a pinch defaults to continuous scale and arms octave jumps only past 2.0× / 0.5×', () => {
  assert.deepEqual(PINCH_MODES, ['scale', 'jump', 'off']);
  assert.equal(getPinchMode(), 'scale');
  // Ordinary resizing (0.68×..1.49×) never fires a jump cue.
  assert.deepEqual(thresholdOf(1.35, 'close-up', 'wide'), { direction: null, action: '', armed: false });
  assert.deepEqual(thresholdOf(0.75, 'close-up', 'wide'), { direction: null, action: '', armed: false });
  assert.deepEqual(thresholdOf(1.6, 'close-up', 'wide'), { direction: 'in', action: '#>keep · close-up', armed: false });
  assert.deepEqual(thresholdOf(2, 'close-up', 'wide'), { direction: 'in', action: '#>enter · close-up', armed: true });
  assert.deepEqual(thresholdOf(0.65, 'close-up', 'wide'), { direction: 'out', action: '^near · wide', armed: false });
  assert.deepEqual(thresholdOf(0.5, 'close-up', 'wide'), { direction: 'out', action: '^up · wide', armed: true });
  assert.equal(thresholdOf(2.5, null, 'wide').armed, false, 'no step in, no step');
  assert.equal(cueOf('shot', 1.6, '#>keep · close-up'), '@shot · ×1.60 → #>keep · close-up');
  assert.equal(cueOf('vibe', 0.9, ''), '@vibe · ×0.90');
});
