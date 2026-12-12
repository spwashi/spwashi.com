// A kit piece is held where it is carried. A unit that copies one of
// workers/lib's scripts into its assets loads it, links its stylesheet on
// every page, and names both in its service worker, so no page arrives,
// online or off, with half a piece. The copies' bytes are check:workers'
// kinship check; what a unit does with a piece is its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { escapeRe } from '../edge.js';
import { KIT, carriers, othersOf, pagesOf, servedBy } from './carriers.mjs';

const pieces = readdirSync(KIT).filter((name) => name.endsWith('.js')).flatMap((name) => carriers(name).map((carrier) => ({ ...carrier, name })));

test('every kit piece a unit carries is loaded, styled on every page, and kept for offline use', () => {
  assert.ok(pieces.length > 20, `${pieces.length} pieces carried`);
  const problems = [];
  for (const { unit, rel, name } of pieces) {
    const css = existsSync(path.join(KIT, name.replace(/\.js$/, '.css'))) ? rel.replace(/\.js$/, '.css') : null;
    const pages = pagesOf(unit);
    const loads = new RegExp(`(?:from\\s*|import\\(\\s*)["'](?:\\.{0,2}/)*${escapeRe(rel)}["']`);
    if (!othersOf(unit, '.js', rel).some((file) => loads.test(file.text)) && !pages.some((page) => page.text.includes(`src="/${rel}"`))) problems.push(`${unit.id} carries /${rel} and nothing loads it`);
    if (css) for (const page of pages) if (!page.text.includes(`href="/${css}"`)) problems.push(`${unit.id}/${page.rel} does not link /${css}`);
    const sw = servedBy(unit).find((file) => file.rel === 'sw.js');
    if (sw) for (const one of [rel, css].filter(Boolean)) if (!sw.text.includes(`/${one}`)) problems.push(`${unit.id}'s service worker does not keep /${one}`);
  }
  assert.deepEqual(problems, []);
});
