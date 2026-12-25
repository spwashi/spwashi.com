/**
 * How often a line was used: copied, sent, or handed on.
 *
 * Holding a thing is one act and using it is another. A sticker somebody sends
 * a hundred times has become one of their words. The count stays in this
 * browser, keyed by the line itself, and is what charges the line's corner
 * where it stands (css/ornament/charged-edges.css).
 */
import { STORAGE_KEYS, readJson, writeJson } from '../../kernel/storage-utils.js';

/** Lines remembered; past this the least used go first. */
export const USES_KEPT = 200;
/** Uses that bring the two edges as near as they come. */
export const FULL_CHARGE = 8;

const read = () => {
  const stored = readJson(STORAGE_KEYS.LINE_USES, {});
  return stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {};
};

export const readUses = (line, all = read()) => Math.max(0, Number(all[line]) || 0);
export const usedLines = () => Object.keys(read());

/** Pure: the counts after one more use of each line. */
export function countUse(all, lines) {
  const next = { ...all };
  for (const line of new Set(lines.filter(Boolean))) next[line] = readUses(line, all) + 1;
  const kept = Object.entries(next);
  if (kept.length <= USES_KEPT) return next;
  return Object.fromEntries(kept.sort((a, b) => b[1] - a[1]).slice(0, USES_KEPT));
}

export function noteUse(...lines) {
  writeJson(STORAGE_KEYS.LINE_USES, countUse(read(), lines));
}

/** 0 for a line only held, up to 1 for one used FULL_CHARGE times. */
export const chargeOf = (uses) => Math.min(1, Math.max(0, uses) / FULL_CHARGE);
