/**
 * logo-runtime.js
 *
 * The logo is the smallest unit of the site's physics.
 * State contract: settled → preview → charged → emitting → settled
 *
 * HTML says what the logo is.
 * CSS says how each state manifests materially (handles/logo.css).
 * This script says when and why state changes.
 *
 * Hover or focus previews; a press charges; letting go emits a pulse that
 * settles on its own. Enter or Space plays the same press, so a keyboard
 * reaches every state a pointer does. A finger leaves the moment it lifts,
 * so a touch lets its pulse finish instead of settling at once. A grounded
 * spell anywhere on the page pulses every logo.
 *
 * Scroll charge is opt-in: a logo that carries data-logo-scroll (a header
 * logo; mountLogo adds it) builds charge over the first 320px of scroll. A
 * logo that sits mid-page, like the specimen on /design/logos/, would
 * otherwise read as charged the whole time it is on screen.
 */

import { bus } from '/public/js/kernel/bus.js';
import { createMeasuredLane } from '/public/js/kernel/measured-frame.js';

const SCROLL_CHARGE_DEPTH = 320; // px of scroll over which charge builds
const EMIT_SETTLE_MS = 420;
const GROUND_SETTLE_MS = 520;
const KEY_PRESS_MS = 140;

/**
 * Set logo state + optional charge level.
 * @param {HTMLElement} logo
 * @param {string} state — settled | preview | charged | emitting
 * @param {number} [charge] — 0–1, writes --logo-charge CSS variable
 */
export function setLogoState(logo, state, charge) {
  logo.dataset.logoState = state;
  if (charge !== undefined) {
    logo.style.setProperty('--logo-charge', charge.toFixed(3));
  }
}

let activeUnsubscribes = [];

function bindLogo(logo) {
  const controller = new AbortController();
  const { signal } = controller;
  let timer = 0;

  const settleAfter = (ms) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => setLogoState(logo, 'settled', 0), ms);
  };
  const emit = (ms = EMIT_SETTLE_MS) => {
    setLogoState(logo, 'emitting', 1);
    settleAfter(ms);
  };
  const settle = () => {
    window.clearTimeout(timer);
    setLogoState(logo, 'settled', 0);
  };
  const isResting = () => !logo.dataset.logoState || logo.dataset.logoState === 'settled';

  logo.addEventListener('pointerenter', () => {
    setLogoState(logo, 'preview', 0.3);
  }, { signal });

  logo.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'touch' && logo.dataset.logoState === 'emitting') return;
    settle();
  }, { signal });

  logo.addEventListener('pointerdown', () => {
    window.clearTimeout(timer);
    setLogoState(logo, 'charged', 0.7);
  }, { signal });

  logo.addEventListener('pointerup', () => emit(), { signal });

  logo.addEventListener('focus', () => {
    if (isResting()) setLogoState(logo, 'preview', 0.3);
  }, { signal });

  logo.addEventListener('blur', settle, { signal });

  logo.addEventListener('click', (event) => {
    // A pointer click already played its press through pointerdown/up;
    // detail 0 is a click from Enter or Space.
    if (event.detail !== 0) return;
    window.clearTimeout(timer);
    setLogoState(logo, 'charged', 0.7);
    timer = window.setTimeout(() => emit(), KEY_PRESS_MS);
  }, { signal });

  let scrollLane = null;
  if (logo.hasAttribute('data-logo-scroll')) {
    // One scrollY read per frame after the frame's style pass
    // (kernel/measured-frame.js), and a write only when the state or the
    // charge (in hundredths) moves. Writing on every scroll event dirtied
    // style between the frame and the lanes that measure after it, so each
    // of them paid a full pass.
    scrollLane = createMeasuredLane({
      name: 'logo-scroll',
      measure: () => window.scrollY || 0,
      apply: (scrollY) => {
        if (logo.dataset.logoState === 'charged' || logo.dataset.logoState === 'emitting') return;
        const charge = Math.min(1, scrollY / SCROLL_CHARGE_DEPTH);
        const state = charge > 0.05 ? 'preview' : 'settled';
        const level = state === 'preview' ? Math.round(charge * 40) / 100 : 0;
        if (logo.dataset.logoState === state && logo.style.getPropertyValue('--logo-charge') === level.toFixed(3)) return;
        setLogoState(logo, state, level);
      },
    });
    window.addEventListener('scroll', () => scrollLane.schedule(), { passive: true, signal });
  }

  const offGrounded = bus.on('spell:grounded', () => emit(GROUND_SETTLE_MS));

  activeUnsubscribes.push(() => {
    controller.abort();
    window.clearTimeout(timer);
    scrollLane?.cancel();
    if (typeof offGrounded === 'function') offGrounded();
  });
}

/**
 * Initialize all .spw-logo elements on the page.
 */
export function initLogoRuntime() {
  unmountLogoRuntime();
  document.querySelectorAll('.spw-logo').forEach(logo => {
    bindLogo(logo);
  });
  return unmountLogoRuntime;
}

export function unmountLogoRuntime() {
  for (const un of activeUnsubscribes) {
    try { un(); } catch (_) {}
  }
  activeUnsubscribes = [];
}

export { unmountLogoRuntime as unmount };

/**
 * Build the logo HTML component and insert it.
 * Replaces the first element matching `selector` with a proper .spw-logo.
 * @param {string} selector
 * @param {{ href?: string, wordmark?: string, scroll?: boolean }} opts
 */
export function mountLogo(selector, opts = {}) {
  const target = document.querySelector(selector);
  if (!target) return;

  const { href = '/', wordmark = 'Spwashi', scroll = true } = opts;
  const isLink = !!href;
  const tag = isLink ? 'a' : 'span';

  const logo = document.createElement(tag);
  logo.className = 'spw-logo';
  logo.setAttribute('data-logo-state', 'settled');
  if (scroll) logo.setAttribute('data-logo-scroll', '');
  logo.setAttribute('data-spw-kind', 'island');
  logo.setAttribute('data-spw-touch', 'tap');
  if (isLink) {
    logo.href = href;
    logo.setAttribute('aria-label', `${wordmark} — home`);
  }

  // Inline the SVG mark so CSS can reach into it
  logo.innerHTML = `
    <svg class="spw-logo-mark" viewBox="0 0 48 52" fill="none" aria-hidden="true" focusable="false">
      <path
        id="mark-arc-${Math.random().toString(36).slice(2,6)}"
        class="mark-layer mark-layer--arc"
        d="M 4 9.19 C 1.83 11.12 1.06 15.45 4.93 16.23 C 10.5 17.31 19.4 10.04 28.3 5.24 C 35.26 1.83 43.16 1.06 45.33 4.93 C 47.26 9.26 43.16 16 35.26 20.72 C 29.85 23.97 23.5 27.22 19.94 26.75 C 17.47 26.44 17.77 22.88 19.63 21.64"
        stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"
      />
      <path
        id="mark-w-${Math.random().toString(36).slice(2,6)}"
        class="mark-layer mark-layer--w"
        d="M 8.18 24.51 L 9.57 37.66 L 14.37 32.63 L 19.17 49.66 L 22.11 29.54"
        stroke="currentColor" stroke-width="2.4" stroke-linecap="butt" stroke-linejoin="miter" stroke-miterlimit="6" fill="none"
      />
    </svg>
    <span class="spw-logo-wordmark" aria-hidden="${isLink}">${wordmark}</span>
  `;

  target.replaceWith(logo);
  bindLogo(logo);
  return logo;
}
