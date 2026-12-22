import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';

const ROOT = new URL('../../public/js/', import.meta.url);
const OWNER = 'kernel/dom-contracts.js';

test('one file answers whether the primary pointer is coarse', () => {
  const asking = readdirSync(ROOT, { recursive: true })
    .map((path) => String(path).replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.js') && path !== OWNER)
    .filter((path) => {
      const source = readFileSync(new URL(path, ROOT), 'utf8');
      return /matchMedia\??\.?\(\s*['"`]\(pointer: coarse\)['"`]\s*\)\s*\??\.\s*matches/.test(source);
    });
  assert.deepEqual(asking, [], `import isCoarsePointerEnvironment from ${OWNER} instead`);
});
