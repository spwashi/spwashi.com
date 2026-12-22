import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const ROOT = new URL('../../public/css/', import.meta.url);
// A fixed layer over the whole screen: its insets give it a width.
const SIZED = new Set(['effects/crossing.css']);

/* `contain: inline-size` (and size, strict) takes away an element's own width.
   The reset once gave it to every section, and 32 pages folded a column to a
   sliver. A size container does the same, but says so with container-type and
   is a choice made for one host. */
test('no rule takes away an element\'s own width through contain', () => {
  const found = readdirSync(ROOT, { recursive: true })
    .map((path) => String(path).replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.css') && !path.startsWith('bundles/') && !SIZED.has(path))
    .flatMap((path) => {
      const css = readFileSync(new URL(path, ROOT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      return [...css.matchAll(/(?<![-\w])contain\s*:\s*([^;}]+)/g)]
        .filter(([, value]) => /(?<![-\w])(inline-size|size|strict)(?![-\w])/.test(value))
        .map(([rule]) => `${path}: ${rule}`);
    });
  assert.deepEqual(found, []);
});
