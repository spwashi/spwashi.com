/**
 * The cauldron's count line as one Spw expression (no DOM).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { composeLiveExpression, expressionPart, heldPart } from '../../public/js/interface/cauldron/live-expression.js';

const held = (...labels) => labels.map((label) => ({ label }));

describe('cauldron live expression', () => {
  it('rests on the ground operator when nothing is held', () => {
    const e = composeLiveExpression([]);
    assert.equal(e.text, '.cauldron{}');
    assert.equal(e.operator, 'ground');
  });

  it('holds with ~ for one, then reads ready with * from two, as the copy says', () => {
    assert.equal(composeLiveExpression(held('Costume')).text, '~cauldron{costume}');
    const ready = composeLiveExpression(held('costume', 'seed card'));
    assert.equal(ready.text, '*cauldron{costume, seed_card}');
    assert.equal(ready.operator, 'value');
    assert.equal(composeLiveExpression(held('costume', 'seed card', 'ink')).text, '*cauldron{costume, seed_card, ink}');
  });

  it('lifts to ^ only while a mix of two or more is showing', () => {
    assert.equal(composeLiveExpression(held('a1', 'b2'), { mixed: true }).text, '^cauldron{a1, b2}');
    assert.equal(composeLiveExpression(held('a1'), { mixed: true }).prefix, '~');
  });

  it('names each held part once and counts what it does not show, carrying all of them', () => {
    const e = composeLiveExpression(held('ink', 'ink', 'a', 'bb', 'cc', 'dd', 'ee', 'ff', 'gg'));
    assert.equal(e.text, '*cauldron{ink, a, bb, cc, dd, ee, +2}');
    assert.equal(e.line, '*cauldron{ink, a, bb, cc, dd, ee, ff, gg}');
    assert.match(e.label, /^9 held, ready/);
  });

  it('holds each expression whole, so its own commas stay inside its braces', () => {
    const e = composeLiveExpression([
      { expression: '#>home_frame{ software, art, spw }<atlas>', label: 'Sparse home frame' },
      { expression: 'kernel[entry]{orient}', label: 'Orient' },
    ]);
    assert.equal(e.text, '*cauldron{#>home_frame{ software, art, spw }<atlas>, kernel[entry]{orient}}');
    assert.deepEqual(e.parts, ['#>home_frame{ software, art, spw }<atlas>', 'kernel[entry]{orient}']);
  });

  it('writes a phrase, an unbalanced or an overlong expression as one name', () => {
    assert.equal(heldPart({ expression: 'Roll for initiative', label: 'Roll for initiative' }), 'roll_for_initiative');
    assert.equal(heldPart({ expression: 'scene{open', label: 'Open scene' }), 'open_scene');
    assert.equal(heldPart({ expression: `x{${'a, '.repeat(40)}b}`, label: 'Long list' }), 'long_list');
    assert.equal(heldPart({ expression: '~boonhonk' }), '~boonhonk');
  });

  it('writes a label as an expression part', () => {
    assert.equal(expressionPart('  200-day chunks '), '200_day_chunks');
    assert.equal(expressionPart('^seed'), 'seed');
  });
});
