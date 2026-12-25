/**
 * How things build up on this site, in one place.
 *
 * Anything that grows with use or time reads its numbers here instead of
 * keeping its own: a line's charge, a recipe step's paint. Two settings turn
 * them (Settings → How things build): pace, how soon something is full, and
 * reach, how much of it is drawn. Reach is drawn by CSS as
 * --spw-progression-reach; at "off" the count goes on and nothing is painted.
 */
export const PACES = Object.freeze({
  slow: Object.freeze({ uses: 16, parts: 4 }),
  even: Object.freeze({ uses: 8, parts: 8 }),
  quick: Object.freeze({ uses: 4, parts: 16 }),
});

/** `uses` fill a charge; a timed step fills in `parts` changes. */
export function progression(root = globalThis.document?.documentElement) {
  return PACES[root?.dataset?.spwProgressionPace] || PACES.even;
}
