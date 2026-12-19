/**
 * Charge field: the page leans toward what a reader is about to do.
 *
 * Gestures arrive on the bus as phases (brace:armed, charge:preview,
 * brace:charged, brace:discharged, spell:cast, spell:grounded). Each sets an
 * intensity on <html> and a phase on the nearest frame, so CSS can answer at
 * two scales: --spw-charge-field and the carrier's colour for the page,
 * data-spw-charge-phase and data-spw-consequence-live for the piece touched.
 *
 * Charge decays like a capacitor. The surface's region seat and metamaterial
 * multiply into a capacitance between 0.45 and 1.5 (charge-field-contract),
 * and every decay and discharge timer scales by it: the same tap lingers on a
 * hook made of field material and passes quickly through reading prose on
 * matte. When a gesture discharges, the operator it carried names the kind
 * (ground, transfer, release, project) and one of three rewards lights while
 * the intensity holds: curiosity, relationship or architecture.
 *
 * Root writes restyle the whole page, so a press canceled before it charged
 * writes nothing. Each discharge leaves a charge:discharged receipt that the
 * effect ledger keeps. Catalog: charge-field in runtime/catalog/enhancement.js
 * lists every write.
 */

import { bus } from '/public/js/kernel/bus.js';
import { writeDatasetValues, writeStyleProperty } from '/public/js/kernel/dom-contracts.js';
import { detectOperator, getOperatorDefinition } from '/public/js/kernel/shared.js';
import {
  PHASE_INTENSITY,
  CHARGE_TIMING,
  OPERATOR_DISCHARGE,
  OPERATOR_VALENCE,
  REGION_CAPACITANCE,
  MATERIAL_CAPACITANCE,
  resolveOperatorDischarge,
  resolveOperatorValence,
  computeSurfaceCapacitance,
  scaleChargeTiming,
  decayCharge,
} from '/public/js/kernel/charge-field-contract.js';

const CURIOSITY_OPERATORS = new Set([
  'wonder',
  'probe',
  'potential',
  'action',
  'normalize',
  'measure',
]);

const RELATIONSHIP_OPERATORS = new Set([
  'ref',
  'route',
  'stream',
  'surface',
  'substrate',
  'meta',
  'resource',
  'support',
  'perspective',
  'subject',
  'confluence',
]);

const ARCHITECTURE_OPERATORS = new Set([
  'frame',
  'vibration',
  'address',
  'integration',
  'object',
  'value',
  'binding',
]);

const READOUT_KEYS = Object.freeze({
  field: 'spwChargeField',
  intensity: 'spwChargeIntensity',
  discharge: 'spwLastDischarge',
  carrier: 'spwChargeCarrier',
});

const FRAME_SELECTOR = 'main section.spw-frame, main .spw-frame, section.spw-frame';
const RELATION_STYLE_PROPERTIES = Object.freeze([
  '--spw-curiosity-reward',
  '--spw-relationship-reward',
  '--spw-architecture-reward',
]);

/* The colour the charged field paints with. Eight system sheets (arrival,
   roles, affordance and probe legibility, module potential, expression and
   theme resonance, the legibility lens) already funnel their accent through
   this one hook and fall back to --active-op-color, but nothing set it, so a
   discharge on a probe and a discharge on a binding lit the same teal. The
   carrier operator's own token is the honest colour, and theme packs
   redefine --op-*-color, so the field follows the theme without a second
   palette. Removed at quiet so the ambient accent returns.

   Authored HTML still writes aliases (integrate, probe, route). The colour
   keeps the authored token first so a pack that recolours --op-probe-color
   still wins, then falls through to the canonical token so an integrate
   chip reaches --op-integration-color instead of the ambient teal. */
const CHARGE_FIELD_COLOR_PROPERTY = '--spw-charge-field-color';

function canonicalOperatorType(type = '') {
  const operator = String(type || '').trim().toLowerCase();
  if (!operator) return '';
  return getOperatorDefinition(operator)?.type || operator;
}

function chargeFieldColor(carrier = '') {
  const operator = String(carrier || '').trim().toLowerCase();
  if (!/^[a-z][a-z-]*$/.test(operator)) return '';
  const canonical = canonicalOperatorType(operator);
  if (canonical && canonical !== operator && /^[a-z][a-z-]*$/.test(canonical)) {
    return `var(--op-${operator}-color, var(--op-${canonical}-color, var(--active-op-color, #008080)))`;
  }
  return `var(--op-${operator}-color, var(--active-op-color, #008080))`;
}

function clamp01(value = 0) {
  const next = Number(value);
  if (!Number.isFinite(next)) return 0;
  return Math.max(0, Math.min(1, next));
}

function eventElement(event) {
  const target = event?.target;
  const detailEl = event?.detail?.element;
  if (target instanceof HTMLElement) return target;
  if (detailEl instanceof HTMLElement) return detailEl;
  return null;
}

function nearestFrame(el) {
  return el?.closest?.(FRAME_SELECTOR) ?? null;
}

function resolveOperatorType(el, detail = {}) {
  const declared = el?.dataset?.spwOperator;
  if (declared) return declared;

  const text = detail.label || detail.text || el?.textContent || '';
  const detected = detectOperator(String(text).trim());
  return detected?.type || '';
}

function inferDischarge(operatorType, detail = {}) {
  if (detail.grounded) return 'ground';
  if (detail.collected || detail.primedBy) return 'transfer';
  return resolveOperatorDischarge(operatorType, canonicalOperatorType(operatorType));
}

function inferValence(operatorType = '', detail = {}) {
  if (detail.valence === -1 || detail.valence === 0 || detail.valence === 1) {
    return detail.valence;
  }
  return resolveOperatorValence(operatorType, canonicalOperatorType(operatorType));
}

function resolveSurfaceCapacitance(el, frame = null) {
  const regionHost = el?.closest?.('[data-spw-region]') || frame || el;
  const materialHost = el?.closest?.('[data-spw-metamaterial]') || frame || el;
  const region = regionHost?.dataset?.spwRegion || frame?.dataset?.spwRegion || '';
  const metamaterial = materialHost?.dataset?.spwMetamaterial
    || frame?.dataset?.spwMetamaterial
    || document.documentElement?.dataset?.spwBaseMetamaterial
    || '';
  return computeSurfaceCapacitance({ region, metamaterial });
}

function inferRelation(operatorType = '', discharge = '') {
  const canonical = canonicalOperatorType(operatorType);
  if (
    CURIOSITY_OPERATORS.has(operatorType)
    || CURIOSITY_OPERATORS.has(canonical)
    || discharge === 'release'
  ) return 'curiosity';
  if (
    RELATIONSHIP_OPERATORS.has(operatorType)
    || RELATIONSHIP_OPERATORS.has(canonical)
    || discharge === 'transfer'
  ) return 'relationship';
  if (
    ARCHITECTURE_OPERATORS.has(operatorType)
    || ARCHITECTURE_OPERATORS.has(canonical)
    || discharge === 'ground'
    || discharge === 'project'
  ) {
    return 'architecture';
  }
  return '';
}

function writeRelationReward(intensity = 0, relation = '') {
  const reward = clamp01(intensity);
  const curiosity = relation === 'curiosity' ? reward : 0;
  const relationship = relation === 'relationship' ? reward : 0;
  const architecture = relation === 'architecture' ? reward : 0;

  writeStyleProperty(document.documentElement, '--spw-curiosity-reward', curiosity.toFixed(2));
  writeStyleProperty(document.documentElement, '--spw-relationship-reward', relationship.toFixed(2));
  writeStyleProperty(document.documentElement, '--spw-architecture-reward', architecture.toFixed(2));
}

function syncReadouts(root = document) {
  const html = document.documentElement;
  root.querySelectorAll('[data-charge-field-readout]').forEach((node) => {
    const slot = node.getAttribute('data-charge-field-readout');
    const key = READOUT_KEYS[slot];
    if (!key) return;
    const value = html.dataset[key] || '—';
    if (node.textContent !== value) node.textContent = value;
  });
}

function clearFrameLiveState(frame) {
  if (!(frame instanceof HTMLElement)) return;
  delete frame.dataset.spwChargePhase;
  delete frame.dataset.spwDischargeKind;
  delete frame.dataset.spwConsequenceLive;
}

function createChargeFieldInstance(ctx = null) {
  let activeIntensity = 0;
  let activeField = 'quiet';
  let activeValence = 0;
  let activeCapacitance = 1;
  let decayTimer = null;
  let disposed = false;
  const frameTimers = new Map();
  const activeFrames = new Set();

  const clearFrame = (frame) => {
    if (frameTimers.has(frame)) window.clearTimeout(frameTimers.get(frame));
    frameTimers.delete(frame);
    activeFrames.delete(frame);
    clearFrameLiveState(frame);
  };

  const syncRoot = (state = {}) => {
    activeField = state.field ?? 'quiet';
    const relation = state.relation
      || inferRelation(state.carrier || '', state.discharge || '');
    const entries = {
      spwChargeField: state.field ?? null,
      spwChargeIntensity: state.intensity != null
        ? String(Number(state.intensity).toFixed(2))
        : null,
      spwLastDischarge: state.discharge ?? null,
      spwChargeCarrier: state.carrier ?? null,
      spwConceptRelation: relation || null,
      spwInteractionWonder: relation || null,
    };

    writeDatasetValues(document.documentElement, entries);
    writeStyleProperty(
      document.documentElement,
      '--spw-charge-field',
      String(state.intensity ?? 0)
    );
    writeStyleProperty(
      document.documentElement,
      CHARGE_FIELD_COLOR_PROPERTY,
      clamp01(state.intensity) > 0 ? chargeFieldColor(state.carrier) : ''
    );
    writeRelationReward(state.intensity ?? 0, relation);
    syncReadouts();
  };

  const scheduleDecay = (capacitance = activeCapacitance) => {
    if (decayTimer !== null) window.clearTimeout(decayTimer);
    decayTimer = null;
    if (disposed || activeIntensity === 0) return;
    const delayMs = scaleChargeTiming(CHARGE_TIMING.decayMs, capacitance);
    decayTimer = window.setTimeout(() => {
      decayTimer = null;
      if (disposed) return;
      const state = decayCharge(activeIntensity);
      activeIntensity = state.intensity;
      if (activeIntensity === 0) {
        activeValence = 0;
        activeCapacitance = 1;
      }
      syncRoot(state);
      if (activeIntensity === 0) activeFrames.forEach(clearFrame);
      else scheduleDecay(activeCapacitance);
    }, delayMs);
  };

  const applyFramePhase = (frame, phase, discharge = null, capacitance = activeCapacitance) => {
    if (!(frame instanceof HTMLElement)) return;
    // A new gesture supersedes the previous discharge, even on the same frame.
    if (frameTimers.has(frame)) clearFrame(frame);
    activeFrames.add(frame);

    if (phase) writeDatasetValues(frame, { spwChargePhase: phase });

    if (phase === 'preview' || phase === 'charged') {
      writeDatasetValues(frame, { spwConsequenceLive: frame.dataset.spwConsequence || 'attention' });
    }

    if (discharge) {
      frame.dataset.spwDischargeKind = discharge;
      frame.dataset.spwConsequenceLive = discharge;
      const durationMs = scaleChargeTiming(CHARGE_TIMING.dischargeMs, capacitance);
      frameTimers.set(frame, window.setTimeout(() => clearFrame(frame), durationMs));
    }
  };

  const emitDischargeReceipt = ({ kind, valence, carrier, source, capacitance, element = null, detail = {} }) => {
    bus.emit(
      'charge:discharged',
      {
        kind,
        valence,
        carrier: carrier || null,
        source,
        capacitance,
        decayMs: scaleChargeTiming(CHARGE_TIMING.decayMs, capacitance),
        dischargeMs: scaleChargeTiming(CHARGE_TIMING.dischargeMs, capacitance),
        snippet: detail?.snippet || null,
        element: element || null,
      },
      element ? { element } : {},
    );
  };

  const onChargePhase = (phase, event) => {
    const el = eventElement(event);
    if (!(el instanceof HTMLElement)) return;

    const detail = event?.detail || {};
    const operatorType = resolveOperatorType(el, detail);
    const frame = nearestFrame(el);
    const intensity = PHASE_INTENSITY[phase] ?? activeIntensity;
    const capacitance = resolveSurfaceCapacitance(el, frame);
    activeCapacitance = capacitance;

    // Never downgrade an active higher-intensity phase when a lower-tier echo
    // (such as haptics echoing brace:charged after charge:charged) arrives.
    const nextField = phase === 'charged'
      ? 'charged'
      : phase === 'preview'
        ? 'primed'
        : phase === 'armed'
          ? 'arming'
          : phase === 'settled'
            ? 'quiet'
            : 'primed';
    const field = intensity < activeIntensity && activeField !== 'quiet'
      ? activeField
      : nextField;

    activeIntensity = Math.max(activeIntensity, intensity);
    activeValence = inferValence(operatorType, detail);

    syncRoot({
      field,
      intensity: activeIntensity,
      carrier: operatorType || document.documentElement.dataset.spwChargeCarrier || null,
      discharge: null,
    });

    applyFramePhase(frame, field === 'charged' ? 'charged' : phase, null, capacitance);
    scheduleDecay(capacitance);
  };

  const onDischarge = (event, source = 'brace:discharged') => {
    const el = eventElement(event);
    const detail = event?.detail || {};
    const frame = el ? nearestFrame(el) : null;
    const operatorType = el
      ? resolveOperatorType(el, detail)
      : (detail.operator || document.documentElement.dataset.spwChargeCarrier || '');
    const discharge = inferDischarge(operatorType, detail);
    const valence = inferValence(operatorType, detail);
    const capacitance = resolveSurfaceCapacitance(el, frame);

    activeIntensity = PHASE_INTENSITY.discharging;
    activeValence = valence;
    activeCapacitance = capacitance;
    syncRoot({
      field: 'discharging',
      intensity: activeIntensity,
      discharge,
      carrier: operatorType || null,
    });

    if (frame) applyFramePhase(frame, 'discharging', discharge, capacitance);
    emitDischargeReceipt({ kind: discharge, valence, carrier: operatorType, source, capacitance, element: el, detail });
    scheduleDecay(capacitance);
  };

  const onSpellCast = (event) => {
    const el = eventElement(event)
      || document.querySelector?.('[data-spw-section-state="active"]')
      || null;
    const detail = event?.detail || {};
    const frame = el ? nearestFrame(el) : null;
    const operatorType = detail.operator
      || (el ? resolveOperatorType(el, detail) : '')
      || 'integration';
    const discharge = 'project';
    const valence = inferValence(operatorType, detail);
    const capacitance = resolveSurfaceCapacitance(el, frame);

    activeIntensity = PHASE_INTENSITY.casting;
    activeValence = valence;
    activeCapacitance = capacitance;
    syncRoot({
      field: 'discharging',
      intensity: activeIntensity,
      discharge,
      carrier: operatorType,
    });

    if (frame) applyFramePhase(frame, 'discharging', discharge, capacitance);
    emitDischargeReceipt({ kind: discharge, valence, carrier: operatorType, source: 'spell:cast', capacitance, element: el, detail });
    scheduleDecay(capacitance);
  };

  const unsubscribers = [
    bus.on('charge:armed', (event) => onChargePhase('armed', event)),
    bus.on('charge:preview', (event) => onChargePhase('preview', event)),
    bus.on('charge:charged', (event) => onChargePhase('charged', event)),
    bus.on('brace:armed', (event) => onChargePhase('armed', event)),
    bus.on('brace:charged', (event) => {
      const hinted = event?.detail?.phase === 'charged' ? 'charged' : 'preview';
      onChargePhase(hinted, event);
    }),
    bus.on('brace:sustained', (event) => onChargePhase('charged', event)),
    bus.on('charge:settled', (event) => {
      activeFrames.forEach(clearFrame);
      activeIntensity = 0;
      activeValence = 0;
      activeCapacitance = 1;
      scheduleDecay();
      syncRoot({ field: 'quiet', intensity: 0, carrier: null, discharge: null });
    }),
    bus.on('brace:discharged', (event) => {
      // A touch that turns into a scroll cancels a press that never charged.
      // Discharging that empty field wrote the root and ran the decay chain,
      // one full-page style pass per step, on every swipe.
      if (event?.detail?.canceled && activeField === 'quiet' && activeIntensity === 0) return;
      onDischarge(event, 'brace:discharged');
    }),
    bus.on('spell:cast', onSpellCast),
    bus.on('spell:grounded', (event) => {
      const el = eventElement(event);
      const detail = event?.detail || {};
      const frame = nearestFrame(el);
      const operatorType = resolveOperatorType(el, detail);
      const valence = inferValence(operatorType, detail);
      const capacitance = resolveSurfaceCapacitance(el, frame);
      activeIntensity = PHASE_INTENSITY.grounded;
      activeValence = valence;
      activeCapacitance = capacitance;
      syncRoot({
        field: 'grounded',
        intensity: activeIntensity,
        discharge: 'ground',
        carrier: operatorType || null,
      });
      applyFramePhase(frame, 'charged', 'ground', capacitance);
      emitDischargeReceipt({ kind: 'ground', valence, carrier: operatorType, source: 'spell:grounded', capacitance, element: el, detail });
      scheduleDecay(capacitance);
    }),
    bus.on('spell:capture', (event) => {
      const el = eventElement(event);
      const detail = event?.detail || {};
      const frame = nearestFrame(el);
      const operatorType = resolveOperatorType(el, detail);
      const valence = inferValence(operatorType, detail);
      const capacitance = resolveSurfaceCapacitance(el, frame);
      activeIntensity = PHASE_INTENSITY.transferring;
      activeValence = valence;
      activeCapacitance = capacitance;
      syncRoot({
        field: 'transferring',
        intensity: activeIntensity,
        discharge: 'transfer',
        carrier: operatorType || null,
      });
      applyFramePhase(frame, 'charged', 'transfer', capacitance);
      emitDischargeReceipt({ kind: 'transfer', valence, carrier: operatorType, source: 'spell:capture', capacitance, element: el, detail });
      scheduleDecay(capacitance);
    }),
  ];

  const HOP_FIELD_SOURCES = new Set([
    'in-page-hop',
    'hash-hop',
    'landmark-swipe',
    'section-travel',
    'cauldron-gather',
    'cauldron-inspect',
    'swipe-rail',
  ]);
  const onInteractionPhase = (event) => {
    const source = event?.detail?.source || '';
    if (!HOP_FIELD_SOURCES.has(source)) return;
    const interactionPhase = event?.detail?.phase || '';
    const chargePhase = interactionPhase === 'discover' || interactionPhase === 'inspect'
      ? 'charged'
      : interactionPhase === 'charge'
        ? 'preview'
        : interactionPhase === 'approach' || interactionPhase === 'prime'
          ? 'armed'
          : '';
    if (!chargePhase) return;
    const hash = event?.detail?.hash || '';
    const el = (hash && document.getElementById(hash))
      || document.querySelector('[data-spw-section-state="active"]');
    onChargePhase(chargePhase, { target: el, detail: event.detail || {} });
  };
  document.addEventListener('spw:interaction-phase', onInteractionPhase);

  syncRoot({ field: 'quiet', intensity: 0 });

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    unsubscribers.forEach((off) => off?.());
    document.removeEventListener('spw:interaction-phase', onInteractionPhase);
    if (decayTimer !== null) window.clearTimeout(decayTimer);
    decayTimer = null;
    activeFrames.forEach(clearFrame);
    activeValence = 0;
    activeCapacitance = 1;
    syncRoot({});
    document.documentElement.style.removeProperty('--spw-charge-field');
    document.documentElement.style.removeProperty(CHARGE_FIELD_COLOR_PROPERTY);
    RELATION_STYLE_PROPERTIES.forEach((property) => {
      document.documentElement.style.removeProperty(property);
    });
  };
  const readSnapshot = () => ({ valence: activeValence, capacitance: activeCapacitance });
  return { cleanup, syncRoot, syncReadouts, readSnapshot };
}

let lastChargeFieldInstance = null;

export function initChargeField(ctx = null) {
  unmountChargeField();
  lastChargeFieldInstance = createChargeFieldInstance(ctx);
  return lastChargeFieldInstance;
}

export function unmountChargeField() {
  if (lastChargeFieldInstance?.cleanup) {
    try { lastChargeFieldInstance.cleanup(); } catch (_) {}
    lastChargeFieldInstance = null;
  }
}

// PHASE_INTENSITY and contract tables are read through getters, not while this
// module loads. The deploy build puts this file in a pack and its contract in
// the chunk that imports the pack, so reading imports at load time would throw
// "Cannot access before initialization".
export const SPW_CHARGE_FIELD_CONTRACT = Object.freeze({
  get phases() { return Object.freeze(Object.keys(PHASE_INTENSITY)); },
  get phaseIntensity() { return PHASE_INTENSITY; },
  get operatorDischarge() { return OPERATOR_DISCHARGE; },
  get operatorValence() { return OPERATOR_VALENCE; },
  get regionCapacitance() { return REGION_CAPACITANCE; },
  get materialCapacitance() { return MATERIAL_CAPACITANCE; },
  readoutKeys: READOUT_KEYS,
  rewardProperties: RELATION_STYLE_PROPERTIES,
  fieldColorProperty: CHARGE_FIELD_COLOR_PROPERTY,
  portableUse:
    'Electrostatic charge and discharge field model tracking operator carrier, phase intensity, signed valence, surface capacitance, and relation rewards.',
});

export function describeChargeFieldState(root = document) {
  const html = root?.documentElement
    || (typeof document !== 'undefined' ? document.documentElement : null)
    || (root?.nodeType === 1 ? root : null);
  const snapshot = lastChargeFieldInstance?.readSnapshot?.() || { valence: 0, capacitance: 1 };
  return {
    field: html?.dataset?.spwChargeField || 'quiet',
    intensity: Number.parseFloat(html?.dataset?.spwChargeIntensity || '0') || 0,
    carrier: html?.dataset?.spwChargeCarrier || null,
    discharge: html?.dataset?.spwLastDischarge || null,
    valence: snapshot.valence,
    capacitance: snapshot.capacitance,
  };
}

export { unmountChargeField as unmount };
