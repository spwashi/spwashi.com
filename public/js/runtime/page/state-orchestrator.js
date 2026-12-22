/* ==========================================================================
   frame-state.js
   --------------------------------------------------------------------------
   Shared runtime for frame state toggles and relational focus behavior.
   The helpers are exported individually so console scripts and extensions can
   call the smallest useful primitive instead of always routing through a
   mutable object wrapper.
   ========================================================================== */

import { ensureRelationalStateStyles } from '/public/js/kernel/deferred-styles.js';
import { FRAME_SELECTOR } from '/public/js/kernel/dom-contracts.js';

const STATE_ATTR = 'data-state';
const ATTENTION_ATTR = 'data-spw-attention';
const ANSWERS_ELSEWHERE = '[data-set-mode], [data-site-setting-set], [data-site-settings-reset], [data-spw-svg-workbench]';

export function setState(el, state, active = true) {
  if (!el) return;
  const current = el.getAttribute(STATE_ATTR) || '';
  const states = new Set(current.split(' ').filter(Boolean));

  if (active) {
    states.add(state);
  } else {
    states.delete(state);
  }

  const next = Array.from(states).join(' ');
  if (next) {
    el.setAttribute(STATE_ATTR, next);
  } else {
    el.removeAttribute(STATE_ATTR);
  }
}

export function setStates(el, stateMap = {}) {
  Object.entries(stateMap).forEach(([state, active]) => setState(el, state, active));
}

export function pulseState(el, state, duration = 600) {
  setState(el, state, true);
  setTimeout(() => setState(el, state, false), duration);
}

export function focusFrame(el, scope = 'main') {
  if (!el) return;
  const parent = el.closest(scope) || document.body;
  const siblings = parent.querySelectorAll(`${FRAME_SELECTOR}, [data-spw-kind="surface"]`);

  siblings.forEach((sibling) => {
    if (sibling === el) {
      sibling.setAttribute(ATTENTION_ATTR, 'focused');
      setState(sibling, 'active', true);
    } else if (el.contains(sibling)) {
      // A figure inside the frame being read is part of it, not something beside it.
      sibling.removeAttribute(ATTENTION_ATTR);
    } else {
      sibling.setAttribute(ATTENTION_ATTR, 'dimmed');
      setState(sibling, 'active', false);
    }
  });
}

export const orchestrator = Object.freeze({
  observers: new Set(),
  setState,
  setStates,
  pulse: pulseState,
  focus: focusFrame,
});

export function bindGlobalInteractions() {
  ensureRelationalStateStyles();
  document.addEventListener('click', (event) => {
    // A lens seat answers for the whole page (site-semantics.spw
    // reader_contract): picking one does not focus its frame or dim the rest.
    // Neither does a site setting, or the SVG bench, whose drawing sits in another frame.
    if (event.target.closest?.(ANSWERS_ELSEWHERE)) return;
    const frame = event.target.closest(FRAME_SELECTOR);
    if (frame && !frame.matches('[data-state~="active"]')) {
      focusFrame(frame);
      pulseState(frame, 'arrival', 420);
    }
  }, { capture: true });
}
