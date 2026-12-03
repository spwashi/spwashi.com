import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyCharacterAnswers, characterSnackSeed } from '../../public/js/modules/profile/character-start.js';

test('snack prompts make a partial seed without inventing missing answers', () => {
  assert.equal(characterSnackSeed({ snack: '  dumpling ', sensation: '', place: 'a night market' }),
    'Snack: dumpling · Found: a night market');
  assert.equal(characterSnackSeed({ snack: '', sensation: ' ', place: '' }), '');
});

test('guided answers update only answered fields and leave the draft intact', () => {
  const draft = {
    header: { name: 'Old name', role: 'Keeper', tagline: 'Old line', sigil: '~' },
    sections: [{ heading: 'History', body: 'A kept memory' }],
    footer: { links: [{ href: '/play/', label: 'Play' }] },
  };
  const result = applyCharacterAnswers(draft, { name: '  Linden  ', role: '', tagline: '  ' });
  assert.deepEqual(result.changed, ['name']);
  assert.deepEqual(result.profile.header, { ...draft.header, name: 'Linden' });
  assert.equal(result.profile.sections, draft.sections);
  assert.equal(result.profile.footer, draft.footer);
  assert.equal(draft.header.name, 'Old name');
});

test('skipped answers make no changes to card fields', () => {
  const draft = { header: { name: 'Linden', role: 'Scout', tagline: 'A light' } };
  const result = applyCharacterAnswers(draft, { name: '', role: '', tagline: '' });
  assert.deepEqual(result.changed, []);
  assert.deepEqual(result.profile, draft);
});
