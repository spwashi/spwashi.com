/**
 * What a frame costs here, sensed, so the scheduler can pace itself by it.
 *
 * A mount's own script is cheap; the style pass its writes cause is not, and it
 * runs after the slice has already yielded. A fixed slice therefore buys the
 * most passes on the slowest device. This reads the browser's own long-frame
 * entries (or long tasks, where frames are not reported) and answers two
 * questions: how much to mount before the next frame, and whether the page is
 * quiet enough to start work nobody asked for. It writes nothing to the page.
 */
const MIN_SLICE_MS = 10;
const MAX_SLICE_MS = 48;
const RECENT = 4;

/** A pass is spent once per slice, so a dear pass earns a wider slice. */
export function sliceBudgetFor(passMs) {
  if (!(passMs > 0)) return MIN_SLICE_MS;
  return Math.min(MAX_SLICE_MS, Math.max(MIN_SLICE_MS, Math.round(passMs / 2)));
}

/** Render share of a long animation frame; a long task reports only its whole. */
export function passCostOf(entry) {
  if (entry?.entryType === 'long-animation-frame') {
    const end = entry.startTime + entry.duration;
    const from = entry.styleAndLayoutStart || entry.renderStart;
    return from ? Math.max(0, end - from) : 0;
  }
  return 0;
}

export function createFramePressure({ view = globalThis, now = () => performance.now() } = {}) {
  const passes = [];
  let lastLongEnd = 0;
  let lastInput = -Infinity;
  let observer = null;

  const note = (entry) => {
    lastLongEnd = Math.max(lastLongEnd, entry.startTime + entry.duration);
    const cost = passCostOf(entry);
    if (cost <= 0) return;
    passes.push(cost);
    if (passes.length > RECENT) passes.shift();
  };
  const onInput = () => { lastInput = now(); };
  const INPUTS = ['pointerdown', 'keydown', 'wheel', 'touchmove'];

  const Observer = view.PerformanceObserver;
  const types = Observer?.supportedEntryTypes || [];
  const type = ['long-animation-frame', 'longtask'].find((name) => types.includes(name));
  if (type) {
    observer = new Observer((list) => list.getEntries().forEach(note));
    observer.observe({ type, buffered: true });
  }
  INPUTS.forEach((name) => view.addEventListener?.(name, onInput, { passive: true, capture: true }));

  const quietFor = () => now() - Math.max(lastLongEnd, lastInput);

  return {
    note,
    passMs: () => (passes.length ? passes.reduce((sum, ms) => sum + ms, 0) / passes.length : 0),
    sliceBudget() { return sliceBudgetFor(this.passMs()); },
    quietFor,
    /** Resolves when no long frame or input has landed for `quiet` ms, or at `limit`. */
    async whenQuiet({ quiet = 240, limit = 2400 } = {}) {
      const started = now();
      while (quietFor() < quiet && now() - started < limit) {
        const wait = Math.max(16, Math.min(quiet - quietFor(), limit - (now() - started)));
        await new Promise((resolve) => view.setTimeout(resolve, wait));
      }
      return now() - started;
    },
    disconnect() {
      observer?.disconnect();
      INPUTS.forEach((name) => view.removeEventListener?.(name, onInput, { capture: true }));
    },
  };
}
