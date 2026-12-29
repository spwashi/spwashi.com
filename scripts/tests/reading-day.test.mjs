import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readingFor } from '../../public/js/modules/topics/reading-day.js';

test('every local day of 2027 has a distinct authored destination and a repeatable assignment', () => {
  const links = new Set();
  for (let i = 1; i <= 365; i++) {
    const date = new Date(2027, 0, i);
    const entry = readingFor(date);
    assert.equal(entry.day, i);
    assert.deepEqual(readingFor(date, entry.mode), entry);
    assert.equal(readingFor(date, 'film').href, entry.href);
    const [route, id] = entry.href.split('#');
    assert.ok(readFileSync('.' + route + 'index.html', 'utf8').includes('id="' + id + '"'), entry.href);
    links.add(entry.href);
  }
  assert.equal(links.size, 365);
  assert.equal(readingFor(new Date(2026, 11, 31)), null);
  assert.equal(readingFor(new Date(2028, 0, 1)), null);
});
