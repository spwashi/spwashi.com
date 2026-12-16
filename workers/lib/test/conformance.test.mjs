// Every unit in workers/cluster.json, held to the principles in
// workers/lib/conformance.js through what its host would answer from its own
// folder. A unit departs from a principle only on a line of
// .spw/conventions/unit-stances.spw that says why, or owes it on a line that
// says what closing it takes; a line that no longer departs fails too, so the
// stances stay true. A unit added to cluster.json is held from its first run.
// `node --test workers/lib/test/conformance.test.mjs` prints each unit's
// stance as a Spw line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRINCIPLES, holdUnit, stanceLine } from '../conformance.js';
import { pngSize } from '../png.js';
import { addressTest } from '../edge.js';
import { localEdge } from '../local-edge.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';
import { parse as parsePinned } from '../../spw-quest/assets/parser/2026.10.13/reader.min.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const STANCES = '.spw/conventions/unit-stances.spw';
const cluster = JSON.parse(readFileSync(path.join(ROOT, 'workers/cluster.json'), 'utf8'));
const stancesText = readFileSync(path.join(ROOT, STANCES), 'utf8');
const whole = (text) => [parse(text, { eventPolicy: 'none' }), parsePinned(text)].every((r) => r.success && !r.completeness?.proseFallback && r.errors.length === 0);
const word = (id) => id.replace(/-/g, '_');

// Nothing here reaches the network: a worker that tried would be answering
// with something its folder does not hold.
globalThis.fetch = async (input) => {
  throw new Error(`the conformance suite refuses the network: ${input?.url ?? input}`);
};

/** The stance lines: @unit[principle]{"reason"}("scope") departs on purpose; ?unit[...] owes. */
function readStances(text) {
  const out = [];
  for (const line of text.split('\n')) {
    const match = line.match(/^([@?])([a-z][a-z0-9_]*)\[([a-z_]+)\]\{"((?:[^"\\]|\\.)*)"\}(?:\("([^"]*)"\))?\s*$/);
    if (match) out.push({ line, kind: match[1] === '@' ? 'departs' : 'owes', unit: match[2], principle: match[3], reason: match[4], scope: match[5] ?? null });
  }
  return out;
}
const stances = readStances(stancesText);
const covers = (stance, finding) => stance.principle === finding.principle && (stance.scope == null || addressTest(stance.scope)(finding.address));

const holding = new Map();
const hold = (unit) => {
  if (!holding.has(unit.id)) holding.set(unit.id, localEdge(path.join(ROOT, unit.dir), { host: unit.hosts[0] }).then(holdUnit));
  return holding.get(unit.id);
};

test('every stance names a unit, one of the principles, and a reason, and the file reads whole', () => {
  assert.ok(whole(stancesText), `${STANCES} reads whole on both readers`);
  const units = new Set(cluster.units.map((unit) => word(unit.id)));
  const stanceLike = stancesText.split('\n').filter((line) => /^[@?][a-z][a-z0-9_]*\[/.test(line));
  assert.equal(stances.length, stanceLike.length, 'every @ or ? line with a [principle] is a stance this suite can read');
  for (const stance of stances) {
    assert.ok(units.has(stance.unit), `${stance.unit} is a unit in workers/cluster.json`);
    assert.ok(stance.principle in PRINCIPLES, `${stance.principle} is a principle in workers/lib/conformance.js`);
    assert.ok(stance.reason.split(/\s+/).length >= 6, `${stance.unit}[${stance.principle}] gives a reason, not a label`);
  }
  assert.equal(new Set(stances.map((s) => `${s.unit}[${s.principle}](${s.scope})`)).size, stances.length, 'one line for each unit, principle and scope');
});

for (const unit of cluster.units) {
  test(`${unit.id} holds the principles, or says why not`, async () => {
    const held = await hold(unit);
    assert.ok(held.pages.includes('/'), `${unit.hosts[0]}/ answers a page`);
    const own = stances.filter((stance) => stance.unit === word(unit.id));
    const unnamed = held.findings.filter((finding) => !own.some((stance) => covers(stance, finding)));
    assert.equal(unnamed.length, 0, [
      `${unit.id}: ${unnamed.length} finding(s) no stance names. Hold the principle, or add a line to ${STANCES}:`,
      ...unnamed.map((f) => `  ${f.principle} ${f.address}: ${f.detail} (${PRINCIPLES[f.principle]})`),
    ].join('\n'));
    const stale = own.filter((stance) => !held.findings.some((finding) => covers(stance, finding)));
    assert.equal(stale.length, 0, [
      `${unit.id}: ${stale.length} stance(s) no longer depart; remove them from ${STANCES}:`,
      ...stale.map((stance) => `  ${stance.line}`),
    ].join('\n'));
  });
}

test('each unit says its stance as one Spw line, and the lines read whole together', async (t) => {
  const lines = ['#>conformance'];
  for (const unit of cluster.units) {
    const held = await hold(unit);
    const own = stances.filter((stance) => stance.unit === word(unit.id));
    lines.push(stanceLine(unit.id, cluster.serving.tiers[unit.id]?.now ?? 'files', {
      departs: new Set(own.filter((s) => s.kind === 'departs').map((s) => s.principle)),
      owes: new Set(own.filter((s) => s.kind === 'owes').map((s) => s.principle)),
      installs: held.installs,
      crawl: held.crawl,
    }));
  }
  for (const line of lines) assert.ok(whole(line), `${line} reads whole`);
  assert.ok(whole(lines.join('\n')));
  // A door neither installs nor opens to crawlers; a unit that owes a gap says ? for it.
  assert.match(lines.find((line) => line.startsWith('&boon_land')), /\.installs, =crawl_closed\}$/);
  assert.match(lines.find((line) => line.startsWith('&factshift_center')), /\?policy/);
  for (const line of lines) t.diagnostic(line);
});

test('the principles catch what they name, on pages written to break them', async () => {
  const { pageFindings, closesAll } = await import('../conformance.js');
  const edge = { origin: 'https://example.test', host: 'example.test', answer: async (at) => new Response('', { status: at === '/icon.svg' ? 200 : 404 }) };
  const page = (body, headers = {}) => new Response(body, { headers: { 'content-type': 'text/html', ...headers } });
  const strict = { 'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; frame-ancestors 'none'" };
  const good = `<link rel="icon" href="/icon.svg"><main><h1>A held name</h1><p>Words a reader can take in with scripts off.</p></main><script src="/a.js"></script><script type="application/ld+json">{}</script>`;
  const principles = async (body, headers) => (await pageFindings(edge, '/', page(body, headers))).findings.map((f) => f.principle);
  assert.deepEqual(await principles(good, strict), []);
  assert.deepEqual(await principles(good, {}), ['policy', 'policy']);
  assert.deepEqual(await principles(good.replace('<script src="/a.js">', '<script type="module">go()'), strict), ['coherent', 'scripts_in_files']);
  assert.deepEqual(await principles(good.replace('<p>', '<p style="color:red" onclick="x()">'), strict), ['coherent', 'coherent', 'scripts_in_files']);
  assert.deepEqual(await principles(good.replace('<h1>A held name</h1>', ''), strict), ['reads_whole']);
  assert.deepEqual(await principles(good.replace('/icon.svg', '/gone.svg'), strict), ['marked']);
  assert.deepEqual(await principles(good.replace('<script src="/a.js">', '<script data-src="/a.js">go()'), strict), ['coherent', 'scripts_in_files'], 'data-src is not src');

  // A hash lets one script run while it is the script hashed: the way factshift's registration could take a policy.
  const hash = createHash('sha256').update('go()').digest('base64');
  const inline = (body) => good.replace('<script src="/a.js"></script>', `<script>${body}</script>`);
  const hashed = { 'content-security-policy': `default-src 'none'; script-src 'self' 'sha256-${hash}'; frame-ancestors 'none'` };
  assert.deepEqual(await principles(inline('go()'), hashed), ['scripts_in_files']);
  assert.deepEqual(await principles(inline('go(1)'), hashed), ['coherent', 'scripts_in_files'], 'a script changed after its hash was taken is blocked');
  assert.deepEqual(await principles(inline('go(1)'), { 'content-security-policy': `script-src 'unsafe-inline' 'sha256-${hash}'; frame-ancestors 'none'` }), ['coherent', 'scripts_in_files'], "beside a hash, 'unsafe-inline' is ignored");
  assert.deepEqual(await principles(good.replace('<script src="/a.js">', '<script nonce="n1">go()'), { 'content-security-policy': "script-src 'nonce-n1'; frame-ancestors 'none'" }), ['scripts_in_files']);
  // Two rules at one address join their policies, and a browser enforces both.
  assert.deepEqual(await principles(inline('go()'), { 'content-security-policy': "script-src 'unsafe-inline'; frame-ancestors 'none', script-src 'self'" }), ['coherent', 'scripts_in_files']);
  assert.equal(closesAll('User-agent: *\nDisallow: /\n'), true);
  assert.equal(closesAll('User-agent: *\nAllow: /\nDisallow: /cabinet\n'), false);
  assert.equal(closesAll('User-agent: GPTBot\nDisallow: /\n\nUser-agent: *\nAllow: /\n'), false);
});

test('a unit is held to what its manifest, robots.txt and sitemap say about its pages', async () => {
  const strict = { 'content-security-policy': "default-src 'none'; frame-ancestors 'none'" };
  const png = (width, height) => {
    const bytes = Buffer.alloc(33);
    bytes.write('89504e470d0a1a0a', 0, 'hex');
    bytes.writeUInt32BE(13, 8);
    bytes.write('IHDR', 12, 'ascii');
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
    return bytes;
  };
  assert.deepEqual(pngSize(png(192, 96)), { width: 192, height: 96 });
  assert.equal(pngSize(Buffer.from('GIF89a, not a png at all')), null);
  const unit = (files, sitemap = ['/', '/gone']) => {
    const answer = async (at) => (files[at] ? new Response(files[at][0], { headers: { 'content-type': files[at][1], ...strict } }) : new Response('no', { status: 404 }));
    return { origin: 'https://u.test', host: 'u.test', answer, ask: async (at) => ({ by: 'file', response: await answer(at) }), sitemapAddresses: async () => sitemap, pages: async () => ['/', '/gone'] };
  };
  const front = (head) => [`<link rel="icon" href="/i.png"><link rel="manifest" href="/m.webmanifest">${head}<main><h1>A name</h1><p>Words a reader can take in with scripts off.</p></main>`, 'text/html'];
  const files = {
    '/': front('<meta name="robots" content="noindex">'),
    '/m.webmanifest': [JSON.stringify({ name: 'U', start_url: '/app/', scope: '/', icons: [{ src: '/i.png', sizes: '192x192', type: 'image/png' }] }), 'application/manifest+json'],
    '/i.png': [png(1, 1), 'image/png'],
    '/robots.txt': ['User-agent: *\nAllow: /\nSitemap: https://u.test/sitemap.xml\nSitemap: https://u.test/other.xml\n', 'text/plain'],
    '/sitemap.xml': ['<urlset></urlset>', 'application/xml'],
  };
  const seen = async (edge) => (await holdUnit(edge)).findings.map((finding) => `${finding.principle} ${finding.address}: ${finding.detail}`);
  assert.deepEqual(await seen(unit(files)), [
    'crawl /: the sitemap names a page that asks not to be indexed',
    'crawl /gone: the sitemap names it, and it answers 404',
    'crawl /other.xml: robots.txt names this sitemap, and it answers 404',
    'installs /m.webmanifest: icon /i.png is 1x1, and says 192x192',
  ]);
  const closed = { ...files, '/': front(''), '/robots.txt': ['User-agent: *\nDisallow: /\n', 'text/plain'], '/i.png': [png(192, 192), 'image/png'],
    '/m.webmanifest': [JSON.stringify({ short_name: 'U', start_url: '/elsewhere/', scope: '/app/', icons: [] }), 'application/manifest+json'] };
  assert.deepEqual(await seen(unit(closed, [])), [
    'crawl /: robots.txt closes the site, and the page does not ask not to be indexed',
    'installs /m.webmanifest: starts at https://u.test/elsewhere/, outside its scope https://u.test/app/',
  ]);
});
