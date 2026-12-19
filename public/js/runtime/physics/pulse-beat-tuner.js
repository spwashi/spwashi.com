/**
 * pulse-beat-tuner.js
 * ---------------------------------------------------------------------------
 * Tunable site rhythm: baker's-dozen beat cycle + freshness pulses driven by
 * settings tokens (--spw-beat-interval-ms, --spw-freshness-weight) and live
 * interaction/component lifecycle events.
 */

import { resolveOwnerDocument } from '/public/js/kernel/browser-primitives.js';
import { isRouteMenuOpen } from '/public/js/kernel/navigation-chrome.js';
import {
  invalidateTimingCache,
  readBeatIntervalMs,
  readPulseDurationMs,
} from './pulse-timing.js';
import { prefersReducedMotion } from '/public/js/kernel/dom-contracts.js';

const BEAT_CADENCE = 13;
const PRIME_BEATS = new Set([1, 5, 9, 13]);
const FRESHNESS_EVENT = 'spw:freshness-pulse';

let initialized = false;
let beatTimer = null;
let freshnessTimer = null;
let currentBeat = 0;

function isRhythmEnabled(html) {
  if (prefersReducedMotion()) return false;
  if (html.dataset.spwAnimationThrottling === 'heavy') return false;
  const freshness = Number.parseFloat(html.dataset.spwFreshnessWeight || '');
  if (Number.isFinite(freshness) && freshness < 0.2) return false;
  return true;
}

/* CSS reads only prime beats, through data-spw-beat-prime. Any change to an
   attribute that a descendant selector names schedules invalidation for every
   element that selector could match, so the every-tick count stays in
   data-spw-beat, which no stylesheet names, for inspection and JS readers. */
function writeBeat(html, beat) {
  currentBeat = beat;
  html.dataset.spwBeat = String(beat);
  const playing = beat > 0 ? 'on' : 'off';
  if (html.dataset.spwPlaying !== playing) html.dataset.spwPlaying = playing;
  const prime = PRIME_BEATS.has(beat) ? String(beat) : null;
  if (prime) {
    if (html.dataset.spwBeatPrime !== prime) html.dataset.spwBeatPrime = prime;
  } else if ('spwBeatPrime' in html.dataset) {
    delete html.dataset.spwBeatPrime;
  }
  if (PRIME_BEATS.has(beat)) {
    pulseFreshness(html, 'beat-prime', { beat });
  }
}

function pulseFreshness(html, source = 'interaction', detail = {}) {
  if (!html || document.hidden || !isRhythmEnabled(html) || isRouteMenuOpen()) return;
  const duration = readPulseDurationMs(html);
  html.dataset.spwFreshnessPulse = source;
  document.dispatchEvent(new CustomEvent(FRESHNESS_EVENT, {
    detail: { source, beat: currentBeat, ...detail },
    bubbles: true,
  }));

  if (freshnessTimer) window.clearTimeout(freshnessTimer);
  freshnessTimer = window.setTimeout(() => {
    freshnessTimer = null;
    delete html.dataset.spwFreshnessPulse;
  }, duration);
}

/* A running cycle keeps its phase when a refresh leaves the interval unchanged:
   settings tuning emits several events per gesture, and restarting the interval
   on each one stalled the beat for as long as the gesture lasted. */
let scheduledInterval = 0;

/* The beat also rests while a reader scrolls, touches, or types. A prime beat
   restyles every chip, operator, and module it names, which measured 100–500 ms
   against core.css on a desktop CPU and runs several times longer on a phone; a
   scroll frame or tap that lands behind it waits for all of it. Skipped ticks
   resume from the resting beat once the reader has been still for a moment. */
const READER_REST_MS = 1200;
const READER_INPUT_EVENTS = Object.freeze(['scroll', 'wheel', 'touchstart', 'pointerdown', 'keydown']);
let lastReaderInputAt = Number.NEGATIVE_INFINITY;

function markReaderInput() {
  lastReaderInputAt = performance.now();
}

function isReaderMoving() {
  return performance.now() - lastReaderInputAt < READER_REST_MS;
}

function clearFreshnessPulse(html) {
  if (freshnessTimer !== null) window.clearTimeout(freshnessTimer);
  freshnessTimer = null;
  delete html.dataset.spwFreshnessPulse;
}

function stopBeatTimer() {
  if (beatTimer) window.clearInterval(beatTimer);
  beatTimer = null;
  scheduledInterval = 0;
}

function scheduleBeatCycle(html) {
  if (!isRhythmEnabled(html)) {
    stopBeatTimer();
    clearFreshnessPulse(html);
    delete html.dataset.spwBeat;
    delete html.dataset.spwBeatPrime;
    delete html.dataset.spwPlaying;
    currentBeat = 0;
    return;
  }
  /* Hidden documents keep their beat attributes but stop advancing them. */
  if (typeof document !== 'undefined' && document.hidden) {
    stopBeatTimer();
    clearFreshnessPulse(html);
    return;
  }

  const interval = readBeatIntervalMs(html);
  if (beatTimer && interval === scheduledInterval) return;
  stopBeatTimer();
  scheduledInterval = interval;

  beatTimer = window.setInterval(() => {
    // The beat rests while a reader chooses a route: each tick is a root write
    // the tap on that route would otherwise wait behind.
    if (isRouteMenuOpen() || isReaderMoving()) return;
    writeBeat(html, currentBeat >= BEAT_CADENCE ? 1 : currentBeat + 1);
  }, interval);

  if (!currentBeat) writeBeat(html, 1);
}

export function initPulseBeatTuner(root = document) {
  if (initialized) return () => {};
  const html = root?.documentElement || (root?.nodeType === 1 ? root : typeof document !== 'undefined' ? document.documentElement : null);
  if (!html) return () => {};
  initialized = true;

  const controller = new AbortController();
  const { signal } = controller;

  /* One settings gesture arrives as settings-change, settings:changed, and two
     momentum events in the same task; they share one reschedule. */
  let refreshQueued = false;
  const refreshRhythm = () => {
    invalidateTimingCache();
    if (refreshQueued) return;
    refreshQueued = true;
    queueMicrotask(() => {
      refreshQueued = false;
      if (!signal.aborted) scheduleBeatCycle(html);
    });
  };

  let momentumPulseQueued = false;

  const onInteractionPhase = (event) => {
    const phase = event.detail?.phase;
    if (!phase || phase === 'idle') return;
    if (!isRhythmEnabled(html)) return;
    pulseFreshness(html, `phase-${phase}`, { phase });
  };

  const onComponentLifecycle = (event) => {
    const beat = event.detail?.beat;
    if (!beat || !isRhythmEnabled(html)) return;
    pulseFreshness(html, 'component-lifecycle', event.detail || {});
  };

  const onSettingsMomentum = () => {
    if (!isRhythmEnabled(html)) return;
    refreshRhythm();
    if (momentumPulseQueued) return;
    momentumPulseQueued = true;
    queueMicrotask(() => { momentumPulseQueued = false; });
    pulseFreshness(html, 'settings-tuning');
  };

  const onRuntimeTokens = () => {
    if (html?.dataset?.spwSiteRhythm === 'active') refreshRhythm();
  };

  document.addEventListener('spw:interaction-phase', onInteractionPhase, { signal });
  document.addEventListener('spw:component-lifecycle', onComponentLifecycle, { signal });
  document.addEventListener('spw:settings-momentum', onSettingsMomentum, { signal });
  document.addEventListener('spell:momentum', onSettingsMomentum, { signal });
  document.addEventListener('spw:settings-change', refreshRhythm, { signal });
  document.addEventListener('spw:settings:changed', refreshRhythm, { signal });
  document.addEventListener('spw:runtime-tokens-updated', onRuntimeTokens, { signal });
  document.addEventListener('visibilitychange', () => scheduleBeatCycle(html), { signal });
  // Capture so scrolls inside nested scrollers, which do not bubble, count too.
  READER_INPUT_EVENTS.forEach((type) => {
    document.addEventListener(type, markReaderInput, { signal, passive: true, capture: true });
  });

  if (typeof MutationObserver === 'function' && html && html.nodeType === 1) {
    const observer = new MutationObserver((records) => {
      const relevant = records.some((record) => (
        record.type === 'attributes'
        && ['data-spw-reduce-motion', 'data-spw-freshness-weight', 'data-spw-animation-throttling'].includes(record.attributeName)
      ));
      if (relevant) refreshRhythm();
    });
    observer.observe(html, {
      attributes: true,
      attributeFilter: ['data-spw-reduce-motion', 'data-spw-freshness-weight', 'data-spw-animation-throttling'],
    });
    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  }

  refreshRhythm();

  controller.signal.addEventListener('abort', () => {
    stopBeatTimer();
    clearFreshnessPulse(html);
    currentBeat = 0;
    lastReaderInputAt = Number.NEGATIVE_INFINITY;
    delete html.dataset.spwBeat;
    delete html.dataset.spwBeatPrime;
    delete html.dataset.spwPlaying;
    delete html.dataset.spwFreshnessPulse;
    initialized = false;
  }, { once: true });

  return () => controller.abort();
}

export const SPW_PULSE_BEAT_TUNER_CONTRACT = Object.freeze({
  cadence: BEAT_CADENCE,
  primeBeats: Object.freeze([...PRIME_BEATS]),
  freshnessEvent: FRESHNESS_EVENT,
  attributes: Object.freeze({
    beat: 'data-spw-beat',
    playing: 'data-spw-playing',
    freshnessPulse: 'data-spw-freshness-pulse',
    freshnessWeight: 'data-spw-freshness-weight',
    reduceMotion: 'data-spw-reduce-motion',
  }),
  customProperties: Object.freeze([
    '--spw-beat-interval-ms',
    '--spw-microinteraction-pulse-duration',
  ]),
  portableUse:
    'Tunable site cadence and freshness pulse driver matching the 13-beat rhythm and microinteraction duration.',
});

export function describePulseBeatTunerState(root = document) {
  const html = root?.documentElement
    || (typeof document !== 'undefined' ? document.documentElement : null)
    || (root?.nodeType === 1 ? root : null);
  return {
    initialized,
    currentBeat,
    isPrime: PRIME_BEATS.has(currentBeat),
    isPlaying: html?.dataset?.spwPlaying === 'on',
    rhythmEnabled: html ? isRhythmEnabled(html) : false,
    beatIntervalMs: html ? readBeatIntervalMs(html) : 1300,
    pulseDurationMs: html ? readPulseDurationMs(html) : 280,
  };
}

export { FRESHNESS_EVENT, BEAT_CADENCE, PRIME_BEATS };

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'pulse-beat-tuner',
  mount: (ctx, root) => initPulseBeatTuner(resolveOwnerDocument(ctx, root)),
});

export const spwModule = SPW_MODULE_EXPORT;
