// The held names' doors: what each apex answers, and the files each door unit carries.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import door from '../door.js';
import { DOORS, DOOR_HOSTS, renderDoor } from '../doors.js';
import { doorId } from '../carry.mjs';

const cluster = JSON.parse(readFileSync(new URL('../../cluster.json', import.meta.url), 'utf8'));

const get = (host, path) => door.fetch(new Request(`https://${host}${path}`));

test('the set names every door and every product, as data on every door', async () => {
  const eco = await (await get('boon.land', '/ecosystem.json')).json();
  assert.equal(eco.schema, 'ecosystem.v1');
  const named = new Set([...eco.products.map((product) => product.host), ...eco.doors.map((item) => item.host)]);
  for (const host of [...DOOR_HOSTS, 'attention.productions', 'mutex.buzz', 'tealstripesvibes.com']) assert.equal(named.has(host), true, host);
  assert.equal(eco.doors.find((item) => item.host === 'mutex.buzz').href, 'https://mutex.buzz/now/');
  assert.deepEqual(await (await get('boon.land', '/registry.json')).json(), eco);
});

test('a held name stays a door: one page out of search, its favicon, and a robots.txt that keeps it out', async () => {
  const page = await get('boon.land', '/');
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-robots-tag'), 'noindex');
  const html = await page.text();
  assert.match(html, /neutral frame/);
  assert.match(html, /about\/domains\/boon\.land/);
  assert.doesNotMatch(html, /site-hub-next|constellation hub|github-pages/);
  assert.equal(await (await get('boon.land', '/robots.txt')).text(), 'User-agent: *\nDisallow: /\n');
  assert.equal((await get('boon.land', '/favicon.svg')).headers.get('content-type'), 'image/svg+xml; charset=UTF-8');
  assert.equal((await get('boon.land', '/nope')).status, 404);
  assert.equal((await get('example.test', '/')).status, 404, 'a host that is not a door is not answered here');
});

test('a door page is its host alone, carried as that host\'s files worker', () => {
  assert.equal(DOOR_HOSTS.includes('mutex.buzz') || DOOR_HOSTS.includes('tealstripesvibes.com'), false, 'the two that answer on their own are listed, not carried');
  for (const host of DOOR_HOSTS) {
    assert.ok(DOORS[host], host);
    const id = doorId(host);
    const unit = cluster.units.find((item) => item.id === id);
    assert.deepEqual(unit.hosts, [host], host);
    assert.equal(unit.script, id);
    assert.equal(cluster.serving.tiers[id].now, 'files', host);
    const wrangler = JSON.parse(readFileSync(new URL(`../../${id}/wrangler.jsonc`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
    assert.equal(wrangler.main, undefined, host);
    assert.equal(wrangler.assets.directory, './assets');
    assert.equal(readFileSync(new URL(`../../${id}/assets/index.html`, import.meta.url), 'utf8'), renderDoor(host), host);
  }
});
