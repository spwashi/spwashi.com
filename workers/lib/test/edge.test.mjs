// The edge model (edge.js) and a unit's answers from its own folder
// (local-edge.js): which file answers an address, under which _headers, and
// when the worker runs first. The drift probe reads the same model from git,
// so what these tests hold, the probe and every spawned product hold too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addressTest, filesFor, headerRules, headersAt, ignoreTest, parseJsonc, urlFor, workerFirstTest } from '../edge.js';
import { localEdge } from '../local-edge.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const cluster = JSON.parse(readFileSync(path.join(ROOT, 'workers/cluster.json'), 'utf8'));

test('a file answers at one address, and that address finds it again, in every unit', async () => {
  let count = 0;
  for (const unit of cluster.units) {
    const edge = await localEdge(path.join(ROOT, unit.dir), { host: unit.hosts[0] });
    const known = new Set(edge.files);
    const owners = new Map();
    for (const rel of edge.files) {
      const address = urlFor(rel);
      assert.equal(filesFor(address).find((one) => known.has(one)), rel, `${unit.id}: ${rel} answers at ${address}`);
      assert.ok(!owners.has(address), `${unit.id}: ${rel} and ${owners.get(address)} both answer at ${address}`);
      owners.set(address, rel);
      count += 1;
    }
  }
  assert.ok(count > 600, `${count} files across ${cluster.units.length} units`);
});

test('addresses, globs and run_worker_first read as the platform reads them', () => {
  assert.deepEqual(['index.html', 'shelf/index.html', 'about.html', 'constructs'].map(urlFor), ['/', '/shelf/', '/about', '/constructs']);
  assert.deepEqual(filesFor('/'), ['index.html']);
  assert.deepEqual(filesFor('/shelf/'), ['shelf/index.html']);
  assert.deepEqual(filesFor('/a%20b'), ['a b', 'a b.html', 'a b/index.html']);

  const clip = addressTest('/*/clip/');
  assert.ok(clip('/pi/clip/') && clip('/a/b/clip/') && !clip('/pi/clip/x') && !clip('/pi/clips/'), 'a star spans folders and nothing else is loose');
  assert.ok(addressTest('/a.b')('/a.b') && !addressTest('/a.b')('/axb'), 'a dot is a dot');

  const maps = ignoreTest(['# built', '**/*.map', '/drafts/', 'notes?.txt']);
  assert.ok(maps('app.js.map') && maps('assets/app.js.map') && !maps('app.js'));
  assert.ok(maps('drafts/a.html') && !maps('old/drafts/a.html'), 'a leading slash anchors to the assets folder');
  assert.ok(maps('notes1.txt') && !maps('notes12.txt'));

  const first = workerFirstTest(['/*', '!/', '!/fonts/*']);
  assert.ok(first('/learn') && !first('/') && !first('/fonts/a.woff2'));
  assert.ok(!workerFirstTest(undefined)('/x') && workerFirstTest(true)('/x') && !workerFirstTest(false)('/x'));
});

test('wrangler.jsonc parses with comments and trailing commas anywhere outside a string', () => {
  const text = String.raw`{
  // a whole line
  "main": "src/index.js", // after a value
  /* a block */ "list": ["a,]", "say \"hi\" // not a comment", "https://a.test/*",],
  "assets": { "directory": "assets", },
}`;
  assert.deepEqual(parseJsonc(text), { main: 'src/index.js', list: ['a,]', 'say "hi" // not a comment', 'https://a.test/*'], assets: { directory: 'assets' } });
  for (const unit of cluster.units) assert.ok(parseJsonc(readFileSync(path.join(ROOT, unit.dir, 'wrangler.jsonc'), 'utf8')).name, `${unit.id}'s config parses and names its worker`);
});

test('_headers: rules at one address join, a ! line takes one away, and comments change nothing', () => {
  assert.deepEqual(headerRules('# Written by a.\n/*\n  A: 1\n'), headerRules('# Written by b.\n/*\n  A: 1\n'));
  const rules = headerRules([
    '/*', '  X-Frame-Options: DENY', '  Content-Security-Policy: default-src \'self\'',
    '/', '  Content-Security-Policy: script-src \'none\'',
    '/embed/', '  ! X-Frame-Options',
    '/icons/*', '  Cache-Control: max-age=60',
  ].join('\n'));
  assert.deepEqual(headersAt(rules, '/'), { 'x-frame-options': 'DENY', 'content-security-policy': "default-src 'self', script-src 'none'" }, 'two policies, each enforced');
  assert.deepEqual(headersAt(rules, '/embed/'), { 'content-security-policy': "default-src 'self'" });
  assert.equal(headersAt(rules, '/icons/a.png')['cache-control'], 'max-age=60');
  assert.equal(headersAt(rules, '/')['cache-control'], undefined);
});

test('a unit folder answers as its host would: files, then the worker, with the not-found page nearest the address', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'local-edge-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const write = (rel, text) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), text);
  };
  write('wrangler.jsonc', String.raw`{
  // a unit with a worker that answers what no file does
  "name": "fixture", "main": "src/index.mjs",
  "assets": { "directory": "assets", "binding": "ASSETS", "run_worker_first": ["/m/*"], "not_found_handling": "404-page", },
}`);
  write('src/index.mjs', `export default { async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/near') return env.ASSETS.fetch(new Request(new URL('/deep/missing', url)));
    return new Response('worker ' + url.host + url.pathname + (env.ASSETS ? ' with files' : ''));
  } };`);
  write('assets/index.html', 'home');
  write('assets/about.html', 'about');
  write('assets/shelf/index.html', 'shelf');
  write('assets/404.html', 'lost');
  write('assets/deep/404.html', 'lost deep');
  write('assets/app.js.map', '{}');
  write('assets/.assetsignore', '*.map\n');
  write('assets/_headers', '/*\n  X-A: 1\n/\n  X-B: 2\n');
  write('assets/sitemap.xml', '<urlset><url><loc>https://fixture.test/about</loc></url><url><loc>https://elsewhere.test/x</loc></url></urlset>');

  const edge = await localEdge(dir, { host: 'fixture.test' });
  const said = async (address) => {
    const { by, response } = await edge.ask(address);
    return [by, response.status, await response.text()];
  };
  assert.deepEqual(await said('/'), ['file', 200, 'home']);
  assert.deepEqual(await said('/about'), ['file', 200, 'about']);
  assert.deepEqual(await said('/shelf/'), ['file', 200, 'shelf']);
  assert.deepEqual(await said('/m/x'), ['worker', 200, 'worker fixture.test/m/x with files'], 'the worker runs first where run_worker_first says');
  assert.deepEqual(await said('/app.js.map'), ['worker', 200, 'worker fixture.test/app.js.map with files'], 'an ignored file is not served');
  assert.deepEqual(await said('/near'), ['worker', 404, 'lost deep'], 'files answer a miss with the nearest 404.html');
  const home = await edge.answer('/');
  assert.equal(home.headers.get('x-a'), '1');
  assert.equal(home.headers.get('x-b'), '2');
  assert.equal((await edge.answer('/about')).headers.get('x-b'), null);
  assert.deepEqual(await edge.sitemapAddresses(), ['/about'], "another host's addresses are not this unit's");
  assert.deepEqual(await edge.pages(), ['/', '/404', '/about', '/deep/404', '/shelf/']);

  write('wrangler.jsonc', '{ "name": "app", "assets": { "directory": "assets", "not_found_handling": "single-page-application" } }');
  const app = await localEdge(dir, { host: 'app.test' });
  assert.deepEqual([(await app.ask('/any/where')).by, (await app.answer('/any/where')).status, await (await app.answer('/any/where')).text()], ['edge', 200, 'home'], "an app's misses get its front page, from the edge's not-found handling");
  write('wrangler.jsonc', '{ "name": "plain", "assets": { "directory": "assets" } }');
  const plain = await localEdge(dir, { host: 'plain.test' });
  assert.deepEqual([(await plain.ask('/any/where')).by, (await plain.answer('/any/where')).status], ['edge', 404]);
});
