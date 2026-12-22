import test from 'node:test';
import assert from 'node:assert/strict';
import { GLIDE_REST_MS, holdLanding, landOn, releaseLanding } from '../../public/js/kernel/landing.js';

// A page whose sections sit at fixed page offsets. "Growth" moves them and
// wakes every connected resize observer, as frames rendering above would; a
// glide waits for glide() to arrive, and timers fire when told.
function world({ reduce = false, scrollend = false } = {}) {
  const listeners = new Map();
  const observers = [];
  const timers = [];
  const scrolls = [];
  const view = {
    scrollY: 0,
    innerHeight: 800,
    gliding: null,
    scrollTo({ top, behavior }) {
      scrolls.push({ top: Math.round(top), behavior });
      if (behavior === 'smooth') view.gliding = top;
      else view.scrollY = top;
    },
    getComputedStyle: (node) => node.style,
    matchMedia: () => ({ matches: reduce }),
    addEventListener(type, fn) { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
    setTimeout(fn, ms) { timers.push({ fn, ms, live: true }); return timers.length; },
    clearTimeout(id) { if (timers[id - 1]) timers[id - 1].live = false; },
    ...(scrollend ? { onscrollend: null } : {}),
    ResizeObserver: class {
      constructor(callback) { this.callback = callback; this.connected = true; observers.push(this); }
      observe() {}
      disconnect() { this.connected = false; }
    },
  };
  const body = { style: { position: 'static', overflowY: 'visible' } };
  const doc = { defaultView: view, documentElement: { dataset: {}, style: {} }, body };
  const at = (pageTop, { margin = 84, parent = body, position = 'static' } = {}) => ({
    isConnected: true,
    ownerDocument: doc,
    parentElement: parent,
    pageTop,
    style: { scrollMarginTop: `${margin}px`, overflowY: 'visible', position },
    getBoundingClientRect() { return { top: this.pageTop - view.scrollY, height: 400 }; },
    scrollIntoView(options) { scrolls.push({ native: true, ...options }); },
  });
  const emit = (type) => { for (const fn of [...(listeners.get(type) || [])]) fn({ type }); };
  const scrollTo = (y) => { view.scrollY = y; emit('scroll'); };
  const glide = () => { if (view.gliding !== null) scrollTo(view.gliding); view.gliding = null; };
  const grow = () => { for (const observer of observers) if (observer.connected) observer.callback([]); };
  const fire = (ms) => { for (const timer of timers) if (timer.live && timer.ms === ms) { timer.live = false; timer.fn(); } };
  return { view, body, at, emit, scrollTo, glide, grow, fire, scrolls, observers, timers, listeners };
}

test.afterEach(() => releaseLanding());

test('a far jump arrives at once and is held; only a near one glides', () => {
  const w = world();
  const last = w.at(20000);
  landOn(last);
  assert.deepEqual(w.scrolls, [{ top: 19916, behavior: 'instant' }]);
  w.grow();
  last.pageTop = 26000;
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 25916, behavior: 'instant' });
  releaseLanding();
  const near = world();
  landOn(near.at(84 + 800 * 1.5));
  assert.equal(near.scrolls.at(-1).behavior, 'smooth', 'a screen and a half away still glides');
});

test('a glide aims at the scroll margin; growth mid-glide steers it, growth after re-seats it', () => {
  const w = world();
  const last = w.at(1200);
  landOn(last);
  assert.deepEqual(w.scrolls, [{ top: 1116, behavior: 'smooth' }], 'aimed at the scroll margin, gliding as the page always has');

  w.grow();
  assert.equal(w.scrolls.length, 1, 'the first observation is the size the jump began from');

  last.pageTop = 26000;
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 25916, behavior: 'smooth' }, 'frames above rendered mid-glide: the glide is steered, not cut');

  w.glide();
  w.fire(GLIDE_REST_MS);
  assert.equal(w.scrolls.length, 2, 'at rest on the seat, nothing to correct');

  last.pageTop = 27000;
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 26916, behavior: 'instant' }, 'after the glide, growth re-seats at once');
});

test('Reduce motion, or a caller that says instant or auto, jumps at once', () => {
  const quiet = world({ reduce: true });
  landOn(quiet.at(900));
  assert.equal(quiet.scrolls.at(-1).behavior, 'instant');
  for (const behavior of ['instant', 'auto']) {
    releaseLanding();
    const w = world();
    landOn(w.at(1500), { behavior });
    assert.equal(w.scrolls.at(-1).behavior, 'instant', behavior);
  }
});

test('block center holds the middle of the viewport', () => {
  const w = world({ reduce: true });
  landOn(w.at(10000), { block: 'center' });
  assert.equal(w.scrolls.at(-1).top, 10000 + 200 - 400);
});

test('the reader takes over: a wheel, a touch, a key or a press lets go', () => {
  for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
    const w = world({ reduce: true });
    const target = w.at(20000);
    landOn(target);
    w.grow();
    w.emit(type);
    target.pageTop = 30000;
    w.grow();
    assert.equal(w.scrolls.length, 1, `${type} released the hold`);
    assert.equal(w.listeners.get(type)?.size || 0, 0, `${type} listener removed`);
  }
});

test('a scroll the hold did not make never lets go: the browser re-seating its fragment, anchoring, a nudge', () => {
  const w = world({ reduce: true });
  const target = w.at(20000);
  landOn(target);
  assert.equal(w.listeners.get('scroll')?.size || 0, 0, 'a held landing does not judge scroll events');

  w.scrollTo(w.view.scrollY - 73);
  target.pageTop = 21000;
  w.scrollTo(w.view.scrollY + 3000);
  w.grow();
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 20916, behavior: 'instant' }, 'growth that the observer had not reported yet is still seated');
});

test('a glide that rests short of its seat, where scrollend is missing, is seated at once', () => {
  const w = world();
  const target = w.at(1200);
  landOn(target);
  w.scrollTo(700);
  w.fire(GLIDE_REST_MS);
  assert.deepEqual(w.scrolls.at(-1), { top: 1116, behavior: 'instant' });
  assert.equal(w.listeners.get('scroll')?.size || 0, 0, 'the rest timer stops listening once the glide is over');
});

test('where scrollend exists, only scrollend rests a glide: a busy page that holds scroll events back keeps steering', () => {
  const w = world({ scrollend: true });
  const target = w.at(1200);
  landOn(target);
  assert.equal(w.timers.filter((timer) => timer.ms === GLIDE_REST_MS).length, 0, 'no rest timer to misfire');
  w.grow();
  w.scrollTo(600);
  target.pageTop = 26000;
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 25916, behavior: 'smooth' }, 'still gliding, still steered');
  w.scrollTo(25916);
  w.emit('scrollend');
  target.pageTop = 26500;
  w.grow();
  assert.deepEqual(w.scrolls.at(-1), { top: 26416, behavior: 'instant' }, 'rested on the seat; growth after re-seats at once');
  releaseLanding();
  assert.equal(w.listeners.get('scrollend')?.size || 0, 0);
});

test('a new landing lets go of the last; the same target twice jumps once', () => {
  const w = world({ reduce: true });
  const first = w.at(20000);
  landOn(first);
  landOn(first);
  assert.equal(w.scrolls.length, 1);
  w.view.scrollY -= 73;
  landOn(first);
  assert.equal(w.view.scrollY, 19916, 'the browser drifted to its own seat for the fragment; the same landing takes it back');
  w.view.scrollY -= 73;
  w.emit('scrollend');
  assert.equal(w.view.scrollY, 19916, 'and once more when that drift ends');
  landOn(w.at(40000));
  assert.equal(w.observers[0].connected, false, 'the first hold is released');
  assert.equal(w.scrolls.at(-1).top, 39916);
});

test('a fixed or sticky layer, its own scrolling box, or another block is the browser\'s to scroll', () => {
  const w = world();
  const shelf = { style: { position: 'static', overflowY: 'auto' }, scrollHeight: 900, clientHeight: 300, parentElement: w.body };
  const popover = { style: { position: 'fixed', overflowY: 'visible' }, parentElement: w.body };
  landOn(w.at(500, { parent: shelf }));
  landOn(w.at(500, { parent: popover }));
  landOn(w.at(500, { position: 'sticky' }));
  landOn(w.at(5000), { block: 'end' });
  assert.deepEqual(w.scrolls.map((entry) => entry.native), [true, true, true, true]);
  assert.deepEqual(w.scrolls.at(-1), { native: true, block: 'end', inline: 'nearest', behavior: 'smooth' });
  assert.equal(w.observers.length, 0, 'no hold without a page-level landing');
});

test('holding a jump the browser already made seats it at the first observation; the cap lets go', () => {
  const w = world();
  const shared = w.at(5000);
  holdLanding(shared, { seatOnStart: true });
  w.grow();
  assert.deepEqual(w.scrolls, [{ top: 4916, behavior: 'instant' }]);
  const cap = w.timers.find((timer) => timer.ms === 10000);
  cap.fn();
  shared.pageTop = 9000;
  w.grow();
  assert.equal(w.scrolls.length, 1, 'ten seconds on, the page is the reader\'s');
});
