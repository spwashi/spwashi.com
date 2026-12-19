/**
 * Charged paper containers.
 * CSS owns the field (crease, wash, room electrode). JS owns discrete
 * charge steps on authored [data-container-type] only — not every card.
 *
 * A charge runs conception → potential → kinetic → manifest. A step comes
 * from a [data-charge-step] button inside the host (-1 steps back, anything
 * else forward), from + or = and - while focus is inside, or from a click on
 * the host itself. A click on a link or another control inside the host
 * belongs to that control and steps nothing, and a key held with Control,
 * Command or Alt is the browser's (zoom), not the card's.
 *
 * A [data-charge-indicator] inside the host follows the charge: its
 * attribute always, and its text when it was authored with text, so an
 * indicator written as a word is the state a screen reader hears.
 */

import { bus } from '/public/js/kernel/bus.js';
import { ensureElectromagneticContainerStyles } from '/public/js/kernel/deferred-styles.js';

const HOST_SELECTOR = '[data-container-type]';
const CHARGE_STATES = Object.freeze(['conception', 'potential', 'kinetic', 'manifest']);
const CHARGE_INDEX = Object.freeze(Object.fromEntries(CHARGE_STATES.map((name, index) => [name, index])));
const CONTROL_SELECTOR = 'a[href], button, input, select, textarea, summary, label, [contenteditable=""], [contenteditable="true"]';
const TEXT_ENTRY_SELECTOR = 'input, select, textarea, [contenteditable=""], [contenteditable="true"]';

function normalizeCharge(value = '') {
  const key = String(value || '').trim();
  return CHARGE_STATES.includes(key) ? key : 'potential';
}

function ownHost(node) {
  return node instanceof Element ? node.closest(HOST_SELECTOR) : null;
}

function syncIndicators(element, charge) {
  element.querySelectorAll('[data-charge-indicator]').forEach((indicator) => {
    if (ownHost(indicator) !== element) return;
    if (indicator.dataset.chargeIndicator !== charge) indicator.dataset.chargeIndicator = charge;
    const text = indicator.textContent.trim();
    if (text && text !== charge) indicator.textContent = charge;
  });
}

function writeCharge(element, charge, { emit = true } = {}) {
  const next = normalizeCharge(charge);
  const previous = element.dataset.charge || 'potential';
  element.dataset.charge = next;
  element.dataset.chargeIndex = String(CHARGE_INDEX[next]);
  element.dataset.chargeLabel = `#{${next}}`;
  syncIndicators(element, next);
  const density = document.documentElement?.dataset?.spwSemanticDensity || 'normal';
  const densityWeight = density === 'minimal' ? 0.86 : density === 'rich' ? 1.12 : 1;
  element.style.setProperty('--spw-container-density', String(densityWeight));

  if (previous !== next) {
    element.dataset.chargeTransitioning = 'true';
    window.setTimeout(() => {
      if (element.dataset.chargeTransitioning === 'true') delete element.dataset.chargeTransitioning;
    }, 800);
  }

  if (emit) {
    bus.emit?.('field:charged', {
      element,
      oldCharge: previous,
      newCharge: next,
      chargeIndex: CHARGE_INDEX[next],
    });
  }
}

function stepCharge(element, delta) {
  const current = CHARGE_INDEX[normalizeCharge(element.dataset.charge)];
  const index = Math.max(0, Math.min(CHARGE_STATES.length - 1, current + delta));
  if (index !== current) writeCharge(element, CHARGE_STATES[index]);
}

function bindContainer(element) {
  if (!(element instanceof HTMLElement)) return () => {};
  writeCharge(element, element.dataset.charge || 'potential', { emit: false });

  const onClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    // A host nested inside this one answers its own clicks.
    if (!target || ownHost(target) !== element) return;
    const step = target.closest('[data-charge-step]');
    if (step) {
      stepCharge(element, Number(step.dataset.chargeStep) < 0 ? -1 : 1);
      return;
    }
    if (target.closest(CONTROL_SELECTOR)) return;
    stepCharge(element, 1);
  };
  element.addEventListener('click', onClick);
  return () => element.removeEventListener('click', onClick);
}

export function initElectromagneticContainers(root = document) {
  ensureElectromagneticContainerStyles();
  const scope = root?.querySelectorAll ? root : document;
  const nodes = [...scope.querySelectorAll(HOST_SELECTOR)];
  if (!nodes.length) return () => {};

  const unbind = nodes.map(bindContainer);
  const onKey = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest(TEXT_ENTRY_SELECTOR)) return;
    const host = ownHost(target);
    if (!host) return;
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      stepCharge(host, 1);
    } else if (event.key === '-') {
      event.preventDefault();
      stepCharge(host, -1);
    }
  };
  const onSettings = () => {
    nodes.forEach((node) => writeCharge(node, node.dataset.charge || 'potential', { emit: false }));
  };

  document.addEventListener('keydown', onKey);
  const offSettings = typeof bus?.on === 'function'
    ? bus.on('settings:changed', onSettings)
    : null;

  return () => {
    document.removeEventListener('keydown', onKey);
    if (typeof offSettings === 'function') offSettings();
    unbind.forEach((off) => off());
  };
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'electromagnetic-containers',
  mount: (_ctx, root) => initElectromagneticContainers(root),
  describes: 'container[charge]{conception.potential.kinetic.manifest}',
  timingArc: 'visible-visual',
  effectScope: ['local-dom', 'css-vars'],
});

export const spwModule = SPW_MODULE_EXPORT;
