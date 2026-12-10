/**
 * The care arc: deliberate keeping, separate from the cauldron's working set.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { CARE_ARC_FORMAT, CARE_ARC_KEY, CARE_ORIGIN, createCareArc } from '../../public/js/modules/services/care-arc.js';

function memoryStorage(seed = {}, { failWrites = false } = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { if (failWrites) throw new Error('QuotaExceededError'); data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
  };
}

const clock = (start = 1000) => { let t = start; return () => (t += 1); };

describe('care arc', () => {
  it('keeps exact source, an encounter id, provenance and time, in a provisional format', () => {
    const storage = memoryStorage();
    const arc = createCareArc({ storage, now: clock() });
    const kept = arc.keep({ source: '?the_star[notice]{rest}<myself>', line: 'Note to self…', choice: { state: 'the star' }, from: { deck: true } });
    assert.equal(kept.ok, true);
    const stored = JSON.parse(storage.getItem(CARE_ARC_KEY));
    assert.equal(stored.format, CARE_ARC_FORMAT);
    assert.equal(stored.provisional, true);
    const [r] = stored.records;
    assert.equal(r.source, '?the_star[notice]{rest}<myself>');
    assert.deepEqual(r.from, { site: 'spwashi.com', route: '/care/', slot: 'name-it', deck: true });
    assert.equal(typeof r.id, 'string');
    assert.equal(r.keptAt, 1001);
    assert.equal('fingerprint' in r, false);
  });

  it('keeps the same handle twice as two encounters', () => {
    const arc = createCareArc({ storage: memoryStorage(), now: clock() });
    arc.keep({ source: '?unsure[notice]<myself>' });
    arc.keep({ source: '?unsure[notice]<myself>' });
    const { records } = arc.read();
    assert.equal(records.length, 2);
    assert.notEqual(records[0].id, records[1].id);
  });

  it('survives the cauldron trimming past six', () => {
    const storage = memoryStorage();
    const arc = createCareArc({ storage, now: clock() });
    arc.keep({ source: '?unsure[notice]<myself>' });
    // Seven unrelated ingredients; the cauldron keeps the last six.
    const cauldron = Array.from({ length: 7 }, (_, i) => ({ expression: `#>thing_${i}`, capturedAt: 2000 + i }));
    storage.setItem('spw-cauldron', JSON.stringify(cauldron.slice(-6)));
    assert.deepEqual(createCareArc({ storage }).read().records.map((r) => r.source), ['?unsure[notice]<myself>']);
  });

  it('migrates care handles from the cauldron once, keeping what is there', () => {
    const storage = memoryStorage({
      'spw-cauldron': JSON.stringify([
        { expression: '?unsure[notice]<myself>', label: 'Note to self: I am noticing that I feel unsure.', origin: CARE_ORIGIN, capturedAt: 50 },
        { expression: '#>garden', origin: 'brace', capturedAt: 60 },
        { expression: '.rested[rest]<myself>', origin: CARE_ORIGIN, capturedAt: 70 },
      ]),
    });
    const arc = createCareArc({ storage, now: clock(100) });
    arc.keep({ source: '~held[hold]<myself>' });
    assert.equal(arc.migrate().added, 2);
    assert.equal(arc.migrate().added, 0);
    assert.equal(createCareArc({ storage }).migrate().added, 0);
    const { records } = arc.read();
    assert.deepEqual(records.map((r) => r.source), ['?unsure[notice]<myself>', '.rested[rest]<myself>', '~held[hold]<myself>']);
    assert.equal(records[0].from.migratedFrom, 'spw-cauldron');
    assert.equal(JSON.parse(storage.getItem('spw-cauldron')).length, 3, 'the cauldron is left as it was');
  });

  it('reports a failed write instead of losing what was kept before', () => {
    const storage = memoryStorage();
    createCareArc({ storage, now: clock() }).keep({ source: '?unsure[notice]<myself>' });
    const failing = memoryStorage(Object.fromEntries(storage.data), { failWrites: true });
    const result = createCareArc({ storage: failing, now: clock() }).keep({ source: '.rested[rest]<myself>' });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'unwritable');
    assert.equal(result.record.source, '.rested[rest]<myself>', 'the caller still has the record to hold for the visit');
    assert.equal(JSON.parse(failing.getItem(CARE_ARC_KEY)).records.length, 1);
  });

  it('never overwrites a record it cannot read, and lets a person clear it on purpose', () => {
    const storage = memoryStorage({ [CARE_ARC_KEY]: '{not json' });
    const arc = createCareArc({ storage, now: clock() });
    assert.equal(arc.read().reason, 'unreadable');
    assert.equal(arc.keep({ source: '?unsure[notice]<myself>' }).ok, false);
    assert.equal(storage.getItem(CARE_ARC_KEY), '{not json');
    assert.equal(arc.clear().ok, true);
    assert.equal(storage.getItem(CARE_ARC_KEY), null);
  });

  it('says when storage is unavailable', () => {
    const arc = createCareArc({ storage: null });
    assert.equal(arc.read().reason, 'unavailable');
    assert.equal(arc.keep({ source: '?unsure[notice]<myself>' }).reason, 'unavailable');
    assert.equal(arc.migrate().added, 0);
  });

  it('forgets one step, corrects one, and clears all', () => {
    const arc = createCareArc({ storage: memoryStorage(), now: clock() });
    const a = arc.keep({ source: '?unsure[notice]<myself>' }).record;
    const b = arc.keep({ source: '.rested[rest]<myself>' }).record;
    arc.correct(b.id, { source: '.rested[rest]{clear}<myself>', line: 'new line' });
    let { records } = arc.read();
    assert.equal(records[1].source, '.rested[rest]{clear}<myself>');
    assert.equal(records[1].keptAt, b.keptAt);
    assert.ok(records[1].correctedAt > b.keptAt);
    arc.forget(a.id);
    ({ records } = arc.read());
    assert.deepEqual(records.map((r) => r.id), [b.id]);
    arc.clear();
    assert.deepEqual(arc.read().records, []);
  });

  it('has no way to send anything off the page', () => {
    const source = readFileSync(new URL('../../public/js/modules/services/care-arc.js', import.meta.url), 'utf8');
    for (const word of ['fetch(', 'XMLHttpRequest', 'sendBeacon', 'postMessage', 'BroadcastChannel', 'WebSocket']) {
      assert.equal(source.includes(word), false, word);
    }
  });
});
