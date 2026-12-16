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
// Workbench relation: mutation, via the kernel. Operator types map to site discharge kinds and signed valence.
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

/**
 * Residue-timescale salience policy (~ leaks, = pins, . grounds).
 * Default half-life matches the 13-day production cycle (charge-across-semantic-space-2026-11.spw#a3).
 */
export const SALIENCE_POLICY = Object.freeze({
  halfLifeMs: 13 * 24 * 60 * 60 * 1000,
  ceiling: 60,
  maxTokens: 256,
  pruneFloor: 0.25,
});

export type SalienceEntry = Readonly<{
  count: number;
  at: number;
  pinned?: boolean;
}>;

export type SalienceStore = Record<string, SalienceEntry>;
export type SaliencePolicy = Readonly<{
  halfLifeMs?: number;
  ceiling?: number;
  maxTokens?: number;
  pruneFloor?: number;
}>;

/** Normalize a legacy numeric count or structured entry into { count, at, pinned? }. */
export function normalizeSalienceEntry(raw: unknown, now = Date.now()): SalienceEntry | null {
  const safeNow = Number.isFinite(now) ? now : Date.now();
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null;
    return { count: raw, at: safeNow };
  }
  if (!raw || typeof raw !== 'object') return null;
  const record = raw as { count?: unknown; at?: unknown; pinned?: unknown };
  const count = Number(record.count);
  const pinned = Boolean(record.pinned);
  if (!Number.isFinite(count) || (count <= 0 && !pinned)) return null;
  const at = Number.isFinite(Number(record.at)) ? Number(record.at) : safeNow;
  return pinned
    ? { count: Math.max(1, count), at, pinned: true }
    : { count, at };
}

/** Read a token's current warmth at `now`; pinned tokens hold against the leak. */
export function readSalienceCount(
  raw: unknown,
  now = Date.now(),
  policy: SaliencePolicy = SALIENCE_POLICY,
): number {
  const entry = normalizeSalienceEntry(raw, now);
  if (!entry) return 0;
  const ceiling = policy.ceiling ?? SALIENCE_POLICY.ceiling;
  if (entry.pinned) {
    return Math.min(ceiling, Math.round(entry.count * 1000) / 1000);
  }
  const halfLifeMs = policy.halfLifeMs ?? SALIENCE_POLICY.halfLifeMs;
  const pruneFloor = policy.pruneFloor ?? SALIENCE_POLICY.pruneFloor;
  const elapsed = Math.max(0, (Number.isFinite(now) ? now : Date.now()) - entry.at);
  const decayed = halfLifeMs > 0
    ? entry.count * Math.pow(0.5, elapsed / halfLifeMs)
    : 0;
  const bounded = Math.min(ceiling, Math.round(decayed * 1000) / 1000);
  return bounded < pruneFloor ? 0 : bounded;
}

/** Migrate, drop expired unpinned tokens, and enforce maxTokens (pinned entries survive eviction). */
export function pruneSalienceStore(
  rawStore: Record<string, unknown> = {},
  now = Date.now(),
  policy: SaliencePolicy = SALIENCE_POLICY,
): SalienceStore {
  const maxTokens = policy.maxTokens ?? SALIENCE_POLICY.maxTokens;
  const entries: Array<[string, SalienceEntry, number]> = [];

  for (const [token, raw] of Object.entries(rawStore || {})) {
    if (!token) continue;
    const entry = normalizeSalienceEntry(raw, now);
    if (!entry) continue;
    const live = readSalienceCount(entry, now, policy);
    if (live <= 0 && !entry.pinned) continue;
    entries.push([token, entry, live]);
  }

  if (entries.length > maxTokens) {
    entries.sort((a, b) => {
      const aPinned = a[1].pinned ? 1 : 0;
      const bPinned = b[1].pinned ? 1 : 0;
      if (aPinned !== bPinned) return bPinned - aPinned;
      if (b[2] !== a[2]) return b[2] - a[2];
      return b[1].at - a[1].at;
    });
    entries.length = maxTokens;
  }

  const next: SalienceStore = {};
  for (const [token, entry] of entries) next[token] = entry;
  return next;
}

/** Deposit warmth into one token after decaying prior warmth to `now`, clamped to ceiling and maxTokens. */
export function depositSalienceToken(
  rawStore: Record<string, unknown> = {},
  token: string,
  delta = 1,
  now = Date.now(),
  policy: SaliencePolicy = SALIENCE_POLICY,
): SalienceStore {
  const store = pruneSalienceStore(rawStore, now, policy);
  const key = String(token || '').trim();
  const amount = Number(delta);
  if (!key || !Number.isFinite(amount) || amount <= 0) return store;

  const ceiling = policy.ceiling ?? SALIENCE_POLICY.ceiling;
  const prev = store[key];
  const base = prev ? readSalienceCount(prev, now, policy) : 0;
  const count = Math.min(ceiling, Math.round((base + amount) * 1000) / 1000);
  store[key] = prev?.pinned
    ? { count, at: now, pinned: true }
    : { count, at: now };
  return pruneSalienceStore(store, now, policy);
}

/** Pin (=) a token against decay, or release it so half-life decay resumes from `now`. */
export function pinSalienceToken(
  rawStore: Record<string, unknown> = {},
  token: string,
  pinned = true,
  now = Date.now(),
  policy: SaliencePolicy = SALIENCE_POLICY,
): SalienceStore {
  const store = pruneSalienceStore(rawStore, now, policy);
  const key = String(token || '').trim();
  if (!key) return store;

  const prev = store[key];
  const current = prev ? readSalienceCount(prev, now, policy) : 0;
  if (pinned) {
    store[key] = { count: Math.max(1, current), at: now, pinned: true };
  } else if (current > 0) {
    store[key] = { count: current, at: now };
  } else {
    delete store[key];
  }
  return pruneSalienceStore(store, now, policy);
}

/** Ground (.) one token or the whole salience store back to baseline. */
export function groundSalienceToken(
  rawStore: Record<string, unknown> = {},
  token?: string | null,
  now = Date.now(),
  policy: SaliencePolicy = SALIENCE_POLICY,
): SalienceStore {
  if (!token) return {};
  const store = pruneSalienceStore(rawStore, now, policy);
  delete store[String(token).trim()];
  return store;
}

export type ValenceRecord = Readonly<{
  valence?: number | null;
  dischargeKind?: string | null;
  kind?: string | null;
}>;

export type ValenceBalance = Readonly<{
  credits: number;
  spends: number;
  neutral: number;
  net: number;
  total: number;
  byKind: Readonly<Record<DischargeKind, number>>;
}>;

/** Tally signed valence (+1 credits, -1 spends, 0 neutral) and discharge kinds across receipts. */
export function summarizeValenceBalance(records: readonly ValenceRecord[] = []): ValenceBalance {
  let credits = 0;
  let spends = 0;
  let neutral = 0;
  const byKind: Record<DischargeKind, number> = {
    release: 0,
    transfer: 0,
    ground: 0,
    project: 0,
  };

  for (const record of records || []) {
    if (!record || typeof record !== 'object') continue;
    const sign = Number(record.valence ?? 0);
    if (sign > 0) credits += 1;
    else if (sign < 0) spends += 1;
    else neutral += 1;

    const kind = record.dischargeKind || record.kind || '';
    if (kind === 'release' || kind === 'transfer' || kind === 'ground' || kind === 'project') {
      byKind[kind] += 1;
    }
  }

  return Object.freeze({
    credits,
    spends,
    neutral,
    net: credits - spends,
    total: credits + spends + neutral,
    byKind: Object.freeze(byKind),
  });
}
