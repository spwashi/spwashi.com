// workers/lib/http.js: what every worker in the cluster sends and escapes the same way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { PERMISSIONS_POLICY, SOCIAL_IMAGE_VERSION, escapeHtml, securityHeaders, socialImage } from '../http.js';
import { localEdge } from '../local-edge.js';
import { ROOT, cluster } from './carriers.mjs';

globalThis.fetch = async (input) => {
  throw new Error(`the http tests refuse the network: ${input?.url ?? input}`);
};

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));

test('escaped text is safe in an element and in a double-quoted attribute', () => {
  assert.equal(escapeHtml('<a href="x">Tom & "Jerry"</a>'), '&lt;a href=&quot;x&quot;&gt;Tom &amp; &quot;Jerry&quot;&lt;/a&gt;');
  assert.equal(escapeHtml('&lt;'), '&amp;lt;', 'an entity a reader typed stays text');
  assert.equal(escapeHtml(42), '42');
  assert.equal(escapeHtml("it's"), "it's", 'a single quote is left alone, so attributes take double quotes');
});

test('no worker or carry puts escaped text inside single quotes, where a quote it leaves alone would close the attribute', () => {
  const sources = [path.join(ROOT, 'workers/lib'), ...cluster.units.map((unit) => path.join(ROOT, unit.dir))]
    .flatMap((dir) => (existsSync(dir) ? walk(dir) : []))
    .filter((file) => /\.m?js$/.test(file) && !/[/\\](?:assets|test|app|node_modules)[/\\]/.test(path.relative(ROOT, file)));
  let calls = 0;
  for (const file of new Set(sources)) {
    const text = readFileSync(file, 'utf8');
    calls += (text.match(/escapeHtml\(/g) ?? []).length;
    assert.doesNotMatch(text, /'\$\{escapeHtml\(/, `${path.relative(ROOT, file)} writes escaped text inside single quotes`);
  }
  assert.ok(calls > 100, `${calls} calls read`);
});

test("a site's security headers say its stance and nothing it did not set", () => {
  assert.deepEqual(securityHeaders(), {
    'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Permissions-Policy': PERMISSIONS_POLICY,
  });
  const framed = securityHeaders({ frame: null, referrer: 'strict-origin-when-cross-origin', corp: 'cross-origin', csp: "frame-ancestors https:" });
  assert.equal('X-Frame-Options' in framed, false, 'a page that may be framed says by whom in its policy');
  assert.equal(framed['Cross-Origin-Resource-Policy'], 'cross-origin');
  assert.equal(framed['Content-Security-Policy'], 'frame-ancestors https:');
});

test("every share picture the cluster serves carries this version of the set's pictures", async () => {
  assert.equal(socialImage('https://a.test/og.png'), `https://a.test/og.png?v=${SOCIAL_IMAGE_VERSION}`);
  assert.equal(socialImage('https://a.test/og.png?s=1'), `https://a.test/og.png?s=1&v=${SOCIAL_IMAGE_VERSION}`);
  // Bumping SOCIAL_IMAGE_VERSION reaches a page only when the page is carried
  // again or rendered fresh; one that still shares the last version keeps a
  // stale preview wherever a site keeps previews by address.
  const content = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
  let seen = 0;
  for (const unit of cluster.units) {
    const edge = await localEdge(path.join(ROOT, unit.dir), { host: unit.hosts[0] });
    for (const address of await edge.pages()) {
      const response = await edge.answer(address);
      if (response.status !== 200 || !/text\/html/.test(response.headers.get('content-type') ?? '')) continue;
      for (const tag of (await response.text()).match(/<meta\b[^>]*>/g) ?? []) {
        if (!/^(?:og|twitter):image$/.test(content(tag, 'property') ?? content(tag, 'name') ?? '')) continue;
        seen += 1;
        assert.match(content(tag, 'content'), new RegExp(`[?&]v=${SOCIAL_IMAGE_VERSION}$`), `${unit.hosts[0]}${address} shares an older picture`);
      }
    }
  }
  assert.ok(seen > 0, 'some page shares a picture');
});
