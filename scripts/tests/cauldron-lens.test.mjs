import assert from 'node:assert/strict';
import test from 'node:test';
import { dailyScene, castScene, draftScene, sceneText } from '../../public/js/interface/cauldron/scene.js';
import { composeLensPrompt } from '../../public/js/semantic/cauldron/lens.js';

test('composition intent changes the task while retaining every ingredient', () => {
  const outputs = ['connect', 'compare', 'apply'].map(intent => composeLensPrompt(['clay', 'rhythm'], { intent }));
  assert.equal(new Set(outputs).size, 3);
  for (const output of outputs) assert.match(output, /clay and rhythm/);
  assert.match(outputs[1], /difference/);
  assert.match(outputs[2], /how to check/);
});

test('page lens makes the same material relevant to its authored impact', () => {
  const result = composeLensPrompt(['clay', 'rhythm'], { lens: 'hospitality', impact: 'community-horizon', page: '/about/' });
  assert.match(result, /hospitality lens on \/about\//);
  assert.match(result, /community horizon/);
  assert.doesNotMatch(composeLensPrompt(['clay'], {}), /Through the/);
  assert.match(composeLensPrompt(['clay'], { intent: 'unknown' }), /relationship/);
});

test('the daily detail follows the local date while a campaign page supplies its own starting point', () => {
  const start = dailyScene('home-title', new Date(2026, 11, 12, 0, 1));
  assert.deepEqual(start, dailyScene('home-title', new Date(2026, 11, 12, 23, 59)));
  assert.notEqual(start.detail, dailyScene('home-title', new Date(2026, 11, 13)).detail);
  assert.deepEqual(['town-atlas-title', 'world-title', 'cast-title'].map(id => dailyScene(id).mode), ['rumor', 'rule', 'debt']);
});

test('each spell uses the selected detail unless the command supplies its own', () => {
  const seed = { detail: 'an old map', day: 12 };
  const casts = ['rule', 'debt', 'rumor'].map(mode => castScene('cast ' + mode, seed));
  assert.equal(new Set(casts.map(scene => scene.question)).size, 3);
  for (const scene of casts) assert.ok(scene.text.includes(seed.detail));
  const custom = castScene('  CAST  debt   a brass key ', seed);
  assert.equal(custom.detail, 'a brass key');
  assert.equal(custom.question, casts[1].question);
  assert.notEqual(custom.question, castScene('cast debt', { ...seed, day: 13 }).question);
  for (const input of ['', 'rule', 'cast', 'cast constructor', 'cast debtors']) assert.equal(castScene(input, seed), null);
});

test('a saved scene keeps its original question and writing across days and pages', () => {
  const seed = { detail: 'a library card', day: 12 };
  const scene = draftScene('a lost shoe', 'debt', seed);
  assert.deepEqual(scene, draftScene('cast debt a lost shoe', 'rule', seed));
  const later = { detail: 'a slice of pie', day: 13 };
  const reopened = draftScene(scene.detail, scene.mode, later, scene);
  assert.deepEqual(reopened, scene);
  assert.notEqual(draftScene(scene.detail, scene.mode, later).question, scene.question);
  assert.equal(sceneText(reopened, 'Only the baker wears boots.'), scene.text + '\n\nOnly the baker wears boots.');
  assert.equal(draftScene('  ', 'debt', later), null);
});

test('a note treats command-like titles as literal text and has no fiction prompt', () => {
  const note = draftScene('cast rumor', 'note', dailyScene('cast-title'));
  assert.equal(note.question, '');
  assert.equal(sceneText(note, 'Read again.'), 'cast rumor\n\nRead again.');
});
