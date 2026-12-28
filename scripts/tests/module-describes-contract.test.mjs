import assert from 'node:assert/strict';
import test from 'node:test';

import { MODULE_DEFS } from '../../public/js/runtime/catalog/index.js';
import { listModuleCatalogIndex } from '../../public/js/runtime/catalog/normalize.js';
import {
  parseModuleDescribes,
  pictureConsequence,
} from '../../public/js/runtime/catalog/describes-contract.js';
import { joinMidjourneyPrompt, orderModulePictures } from '../../public/js/interface/prompt-utils.js';

test('catalog hosts use current public nouns without compatibility aliases', () => {
  for (const def of MODULE_DEFS) {
    assert.doesNotMatch(def.selector || '', /\.(?:site-frame|operator-chip)\b/, def.id);
  }
  for (const id of ['frame-navigator', 'variant-selection', 'navigation-spells']) {
    const def = MODULE_DEFS.find((entry) => entry.id === id);
    assert.match(def.selector, /\.spw-(?:frame|chip)\b/, id);
  }
});

test('describes dialect splits expression clauses from trailing gloss', () => {
  const expression = parseModuleDescribes(
    'cauldron[gather|mix|garden] force[operator] emergence[composition]',
  );
  assert.equal(expression.grade, 'expression');
  assert.deepEqual(expression.subjects, ['cauldron', 'force', 'emergence']);
  assert.deepEqual(expression.modes, ['gather|mix|garden', 'operator', 'composition']);
  assert.equal(expression.gloss, '');
  assert.equal(expression.spell, expression.raw);

  const mixed = parseModuleDescribes(
    'sigil[anatomy]{hydrate.split} raw fused text -> operand elements',
  );
  assert.equal(mixed.grade, 'mixed');
  assert.deepEqual(mixed.subjects, ['sigil']);
  assert.deepEqual(mixed.directions, ['hydrate.split']);
  assert.equal(mixed.expression, 'sigil[anatomy]{hydrate.split}');
  assert.equal(mixed.gloss, 'raw fused text -> operand elements');

  const prose = parseModuleDescribes(
    'page-wide layout stability observer with explicit cleanup of PerformanceObserver state',
  );
  assert.equal(prose.grade, 'prose');
  assert.deepEqual(prose.subjects, []);
  assert.equal(prose.spell, prose.raw);
});

test('catalog index groups modules by describes subject', () => {
  const index = listModuleCatalogIndex(MODULE_DEFS);
  assert.ok(index.byDescribesSubject.cauldron?.includes('cauldron'));
  assert.ok(index.byDescribesGrade.expression?.length);
  const cauldron = index.modules.find((row) => row.id === 'cauldron');
  assert.equal(cauldron.describesGrade, 'expression');
  assert.ok(cauldron.describesSubjects.includes('cauldron'));
});

test('a picture reads the gloss, or the nouns in the braces', () => {
  const texture = MODULE_DEFS.find((def) => def.id === 'texture-slice');
  const provenance = MODULE_DEFS.find((def) => def.id === 'image-provenance');
  assert.equal(
    pictureConsequence(texture.describes),
    'paper, linen, harlequin, wash, resin, cicada, mycelium, honeycomb, glitch, lift, edge',
  );
  assert.equal(
    pictureConsequence(provenance.describes),
    'one mark per picture from where it is kept',
  );
  assert.equal(
    pictureConsequence('texture[slice]{paper.linen.harlequin.wash.auto}<glitch.lift.screenshot>'),
    'paper, linen, harlequin, wash, glitch, lift',
  );
  assert.equal(
    pictureConsequence('sigil[anatomy]{hydrate.split} raw fused text -> operand elements'),
    '',
  );
  assert.equal(
    pictureConsequence('projects-state spend:none updates:{dom} visual:inspect'),
    '',
  );
  assert.equal(
    pictureConsequence('pair[both]{turn; look}<painting material> two pictures that share something; a button names what the next two share, and the day deals the order'),
    'painting material',
  );
  assert.equal(
    pictureConsequence('profile[name|role] fill the fields and the card previews itself; presets load from the page'),
    '',
  );
});

test('a Midjourney line uses those pictures and leaves the house tag off', () => {
  const line = joinMidjourneyPrompt('a quiet window, high detail', [
    'one mark per picture from where it is kept',
    'paper, linen, wash',
    'one mark per picture from where it is kept',
    'ink on vellum',
    'a fifth that waits',
  ]);
  assert.equal(
    line,
    'a quiet window, high detail, one mark per picture from where it is kept, paper, linen, wash, ink on vellum',
  );
  assert.doesNotMatch(line, /hyper-detailed|cinematic composition|8k|--ar 16:9/);
  assert.equal(joinMidjourneyPrompt('high detail', []), 'high detail');
  assert.deepEqual(
    orderModulePictures([
      'one mark per picture from where it is kept',
      'paper, linen, wash',
      'one mark per picture from where it is kept',
    ]),
    ['paper, linen, wash', 'one mark per picture from where it is kept'],
  );
});

test('catalog describes stay mostly expression or mixed, not prose comments', () => {
  const grades = MODULE_DEFS.map((def) => parseModuleDescribes(def.describes).grade);
  const prose = grades.filter((grade) => grade === 'prose').length;
  const named = grades.filter((grade) => grade === 'expression' || grade === 'mixed').length;
  assert.ok(named > prose, `expected named describes (${named}) to outnumber prose (${prose})`);
});
