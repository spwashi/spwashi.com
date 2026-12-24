/**
 * How often a held thing was returned to.
 *
 * The card (held-card.js) shows it as its closing brace, filling from the
 * foot. Only a return after time away fills it, which is the only kind the
 * rehearsal ledger counts toward strength (semantic/cauldron/rehearsal.js).
 * It was drawn as a cassette until 2026-12-24, and the names stayed.
 *
 *   met      how many times the construct has been gathered
 *   spaced   how many of those came after time away
 *   wound    0..1, spaced returns out of FULL_TAPE
 *   perWeek  met per week since the first meeting: the velocity of the wonder
 *
 * Pure. The ledger record is passed in so the reading can be tested.
 */

/** Spaced returns that wind a whole tape. */
export const FULL_TAPE = 4;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * @param {{ first?: number, last?: number, met?: number, spaced?: number } | null | undefined} record
 */
export function readTape(record, now = Date.now()) {
  const met = Math.max(0, Number(record?.met) || 0);
  const spaced = Math.max(0, Number(record?.spaced) || 0);
  const first = Number(record?.first) || now;
  const weeks = Math.max(1, (now - first) / WEEK_MS);
  const perWeek = met / weeks;
  const wound = Math.min(1, spaced / FULL_TAPE);
  const rate = perWeek >= 10 ? perWeek.toFixed(0) : perWeek.toFixed(1);
  return {
    met,
    spaced,
    wound: Number(wound.toFixed(2)),
    perWeek: Number(rate),
    readout: met ? `met ${met} · spaced ${spaced} · ${rate}/wk` : 'new tape',
    title: met
      ? `Gathered ${met} time${met === 1 ? '' : 's'}, ${spaced} after time away, about ${rate} a week. Coming back after a pause fills its closing brace.`
      : 'First time held. Coming back after a pause fills its closing brace.',
  };
}
