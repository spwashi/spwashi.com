// workers/lib/carry.js: a worker's fixed answers carried into files. A carried
// file is the worker's answer frozen: the same body (each carry's --check, in
// check:workers) and the same headers, under the edge's reading of _headers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { headersFile, render, writeOrCheck } from '../carry.js';
import { headerRules, headersAt } from '../edge.js';
import { securityHeaders } from '../http.js';
import { localEdge } from '../local-edge.js';
import { ROOT, cluster } from './carriers.mjs';

globalThis.fetch = async (input) => {
  throw new Error(`the carry tests refuse the network: ${input?.url ?? input}`);
};

const security = securityHeaders({ csp: "default-src 'self'" });
const worker = {
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (pathname === '/gone') return new Response('no', { status: 404 });
    const json = pathname.endsWith('.json');
    return new Response(json ? '{}' : `<p>${pathname}</p>`, {
      headers: {
        ...security,
        'content-type': json ? 'application/json' : 'text/html; charset=utf-8',
        ...(pathname === '/feed.json' ? { 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } : {}),
        ...(pathname === '/' ? { link: '</feed.json>; rel="alternate"' } : {}),
      },
    });
  },
};

test("a carried file answers with the headers its worker sent, under the edge's reading of _headers", async () => {
  const rendered = await render(worker, 'https://u.test', [['/', 'index.html'], ['/about', 'about.html'], ['/feed.json', 'feed.json']]);
  assert.deepEqual(rendered.map(({ file, body }) => [file, body]), [['index.html', '<p>/</p>'], ['about.html', '<p>/about</p>'], ['feed.json', '{}']]);
  const text = headersFile(security, rendered, { note: 'a test' });
  assert.match(text, /^# Written by a test\.\n\/\*\n/);
  assert.equal(text.match(/X-Content-Type-Options/g).length, 1, 'the security set is written once, for every file');
  const rules = headerRules(text);
  for (const { address, file, headers } of rendered) {
    // The assets layer sends an HTML file's type itself.
    const sent = Object.fromEntries(headers.filter(([name]) => !(name === 'content-type' && file.endsWith('.html'))));
    assert.deepEqual(headersAt(rules, address), sent, `${address} answers as the worker did`);
  }
  await assert.rejects(render(worker, 'https://u.test', [['/gone', 'gone.html']]), /https:\/\/u\.test\/gone answered 404/, 'a carried 404 is a mistake to see');
});

test('writeOrCheck writes files, and with check names each that differs and writes nothing', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'carry-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  assert.equal(await writeOrCheck(dir, [['a/index.html', 'one'], ['b.txt', 'two']]), 0);
  assert.equal(readFileSync(path.join(dir, 'a/index.html'), 'utf8'), 'one');
  const said = t.mock.method(console, 'error', () => {});
  const drift = await writeOrCheck(dir, [['a/index.html', 'one'], ['b.txt', 'changed'], ['new.txt', 'x']], { check: true, label: 'u', hint: 'run the carry' });
  assert.equal(drift, 2, 'a changed file and a missing one');
  assert.equal(readFileSync(path.join(dir, 'b.txt'), 'utf8'), 'two');
  assert.equal(existsSync(path.join(dir, 'new.txt')), false);
  assert.match(said.mock.calls[0].arguments[0], /^\[u\] .*b\.txt differs from what the worker answers; run the carry$/);
});

test("every page a unit carries from its worker answers with the worker's own headers", async () => {
  // A carry restates a page's headers under the page's own address in
  // _headers; a unit whose pages are its own files writes only patterns, and
  // its worker's routes send their own. Vary stays the worker's: a file
  // answers every reader the same.
  const strip = (headers) => Object.fromEntries([...headers].filter(([name]) => !['content-type', 'content-length', 'vary'].includes(name)));
  let compared = 0;
  for (const unit of cluster.units) {
    const edge = await localEdge(path.join(ROOT, unit.dir), { host: unit.hosts[0] });
    const rulesFile = path.join(ROOT, unit.dir, edge.config.assets?.directory ?? 'assets', '_headers');
    if (!edge.worker || !existsSync(rulesFile)) continue;
    const exact = new Set(headerRules(readFileSync(rulesFile, 'utf8')).map((rule) => rule.pattern).filter((pattern) => !pattern.includes('*')));
    for (const address of await edge.pages()) {
      if (!exact.has(address)) continue;
      const { by, response } = await edge.ask(address);
      const direct = await edge.askWorker(address);
      if (by !== 'file' || direct.status !== 200) continue;
      assert.deepEqual(strip(response.headers), strip(direct.headers), `${unit.hosts[0]}${address}: the file's headers are not the worker's`);
      compared += 1;
    }
  }
  assert.ok(compared >= 40, `${compared} carried pages compared with their workers`);
});
