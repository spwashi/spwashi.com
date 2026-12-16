import assert from 'node:assert/strict';
import test from 'node:test';
import {
  initChargeField,
  unmountChargeField,
  describeChargeFieldState,
} from '/public/js/runtime/physics/charge-field.js';
import { initEffectLedger } from '/public/js/runtime/memory/effect-ledger.js';
import {
  PHASE_INTENSITY,
  OPERATOR_DISCHARGE,
  OPERATOR_VALENCE,
  SALIENCE_POLICY,
  computeSurfaceCapacitance,
  scaleChargeTiming,
  decayCharge,
  readSalienceCount,
  pruneSalienceStore,
  depositSalienceToken,
  pinSalienceToken,
  groundSalienceToken,
} from '/public/js/kernel/charge-field-contract.js';

test('every charge phase reaches quiet in a bounded number of steps', () => {
  for (const initial of [...Object.values(PHASE_INTENSITY), NaN, Infinity, -1, 10]) {
    let state = { intensity: initial };
    for (let step = 0; step < 6; step += 1) state = decayCharge(state.intensity);
    assert.deepEqual(state, { field: 'quiet', intensity: 0 });
  }
});

test('charge settles, repeated discharge owns its timer, and unmount cancels work', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const timers = new Map();
  const styles = new Map();
  let nextId = 0;
  let now = 0;
  let writes = 0;
  window.setTimeout = (fn, ms) => {
    timers.set(++nextId, { fn, at: now + ms });
    return nextId;
  };
  window.clearTimeout = (id) => timers.delete(id);
  document.documentElement.style = {
    setProperty: (key, value) => { writes += 1; styles.set(key, value); },
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  const advance = (ms) => {
    const end = now + ms;
    while (true) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      now = next[1].at;
      timers.delete(next[0]);
      next[1].fn();
    }
    now = end;
  };
  const frame = Object.assign(new HTMLElement(), { dataset: {}, closest: () => frame });
  const emit = (name) => document.dispatchEvent(new CustomEvent(`spw:${name}`, {
    detail: { element: frame },
  }));
  try {
    initChargeField();
    emit('charge:charged');
    assert.equal(document.documentElement.dataset.spwChargeIntensity, '0.82');
    const firstWrites = writes;
    emit('charge:charged');
    assert.equal(writes, firstWrites, 'identical charge avoids root custom-property writes');
    advance(14000);
    assert.equal(document.documentElement.dataset.spwChargeField, 'quiet');
    assert.equal(document.documentElement.dataset.spwChargeIntensity, '0.00');
    assert.equal(frame.dataset.spwChargePhase, undefined);
    assert.equal(timers.size, 0, 'quiet field has no pending decay');

    emit('brace:discharged');
    advance(1000);
    emit('brace:discharged');
    advance(400);
    assert.equal(frame.dataset.spwDischargeKind, 'release', 'older timer cannot clear new discharge');
    advance(1000);
    assert.equal(frame.dataset.spwDischargeKind, undefined);
    assert.equal(frame.dataset.spwConsequenceLive, undefined);

    emit('charge:charged');
    emit('charge:settled');
    assert.equal(timers.size, 0, 'settle cancels decay immediately');
    emit('brace:discharged');
    unmountChargeField();
    assert.equal(timers.size, 0, 'unmount cancels decay and frame discharge');
    assert.equal(frame.dataset.spwChargePhase, undefined);
    assert.equal(styles.size, 0);
    advance(14000);
    assert.equal(document.documentElement.dataset.spwChargeField, undefined);
  } finally {
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
  }
});

test('the charged field paints with its carrier operator colour and lets go at quiet', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const styles = new Map();
  window.setTimeout = () => 1;
  window.clearTimeout = () => {};
  document.documentElement.style = {
    setProperty: (key, value) => { styles.set(key, value); },
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  const frame = Object.assign(new HTMLElement(), { dataset: { spwOperator: 'probe' }, closest: () => frame });
  const emit = (name) => document.dispatchEvent(new CustomEvent(`spw:${name}`, {
    detail: { element: frame },
  }));
  try {
    initChargeField();
    assert.equal(styles.get('--spw-charge-field-color'), undefined, 'quiet field has no colour of its own');
    emit('charge:charged');
    assert.equal(
      styles.get('--spw-charge-field-color'),
      'var(--op-probe-color, var(--op-wonder-color, var(--active-op-color, #008080)))',
      'a probe carrier paints the field with the probe token, then the wonder alias',
    );
    emit('charge:settled');
    assert.equal(styles.get('--spw-charge-field-color'), undefined, 'settling releases the colour');
    unmountChargeField();
    assert.equal(styles.size, 0);
  } finally {
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
  }
});

test('an integrate alias paints, projects, and relates as integration', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const styles = new Map();
  window.setTimeout = () => 1;
  window.clearTimeout = () => {};
  document.documentElement.style = {
    setProperty: (key, value) => { styles.set(key, value); },
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  const frame = Object.assign(new HTMLElement(), {
    dataset: { spwOperator: 'integrate' },
    closest: () => frame,
  });
  const emit = (name) => document.dispatchEvent(new CustomEvent(`spw:${name}`, {
    detail: { element: frame },
  }));
  try {
    initChargeField();
    emit('charge:charged');
    assert.equal(
      styles.get('--spw-charge-field-color'),
      'var(--op-integrate-color, var(--op-integration-color, var(--active-op-color, #008080)))',
      'an integrate carrier reaches the integration token',
    );
    assert.equal(
      document.documentElement.dataset.spwConceptRelation,
      'architecture',
      'integrate charges as architecture, not curiosity',
    );
    emit('brace:discharged');
    assert.equal(
      document.documentElement.dataset.spwLastDischarge,
      'project',
      'integrate discharges as project, not release',
    );
    unmountChargeField();
  } finally {
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
  }
});

test('every operator in OPERATOR_DISCHARGE has a signed valence and vice versa', () => {
  const dischargeKeys = Object.keys(OPERATOR_DISCHARGE).sort();
  const valenceKeys = Object.keys(OPERATOR_VALENCE).sort();
  assert.deepEqual(valenceKeys, dischargeKeys, 'discharge and valence tables stay 1-to-1');
  for (const key of valenceKeys) {
    assert.ok(
      OPERATOR_VALENCE[key] === -1 || OPERATOR_VALENCE[key] === 0 || OPERATOR_VALENCE[key] === 1,
      `${key} valence must be -1, 0, or 1`,
    );
  }
  assert.equal(OPERATOR_VALENCE.wonder, 1);
  assert.equal(OPERATOR_VALENCE.action, -1);
  assert.equal(OPERATOR_VALENCE.binding, -1);
  assert.equal(OPERATOR_VALENCE.integration, 1);
  assert.equal(OPERATOR_VALENCE.potential, 0);
});

test('spell:cast discharges as project with signed valence and decays to quiet', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const timers = new Map();
  const styles = new Map();
  const receipts = [];
  let nextId = 0;
  let now = 0;
  window.setTimeout = (fn, ms) => {
    timers.set(++nextId, { fn, at: now + ms });
    return nextId;
  };
  window.clearTimeout = (id) => timers.delete(id);
  document.documentElement.style = {
    setProperty: (key, value) => styles.set(key, value),
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  const onDischarged = (event) => receipts.push(event.detail);
  document.addEventListener('spw:charge:discharged', onDischarged);
  const frame = Object.assign(new HTMLElement(), {
    dataset: { spwRegion: 'hook', spwMetamaterial: 'field' },
    closest: () => frame,
  });
  const advance = (ms) => {
    const end = now + ms;
    while (true) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > end) break;
      now = next[1].at;
      timers.delete(next[0]);
      next[1].fn();
    }
    now = end;
  };
  try {
    initChargeField();
    document.dispatchEvent(new CustomEvent('spw:spell:cast', {
      detail: { element: frame, snippet: '*cauldron[study]{paper, glass}<quest>' },
    }));
    const state = describeChargeFieldState();
    assert.equal(state.field, 'discharging');
    assert.equal(state.discharge, 'project');
    assert.equal(state.carrier, 'integration');
    assert.equal(state.intensity, PHASE_INTENSITY.casting);
    assert.equal(state.valence, 1);
    assert.equal(state.capacitance, computeSurfaceCapacitance({ region: 'hook', metamaterial: 'field' }));
    assert.equal(frame.dataset.spwDischargeKind, 'project');
    assert.equal(receipts.length, 1);
    assert.equal(receipts[0].source, 'spell:cast');
    assert.equal(receipts[0].kind, 'project');
    assert.equal(receipts[0].valence, 1);
    assert.equal(receipts[0].snippet, '*cauldron[study]{paper, glass}<quest>');

    advance(25000);
    assert.equal(describeChargeFieldState().field, 'quiet');
    assert.equal(timers.size, 0);
  } finally {
    document.removeEventListener('spw:charge:discharged', onDischarged);
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
  }
});

test('surface capacitance makes hook+field linger longer than read+matte, and brace:* bridges without downgrading', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const scheduled = [];
  const styles = new Map();
  let nextId = 0;
  window.setTimeout = (fn, ms) => {
    scheduled.push(ms);
    return ++nextId;
  };
  window.clearTimeout = () => {};
  document.documentElement.style = {
    setProperty: (key, value) => styles.set(key, value),
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  const hookField = Object.assign(new HTMLElement(), {
    dataset: { spwOperator: 'wonder', spwRegion: 'hook', spwMetamaterial: 'field' },
    closest: () => hookField,
  });
  const readMatte = Object.assign(new HTMLElement(), {
    dataset: { spwOperator: 'action', spwRegion: 'read', spwMetamaterial: 'matte' },
    closest: () => readMatte,
  });
  try {
    assert.ok(
      scaleChargeTiming(2800, computeSurfaceCapacitance({ region: 'hook', metamaterial: 'field' }))
        > scaleChargeTiming(2800, computeSurfaceCapacitance({ region: 'read', metamaterial: 'matte' })),
    );
    initChargeField();

    document.dispatchEvent(new CustomEvent('spw:brace:armed', { detail: { element: hookField } }));
    assert.equal(describeChargeFieldState().field, 'arming');
    assert.equal(describeChargeFieldState().valence, 1);
    const hookDecay = scheduled.at(-1);

    document.dispatchEvent(new CustomEvent('spw:charge:charged', { detail: { element: hookField } }));
    assert.equal(describeChargeFieldState().field, 'charged');
    document.dispatchEvent(new CustomEvent('spw:brace:charged', { detail: { element: hookField } }));
    assert.equal(describeChargeFieldState().field, 'charged', 'lower-tier brace:charged echo must not downgrade charged');

    document.dispatchEvent(new CustomEvent('spw:brace:discharged', { detail: { element: readMatte } }));
    assert.equal(describeChargeFieldState().valence, -1);
    const readDecay = scheduled.at(-1);
    assert.ok(hookDecay > readDecay, `expected hook+field decay (${hookDecay}ms) > read+matte decay (${readDecay}ms)`);

    unmountChargeField();
  } finally {
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
  }
});

test('salience leaks by half-life, pins hold against leak, ground zeroes, and the store enforces ceilings', () => {
  const halfLifeMs = SALIENCE_POLICY.halfLifeMs;
  const t0 = 1_700_000_000_000;

  // Legacy plain numeric counts migrate as count at read time.
  let store = pruneSalienceStore({ paper: 8, stale: 0 }, t0);
  assert.deepEqual(store.paper, { count: 8, at: t0 });
  assert.equal(store.stale, undefined);

  // Half-life decay: after one half-life, 8 -> 4; after many half-lives, prunes to 0.
  assert.equal(readSalienceCount(store.paper, t0 + halfLifeMs), 4);
  assert.equal(readSalienceCount(store.paper, t0 + halfLifeMs * 2), 2);
  assert.equal(readSalienceCount(store.paper, t0 + halfLifeMs * 8), 0);

  // Pin (=) holds against the leak; unpinning resumes half-life decay from that moment.
  store = pinSalienceToken(store, 'paper', true, t0 + halfLifeMs);
  assert.equal(store.paper.pinned, true);
  assert.equal(store.paper.count, 4);
  assert.equal(readSalienceCount(store.paper, t0 + halfLifeMs * 10), 4, 'pinned token holds indefinitely');

  store = pinSalienceToken(store, 'paper', false, t0 + halfLifeMs * 10);
  assert.equal(store.paper.pinned, undefined);
  assert.equal(readSalienceCount(store.paper, t0 + halfLifeMs * 11), 2, 'unpinned token resumes decay');

  // Deposits settle against the per-token ceiling, and ground (.) zeroes one token or all.
  store = depositSalienceToken(store, 'glass', 100, t0);
  assert.equal(readSalienceCount(store.glass, t0), SALIENCE_POLICY.ceiling);
  store = groundSalienceToken(store, 'glass', t0);
  assert.equal(store.glass, undefined);
  assert.deepEqual(groundSalienceToken(store, null, t0), {});

  // Store-wide maxTokens ceiling keeps pinned entries and warmest recent tokens.
  let bounded = {};
  const smallPolicy = { halfLifeMs, ceiling: 60, maxTokens: 3, pruneFloor: 0.25 };
  bounded = depositSalienceToken(bounded, 'a', 1, t0, smallPolicy);
  bounded = pinSalienceToken(bounded, 'a', true, t0, smallPolicy);
  bounded = depositSalienceToken(bounded, 'b', 5, t0 + 10, smallPolicy);
  bounded = depositSalienceToken(bounded, 'c', 2, t0 + 20, smallPolicy);
  bounded = depositSalienceToken(bounded, 'd', 9, t0 + 30, smallPolicy);
  assert.deepEqual(Object.keys(bounded).sort(), ['a', 'b', 'd'], 'evicts lowest unpinned token while keeping pinned');
});

test('effect ledger records cast receipts with signed valence and balances session discharges', () => {
  const originalSet = window.setTimeout;
  const originalClear = window.clearTimeout;
  const originalStyle = document.documentElement.style;
  const originalStorage = globalThis.localStorage;
  const styles = new Map();
  const mem = new Map();
  window.setTimeout = () => 1;
  window.clearTimeout = () => {};
  document.documentElement.style = {
    setProperty: (key, value) => styles.set(key, value),
    getPropertyValue: (key) => styles.get(key) || '',
    removeProperty: (key) => styles.delete(key),
  };
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
  const actionEl = Object.assign(new HTMLElement(), { dataset: { spwOperator: 'action' }, closest: () => actionEl });
  const wonderEl = Object.assign(new HTMLElement(), { dataset: { spwOperator: 'wonder' }, closest: () => wonderEl });
  let teardownLedger = null;
  try {
    initChargeField();
    teardownLedger = initEffectLedger();

    document.dispatchEvent(new CustomEvent('spw:spell:cast', {
      detail: { snippet: '*cauldron[study]{paper, glass}<quest>' },
    }));
    document.dispatchEvent(new CustomEvent('spw:brace:discharged', { detail: { element: actionEl } }));
    document.dispatchEvent(new CustomEvent('spw:brace:discharged', { detail: { element: wonderEl } }));

    const entries = window.spwEffects.list();
    assert.equal(entries.length, 1, 'transient brace discharges do not flood the durable ledger');
    assert.equal(entries[0].kind, 'spell-cast');
    assert.equal(entries[0].dischargeKind, 'project');
    assert.equal(entries[0].valence, 1);
    assert.equal(entries[0].snippet, '*cauldron[study]{paper, glass}<quest>');

    const balance = window.spwEffects.balance();
    assert.equal(balance.ledger.credits, 1);
    assert.equal(balance.ledger.net, 1);
    assert.equal(balance.ledger.byKind.project, 1);
    assert.equal(balance.session.credits, 2);
    assert.equal(balance.session.spends, 1);
    assert.equal(balance.session.net, 1);
    assert.equal(balance.session.byKind.project, 1);
    assert.equal(balance.session.byKind.release, 2);

    window.spwEffects.clear();
    assert.equal(window.spwEffects.list().length, 0);
    assert.equal(window.spwEffects.discharges().length, 0);
    assert.equal(window.spwEffects.balance().session.total, 0);
  } finally {
    teardownLedger?.();
    unmountChargeField();
    window.setTimeout = originalSet;
    window.clearTimeout = originalClear;
    document.documentElement.style = originalStyle;
    globalThis.localStorage = originalStorage;
  }
});
