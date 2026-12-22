// Shared by mutex.buzz and texture.website. A seed perturbs a single sector.
// Reflect it about the radius, then repeat it. Light never changes the cut.
export const patterns = {
  seam: ["Seam", "a gilded fracture branching across resin", "How much light will still show a mended crack?", "resin"],
  pane: ["Pane", "paired translucent wings around a dark opening", "What can a silhouette tell you through two layers?", "wing"],
  braid: ["Braid", "loops of fibrous paper threaded through a ring", "Which strip casts the first shadow?", "paper"],
  cell: ["Cell", "wax chambers with a hollow center", "Can an empty cell hold a shadow?", "wax"],
};

export function readPattern(q, defaults = {}) {
  const integer = (key, lo, hi, fallback) => {
    const value = q.get(key);
    return /^\d{1,10}$/.test(value ?? "") && Number(value) >= lo && Number(value) <= hi ? Number(value) : fallback;
  };
  const kind = q.get("pattern");
  return {
    pattern: Object.hasOwn(patterns, kind) ? kind : defaults.pattern ?? "",
    order: integer("order", 3, 12, defaults.order ?? 6),
    depth: integer("depth", 1, 5, defaults.depth ?? 3),
    seed: integer("seed", 0, 4294967295, defaults.seed ?? 0),
  };
}

export function patternPhrase({ pattern, order, depth }) {
  return pattern ? order + "-fold radial symmetry, " + patterns[pattern][1] + ", " + depth + (depth === 1 ? " contour" : " nested contours") : "";
}

export function patternSvg({ pattern, order, depth, seed, stroke = "#ffe5a4" }) {
  if (!pattern) return "";
  let state = seed >>> 0;
  const sample = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const b = Math.round(12 + sample() * 29);
  const r = Math.round(78 + sample() * 17);
  const w = Math.round(Math.tan(Math.PI / order) * (24 + sample() * 16));
  const rib = Math.round(41 + sample() * 23);
  const shape = {
    seam: `M0 ${b} L${w / 3} ${rib} L2 ${rib + 6} L${w} ${r} M${w / 3} ${rib} L${w} ${rib - 6}`,
    pane: `M0 ${b} Q${w * 1.9} ${rib} 0 ${r} Q${w * .7} ${rib} 0 ${b}Z`,
    braid: `M0 ${b} C${w * 2} ${rib} ${-w * 1.2} ${r} 0 ${r} S${w * 2} ${rib} 0 ${b}Z`,
    cell: `M0 ${b} L${w} ${rib - 4} V${r - 12} L0 ${r}`,
  }[pattern];
  const paths = Array.from({length: depth}, (_, i) =>
    `<path transform="scale(${(1 - i * .127).toFixed(3)})" d="${shape}"/>`).join("");
  const sector = paths + '<g transform="scale(-1 1)">' + paths + '</g>';
  const petals = Array.from({length: order}, (_, i) =>
    `<g transform="rotate(${(360 * i / order).toFixed(3)})">${sector}</g>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200" fill="none" stroke="${stroke}" stroke-width=".58" stroke-linejoin="round"><title>${patternPhrase({pattern, order, depth})} · ${seed}</title><circle r="${r + 2}"/><circle r="${b * .4}"/>${petals}</svg>`;
}
