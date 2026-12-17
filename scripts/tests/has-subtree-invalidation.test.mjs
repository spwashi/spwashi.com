// A :has() on an ancestor compound, followed by a last compound with no type,
// class, id or attribute (`:not(...)`, `*`, `:last-child`), gives Chrome no
// feature to narrow the restyle. Every node added anywhere then restyles the
// whole page under each :has() anchor, html and body included. Measured on
// /about/: 1,103 elements per insert with one such rule, 559 without it.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import test from 'node:test';

const CSS_ROOT = 'public/css';

function cssFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === 'bundles' ? [] : cssFiles(path);
    return entry.name.endsWith('.css') ? [path] : [];
  });
}

function closeParen(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return text.length - 1;
}

function splitTop(text, isSplit) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth += 1;
    else if (ch === ')' || ch === ']') depth -= 1;
    if (!depth && isSplit(ch)) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

const alternatives = (list) => splitTop(list, (ch) => ch === ',');
const compounds = (selector) => splitTop(selector, (ch) => ' >+~'.includes(ch));

// True when a compound carries a type, class, id or attribute Chrome can key on.
function featured(compound) {
  if (/^[a-z]/i.test(compound)) return true;
  for (let i = 0; i < compound.length; i += 1) {
    const ch = compound[i];
    if (ch === '.' || ch === '#' || ch === '[') return true;
    if (ch !== ':') continue;
    const name = compound.slice(i).match(/^::?([a-z-]+)/i);
    if (!name) continue;
    const open = i + name[0].length;
    if (compound[open] !== '(') {
      i = open - 1;
      continue;
    }
    const close = closeParen(compound, open);
    if (/^(is|where)$/.test(name[1])) {
      const args = alternatives(compound.slice(open + 1, close));
      if (args.every((arg) => featured(compounds(arg).at(-1) || ''))) return true;
    }
    i = close;
  }
  return false;
}

function offenders(selector) {
  const out = [];
  for (const complex of alternatives(selector)) {
    const wrap = complex.match(/^:(?:is|where)\(/);
    if (wrap && closeParen(complex, wrap[0].length - 1) === complex.length - 1) {
      out.push(...offenders(complex.slice(wrap[0].length, -1)));
      continue;
    }
    const parts = compounds(complex);
    if (parts.length < 2 || !parts.slice(0, -1).some((part) => part.includes(':has('))) continue;
    if (!featured(parts.at(-1))) out.push(complex);
  }
  return out;
}

function selectorsIn(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const found = [];
  for (const match of text.matchAll(/([^{};]*)\{/g)) {
    const selector = match[1].replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();
    if (selector && !selector.startsWith('@') && selector.includes(':has(')) found.push(selector);
  }
  return found;
}

test('offenders() flags a :has() ancestor over a featureless last compound', () => {
  assert.equal(offenders('.a:has(> figure) > :not(figure)').length, 1);
  assert.equal(offenders(':where(.a:has(> :nth-child(7):last-child) > :last-child)').length, 1);
  assert.equal(offenders('.a:has(> figure) > :is(.b, [data-x])').length, 0);
  assert.equal(offenders(':where(.a, .b):has(.c:is(:hover)) :where(.c, .d):is(:hover, [x])').length, 0);
  assert.equal(offenders('.a > .b:not(:has(> .c))').length, 0);
  assert.equal(offenders('.a > :not(.b):is(:has(~ figure), figure ~ *)').length, 0);
});

test('no stylesheet puts a :has() above a last compound with nothing to key on', () => {
  const found = [];
  for (const file of cssFiles(CSS_ROOT)) {
    for (const selector of selectorsIn(readFileSync(file, 'utf8'))) {
      for (const complex of offenders(selector)) found.push(`${relative('.', file)}: ${complex}`);
    }
  }
  assert.deepEqual(found, []);
});
