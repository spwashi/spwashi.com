/**
 * navigation-locomotion.js
 * --------------------------------------------------------------------------
 * Coordinates section travel, page transitions, spell momentum, and chrome lanes.
 */

import { requestFloatingChromeSync, writeDatasetValue } from '/public/js/kernel/dom-contracts.js';
import { primeRouteTransition } from '/public/js/kernel/route-utils.js';
import { emitSpwAction } from '/public/js/kernel/shared.js';
import { PAGE_SECTION_EVENT } from '../attention/shared.js';

const EXPLICIT_TRAVEL_SOURCES = new Set([
  'prev',
  'next',
  'top',
  'bottom',
  'arrow-prev',
  'arrow-next',
  'home',
  'end',
  'current',
  'current-settled',
]);

const SPELL_SOURCES = Object.freeze({
  forward: '#>section.next',
  back: '#>section.prev',
  top: '#>section.top',
  bottom: '#>section.bottom',
  steady: '#>section.current',
});

const HOVER_PRIME_DWELL_MS = 85;
let locomotionTimer = 0;
let hoverPrimeTimer = 0;
let hoverPrimeAnchor = null;

function resolveSpellToken(detail = {}) {
  const { direction, source } = detail;
  if (source === 'top' || source === 'home') return SPELL_SOURCES.top;
  if (source === 'bottom' || source === 'end') return SPELL_SOURCES.bottom;
  if (direction === 'back') return SPELL_SOURCES.back;
  if (direction === 'forward') return SPELL_SOURCES.forward;
  return SPELL_SOURCES.steady;
}

function syncNavigationLocomotionState(detail = {}, reason = 'section-locomotion') {
  const html = document.documentElement;
  const phase = detail.phase || 'settled';

  if (phase === 'traveling') {
    writeDatasetValue(html, 'spwNavigationLocomotion', 'traveling');
    writeDatasetValue(html, 'spwNavigationTransition', detail.direction || 'steady');
    writeDatasetValue(html, 'spwNavigationSection', detail.currentId || detail.currentLabel || null);
  } else {
    writeDatasetValue(html, 'spwNavigationLocomotion', null);
    writeDatasetValue(html, 'spwNavigationTransition', null);
    writeDatasetValue(html, 'spwNavigationSection', detail.currentId || null);
  }

  requestFloatingChromeSync({
    source: 'navigation-locomotion',
    reason,
  });

  document.dispatchEvent(new CustomEvent('spw:navigation-locomotion', { detail: { ...detail, reason } }));
}

function maybeCastTravelSpell(detail = {}) {
  const source = detail.source || '';
  if (!EXPLICIT_TRAVEL_SOURCES.has(source)) return;
  const label = detail.currentLabel || detail.currentId || 'section';
  emitSpwAction(resolveSpellToken(detail), `Section travel: ${label}`);
}

function refreshNavigationSpells() {
  document.dispatchEvent(new CustomEvent('spw:navigation-refresh', {
    detail: { reason: 'locomotion-settled' },
  }));
}

function onSectionLocomotion(event) {
  const detail = event?.detail || {};
  window.clearTimeout(locomotionTimer);
  syncNavigationLocomotionState(detail, `section-${detail.phase || 'sync'}`);

  if (detail.phase === 'traveling') {
    maybeCastTravelSpell(detail);
    return;
  }

  if (detail.phase === 'settled') {
    locomotionTimer = window.setTimeout(() => {
      refreshNavigationSpells();
      syncNavigationLocomotionState(detail, 'section-settled');
    }, 120);
  }
}

function onPageTransition(event) {
  const detail = event?.detail || {};
  if (detail.phase === 'entering' || detail.phase === 'returning') {
    writeDatasetValue(document.documentElement, 'spwNavigationLocomotion', detail.phase);
  }
}

export const SPW_NAVIGATION_LOCOMOTION_CONTRACT = Object.freeze({
  events: Object.freeze({
    locomotion: 'spw:navigation-locomotion',
    refresh: 'spw:navigation-refresh',
    section: PAGE_SECTION_EVENT,
  }),
  attributes: Object.freeze({
    locomotion: 'data-spw-navigation-locomotion',
    transition: 'data-spw-navigation-transition',
    section: 'data-spw-navigation-section',
  }),
});

function resolveInternalAnchorHref(target) {
  const anchor = target?.closest?.('a[href]');
  if (!anchor) return '';
  const rawHref = anchor.getAttribute('href') || '';
  if (!rawHref || rawHref.startsWith('#')) return '';

  try {
    const url = new URL(anchor.href, window.location.href);
    if (url.origin !== window.location.origin) return '';
    if (url.pathname === window.location.pathname) return '';
    if (url.pathname.startsWith('/public/')) return '';
    return rawHref;
  } catch {
    return '';
  }
}

function clearHoverPrime() {
  if (hoverPrimeTimer) {
    window.clearTimeout(hoverPrimeTimer);
    hoverPrimeTimer = 0;
  }
  hoverPrimeAnchor = null;
}

function onInternalLinkFocus(event) {
  const href = resolveInternalAnchorHref(event.target);
  if (!href) return;

  primeRouteTransition(href, {
    mode: 'locomotion-intent',
    reason: 'nav-link-intent',
  });
}

function onInternalLinkPointerDown(event) {
  if (event.button && event.button !== 0) return;
  const href = resolveInternalAnchorHref(event.target);
  if (!href) return;

  clearHoverPrime();
  primeRouteTransition(href, {
    mode: 'locomotion-intent',
    reason: 'nav-pointer-intent',
  });
}

function onInternalLinkPointerOver(event) {
  if (event.pointerType && event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
  const anchor = event.target?.closest?.('a[href]');
  if (!anchor || anchor === hoverPrimeAnchor) return;
  const href = resolveInternalAnchorHref(anchor);
  if (!href) return;

  clearHoverPrime();
  hoverPrimeAnchor = anchor;
  hoverPrimeTimer = window.setTimeout(() => {
    hoverPrimeTimer = 0;
    primeRouteTransition(href, {
      mode: 'locomotion-intent',
      reason: 'nav-hover-intent',
    });
  }, HOVER_PRIME_DWELL_MS);
}

function onInternalLinkPointerOut(event) {
  if (!hoverPrimeAnchor) return;
  if (event.relatedTarget && hoverPrimeAnchor.contains(event.relatedTarget)) return;
  clearHoverPrime();
}

export function initNavigationLocomotion(ctx) {
  document.addEventListener(PAGE_SECTION_EVENT, onSectionLocomotion);
  document.addEventListener('spw:page-transition-state', onPageTransition);
  document.addEventListener('focusin', onInternalLinkFocus);
  document.addEventListener('pointerdown', onInternalLinkPointerDown, { passive: true });
  document.addEventListener('pointerover', onInternalLinkPointerOver, { passive: true });
  document.addEventListener('pointerout', onInternalLinkPointerOut, { passive: true });

  const unsubNav = ctx?.bus?.on?.('spw:layout-assumptions-updated', () => {
    requestFloatingChromeSync({
      source: 'navigation-locomotion',
      reason: 'layout-assumptions-updated',
    });
  });

  return () => {
    document.removeEventListener(PAGE_SECTION_EVENT, onSectionLocomotion);
    document.removeEventListener('spw:page-transition-state', onPageTransition);
    document.removeEventListener('focusin', onInternalLinkFocus);
    document.removeEventListener('pointerdown', onInternalLinkPointerDown);
    document.removeEventListener('pointerover', onInternalLinkPointerOver);
    document.removeEventListener('pointerout', onInternalLinkPointerOut);
    unsubNav?.();
    window.clearTimeout(locomotionTimer);
    locomotionTimer = 0;
    clearHoverPrime();
    const html = document.documentElement;
    delete html.dataset.spwNavigationLocomotion;
    delete html.dataset.spwNavigationTransition;
    delete html.dataset.spwNavigationSection;
  };
}