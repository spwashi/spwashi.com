// /llms.txt describes what can be done here by address (src/addresses.js). A
// description that drifts from the worker misleads the reader it was written
// for, so each example is called, with no script, the way a fetch would.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { ADDRESSES, ADDRESS_INDEX, NAMED_EXAMPLES, addressHref } from '../src/addresses.js';
import { SHARE_MAX } from '../src/build.js';
import { PIVOT_LIMIT } from '../src/pivot.js';
import { LINE_LIMIT } from '../src/reader.js';
import { FACTSHIFT_LIMIT } from '../src/specimens.js';
import { EXAMPLES } from '../src/examples.js';
import { STEPS } from '../src/steps.js';

const get = (path) => worker.fetch(new Request(`https://spw.quest${path}`), {});

test('every address the index names answers, and the index is the llms.txt form', async () => {
  for (const address of ADDRESSES) {
    const href = addressHref(address);
    const response = await get(href);
    assert.ok([200, 302].includes(response.status), `${address.name}: ${href} answers ${response.status}`);
    assert.ok(ADDRESS_INDEX.includes(`[${address.name}](https://spw.quest${href})`), address.name);
    // Strict clients refuse these unencoded, and a fetch never sends a fragment.
    assert.doesNotMatch(href, /[[\]{}<>#]/, `${address.name}: ${href} is percent-encoded`);
  }
  const llms = await get('/llms.txt');
  assert.equal(await llms.text(), ADDRESS_INDEX);
  assert.match(llms.headers.get('content-type'), /^text\/plain/);
  assert.match(ADDRESS_INDEX, /^# spw\.quest\n\n> /);
  // A model handed one address may open one page, so the whole form of an answer lives here.
  assert.ok(new TextEncoder().encode(ADDRESS_INDEX).length < 10000, 'the index stays small enough to read whole');
  assert.ok(ADDRESS_INDEX.includes('[Initialize a repository](https://spw.quest/init)'), 'the index still leads to the recipe');
  // The recipe keeps its own address.
  assert.match(await (await get('/init')).text(), /^# spw\.quest — initialize a mounted Spw workbench/);
});

test('the index names what the worker actually takes', () => {
  const read = ADDRESSES.find(({ name }) => name === 'Read a file').takes;
  const ids = new Set(EXAMPLES.map(({ id }) => id));
  for (const id of NAMED_EXAMPLES) assert.ok(ids.has(id) && read.includes(id), `example ${id}`);
  // The index names a few; the page it points to lists every file the worker takes.
  assert.ok(read.includes('https://spw.quest/forms/'));
  // /forms/ is a carried file the assets layer serves, so the test reads it where the edge does.
  const forms = readFileSync(new URL('../assets/forms/index.html', import.meta.url), 'utf8');
  for (const id of ids) assert.ok(forms.includes(`?example=${id}`), `/forms/ lists ${id}`);
  const check = ADDRESSES.find(({ name }) => name === 'Check a line').takes;
  for (const { id } of STEPS) assert.ok(check.includes(id), `panel ${id}`);
  const says = (name, limit) => assert.ok(ADDRESSES.find((address) => address.name === name).takes.includes(String(limit)), `${name}: ${limit}`);
  says('Pivot', PIVOT_LIMIT);
  says('Take apart', SHARE_MAX);
  says('Check a line', LINE_LIMIT);
  says('Canvas', FACTSHIFT_LIMIT);
});

test('the rooms that compute from the shelf answer a fetch as text, a few KB where the page is a hundred or more', async () => {
  const text = async (path) => {
    const response = await get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /^text\/plain/, path);
    return response.text();
  };
  // Pivot: the line, then every line one change away under the slot it turns, each one pivotable again.
  const pivot = await text('/pivot.txt?line=home%5Bhook%5D%7Bsoftware.art%7D');
  assert.match(pivot, /^home\[hook\]\{software\.art\}\n/);
  assert.match(pivot, /\nmode, the lens:\n- home\[[^\]]+\]\{software\.art\}  swap to /);
  assert.match(pivot, /\n- home\[hook\]\{software ~> art\}  make the parts a path/);
  assert.match(pivot, /Families it belongs to, each a Find:\n- home\[\*\]  \d+ lines/);
  assert.ok(pivot.length < 6000, `pivot.txt stays small (${pivot.length})`);
  assert.match(await text('/pivot.txt?s=h-capsule'), /^host\[mode\]\{one\.two\.three\}\nOn the shelf: \.spw\//);
  assert.match(await text('/pivot.txt'), /^No line to pivot\. Ask with one line: https:\/\/spw\.quest\/pivot\.txt\?line=/);
  // Find and Compare: the lines first, each with its id and where it stands; then how to go on.
  const found = await text('/specimens.txt?q=recipe%5B*%5D');
  const count = Number(/^(\d+) lines hold recipe\[\*\]:/.exec(found)?.[1]);
  assert.ok(count > 1 && found.split('\n').filter((line) => /^- [^\w\s]*recipe/.test(line)).length === Math.min(count, 60), found.slice(0, 200));
  assert.match(found, /\(r-[0-9a-f]+, https:\/\/spwashi\.com\//);
  const pair = await text('/specimens.txt?a=h-capsule&b=h-induct_join');
  assert.match(pair, /^a: host\[mode\]\{one\.two\.three\}  \(h-capsule, /);
  assert.match(pair, /They part first at subject, the word\.\n/);
  assert.match(pair, /\n- join: none \| ~ induct\n/);
  assert.match(await text('/specimens.txt'), /^Find: https:\/\/spw\.quest\/specimens\.txt\?q=/);
  // Read a file: each example whole, as plain text, at its own address.
  for (const example of EXAMPLES) assert.equal(await text(`/files/${example.id}.spw`), example.script, example.id);
  assert.equal((await get('/files/nope.spw')).status, 404);
});

test('a refusal says how to ask again', async () => {
  const none = await get('/canvas');
  assert.equal(none.status, 404);
  const said = await none.text();
  assert.match(said, /\/canvas\?line=home%5Bhook%5D/);
  assert.match(said, /\/llms\.txt/);
  const long = await get(`/canvas?line=${'x'.repeat(450)}`);
  assert.equal(long.status, 400);
  assert.match(await long.text(), /450 characters and the canvas holds 400/);
  const missing = await get('/nowhere');
  assert.equal(missing.status, 404);
  assert.equal(await missing.text(), 'Not found: /nowhere\nEvery address this site answers is at https://spw.quest/llms.txt\n');
});
