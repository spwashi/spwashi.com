import test from 'node:test';
import assert from 'node:assert/strict';
import { addressOf, promptOf, readShot } from '../src/compose.js';
import { DEFAULT_SUBJECT, SUBJECTS } from '../src/vocabulary.js';

test('material studies survive an attention address and appear once in its prompt', () => {
  for (const [key, file] of [['refracted-glass', 'refracted-glass-style.jpg'], ['brass-weave', 'brass-weave-style.jpg']]) {
    const shot = readShot('/a-workshop', `?sref=${key}&sw=300`, '2026-12-02');
    const url = new URL(addressOf(shot), 'https://attention.productions');
    assert.equal(url.searchParams.get('sref'), key);
    const prompt = promptOf(shot).midjourney;
    assert.ok(prompt.includes(`https://texture.website/${file}`));
    assert.equal((prompt.match(/--sref/g) || []).length, 1);
    assert.match(prompt, /--sw 300/);
  }
});

test('subject invitations preserve the shot settings in their addresses', () => {
  const original = readShot('/a-laminated-folio', '?shot=close-up&light=lamplight&material=vellum', '2026-12-02');
  assert.equal(DEFAULT_SUBJECT, 'a laminated folio');
  for (const { subject } of SUBJECTS) {
    const address = addressOf({ ...original, subject, layers: null });
    const url = new URL(address, 'https://attention.productions');
    const reopened = readShot(url.pathname, url.search, '2026-12-02');
    assert.equal(reopened.subject, subject);
    assert.equal(reopened.shot, original.shot);
    assert.equal(reopened.light, original.light);
    assert.equal(reopened.material?.slug, original.material?.slug);
  }
});
