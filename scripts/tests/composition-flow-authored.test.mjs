/**
 * composition-flow-authored.test.mjs
 * ---------------------------------------------------------------------------
 * The composition box model mirrors layout back into data-spw-* attributes.
 * CSS lays the page out from the authored data-spw-composition-flow before the
 * module mounts, so the mirror must keep that claim: writing the computed
 * display (grid used for stacking gaps) over an authored stack activated the
 * multi-column packing cluster and turned the settings register into a
 * five-column grid of 250px folds.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  annotateCompositionBox,
  annotateCompositionBoxes,
  initSpwCompositionBoxModel,
  snapshotCompositionBox,
} from '../../public/js/runtime/regions/composition-box-model.js';

const camel = (name) => name
  .replace(/^data-/, '')
  .replace(/-([a-z0-9])/g, (_, ch) => ch.toUpperCase());

const parseSimpleSelector = (token) => {
  const match = /^([a-z]+)?((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/.exec(token.trim());
  if (!match) return null;
  const classes = (match[2] || '').split('.').filter(Boolean);
  const attrs = [...(match[3] || '').matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)]
    .map(([, name, value]) => ({ name, value }));
  return { tag: match[1] || '', classes, attrs };
};

class FakeElement extends Element {
  constructor({ tag = 'div', attrs = {}, display = 'block', childCount = 0, id = '' } = {}) {
    super();
    this.tagName = tag.toUpperCase();
    this.id = id;
    this.attrs = { ...attrs };
    this.dataset = {};
    for (const [name, value] of Object.entries(this.attrs)) {
      if (name.startsWith('data-')) this.dataset[camel(name)] = value;
    }
    this.children = Array.from({ length: childCount }, () => ({
      children: [],
      hasAttribute: () => false,
    }));
    this.style = { getPropertyValue: () => '' };
    this.textContent = '';
    this.display = display;
    this.scrollWidth = 400;
    this.clientWidth = 400;
    this.scrollHeight = 300;
    this.clientHeight = 300;
  }

  matches(selector) {
    return String(selector).split(',').some((token) => {
      const parsed = parseSimpleSelector(token);
      if (!parsed) return false;
      if (parsed.tag && parsed.tag !== this.tagName.toLowerCase()) return false;
      const classList = String(this.attrs.class || '').split(/\s+/).filter(Boolean);
      if (!parsed.classes.every((name) => classList.includes(name))) return false;
      return parsed.attrs.every(({ name, value }) => (
        name in this.attrs && (value === undefined || this.attrs[name] === value)
      ));
    });
  }

  getAttribute(name) { return name in this.attrs ? this.attrs[name] : null; }
  hasAttribute(name) { return name in this.attrs; }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  closest() { return null; }
  getBoundingClientRect() { return { width: 400, height: 300, x: 0, y: 0, top: 0, left: 0 }; }
}

const zero = '0px';
const fakeComputedStyle = (el) => ({
  display: el.display,
  paddingLeft: zero,
  paddingRight: zero,
  paddingTop: zero,
  paddingBottom: zero,
  borderLeftWidth: zero,
  borderRightWidth: zero,
  borderTopWidth: zero,
  borderBottomWidth: zero,
  getPropertyValue: () => '',
});

const withComputedStyle = (run) => {
  const previous = globalThis.getComputedStyle;
  globalThis.getComputedStyle = fakeComputedStyle;
  try {
    return run();
  } finally {
    if (previous) globalThis.getComputedStyle = previous;
    else delete globalThis.getComputedStyle;
  }
};

test('authored stack survives a display:grid host with many children', () => {
  withComputedStyle(() => {
    const form = new FakeElement({
      tag: 'form',
      attrs: { class: 'settings-form', 'data-spw-composition-flow': 'stack', 'data-spw-box-model': 'settings-instrument' },
      display: 'grid',
      childCount: 13,
    });
    assert.equal(snapshotCompositionBox(form).flow, 'stack');
    annotateCompositionBox(form, { story: false });
    assert.equal(form.dataset.spwCompositionFlow, 'stack');
  });
});

test('a details fold is a stage: summary plus content never packs as a grid', () => {
  withComputedStyle(() => {
    const fold = new FakeElement({
      tag: 'details',
      attrs: { class: 'settings-category', 'data-spw-box-model': 'settings-fold' },
      display: 'grid',
      childCount: 3,
    });
    const snapshot = snapshotCompositionBox(fold);
    assert.equal(snapshot.flow, 'stack');
    assert.equal(snapshot.role, 'settings-fold');
  });
});

test('an unauthored host still reports its computed display', () => {
  withComputedStyle(() => {
    const grid = new FakeElement({ tag: 'div', attrs: { class: 'frame-grid' }, display: 'grid', childCount: 4 });
    assert.equal(snapshotCompositionBox(grid).flow, 'grid');
    const flexRow = new FakeElement({ tag: 'div', display: 'flex', childCount: 2 });
    assert.equal(snapshotCompositionBox(flexRow).flow, 'flex');
  });
});

test('non-canonical authored flows are kept rather than replaced by display', () => {
  withComputedStyle(() => {
    const wrap = new FakeElement({
      tag: 'div',
      attrs: { 'data-spw-composition-flow': 'inline-wrap' },
      display: 'flex',
      childCount: 5,
    });
    assert.equal(snapshotCompositionBox(wrap).flow, 'inline-wrap');
  });
});

test('stages refuse an authored grid flow and stay stacks', () => {
  withComputedStyle(() => {
    const frame = new FakeElement({
      tag: 'section',
      attrs: { class: 'spw-frame', 'data-spw-kind': 'frame', 'data-spw-composition-flow': 'grid' },
      display: 'grid',
      childCount: 3,
    });
    assert.equal(snapshotCompositionBox(frame).flow, 'stack');
  });
});

// A write between two layout reads makes the second read pay a full style and
// layout pass. On /topics/software/ at phone width that was 44 passes (~7s) in
// one refresh, so a refresh reads every box before it writes any.
test('a refresh reads every box before it writes any', () => {
  const log = [];
  const watched = (index) => {
    const el = new FakeElement({ attrs: { 'data-spw-box-model': '' }, display: 'block', childCount: 2 });
    el.dataset = new Proxy(el.dataset, {
      set(target, key, value) { log.push(`write ${index}`); target[key] = value; return true; },
      deleteProperty(target, key) { log.push(`write ${index}`); delete target[key]; return true; },
    });
    const rect = el.getBoundingClientRect.bind(el);
    el.getBoundingClientRect = () => { log.push(`read ${index}`); return rect(); };
    return el;
  };
  const boxes = [watched(0), watched(1), watched(2)];
  const root = { querySelectorAll: () => boxes };
  withComputedStyle(() => annotateCompositionBoxes(root, { story: false }));
  const lastRead = log.findLastIndex((entry) => entry.startsWith('read'));
  const firstWrite = log.findIndex((entry) => entry.startsWith('write'));
  assert.ok(firstWrite > 0, 'the refresh writes');
  assert.ok(lastRead < firstWrite, `reads interleaved with writes: ${log.join(', ')}`);
});

test('annotateCompositionBox does not backfill layout-triggering attributes onto unauthored hosts', () => {
  withComputedStyle(() => {
    const el = new FakeElement({
      tag: 'section',
      attrs: { class: 'spw-frame' },
      display: 'grid',
      childCount: 3,
    });
    annotateCompositionBox(el, { story: false });
    assert.equal(el.dataset.spwBoxModel, undefined);
    assert.equal(el.dataset.spwCompositionFlow, undefined);
    assert.equal(el.dataset.spwContentTone, undefined);
    assert.ok(el.dataset.spwBoxMeasure, 'non-layout inspect metrics still record');
  });
});

test('a snapshot reuses its content scan in the box story', () => {
  withComputedStyle(() => {
    const el = new FakeElement({ attrs: { 'data-spw-box-model': 'stage' }, childCount: 3 });
    const scans = [];
    el.querySelectorAll = (selector) => { scans.push(selector); return []; };
    const snapshot = snapshotCompositionBox(el);
    assert.equal(scans.filter((selector) => selector.includes('[data-spw-operator]')).length, 1);
    assert.equal(scans.filter((selector) => selector.includes('img, picture')).length, 1);
    assert.match(snapshot.story, new RegExp(snapshot.contentTone));
  });
});

test('an explicit refresh and cleanup cancel queued composition work', () => {
  const originalAdd = document.addEventListener;
  const originalRemove = document.removeEventListener;
  const originalSetTimeout = window.setTimeout;
  const originalClearTimeout = window.clearTimeout;
  const listeners = new Map();
  let pending = null;
  document.addEventListener = (type, listener) => listeners.set(type, listener);
  document.removeEventListener = (type) => listeners.delete(type);
  window.setTimeout = (callback) => { pending = callback; return 1; };
  window.clearTimeout = (id) => { if (id === 1) pending = null; };
  try {
    const handle = initSpwCompositionBoxModel({ root: { querySelectorAll: () => [] } });
    listeners.get('spw:variant-selected')();
    assert.equal(typeof pending, 'function');
    handle.refresh();
    assert.equal(pending, null, 'an explicit refresh supersedes the queued pass');
    listeners.get('spw:variant-selected')();
    assert.equal(typeof pending, 'function');
    handle.cleanup();
    assert.equal(pending, null, 'cleanup leaves no refresh behind');
  } finally {
    document.addEventListener = originalAdd;
    document.removeEventListener = originalRemove;
    window.setTimeout = originalSetTimeout;
    window.clearTimeout = originalClearTimeout;
  }
});
