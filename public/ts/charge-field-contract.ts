/** Pure charge/discharge physics contract; DOM listeners and timer ownership stay in charge-field.js. */
export const PHASE_INTENSITY = Object.freeze({
  armed: 0.22,
  preview: 0.48,
  charged: 0.82,
  casting: 0.92,
  discharging: 0.34,
  settled: 0,
  grounded: 0.55,
  transferring: 0.65,
} as const);

export type ChargePhase = keyof typeof PHASE_INTENSITY;
export type DischargeKind = 'release' | 'transfer' | 'ground' | 'project';
export type ChargeValence = -1 | 0 | 1;
export type ChargeDecayState = Readonly<{
  field: 'quiet' | 'bleeding';
  intensity: number;
}>;

export const CHARGE_TIMING = Object.freeze({ decayMs: 2800, dischargeMs: 1400 });

/**
 * Operator → discharge kind (aligned with charge-cycle.spw and electrostatic-affordances.css).
 * Every key here has a matching signed entry in OPERATOR_VALENCE.
 */
export const OPERATOR_DISCHARGE: Readonly<Record<string, DischargeKind>> = Object.freeze({
  wonder: 'release',
  probe: 'release',
  potential: 'transfer',
  ref: 'transfer',
  frame: 'ground',
  vibration: 'ground',
  address: 'ground',
  ground: 'ground',
  integration: 'project',
  object: 'project',
  action: 'release',
  value: 'project',
  substrate: 'transfer',
  meta: 'transfer',
  resource: 'transfer',
  support: 'transfer',
  binding: 'ground',
  perspective: 'transfer',
  subject: 'transfer',
  confluence: 'transfer',
  normalize: 'release',
  measure: 'release',
  route: 'transfer',
  stream: 'transfer',
  surface: 'transfer',
});

/**
 * Operator → signed valence (+1 credits, -1 spends, 0 carries/grounds/measures).
 * 1-to-1 with OPERATOR_DISCHARGE so every discharge carries a sign beside its kind.
 */
export const OPERATOR_VALENCE: Readonly<Record<string, ChargeValence>> = Object.freeze({
  wonder: 1,
  probe: 1,
  potential: 0,
  ref: 0,
  frame: 0,
  vibration: 0,
  address: 0,
  ground: 0,
  integration: 1,
  object: 1,
  action: -1,
  value: 1,
  substrate: 0,
  meta: 0,
  resource: 0,
  support: 0,
  binding: -1,
  perspective: 0,
  subject: 0,
  confluence: 0,
  normalize: 0,
  measure: 0,
  route: 0,
  stream: 0,
  surface: 0,
});

/** Region seat capacitance multipliers (charge-across-semantic-space-2026-11.spw#a5). */
export const REGION_CAPACITANCE: Readonly<Record<string, number>> = Object.freeze({
  hook: 1.15,
  hub: 1.0,
  cluster: 0.85,
  path: 0.72,
  read: 0.55,
  wide: 0.9,
});

/** Metamaterial capacitance multipliers (material-physics.spw#geometry_and_pocket_expressions). */
export const MATERIAL_CAPACITANCE: Readonly<Record<string, number>> = Object.freeze({
  field: 1.25,
  glass: 1.1,
  bioplastic: 1.05,
  ledger: 0.9,
  paper: 0.8,
  matte: 0.7,
});

const MIN_CAPACITANCE = 0.45;
const MAX_CAPACITANCE = 1.5;

export function resolveOperatorDischarge(operatorType = '', canonicalType = ''): DischargeKind {
  return OPERATOR_DISCHARGE[operatorType]
    || OPERATOR_DISCHARGE[canonicalType]
    || 'release';
}

export function resolveOperatorValence(operatorType = '', canonicalType = ''): ChargeValence {
  if (Object.prototype.hasOwnProperty.call(OPERATOR_VALENCE, operatorType)) {
    return OPERATOR_VALENCE[operatorType];
  }
  if (Object.prototype.hasOwnProperty.call(OPERATOR_VALENCE, canonicalType)) {
    return OPERATOR_VALENCE[canonicalType];
  }
  return 0;
}

export function computeSurfaceCapacitance(
  surface: Readonly<{ region?: string | null; metamaterial?: string | null }> = {},
): number {
  const regionKey = String(surface.region || '').trim().toLowerCase();
  const materialKey = String(surface.metamaterial || '').trim().toLowerCase();
  const regionFactor = REGION_CAPACITANCE[regionKey] ?? 1;
  const materialFactor = MATERIAL_CAPACITANCE[materialKey] ?? 1;
  const combined = Math.round(regionFactor * materialFactor * 100) / 100;
  return Math.max(MIN_CAPACITANCE, Math.min(MAX_CAPACITANCE, combined));
}

export function scaleChargeTiming(baseMs: number, capacitance = 1): number {
  const factor = Number.isFinite(capacitance)
    ? Math.max(MIN_CAPACITANCE, Math.min(MAX_CAPACITANCE, capacitance))
    : 1;
  return Math.max(100, Math.round(baseMs * factor));
}

/** One bounded step, rounded so floating-point residue cannot keep a timer alive. */
export function decayCharge(intensity: number): ChargeDecayState {
  const bounded = Number.isFinite(intensity) ? Math.max(0, Math.min(1, intensity)) : 0;
  const next = Math.round(Math.max(0, bounded - 0.18) * 100) / 100;
  return next < 0.08
    ? { field: 'quiet', intensity: 0 }
    : { field: 'bleeding', intensity: next };
}
