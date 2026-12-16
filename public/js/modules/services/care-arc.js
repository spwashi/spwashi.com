/**
 * The care arc: handles a person deliberately kept on /care/, oldest first.
 *
 * Keeping is not holding. The cauldron is a bounded working set: it trims to
 * its capacity, and a seventh ingredient displaces the oldest. This record is
 * the durable side. Leaving the cauldron never removes a step from the arc.
 *
 * PROVISIONAL. The format below is local to spwashi.com and is not the
 * ecosystem's kept-record schema (that belongs to the workbench, as
 * spw.kept/1, once released). It keeps only what that schema will need to
 * be fed from: the exact source text, an encounter identity, structured
 * provenance and timestamps. It stores no form fingerprint, and nothing here
 * treats two equal-looking handles as one encounter.
 *
 * Care material stays in this browser. Nothing here sends, exports, or
 * shares; a person can forget one step, correct one, or clear them all.
 */

export const CARE_ARC_KEY = 'spwashi.care-arc/0';
export const CARE_ARC_FORMAT = 'spwashi.care-arc/0';
export const CARE_ORIGIN = 'care-handle';
const CAULDRON_KEY = 'spw-cauldron';
const MAX_RECORDS = 200;

function fnv(text = '') {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

function freshId(now) {
  const tail = globalThis.crypto?.randomUUID?.().slice(0, 8) || Math.random().toString(36).slice(2, 10);
  return `${now.toString(36)}-${tail}`;
}

const isRecord = (r) => r && typeof r.id === 'string' && typeof r.source === 'string' && Number.isFinite(r.keptAt);

/**
 * @param {{ storage?: Storage | null, now?: () => number }} [options]
 */
export function createCareArc({ storage, now = () => Date.now() } = {}) {
  const store = () => {
    if (storage !== undefined) return storage;
    try { return globalThis.localStorage ?? null; } catch { return null; }
  };

  /** @returns {{ ok: boolean, records: object[], reason?: 'unavailable' | 'unreadable' }} */
  function read() {
    const s = store();
    if (!s) return { ok: false, records: [], reason: 'unavailable' };
    let raw;
    try { raw = s.getItem(CARE_ARC_KEY); } catch { return { ok: false, records: [], reason: 'unavailable' }; }
    if (raw === null) return { ok: true, records: [] };
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.format !== CARE_ARC_FORMAT || !Array.isArray(parsed.records)) throw new Error('shape');
      return { ok: true, records: parsed.records.filter(isRecord) };
    } catch {
      // Never overwrite what cannot be read: writes stay refused until the
      // person clears it on purpose.
      return { ok: false, records: [], reason: 'unreadable' };
    }
  }

  function write(records) {
    const s = store();
    if (!s) return { ok: false, reason: 'unavailable' };
    try {
      s.setItem(CARE_ARC_KEY, JSON.stringify({ format: CARE_ARC_FORMAT, provisional: true, records: records.slice(-MAX_RECORDS) }));
      return { ok: true };
    } catch {
      return { ok: false, reason: 'unwritable' };
    }
  }

  /** Change the record only when it could be read; report what happened. */
  function change(fn) {
    const current = read();
    if (!current.ok) return { ok: false, reason: current.reason, records: current.records };
    const next = fn(current.records);
    if (next === current.records) return { ok: true, records: next };
    const written = write(next);
    return written.ok ? { ok: true, records: next } : { ok: false, reason: written.reason, records: current.records };
  }

  /**
   * @param {{ source: string, line?: string, choice?: object, from?: object }} entry
   */
  function keep(entry) {
    const at = now();
    const record = {
      id: freshId(at),
      source: String(entry.source || ''),
      line: String(entry.line || ''),
      choice: entry.choice ? { ...entry.choice } : undefined,
      from: { site: 'spwashi.com', route: '/care/', slot: 'name-it', ...(entry.from || {}) },
      keptAt: at,
    };
    if (!record.source) return { ok: false, reason: 'empty', record };
    const result = change((records) => [...records, record]);
    return { ...result, record };
  }

  function forget(id) {
    return change((records) => records.filter((r) => r.id !== id));
  }

  /** Replace what a step says, keeping when it was first kept. */
  function correct(id, entry) {
    return change((records) => records.map((r) => (r.id === id
      ? { ...r, source: String(entry.source || r.source), line: String(entry.line ?? r.line), choice: entry.choice ? { ...entry.choice } : r.choice, correctedAt: now() }
      : r)));
  }

  /**
   * Forget every step. Allowed even when the record cannot be read. An empty
   * record stays behind, so a later load does not carry old handles back in.
   */
  function clear() {
    const s = store();
    if (!s) return { ok: false, reason: 'unavailable', records: [] };
    const empty = write([]);
    if (empty.ok) return { ok: true, records: [] };
    try { s.removeItem(CARE_ARC_KEY); return { ok: true, records: [] }; } catch { return { ok: false, reason: 'unwritable', records: read().records }; }
  }

  /**
   * Bring care handles that were kept into the cauldron before this record
   * existed into the arc, once. Once the record exists, a care entry in the
   * cauldron is only a working copy of a kept step, so it is never read back:
   * a forgotten or corrected step cannot return from there. Within one run,
   * ids made from source and time keep a retried migration from doubling.
   */
  function migrate() {
    const s = store();
    if (!s) return { ok: false, added: 0, reason: 'unavailable' };
    try {
      if (s.getItem(CARE_ARC_KEY) !== null) return { ok: true, added: 0 };
    } catch { return { ok: false, added: 0, reason: 'unavailable' }; }
    let ingredients = [];
    try { ingredients = JSON.parse(s.getItem(CAULDRON_KEY) || '[]'); } catch { return { ok: true, added: 0 }; }
    if (!Array.isArray(ingredients)) return { ok: true, added: 0 };
    const found = ingredients
      .filter((i) => i?.origin === CARE_ORIGIN && typeof i.expression === 'string' && i.expression)
      .map((i) => {
        const keptAt = Number.isFinite(i.capturedAt) ? i.capturedAt : 0;
        return {
          id: `m-${keptAt.toString(36)}-${fnv(i.expression)}`,
          source: i.expression,
          line: typeof i.label === 'string' && i.label !== i.expression ? i.label : '',
          from: { site: 'spwashi.com', route: '/care/', slot: 'name-it', migratedFrom: CAULDRON_KEY },
          keptAt,
        };
      });
    if (!found.length) return { ok: true, added: 0 };
    let added = 0;
    const result = change((records) => {
      const ids = new Set(records.map((r) => r.id));
      const fresh = found.filter((r) => !ids.has(r.id));
      added = fresh.length;
      return fresh.length ? [...records, ...fresh].sort((a, b) => a.keptAt - b.keptAt) : records;
    });
    return { ok: result.ok, added: result.ok ? added : 0, reason: result.reason };
  }

  return { read, keep, forget, correct, clear, migrate };
}
