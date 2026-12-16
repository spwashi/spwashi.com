import test from 'node:test';
import assert from 'node:assert/strict';
import { PATHS, PATH_KEY, createPathMemory } from '../src/story-paths.js';

const { read, remember, preference } = createPathMemory();
const empty = { version: 1, enabled: true, choices: [] };

test('each room offers three distinct authored continuations to real neighboring rooms', () => {
  const rooms = Object.keys(PATHS);
  for (const [room, choices] of Object.entries(PATHS)) {
    assert.deepEqual(choices.map((choice) => choice.key), ['near', 'wonder', 'motion']);
    assert.equal(new Set(choices.map((choice) => choice.to)).size, 3);
    for (const choice of choices) {
      assert.ok(choice.label && choice.beat);
      assert.ok(rooms.includes(choice.to) && choice.to !== room);
    }
  }
  assert.match(PATH_KEY, /^smut\.today\./);
});

test('only an enabled memory keeps a choice, and a changed choice replaces that day and room', () => {
  assert.equal(remember(null, '2026-12-05', 'threshold', 'near').enabled, false);
  const first = remember(empty, '2026-12-05', 'threshold', 'near');
  const changed = remember(first, '2026-12-05', 'threshold', 'wonder');
  assert.deepEqual(changed.choices, [{ date: '2026-12-05', room: 'threshold', key: 'wonder' }]);
  assert.equal(preference(changed, '2026-12-05'), 'wonder');
  assert.deepEqual(empty.choices, [], 'the original state is not mutated');
});

test('a week of choices suggests the most frequent direction, with recent choices breaking ties', () => {
  let state = empty;
  state = remember(state, '2026-12-01', 'dossier', 'near');
  state = remember(state, '2026-12-02', 'threshold', 'wonder');
  assert.equal(preference(state, '2026-12-02'), 'wonder');
  state = remember(state, '2026-12-05', 'dispatch', 'near');
  assert.equal(preference(state, '2026-12-05'), 'near');
  assert.equal(preference(state, '2026-12-09'), 'near', 'older days expire');
  assert.equal(preference(state, '2026-12-12'), null, 'nothing lasts past seven days');
});

test('untrusted, future, malformed, oversized, and obsolete stored choices cannot escape the model', () => {
  const stored = { version: 1, enabled: true, choices: [
    { date: '2026-11-28', room: 'dossier', key: 'near' },
    { date: '2026-12-06', room: 'dossier', key: 'near' },
    { date: '2026-02-30', room: 'dossier', key: 'near' },
    { date: '2026-12-05', room: 'unknown', key: 'near' },
    { date: '2026-12-05', room: 'dossier', key: 'near', text: 'not retained' },
  ] };
  assert.deepEqual(read(stored, '2026-12-05').choices, [{ date: '2026-12-05', room: 'dossier', key: 'near' }]);
  assert.equal(read({ ...stored, version: 2 }, '2026-12-05').enabled, false);
  assert.equal(read(stored, 'not-a-date').enabled, false);
});
