// The set's ring (workers/lib/set-ring.js): its tables are the sites' own, and every host it names is served from the cluster.
import test from 'node:test';
import assert from 'node:assert/strict';
import { LIGHTS, SEEDS, SET, SET_ROLES, nearestLight, nearestSeed, readReturnPeer, slug, withFromParam } from '../../lib/set-ring.js';
import { SHAPES } from '../../attention-productions/src/vocabulary.js';
import { SEEDS as STRIPES } from '../../tealstripesvibes/src/vibe.js';
import { cluster } from './carriers.mjs';

// The set the ring draws, in its order; a host added to the set is added here on purpose.
const SET_HOSTS = ['attention.productions', 'mutex.buzz', 'tealstripesvibes.com', 'factshift.center', 'spw.quest', 'wap.mom', 'texture.website'];

test('the ring\'s lights are attention.productions\' and its seeds are Teal Stripes Vibes\'', () => {
  assert.deepEqual(LIGHTS, Object.fromEntries(Object.entries(SHAPES.light).map(([word, light]) => [word, light.key])));
  assert.deepEqual(SEEDS, Object.fromEntries(Object.entries(STRIPES).map(([name, seed]) => [name, { accent: seed.palette[1], mood: seed.mood }])));
  // A colour finds its nearest: each light finds itself, each seed's accent its seed.
  for (const [word, key] of Object.entries(LIGHTS)) assert.equal(nearestLight(key), word);
  for (const [name, seed] of Object.entries(SEEDS)) assert.equal(nearestSeed(seed.accent), name);
  assert.equal(slug('Teal Stripes Vibes wash'), 'teal-stripes-vibes-wash');
});

test('the ring names the set, assigns perspective roles, and preserves contextual return legs', () => {
  assert.deepEqual(SET.map((s) => s.host), SET_HOSTS);
  const hosts = new Set(cluster.units.flatMap((unit) => unit.hosts));
  for (const { host, name } of SET) {
    assert.ok(hosts.has(host), `${name} (${host}) answers from a unit in workers/cluster.json`);
    assert.ok(SET_ROLES[host], `${host} has a perspective role`);
  }
  assert.equal(
    withFromParam('https://spw.quest/pivot?line=a#top', 'attention.productions'),
    'https://spw.quest/pivot?line=a&via=attention.productions#top',
  );
  assert.equal(
    withFromParam('https://texture.website/?from=above', 'attention.productions'),
    'https://texture.website/?from=above&via=attention.productions',
    'keeps lamp azimuth from= untouched while adding via=',
  );
  const ret = readReturnPeer('?via=attention.productions', 'https://attention.productions/lantern?shot=wide', 'texture.website');
  assert.equal(ret?.host, 'attention.productions');
  assert.equal(ret?.href, 'https://attention.productions/lantern?shot=wide');
  assert.equal(readReturnPeer('', '', 'texture.website'), null);
});
