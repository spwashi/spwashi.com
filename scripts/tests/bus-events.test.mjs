import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { bus } from '../../public/js/kernel/bus.js';
import { readCensus } from '../bus-census.mjs';

/* .spw/conventions/bus-events.spw is the contract these hold. */
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'public/js'], { encoding: 'utf8' }).split('\n')
  .filter((file) => file.endsWith('.js') && !/\/(generated|vendor)\//.test(file) && !/spw-workbench-reader/.test(file))
  .map((file) => ({ file, source: readFileSync(file, 'utf8') }));
const census = readCensus(files);

/* Said from a console, another tool, or nowhere yet. The list may only shrink. */
const WAITED_FOR = ['beat:request', 'packet-seed', 'page-extended', 'qa:enter-screenshot',
  'rhythm:measure', 'rhythm:phase', 'rhythm:pulse', 'rhythm:reset', 'rhythm:start', 'rhythm:stop', 'rhythm:tempo'];
const WITHOUT_FAMILY = 86;

test('no module waits for a name nobody says', () => {
  const deaf = [...census].filter(([, row]) => row.heard.size && !row.sent.size && !row.indirect).map(([name]) => name);
  assert.deepEqual(deaf.filter((name) => !WAITED_FOR.includes(name)), []);
  assert.deepEqual(WAITED_FOR.filter((name) => !deaf.includes(name)), [], 'met its other half: take it off the list');
});

test('a new event names its family', () => {
  const bare = [...census.keys()].filter((name) => !name.includes(':'));
  assert.ok(bare.length <= WITHOUT_FAMILY, `${bare.length} names have no family, ${WITHOUT_FAMILY} allowed: write family:form`);
});

test('a handler that wants the detail uses hear, not on', () => {
  const mistaken = files.flatMap(({ file, source }) => [...source.matchAll(/\b\w*[bB]us\??\.on\??\.?\([^,()]+,\s*\(?(detail|payload|applied|settings|packet)\b/g)].map((match) => `${file}: ${match[0]}`));
  assert.deepEqual(mistaken, []);
});

test('hear hands over the detail, and a held state reaches a late listener once', () => {
  const heard = [];
  bus.emit('collection-updated', { tier: 'pair' });
  const off = bus.hear('collection-updated', (detail, event) => heard.push([detail.tier, event === null]));
  bus.emit('collection-updated', { tier: 'triad' });
  off();
  bus.emit('collection-updated', { tier: 'after' });
  assert.deepEqual(heard, [['pair', true], ['triad', false]]);
  assert.equal(bus.latest('spw:collection-updated').tier, 'after');
});

test('a thing done is not replayed, and a state may be heard for changes only', () => {
  const heard = [];
  bus.emit('spell:cast', { name: 'early' });
  bus.hear('spell:cast', (detail) => heard.push(detail.name))();
  bus.hear('collection-updated', (detail) => heard.push(detail.tier), { held: false })();
  assert.deepEqual(heard, []);
});
