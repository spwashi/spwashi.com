// One engraved figure for each of the twelve marks, in a 100 by 100 box.
//
// They are drawn from the third panels of a set of twelve strips the creator
// had rendered for the marks (2026-12): an acorn, what happens to it, that
// happening alone as a diagram, and a world built on the same shape. Each
// figure keeps its panel's geometry and is worked out here, not traced.
//
//   seal   a few strokes, for a mark the size of a word
//   full   the diagram, for a mark standing on its own
//   solid  the one part that is filled, in either
//
// Strokes take currentColor and a width that does not scale. figureSvg draws one.
const n = (value) => String(Math.round(value * 10) / 10);
const at = (x, y) => `${n(x)} ${n(y)}`;
const turn = (degrees) => (degrees * Math.PI) / 180;
const polar = (r, degrees, cx = 50, cy = 50) => [cx + r * Math.cos(turn(degrees)), cy + r * Math.sin(turn(degrees))];
const line = (x1, y1, x2, y2) => `M${at(x1, y1)}L${at(x2, y2)}`;
const dot = (x, y, r) => `M${at(x - r, y)}a${n(r)} ${n(r)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2 * r)} 0Z`;
const oval = (x, y, rx, ry) => `M${at(x - rx, y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`;
const range = (count, make) => Array.from({ length: count }, (_, index) => make(index)).join("");
/** A smooth curve through points of a function, as one path. */
function curve(f, from, to, steps = 12) {
  const points = Array.from({ length: steps + 1 }, (_, i) => { const x = from + ((to - from) * i) / steps; return [x, f(x)]; });
  let path = `M${at(...points[0])}`;
  for (let i = 0; i < steps; i += 1) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(steps, i + 2)]];
    path += `C${at(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)} ${at(p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)} ${at(...p2)}`;
  }
  return path;
}
const head = (x, y, degrees, size) => { const [a, b] = [polar(size, degrees + 152, x, y), polar(size, degrees - 152, x, y)]; return `M${at(x, y)}L${at(...a)}L${at(...b)}Z`; };

// potential: every height a wave could still stand at, pinched where it cannot move.
const wave = (heights) => heights.map((a) => curve((x) => 50 + a * Math.sin(turn(((x + 22) * 180) / 92)), 6, 94, 10)).join("");
// wonder: an iris, part way open.
const iris = (blades, open) => range(blades, (k) => { const [p, q] = [polar(44, (360 / blades) * k), polar(open, (360 / blades) * k + 118)]; return `M${at(...p)}A40 40 0 0 1 ${at(...q)}`; })
  + range(blades, (k) => `${k ? "L" : "M"}${at(...polar(open, (360 / blades) * k + 118))}`) + "Z";
// action: a strike, and the arc it leaves.
const flight = (t) => [12 + 76 * t, 88 - 118 * t + 46 * t * t];
const thrown = (count, least, most) => range(count, (k) => { const t = 0.14 + (0.86 * k) / (count - 1); return dot(...flight(t), least + (most - least) * t); });
const struck = (count, near, far) => range(count, (k) => line(...polar(near, 100 + (170 / (count - 1)) * k, 14, 84), ...polar(far, 100 + (170 / (count - 1)) * k, 14, 84)));
const ARC = curve((x) => flight((x - 12) / 76)[1], 12, 96, 6);
// value: what settles out, bond by bond.
const bonds = (points, pairs) => pairs.map(([a, b]) => line(...points[a], ...points[b])).join("");
const HEX = [90, 150, 210, 270, 330, 30].map((d) => polar(41, d)).concat([[50, 50]]);
const LATTICE = [[50, 11], [71, 23], [82, 27], [89, 50], [82, 73], [71, 77], [50, 89], [29, 77], [18, 73], [11, 50], [18, 27], [29, 23], [50, 50], [29, 50], [71, 50]];
const LATTICE_BONDS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 0], [11, 1], [7, 5], [0, 13], [0, 14], [0, 12], [6, 13], [6, 14], [6, 12], [9, 11], [9, 7], [3, 1], [3, 5], [9, 3], [11, 12], [1, 12], [7, 12], [5, 12], [11, 13], [7, 13], [1, 14], [5, 14]];
// ground: a bowl, and the place everything in it comes to rest.
const bowls = (radii) => radii.map((r) => `M${at(50 - r, 10)}V48A${n(r)} ${n(r)} 0 0 0 ${at(50 + r, 48)}V10`).join("");
// ascension: loose stones, held up by the one at the top.
const arch = (joints) => `M8 94V50A42 42 0 0 1 92 50V94M28 94V50A22 22 0 0 1 72 50V94M8 94H28M72 94H92` + joints.map((d) => line(...polar(22, d), ...polar(42, d))).join("");
const KEYSTONE = (() => { const [a, b, c, d] = [polar(46, -79), polar(46, -101), polar(20, -104), polar(20, -76)]; return `M${at(...a)}L${at(...b)}L${at(...c)}L${at(...d)}Z`; })();
// vibration: sand, gathered on the lines that stay still.
const petal = (degrees, long, wide) => { const p = (r, off) => { const [x, y] = polar(r, degrees); return [x - off * Math.sin(turn(degrees)), y + off * Math.cos(turn(degrees))]; }; return `M50 50C${at(...p(long * 0.36, wide))} ${at(...p(long * 0.68, wide))} ${at(...p(long, 0))}C${at(...p(long * 0.68, -wide))} ${at(...p(long * 0.36, -wide))} 50 50Z`; };
const petals = (degrees, long, wide) => degrees.map((d) => petal(d, long, wide)).join("");
const drop = (degrees, near, far, wide) => { const p = (r, off) => { const [x, y] = polar(r, degrees); return [x - off * Math.sin(turn(degrees)), y + off * Math.cos(turn(degrees))]; }; return `M${at(...p(near, 0))}C${at(...p(near + (far - near) * 0.5, wide))} ${at(...p(far, wide * 1.15))} ${at(...p(far, 0))}C${at(...p(far, -wide * 1.15))} ${at(...p(near + (far - near) * 0.5, -wide))} ${at(...p(near, 0))}Z`; };
const DIAGONALS = [45, 135, 225, 315];
// perspective: every line of sight, back to where someone is standing.
const rays = (count, near) => range(count, (k) => line(...polar(near, (360 / count) * k), ...polar(k % 2 ? 40 : 46, (360 / count) * k)));
// configuration: two axes, and the one point that does not move.
const axes = (ticks) => `M50 7V93M7 50H93` + ticks.map((t) => [[50 + t, 0], [50 - t, 0], [0, 50 + t], [0, 50 - t]].map(([x, y]) => (y ? line(47, y, 53, y) : line(x, 47, x, 53))).join("")).join("");
const HEADS = head(50, 5, -90, 7) + head(50, 95, 90, 7) + head(5, 50, 180, 7) + head(95, 50, 0, 7);
// measure: how steeply, line by line.
const hill = (x, center, width) => Math.exp(-(((x - center) / width) ** 2));
const contours = (count, gap) => range(count, (k) => { const up = (k + 1) / count; return curve((x) => 93 - k * gap - 30 * up * hill(x, 62, 19) - 10 * up * hill(x, 22, 15), 5, 95, 12); });
// substrate: the grain, and how it goes round what it carries.
const grain = (count, gap) => range(count, (k) => { const y = 50 + (k - (count - 1) / 2) * gap; const side = y < 44 ? -1 : 1; const far = Math.abs(y - 44); return curve((x) => y + side * 17 * Math.exp(-far / 20) * hill(x, 38, 21) + 5 * Math.sin(turn(x * 3 + 20)), 5, 95, 12); });

export const FIGURES = Object.freeze({
  potential: { seal: wave([-30, -10, 10, 30]), full: wave([-30, -26, -22, -18, -14, -10, -6, -2, 2, 6, 10, 14, 18, 22, 26, 30]) },
  wonder: { seal: dot(50, 50, 44) + iris(6, 13), full: dot(50, 50, 44) + iris(9, 13) + dot(50, 50, 47) },
  action: { seal: ARC, full: ARC + struck(7, 5, 12) + "M6 94H94", solid: thrown(4, 3, 13), solidFull: thrown(8, 1.5, 6.4) },
  value: { seal: bonds(HEX, [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 0], [6, 1], [6, 2], [6, 3], [6, 4], [6, 5]]), full: bonds(LATTICE, LATTICE_BONDS), solid: HEX.map(([x, y]) => dot(x, y, 5)).join(""), solidFull: LATTICE.map(([x, y]) => dot(x, y, 2.6)).join("") },
  ground: { seal: bowls([40, 26, 12]), full: bowls([40, 36.5, 33, 29.5, 26, 22.5, 19, 15.5, 12, 8.5, 5]), solid: dot(50, 81, 7) },
  ascension: { seal: arch([-30, -150]), full: arch([0, -20, -40, -58, -122, -140, -160, 180]) + "M8 72H28M72 72H92", solid: KEYSTONE },
  vibration: { seal: petals([0, 90, 180, 270], 45, 17), full: petals([0, 90, 180, 270], 46, 15) + DIAGONALS.map((d) => drop(d, 6, 60, 15) + drop(d, 18, 54, 9.5) + drop(d, 30, 48, 4.5)).join("") },
  perspective: { seal: rays(16, 16), full: rays(56, 11), solid: dot(50, 50, 8) },
  subject: { seal: oval(34, 50, 25, 38) + oval(66, 50, 25, 38), full: oval(31, 50, 21, 38) + oval(69, 50, 21, 38) + "M31 50L50 35L69 50L50 65Z" + dot(31, 50, 2.4) + dot(69, 50, 2.4), solid: "M50 20.8A25 38 0 0 1 50 79.2A25 38 0 0 1 50 20.8Z", solidFull: "M50 33.6A21 38 0 0 1 50 66.4A21 38 0 0 1 50 33.6Z" },
  configuration: { seal: axes([22]), full: axes([10, 18, 26, 34]), solid: HEADS + dot(50, 50, 7) },
  measure: { seal: contours(5, 12), full: contours(15, 4) },
  substrate: { seal: grain(4, 21) + oval(38, 44, 7, 5), full: grain(14, 6.6) + oval(38, 44, 12, 7) + oval(38, 44, 7.5, 4.2) + oval(38, 44, 3.4, 1.8) },
});

/** A figure as markup. The full one is for a mark standing on its own. */
export function figureSvg(type, { full = false, size = 24, stroke = full ? 1.2 : 1.7 } = {}) {
  const figure = FIGURES[type];
  if (!figure) return "";
  const solid = full ? figure.solidFull ?? figure.solid : figure.solid;
  return `<svg class="mark-figure" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false"><path d="${full ? figure.full : figure.seal}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${solid ? `<path d="${solid}" fill="currentColor"/>` : ""}</svg>`;
}
