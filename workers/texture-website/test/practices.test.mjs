import test from 'node:test';
import assert from 'node:assert/strict';
import { PRACTICES } from '../src/practices.js';
import { DEFAULTS, lineOf } from '../assets/daily.js';
import { MATERIALS, LADDERS, slug } from '../src/vocabulary.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';

test('practice invitations carry the same readable expression into Quest', () => {
  assert.equal(PRACTICES.length, 4);
  for (const practice of PRACTICES) {
    const quest = new URL(practice.quest);
    assert.equal(quest.searchParams.get('line'), practice.line);
    const result = parse(practice.line, { eventPolicy: 'none' });
    assert.ok(result.success && !result.completeness?.proseFallback && result.errors.length === 0, practice.line);
    const texture = new URL(practice.texture, 'https://texture.website');
    const parts = texture.pathname.split('/').filter(Boolean);
    assert.equal(parts.length, 2, practice.texture);
    const layers = parts.map((part, i) => ({ mark: i ? part[0] : '', material: MATERIALS.find((m) => m.slug === (i ? part.slice(1) : part)) }));
    assert.ok(layers.every(({ material }) => material), practice.texture);
    const ladders = { ...DEFAULTS };
    for (const key of ['scene', 'light', 'wear', 'format']) {
      ladders[key] = LADDERS[key].find((word) => slug(word) === texture.searchParams.get(key));
      assert.ok(ladders[key], `${practice.name}: ${key}`);
    }
    assert.equal(lineOf({ layers, ladders, view: '' }), practice.line);
  }
});
