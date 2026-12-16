// The site's service worker (sw.js at the root), run in a vm against a fake
// Cache Storage and a network the test controls: the site's tracked files, or
// none at all. Each test holds one of the goals the worker's header names:
// resilient navigation, predictable invalidation, no poisoned caches, network
// first for pages and cache first for media.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { PUBLIC_NAV_ITEMS } from '../lib/template/constants.mjs';
import { MAX_DOCUMENT_BYTES, SHARE_CACHE, SHARE_PENDING } from '../../public/js/runtime/shell/spw-document-launch.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORIGIN = 'https://spwashi.com';
const read = (file) => readFileSync(path.join(ROOT, file));
const SW = read('sw.js').toString('utf8');
const TRACKED = new Set(execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean));
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', json: 'application/json', webmanifest: 'application/manifest+json', png: 'image/png', webp: 'image/webp', avif: 'image/avif', svg: 'image/svg+xml', ico: 'image/x-icon' };

/** The site as a push serves it: its tracked files, a folder as its index, and 404 elsewhere. */
const site = async (url) => {
  const file = decodeURIComponent(url.pathname).replace(/^\//, '').replace(/(^|\/)$/, '$1index.html');
  if (!TRACKED.has(file)) return new Response('Not found', { status: 404, headers: { 'content-type': TYPES.html } });
  return new Response(read(file), { headers: { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream' } });
};
const offline = async () => {
  throw new TypeError('Failed to fetch');
};
const html = (body, headers = {}) => new Response(body, { headers: { 'content-type': TYPES.html, ...headers } });

/** Requests resolve against the worker's origin, as they do inside a service worker. */
class SwRequest extends Request {
  constructor(input, init) {
    super(typeof input === 'string' ? new URL(input, ORIGIN) : input, init);
  }
}

/** One cache: entries by absolute URL, query included; a put moves an entry to the end, as the spec's does. */
class FakeCache {
  entries = new Map();
  url(request) {
    return new URL(typeof request === 'string' ? request : request.url, ORIGIN).href;
  }
  async put(request, response) {
    this.entries.delete(this.url(request));
    this.entries.set(this.url(request), response);
  }
  async match(request) {
    return this.entries.get(this.url(request))?.clone();
  }
  async keys() {
    return [...this.entries.keys()].map((url) => new SwRequest(url));
  }
  async delete(request) {
    return this.entries.delete(this.url(request));
  }
}
const paths = (cache) => [...(cache?.entries.keys() || [])].map((url) => new URL(url).pathname + new URL(url).search);

/** One worker in a vm, from the root script or the old address, with a network the test controls. */
function loadWorker(network, { source = SW } = {}) {
  const stores = new Map();
  const said = [];
  const calls = { claimed: 0, skipped: 0, preload: 0 };
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return stores.get(name);
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
    async match(request, { cacheName } = {}) {
      for (const [name, cache] of stores) {
        if (cacheName && name !== cacheName) continue;
        const hit = await cache.match(request);
        if (hit) return hit;
      }
      return undefined;
    },
  };
  const listeners = {};
  const self = {
    location: { origin: ORIGIN, protocol: 'https:' },
    registration: { navigationPreload: { enable: async () => { calls.preload += 1; } } },
    clients: { claim: async () => { calls.claimed += 1; } },
    skipWaiting: () => { calls.skipped += 1; },
    addEventListener: (type, fn) => { listeners[type] = fn; },
  };
  const console = { log: (...args) => said.push(['log', args.join(' ')]), warn: (...args) => said.push(['warn', args.join(' ')]) };
  const net = async (input) => network(new URL(typeof input === 'string' ? input : input.url, ORIGIN), input);
  const context = vm.createContext({
    self, caches, console, fetch: net, Request: SwRequest, Response, Headers, URL,
    importScripts: (url) => vm.runInContext(read(new URL(url, ORIGIN).pathname.slice(1)).toString('utf8'), context),
  });
  vm.runInContext(source, context);
  const dispatch = (type, extra = {}) => {
    const event = { ...extra, waits: [], waitUntil(promise) { this.waits.push(promise); }, responded: /** @type {Promise<Response> | null} */ (null), respondWith(promise) { this.responded = promise; } };
    listeners[type](event);
    return event;
  };
  return {
    stores, said, calls, listeners, caches,
    constant: (name) => vm.runInContext(name, context),
    store: (name) => stores.get(vm.runInContext(name, context)),
    async install() {
      await Promise.all(dispatch('install').waits);
    },
    async activate() {
      await Promise.all(dispatch('activate').waits);
    },
    fetch(at, { method = 'GET', mode = 'no-cors', destination = '', headers = {}, origin = ORIGIN, preloadResponse } = {}) {
      const request = { method, mode, destination, url: `${origin}${at}`, headers: new Headers(headers) };
      return dispatch('fetch', { request, preloadResponse: Promise.resolve(preloadResponse) });
    },
    /** A request the test builds itself, such as a share's form. */
    send(request) {
      return dispatch('fetch', { request }).responded;
    },
    /** The response, after every wait the worker asked for. */
    async answer(...args) {
      const event = this.fetch(...args);
      const response = await event.responded;
      await Promise.all(event.waits);
      return response;
    },
    async message(data) {
      const replies = [];
      const event = dispatch('message', { data, source: { postMessage: (reply) => replies.push(reply) } });
      await Promise.all(event.waits);
      return replies;
    },
  };
}

test('the worker is a classic script at the root, the old address runs the same one, and pages register it uncached', () => {
  const check = spawnSync(process.execPath, ['--check', path.join(ROOT, 'sw.js')], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  assert.doesNotMatch(SW, /^\s*(import|export)\s/m);
  const legacy = loadWorker(site, { source: read('public/sw.js').toString('utf8') });
  assert.deepEqual(Object.keys(legacy.listeners).sort(), ['activate', 'fetch', 'install', 'message']);
  assert.match(read('public/js/runtime/shell/pwa-update-handler.js').toString('utf8'), /navigator\.serviceWorker\.register\('\/sw\.js', \{ updateViaCache: 'none' \}\)/);
});

test('installed from the site\'s own files, the worker keeps every page and file it names and the week\'s scans, and the nav works offline but for /now/', async () => {
  const shell = loadWorker(site);
  await shell.install();
  const week = JSON.parse(read('public/data/folio-highres.json')).weeks.at(-1);
  const scans = week.folios.flatMap(({ slug }) => shell.constant('FOLIO_THUMB_TIERS').map((tier) => `${shell.constant('FOLIO_THUMB_BASE')}${slug}${tier}`));
  assert.deepEqual(paths(shell.store('CACHE.core')).sort(), [...new Set([...shell.constant('PRECACHE_URLS'), ...scans])].sort());
  assert.deepEqual(shell.said.filter(([level]) => level === 'warn'), [], 'no page, file or scan it names went missing');
  // /now/ is current notes: kept at install, it would show a stale snapshot offline as if current.
  const routes = [...shell.constant('CORE_ROUTES')];
  for (const { href } of PUBLIC_NAV_ITEMS) assert.equal(routes.includes(href), href !== '/now/', href);
});

test('install fails on a missing shell file, so the current worker keeps control, and goes on without a page, a scan record or a retired entry', async () => {
  const without = (...gone) => async (url, init) => (gone.includes(url.pathname) ? new Response('Not found', { status: 404 }) : site(url, init));
  await assert.rejects(loadWorker(without('/public/css/bundles/core.css')).install(), /Failed to precache \/public\/css\/bundles\/core\.css: 404/);
  await assert.rejects(loadWorker(async (url, init) => (url.pathname === '/offline/' ? html('<p>offline</p>', { 'cache-control': 'no-store' }) : site(url, init))).install(), /\/offline\//);

  const thin = loadWorker(without('/blog/', '/public/data/folio-highres.json'));
  await (await thin.caches.open(thin.constant('CACHE.core'))).put('/retired/', html('<p>gone</p>'));
  await thin.install();
  const kept = paths(thin.store('CACHE.core'));
  assert.ok(!kept.includes('/blog/') && !kept.includes('/retired/'));
  assert.deepEqual(kept.filter((at) => at.startsWith(thin.constant('FOLIO_THUMB_BASE'))), [thin.constant('OFFLINE_FOLIO_THUMB_URL')], 'the offline page\'s one scan, and none of the week\'s');
  assert.match(thin.said.find(([level]) => level === 'warn')?.[1] || '', /Optional precache failure: 1\//);
});

test('activation drops the worker\'s older caches and keeps a waiting share and any other app\'s', async () => {
  const shell = loadWorker(site);
  const current = shell.constant('CACHE.pages');
  for (const name of ['spw-v6-pages', 'spw-core', 'spw-assets', current, SHARE_CACHE, 'another-app']) await shell.caches.open(name);
  await shell.activate();
  assert.deepEqual([...shell.stores.keys()].sort(), [current, SHARE_CACHE, 'another-app'].sort());
  assert.deepEqual(shell.calls, { claimed: 1, skipped: 0, preload: 1 });
});

test('a page comes from the network and is kept by its path; offline it comes from the nearest kept form, then the offline page', async () => {
  let network = site;
  const shell = loadWorker((url, init) => network(url, init));
  await shell.install();
  const visit = (at, options = {}) => shell.answer(at, { mode: 'navigate', destination: 'document', ...options });
  const math = read('topics/math/index.html').toString('utf8');

  assert.equal(await (await visit('/topics/math/?from=nav')).text(), math);
  assert.deepEqual(paths(shell.store('CACHE.pages')), ['/topics/math/'], 'kept without its query');
  const preloaded = await visit('/design/', { preloadResponse: html('<p>preloaded</p>') });
  assert.equal(await preloaded.text(), '<p>preloaded</p>', 'a preloaded answer is used, and kept');

  // Not pages to keep: an error, a page that says not to store it, an answer that is not a page.
  for (const answer of [
    () => new Response('down', { status: 503, headers: { 'content-type': TYPES.html } }),
    () => html('<p>private</p>', { 'cache-control': 'no-store' }),
    () => new Response('{}', { headers: { 'content-type': TYPES.json } }),
  ]) {
    network = async () => answer();
    await visit('/tools/');
  }
  assert.deepEqual(paths(shell.store('CACHE.pages')).sort(), ['/design/', '/topics/math/']);

  network = offline;
  for (const at of ['/topics/math', '/topics/math/', '/topics/math/index.html']) assert.equal(await (await visit(at)).text(), math, at);
  assert.equal(await (await visit('/design')).text(), '<p>preloaded</p>');
  assert.match(await (await visit('/tools/')).text(), /<h1 id="offline-title">You are offline\.<\/h1>/);
  const never = await loadWorker(offline).answer('/tools/', { mode: 'navigate' });
  assert.deepEqual([never.status, await never.text()], [503, 'Offline'], 'a worker that never installed has no offline page to give');
});

test('pages are kept to their limit, the oldest let go first', async () => {
  const shell = loadWorker(async (url) => html(`<p>${url.pathname}</p>`));
  const limit = shell.constant('CACHE_LIMITS.pages');
  for (let at = 0; at < limit + 2; at += 1) await shell.answer(`/room-${at}/`, { mode: 'navigate' });
  const kept = paths(shell.store('CACHE.pages'));
  assert.equal(kept.length, limit);
  assert.deepEqual([kept[0], kept.at(-1)], ['/room-2/', `/room-${limit + 1}/`]);
});

test('scripts and styles come from the network first; images from the cache while it refreshes them; an image with neither gets the icon', async () => {
  let network = site;
  const shell = loadWorker((url, init) => network(url, init));
  await shell.install();
  const get = (at, destination) => shell.answer(at, { destination });

  assert.equal((await get('/public/js/site.js?v=1', 'script')).status, 200);
  network = offline;
  assert.equal((await get('/public/js/site.js?v=1', 'script')).status, 200, 'kept with its query');
  assert.equal((await get('/public/js/site.js', 'script')).status, 200, 'and the shell\'s own copy, from install');
  assert.equal((await get('/public/js/site.js?v=2', 'script')).status, 503, 'a new version is never an old one');

  network = async () => new Response('first', { headers: { 'content-type': TYPES.png } });
  assert.equal(await (await get('/public/images/scan.png', 'image')).text(), 'first');
  network = async () => new Response('second', { headers: { 'content-type': TYPES.png } });
  assert.equal(await (await get('/public/images/scan.png', 'image')).text(), 'first', 'the kept copy answers at once');
  assert.equal(await (await shell.store('CACHE.assets').match('/public/images/scan.png')).text(), 'second', 'and the network refreshes it behind');

  network = offline;
  assert.deepEqual(Buffer.from(await (await get('/public/images/icon-512.png', 'image')).arrayBuffer()), read('public/images/icon-512.png'), 'an icon from install');
  assert.deepEqual(Buffer.from(await (await get('/public/images/never-seen.png', 'image')).arrayBuffer()), read(shell.constant('FALLBACK_IMAGE_URL').slice(1)));
  assert.equal((await get('/public/fonts/never-seen.woff2', 'font')).status, 503, 'a font has no stand-in');
});

test('a script, a style or an image is answered before its copy is kept', async () => {
  const shell = loadWorker(site);
  const assets = await shell.caches.open(shell.constant('CACHE.assets'));
  let release;
  const held = new Promise((resolve) => { release = resolve; });
  const put = assets.put.bind(assets);
  assets.put = async (request, response) => { await held; return put(request, response); };

  const events = [
    shell.fetch('/public/css/bundles/core.css', { destination: 'style' }),
    shell.fetch('/public/js/site.js', { destination: 'script' }),
    shell.fetch('/public/images/icon-512.png', { destination: 'image' }),
  ];
  for (const event of events) assert.equal((await event.responded).status, 200, 'answered while the copy waits');
  assert.equal(paths(assets).length, 0, 'nothing kept yet');
  release();
  await Promise.all(events.flatMap((event) => event.waits));
  assert.deepEqual(paths(assets).sort(), ['/public/css/bundles/core.css', '/public/images/icon-512.png', '/public/js/site.js']);
});

test('what the worker should not answer goes to the network untouched', () => {
  const shell = loadWorker(site);
  for (const [at, options] of [
    ['/', { method: 'POST', mode: 'navigate' }],
    ['/public/media/reel.mp4', { headers: { range: 'bytes=0-' } }],
    ['/', { origin: 'https://spw.quest', mode: 'navigate' }],
    ['/__reload', {}],
    ['/.well-known/security.txt', {}],
  ]) assert.equal(shell.fetch(at, options).responded, null, `${options.method || 'GET'} ${options.origin || ''}${at}`);
});

test('a shared .spw file waits for the document room under the names the room reads, and the room has words for every other outcome', async () => {
  const { action, method, enctype, params } = JSON.parse(read('manifest.webmanifest')).share_target;
  assert.deepEqual([action, method, enctype], ['/share/spw', 'POST', 'multipart/form-data']);
  const [field] = params.files;
  assert.deepEqual(field.accept, ['.spw', 'application/x-spw']);
  const shell = loadWorker(site);
  const outcomes = new Set();
  const share = async (file) => {
    const form = new FormData();
    if (file) form.append(field.name, file);
    const response = await shell.send(new Request(`${ORIGIN}${action}`, { method, body: form }));
    assert.equal(response.status, 303);
    const outcome = new URL(response.headers.get('location')).searchParams.get('shared');
    outcomes.add(outcome);
    return outcome;
  };

  assert.equal(await share(new File(['#>note\n'], 'a note.spw')), '1');
  const kept = await (await shell.caches.open(SHARE_CACHE)).match(SHARE_PENDING);
  assert.deepEqual([await kept.text(), decodeURIComponent(kept.headers.get('x-spw-name'))], ['#>note\n', 'a note.spw']);
  assert.equal(await share(new File(['x'], 'untitled', { type: 'application/x-spw' })), '1', 'the type alone is enough');
  assert.equal(await share(new File(['x'], 'notes.txt', { type: 'text/plain' })), 'rejected');
  assert.equal(await share(new File(['x'.repeat(MAX_DOCUMENT_BYTES + 1)], 'long.spw')), 'large');
  assert.equal(await share(null), 'empty');

  const room = read('public/js/modules/tools/spw-document-room.js').toString('utf8');
  assert.match(room, /params\.get\('shared'\) === '1'/);
  for (const outcome of [...outcomes].filter((one) => one !== '1')) assert.match(room, new RegExp(`\\b${outcome}: '[^']+'`), `the room has words for shared=${outcome}`);
});

test('the pages\' messages are the ones the worker answers, and each answer is one a page listens for', async () => {
  const scripts = [...TRACKED].filter((file) => /^public\/js\/.*\.js$/.test(file) && !file.includes('/generated/')).map((file) => read(file).toString('utf8')).join('\n');
  const sent = [...new Set([...scripts.matchAll(/(?:controller|[wW]orker)\.postMessage\(\{\s*type:\s*'([A-Z_]+)'/g)].map((match) => match[1]))].sort();
  const heard = new Set([...scripts.matchAll(/data\?\.type === '([A-Z_]+)'/g)].map((match) => match[1]));
  const answered = [...new Set([...SW.matchAll(/event\.data\?\.type === '([A-Z_]+)'/g)].map((match) => match[1]))].sort();
  assert.ok(sent.length, 'the scan finds what pages send the worker');
  assert.deepEqual(answered, sent, 'the worker answers what pages send, and nothing they do not');

  const shell = loadWorker(site);
  await shell.install();
  for (const type of sent) {
    const replies = await shell.message({ type, urls: [] });
    if (type === 'SKIP_WAITING') {
      assert.deepEqual([replies.length, shell.calls.skipped], [0, 1]);
      continue;
    }
    assert.deepEqual(replies.map((reply) => reply.type), [`${type}_RESULT`]);
    assert.ok(heard.has(`${type}_RESULT`), `a page listens for ${type}_RESULT`);
  }

  const [{ status }] = await shell.message({ type: 'SPW_PWA_STATUS' });
  const scans = paths(shell.store('CACHE.core')).filter((at) => at.startsWith(shell.constant('FOLIO_THUMB_BASE'))).length;
  assert.deepEqual([status.version, status.requiredPrecacheCount, status.folioPrecacheCount], [shell.constant('CACHE_SCHEMA_VERSION'), shell.constant('REQUIRED_PRECACHE_URLS').length, scans]);

  const many = Array.from({ length: 14 }, (_, at) => `/room-${at}/`);
  const [{ summary }] = await shell.message({ type: 'SPW_PREFETCH_URLS', urls: ['/design/', 'https://elsewhere.example/', '/no-such-room/', ...many] });
  assert.deepEqual({ ...summary }, { requested: 12, cached: 1 }, 'its own origin only, twelve at most, and only what answered');
});
