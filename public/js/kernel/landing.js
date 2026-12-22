/**
 * landing.js — a jump that arrives, and stays.
 *
 * Frames skip their own rendering until they come near the viewport
 * (content-visibility: auto behind a 16rem placeholder, components/frames.css),
 * and modules, images and chrome keep arriving after that. A jump across a
 * long page therefore passes frames that then render at their real height and
 * push the target away: on eleven long routes, a link to the last frame ended
 * thousands of pixels from it on phone and desktop alike. The layout tokens
 * written as things arrive also keep the browser's own scroll anchoring from
 * holding the reader in place.
 *
 * landOn(target) glides to a target nearby and steers the glide when the page
 * grows under it. A target more than LONG_JUMP_SCREENS away is reached at
 * once, because a glide that far makes every frame between render as it
 * passes (up to nine seconds); the sections passed over fold shut over the
 * landed page instead (kernel/crossing.js). Once arrived, landOn holds the
 * target at its scroll margin (block 'start') or mid-viewport ('center')
 * through any growth after. Reduce motion, or a caller's 'instant', jumps at
 * once with no fold. The hold lets go when the reader takes over (a wheel, a
 * touch, a key, a press) or after ten seconds. A scrollbar drag fires none of
 * these, and a scroll event cannot tell it from growth the observer has not
 * reported yet: judging by scroll released shared links mid-arrival, so
 * within those ten seconds growth can still bring a dragging reader back once.
 *
 * A target inside a fixed or sticky layer or its own scrolling box (a menu, a
 * shelf, a deck), and any other block value, is left to the browser's
 * scrollIntoView: the hold steers only the page's own scroll. holdLanding()
 * is the hold alone, for a jump the browser has already made (a shared #link
 * on arrival).
 */

import { LONG_JUMP_SCREENS, foldCrossing, measureCrossing, takeDeparture } from './crossing.js';
import { prefersReducedMotion } from './dom-contracts.js';

export const LANDING_HOLD_MS = 10000;
/**
 * Where a browser has no scrollend, a glide has come to rest after this long
 * without a scroll event. Frames rendering mid-glide hold scroll events back
 * by up to a second on a phone, so scrollend is the honest signal.
 */
export const GLIDE_REST_MS = 400;
const RELEASE_EVENTS = Object.freeze(['wheel', 'touchstart', 'keydown', 'pointerdown']);
const HELD_BLOCKS = new Set(['start', 'center']);
const SEATED_PX = 2;

let active = null;

const viewOf = (target) => target?.ownerDocument?.defaultView || globalThis.window;
const px = (value) => Number.parseFloat(value) || 0;

/** How far the page must scroll to seat the target; negative is upward. */
function offsetOf(target, block, view) {
  const rect = target.getBoundingClientRect();
  if (block === 'center') return rect.top + rect.height / 2 - view.innerHeight / 2;
  return rect.top - px(view.getComputedStyle(target).scrollMarginTop);
}

function pageCarries(target, view) {
  const doc = target.ownerDocument;
  for (let node = target; node && node !== doc.body && node !== doc.documentElement; node = node.parentElement) {
    const style = view.getComputedStyle(node);
    if (style.position === 'fixed' || style.position === 'sticky') return false;
    if (node !== target && (style.overflowY === 'auto' || style.overflowY === 'scroll') && node.scrollHeight > node.clientHeight) {
      return false;
    }
  }
  return true;
}

function hold(target, view, { block = 'start', holdMs = LANDING_HOLD_MS, seatOnStart = false, glide = false } = {}) {
  let released = false;
  let observed = false;
  let gliding = glide;
  let rest = 0;

  const seat = () => {
    if (released || !target.isConnected) return;
    const delta = offsetOf(target, block, view);
    if (Math.abs(delta) <= SEATED_PX) return;
    // Mid-glide, steer the glide instead of cutting it short.
    view.scrollTo({ top: view.scrollY + delta, behavior: gliding ? 'smooth' : 'instant' });
  };
  const onScroll = () => {
    view.clearTimeout(rest);
    rest = view.setTimeout(settle, GLIDE_REST_MS);
  };
  const quiet = () => {
    view.clearTimeout(rest);
    view.removeEventListener('scrollend', settle);
    view.removeEventListener('scroll', onScroll);
  };
  function settle() {
    if (!gliding) return;
    gliding = false;
    quiet();
    seat();
  }
  // A resize callback runs after layout, so reading the target here costs no
  // extra pass; only growth (or shrink) of the document wakes it. The first
  // observation is the size the jump began from, not growth.
  const observer = new view.ResizeObserver(() => {
    if (observed || seatOnStart) seat();
    observed = true;
  });
  const release = () => {
    if (released) return;
    released = true;
    observer.disconnect();
    view.clearTimeout(cap);
    view.removeEventListener('scrollend', seat);
    quiet();
    for (const type of RELEASE_EVENTS) view.removeEventListener(type, release, true);
    if (active?.release === release) active = null;
  };

  for (const type of RELEASE_EVENTS) view.addEventListener(type, release, { capture: true, passive: true });
  const cap = view.setTimeout(release, holdMs);
  if (gliding && 'onscrollend' in view) {
    view.addEventListener('scrollend', settle, { passive: true });
  } else if (gliding) {
    view.addEventListener('scroll', onScroll, { passive: true });
    rest = view.setTimeout(settle, GLIDE_REST_MS);
  }
  observer.observe(target.ownerDocument.documentElement);
  // Asked for the same place again (the browser reports a link we already
  // landed): seat now, and once more when its own small glide to the fragment
  // ends. One scrollend only, so a later drag is never judged.
  const reseat = () => {
    if (gliding) return;
    seat();
    view.addEventListener('scrollend', seat, { passive: true, once: true });
  };
  active = { target, release, reseat };
  return release;
}

/**
 * Hold a target in place while the page grows, until the reader moves on.
 * @param {Element} target
 * @param {{ block?: 'start'|'center', holdMs?: number, seatOnStart?: boolean }} [options]
 *   seatOnStart seats at the first observation too, for a jump the browser
 *   made before this ran.
 * @returns {() => void} release
 */
export function holdLanding(target, options = {}) {
  active?.release();
  const view = viewOf(target);
  if (!target?.isConnected || typeof view?.ResizeObserver !== 'function' || !pageCarries(target, view)) return () => {};
  return hold(target, view, options);
}

/** Let go of the current hold, if any: the hash moved somewhere with no target. */
export function releaseLanding() {
  active?.release();
}

/** Whether a jump to the target is one landOn makes at once, not a glide. */
export function isFarJump(target, { block = 'start', from } = {}) {
  const view = viewOf(target);
  return Math.abs(view.scrollY + offsetOf(target, block, view) - (from ?? view.scrollY)) > view.innerHeight * LONG_JUMP_SCREENS;
}

/**
 * Scroll the page to a target and hold it there while the page grows.
 * @param {Element} target
 * @param {{ block?: 'start'|'center'|'nearest'|'end', behavior?: ScrollBehavior }} [options]
 *   behavior 'instant' or 'auto' never animates; otherwise a near jump
 *   glides and a far one folds, unless motion is reduced.
 * @returns {() => void} release
 */
export function landOn(target, { block = 'start', behavior } = {}) {
  if (!target?.isConnected) return () => {};
  if (active?.target === target) {
    active.reseat();
    return active.release;
  }
  active?.release();
  const view = viewOf(target);
  const doc = target.ownerDocument;
  const moves = behavior !== 'instant' && behavior !== 'auto' && !prefersReducedMotion(doc);
  if (!HELD_BLOCKS.has(block) || !pageCarries(target, view)) {
    target.scrollIntoView({ block, inline: 'nearest', behavior: moves ? 'smooth' : 'instant' });
    return () => {};
  }
  const from = takeDeparture(view);
  const to = view.scrollY + offsetOf(target, block, view);
  const far = isFarJump(target, { block, from });
  const glide = moves && !far;
  // Weigh what lies between before moving: the read is one layout either way.
  const crossing = moves && far ? measureCrossing(doc, { from, to }) : null;
  view.scrollTo({ top: to, behavior: glide ? 'smooth' : 'instant' });
  if (crossing) foldCrossing(crossing, doc);
  if (typeof view.ResizeObserver !== 'function') return () => {};
  return hold(target, view, { block, glide });
}
