/**
 * The cauldron's count line as one Spw expression (no DOM).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { EXPRESSION_FORMS, composeLiveExpression, expressionPart, heldPart } from '../../public/js/interface/cauldron/live-expression.js';
import { scanSpwExpression } from '../../public/js/semantic/spw-expression-geometry.js';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';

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
    assert.equal(composeLiveExpression(held('costume', 'seed card')).prompt, 'costume and seed card');
    assert.equal(composeLiveExpression(held('Roll for initiative')).prompt, 'roll for initiative');
    assert.equal(composeLiveExpression([]).prompt, '');
    assert.equal(composeLiveExpression(held('a', 'b'), { intent: 'compare' }).prompt, 'a against b');
    assert.equal(composeLiveExpression(held('a', 'b'), { intent: 'sequence' }).prompt, 'a, then b');
    assert.equal(composeLiveExpression(held('a', 'b'), { intent: 'apply' }).prompt, 'a becoming b');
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

  it('writes a phrase, an unbalanced (including unclosed <capsule) or an overlong expression as one name', () => {
    assert.equal(heldPart({ expression: 'Roll for initiative', label: 'Roll for initiative' }), 'roll_for_initiative');
    assert.equal(heldPart({ expression: 'scene{open', label: 'Open scene' }), 'open_scene');
    assert.equal(heldPart({ expression: 'scene<open', label: 'Open capsule' }), 'open_capsule');
    assert.equal(heldPart({ expression: `x{${'a, '.repeat(40)}b}`, label: 'Long list' }), 'long_list');
    assert.equal(heldPart({ expression: '~boonhonk' }), '~boonhonk');
  });

  it('writes a label as an expression part', () => {
    assert.equal(expressionPart('  200-day chunks '), '200_day_chunks');
    assert.equal(expressionPart('^seed'), 'seed');
  });

  it('uses honest container delimiters ({} body vs () scope) and avoids tight-dot mode padding across diverse expressions', () => {
    const pair = [
      { expression: '(continuous)shape{ stretch, bend } ~ invariant{ connected, boundary, hole }', label: 'Topology' },
      { expression: '!compile[ast](ir){ parse ~> lower ~> emit }<target>', label: 'Compilers' },
    ];

    const singleWithLens = composeLiveExpression([pair[0]], { lens: 'reading' });
    assert.equal(singleWithLens.text, '~cauldron[reading]{(continuous)shape{ stretch, bend } ~ invariant{ connected, boundary, hole }}');
    assert.equal(singleWithLens.mode, 'reading');

    const compare = composeLiveExpression(pair, { intent: 'compare' });
    assert.equal(compare.prefix, '?');
    assert.equal(compare.operator, 'wonder');
    assert.equal(compare.open, '(');
    assert.equal(compare.close, ')');
    assert.equal(compare.mode, '');
    // Leading `(` inside `(` is padded so it never merges into `((` NRange.
    assert.equal(compare.line, '?cauldron( (continuous)shape{ stretch, bend } ~ invariant{ connected, boundary, hole } <> !compile[ast](ir){ parse ~> lower ~> emit }<target> )');

    const sequence = composeLiveExpression(pair, { intent: 'sequence', lens: 'systems' });
    assert.equal(sequence.prefix, '~');
    assert.equal(sequence.open, '{');
    assert.equal(sequence.mode, 'systems');
    assert.equal(sequence.line, '~cauldron[systems]{(continuous)shape{ stretch, bend } ~ invariant{ connected, boundary, hole }; !compile[ast](ir){ parse ~> lower ~> emit }<target>}');

    const apply = composeLiveExpression(pair, { intent: 'apply', mixed: true, lens: 'reading' });
    assert.equal(apply.prefix, '^');
    assert.equal(apply.operator, 'integration');
    assert.equal(apply.mode, 'reading');
    assert.equal(apply.line, '^cauldron[reading]{(continuous)shape{ stretch, bend } ~ invariant{ connected, boundary, hole } ~> !compile[ast](ir){ parse ~> lower ~> emit }<target>}');

    // Every semantic form must balance and parse cleanly in the pinned Spw workbench parser.
    for (const intent of Object.keys(EXPRESSION_FORMS)) {
      for (const lens of ['', 'reading']) {
        for (const mixed of [false, true]) {
          const composed = composeLiveExpression(pair, { intent, lens, mixed });
          assert.equal(scanSpwExpression(composed.line).balanced, true, `unbalanced ${composed.line}`);
          const parsed = parse(composed.line);
          assert.equal(parsed.errors?.length || 0, 0, `parse failed for ${composed.line}`);
        }
      }
    }
  });
});
