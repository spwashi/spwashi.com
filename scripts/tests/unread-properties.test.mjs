import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { unreadProperties } from '../audit-unread-properties.mjs';

test('a value written and never read is named, and one read anywhere is not', () => {
  const { written, declared } = unreadProperties([
    ['a.js', "root.style.setProperty('--lost', 1); root.style.setProperty('--kept', 1); root.style.setProperty(`--op-${name}`, 1); root.style.setProperty('--op-x', 1);"],
    ['a.css', '.a { --idle: 1; --kept: 0; color: var(--kept, red); /* var(--idle) */ }'],
  ]);
  assert.deepEqual(written.map(([name]) => name), ['--lost']);
  assert.deepEqual(declared.map(([name]) => name), ['--idle']);
});

test('a charge field a module claims in the catalog is one a style reads', () => {
  const catalog = readFileSync('public/js/runtime/catalog/enhancement.js', 'utf8');
  const fields = [...catalog.matchAll(/electrostatics: \{[^}]*field: '(--[\w-]+)'/g)].map((match) => match[1]);
  assert.ok(fields.length >= 5);
  const sheets = readdirSync('public/css', { recursive: true }).filter((name) => name.endsWith('.css') && !name.startsWith('bundles')).map((name) => readFileSync(path.join('public/css', name), 'utf8')).join('\n');
  assert.deepEqual(fields.filter((field) => !new RegExp(`var\\(\\s*${field}(?![\\w-])`).test(sheets)), []);
});
