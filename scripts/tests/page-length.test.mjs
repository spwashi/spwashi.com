import test from 'node:test';
import assert from 'node:assert/strict';
import { LIMIT, SCROLLS, readLengths } from '../page-length.mjs';

/* Pages already over the limit, with a little room to fix a sentence. Lower or
   remove a line when a page gives up a room; never raise one. */
const RECORDED = {
  '/settings/': 5700, '/design/components/': 5300, '/topics/software/': 5200, '/services/': 5100,
  '/play/rpg-wednesday/': 4950, '/design/': 4950, '/recipes/': 4850, '/': 4400, '/about/website/': 4150,
  '/play/pie/': 3950, '/projects/spw-workbench/': 3350, '/topics/software/spw/': 3200, '/curriculum/': 3100,
  '/tools/midjourney/': 2800, '/play/': 2650,
};

test('a page is a room unless it is a scroll on purpose', () => {
  const grown = readLengths()
    .filter(({ route, words }) => !SCROLLS.has(route) && words > (RECORDED[route] ?? LIMIT))
    .map(({ route, words }) => `${route} ${words}`);
  assert.deepEqual(grown, [], 'give a section a path of its own: .spw/conventions/page-length.spw');
});
