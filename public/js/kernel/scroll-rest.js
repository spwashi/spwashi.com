/**
 * Scroll rest: one shared reading of whether the page is moving.
 *
 * A write to <html> restyles the whole page. Made while a reader scrolls, each
 * such write lands in its own frame and the scroll pays a full pass for it.
 * Held until the scroll rests, many writes share one pass, and the reader sees
 * the result in the pause, which is also where a reward reads as a reward.
 *
 * Rest is a duration, not an event. `scrollend` is not everywhere, and a
 * momentum flick keeps firing scroll events after the finger lifts, so the
 * page counts as resting once no scroll event has arrived for SCROLL_REST_MS.
 * One passive listener serves every caller; it starts when this file is first
 * imported, so a reading taken later still knows about earlier motion.
 *
 *   isScrollMoving()        true within SCROLL_REST_MS of the last scroll
 *   afterScrollRest(fn)     run fn once the scroll has been still for
 *                           SCROLL_REST_MS, waiting at least that long from
 *                           now so a burst of calls can share one run;
 *                           returns a cancel function
 */

export const SCROLL_REST_MS = 200;

let lastScrollAt = Number.NEGATIVE_INFINITY;

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('scroll', () => {
    lastScrollAt = performance.now();
  }, { capture: true, passive: true });
}

export function isScrollMoving(restMs = SCROLL_REST_MS) {
  return performance.now() - lastScrollAt < restMs;
}

export function afterScrollRest(fn, restMs = SCROLL_REST_MS) {
  let timer = 0;
  let cancelled = false;
  const check = () => {
    timer = 0;
    if (cancelled) return;
    const still = performance.now() - lastScrollAt;
    if (still < restMs) {
      timer = window.setTimeout(check, restMs - still);
      return;
    }
    fn();
  };
  timer = window.setTimeout(check, restMs);
  return () => {
    cancelled = true;
    if (timer) window.clearTimeout(timer);
    timer = 0;
  };
}
