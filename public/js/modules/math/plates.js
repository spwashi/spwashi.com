/**
 * modules/math/plates.js
 * --------------------------------------------------------------------------
 * The math labs' drawings, as text. Each one takes a lab's state and returns
 * what goes inside its <svg>. Nothing here touches the page, so the same
 * drawing serves twice: the HTML carries it at rest, before any script runs,
 * and diagrams.js draws it again when a control moves.
 *
 * After changing a drawing: node scripts/math-plates.mjs --write
 *
 * Classes and colours belong to public/css/systems/figure-plates.css.
 * Everything is drawn 360 units wide, so its words read near 12px on a phone.
 */

const TAU = Math.PI * 2;
const VOICES_FILE = '/public/images/plates/voices.svg';

/* ── the pencil ─────────────────────────────────────────────────────────── */

const n = (value) => Number(value.toFixed(1));
const at = ([x, y]) => `${n(x)} ${n(y)}`;
const line = (points) => (points.length ? `M${points.map(at).join('L')}` : '');
const loop = (points) => `${line(points)}Z`;
const span = (from, to, parts) => Array.from({ length: parts + 1 }, (_, i) => from + (((to - from) * i) / parts));
const count = (total) => Array.from({ length: total }, (_, i) => i);

const weight = (px) => ` style="--plate-weight:${px}px"`;
const path = (kind, d, more = '') => `<path class="${kind}" d="${d}"${more}/>`;
const bead = (kind, [x, y], r, more = '') => `<circle class="${kind}" cx="${n(x)}" cy="${n(y)}" r="${r}"${more}/>`;
const word = (text, [x, y], anchor = 'middle', size = 13) => (
  `<text class="plate-word" x="${n(x)}" y="${n(y)}" text-anchor="${anchor}"${size === 13 ? '' : ` style="font-size:${size}px"`}>${text}</text>`
);

/** Where a path has got to: a point set on its end, facing the way it was going. */
const arrival = (points) => {
  const [end, before] = [points[points.length - 1], points[Math.max(0, points.length - 3)]];
  const far = Math.hypot(end[0] - before[0], end[1] - before[1]);
  if (!far) return '';
  const [ux, uy] = [(end[0] - before[0]) / far, (end[1] - before[1]) / far];
  const point = loop([[end[0] + (ux * 9), end[1] + (uy * 9)], [end[0] - (uy * 7), end[1] + (ux * 7)], [end[0] + (uy * 7), end[1] - (ux * 7)]]);
  return `<path d="${point}" fill="var(--plate-warm)" stroke="var(--plate-ink)" stroke-width="1.6"/>`;
};

/** A word on its own ground, for when lines have to pass behind it. */
const tab = (text, [x, y]) => {
  const width = (text.length * 7.9) + 12;
  return `<rect x="${n(x - (width / 2))}" y="${n(y - 10)}" width="${n(width)}" height="20" rx="2" fill="var(--plate-deep)"/>${word(text, [x, y + 4.6])}`;
};

const pane = (id, left, top, right, bottom) => (
  `<clipPath id="${id}"><path d="M${left} ${top}H${right}V${bottom}H${left}Z"/></clipPath>`
);
const seenThrough = (id, body) => `<g clip-path="url(#${id})">${body}</g>`;

/* ── the mathematics the drawings and the readouts share ────────────────── */

export const curve = Object.freeze({
  from: -5,
  to: 5,
  height: (x) => 2 + (0.22 * x * x) + (0.45 * x) + (0.7 * Math.sin(0.8 * x)),
  slope: (x) => (0.44 * x) + 0.45 + (0.56 * Math.cos(0.8 * x)),
  area(x) {
    const xs = span(curve.from, x, 180);
    return xs.slice(1).reduce((sum, right, i) => sum + ((curve.height(xs[i]) + curve.height(right)) * 0.5 * (right - xs[i])), 0);
  },
});

export const surface = Object.freeze({
  height: (x, y) => (0.28 * x * x) - (0.22 * y * y) + (0.75 * Math.sin(x + (0.5 * y))),
  alongX: (x, y) => (0.56 * x) + (0.75 * Math.cos(x + (0.5 * y))),
  alongY: (x, y) => (-0.44 * y) + (0.375 * Math.cos(x + (0.5 * y))),
});

export const slopeAt = (x, y) => x - y;
export const solution = (x, y0) => x - 1 + ((y0 + 1) * Math.exp(-x));

export const flowAt = (type, x, y) => ({
  vortex: { dx: -y, dy: x, div: 0, curl: 2 },
  source: { dx: x, dy: y, div: 2, curl: 0 },
  sink: { dx: -x, dy: -y, div: -2, curl: 0 },
}[type] || { dx: x, dy: -y, div: 0, curl: 0 });

export function traceFlow({ type, x, y, h, steps }) {
  const trail = [[x, y]];
  for (let i = 0; i < steps; i += 1) {
    const [px, py] = trail[trail.length - 1];
    const flow = flowAt(type, px, py);
    const next = [px + (h * flow.dx), py + (h * flow.dy)];
    if (Math.abs(next[0]) > 4 || Math.abs(next[1]) > 3.5) break;
    trail.push(next);
  }
  return trail;
}

export const CAPACITY = 4;
export const growth = (t, y0) => {
  const e = Math.exp(t);
  return (CAPACITY * y0 * e) / (CAPACITY + (y0 * (e - 1)));
};

/** Euler's steps along the same growth. `diverged` says the steps blew up. */
export function stepGrowth({ h, y0, until = 6 }) {
  const steps = [[0, y0]];
  let [t, y] = steps[0];
  while (t < until) {
    const dt = Math.min(h, until - t);
    y += dt * y * (1 - (y / CAPACITY));
    t += dt;
    if (!Number.isFinite(y) || y > 20 || y < -10) return { steps, diverged: true };
    steps.push([t, y]);
  }
  return { steps, diverged: false };
}

export function choose(total, k) {
  if (k < 0 || k > total) return 0;
  return Math.round(count(Math.min(k, total - k)).reduce((product, i) => (product * (total - i)) / (i + 1), 1));
}

/* ── the plates ─────────────────────────────────────────────────────────── */

/** Every mark i sends a line to multiplier × i. A hollow mark is never landed on. */
function modClock({ modulus, multiplier }) {
  const rim = (step, r = 112) => {
    const turn = ((step / modulus) * TAU) - (Math.PI / 2);
    return [180 + (Math.cos(turn) * r), 150 + (Math.sin(turn) * r)];
  };
  const marks = count(modulus);
  const landed = new Set(marks.map((i) => (i * multiplier) % modulus));
  return [
    '<!-- the same rule applied all the way round, between the marks -->',
    path('plate-hair', count(120).map((i) => (i / 120) * modulus).map((t) => line([rim(t), rim(t * multiplier)])).join(''), ' opacity=".42"'),
    bead('plate-line', [180, 150], 112),
    path('plate-line plate-warm', marks.map((i) => line([rim(i), rim((i * multiplier) % modulus)])).join('')),
    ...marks.map((i) => (landed.has(i)
      ? bead('plate-bead', rim(i), 4.8)
      : `<circle cx="${n(rim(i)[0])}" cy="${n(rim(i)[1])}" r="4.4" fill="var(--plate-ground)" stroke="var(--plate-hair)" stroke-width="1.4"/>`)),
    ...marks.map((i) => word(i, [rim(i, 130)[0], rim(i, 130)[1] + 4.6])),
  ];
}

/** The radius throws one shadow along each axis: cosine across, sine up. */
function unitCircle({ degrees }) {
  const [cx, cy, r] = [180, 146, 108];
  const onCircle = (deg, reach = r) => [cx + (Math.cos((deg / 360) * TAU) * reach), cy - (Math.sin((deg / 360) * TAU) * reach)];
  const [px, py] = onCircle(degrees);
  const swept = span(0, degrees, Math.max(1, Math.round(degrees / 4))).map((deg) => onCircle(deg));
  const wide = Math.abs(px - cx) > 46;
  const tall = Math.abs(py - cy) > 34;
  return [
    path('plate-hair', count(72).map((i) => line([onCircle(i * 5, i % 9 ? 112 : 110), onCircle(i * 5, i % 9 ? 116 : 121)])).join('')),
    bead('plate-line', [cx, cy], r),
    path('plate-hair', swept.map(([x, y]) => `M${at([x, y])}V${cy}`).join('')),
    path('plate-face', loop([[cx, cy], [px, cy], [px, py]]), ' fill-opacity=".9"'),
    path('plate-line', `M46 ${cy}H314M${cx} 20V272`),
    path('plate-edge plate-dark', line([[cx, cy], [px, py]]), weight(5)),
    path('plate-edge plate-warm', `M${cx} ${cy}H${n(px)}`, weight(4)),
    path('plate-edge plate-cool', `M${n(px)} ${cy}V${n(py)}`, weight(4)),
    path('plate-edge', line([[cx, cy], [px, py]])),
    bead('plate-bead', [px, py], 6, ' stroke="var(--plate-ink)" stroke-width="1.4"'),
    wide ? tab('cos', [(cx + px) / 2, cy]) : '',
    tall ? tab('sin', [px, (cy + py) / 2]) : '',
    word('1', [326, cy + 4.6]), word('−1', [30, cy + 4.6]), word('1', [cx, 16], 'middle', 12), word('−1', [cx, 286], 'middle', 12),
  ];
}

/** One curve asked two questions: how steep is it here, and how much is behind it. */
function rateAndArea({ x }) {
  const px = (value) => 180 + (value * 31.6);
  const py = (value) => 192 - (value * 18.8);
  const { from, to, height, slope } = curve;
  const drawn = span(from, to, 60).map((v) => [px(v), py(height(v))]);
  const swept = span(from, x, 30).map((v) => [px(v), py(height(v))]);
  const reach = [Math.max(from, x - 1.7), Math.min(to, x + 1.7)];
  const tangent = reach.map((v) => [px(v), py(height(x) + (slope(x) * (v - x)))]);
  const slats = [];
  for (let v = from; v <= x + 0.001; v += 0.2) slats.push(`M${n(px(v))} 192V${n(py(height(v)))}`);
  return [
    '<!-- what has gathered so far, one slat for every 0.2 -->',
    path('plate-face', `${line([[px(from), 192], ...swept, [px(x), 192]])}Z`),
    path('plate-hair plate-dark', slats.join('')),
    path('plate-line', `M14 192H346M180 206V22`),
    path('plate-edge', line(drawn)),
    '<!-- the rate right here -->',
    path('plate-edge plate-dark', line(tangent), weight(6)),
    path('plate-edge plate-warm', line(tangent), weight(3.4)),
    bead('plate-bead', [px(x), py(height(x))], 5.6, ' stroke="var(--plate-ink)" stroke-width="1.4"'),
    word('f(x)', [188, 32], 'start'), word('x', [338, 208], 'end'),
  ];
}

/** A square cut corner to corner. Each half is one of the two integrals. */
function byParts({ a }) {
  const [left, floor, side] = [44, 236, a * 32];
  const [right, top] = [left + side, floor - side];
  const cuts = span(0, side, Math.max(4, Math.round(a * 6))).slice(1, -1);
  return [
    path('plate-face', loop([[left, floor], [right, floor], [right, top]])),
    path('plate-shade', loop([[left, floor], [left, top], [right, top]])),
    '<!-- slices across x, then slices across the other way -->',
    path('plate-hair plate-dark', cuts.map((c) => `M${n(left + c)} ${floor}V${n(floor - c)}`).join('')),
    path('plate-hair', cuts.map((c) => `M${left} ${n(floor - c)}H${n(left + c)}`).join('')),
    path('plate-edge', line([[left, floor], [right, top]])),
    path('plate-line', `M${left} 24V${floor}H346`),
    path('plate-hair', `M${n(right - (side * 0.16))} ${n(floor - (side * 0.3))}L${n(right + 12)} ${n(floor - 16)}`),
    word('area under', [right + 16, floor - 26], 'start', 12), word('y = x', [right + 16, floor - 9], 'start', 12),
    word('matching triangle', [left + 8, Math.min(top - 8, floor - 50)], 'start', 12),
    word('a', [right, floor + 18]), word('a', [left - 13, top + 9]),
  ];
}

/** The surface as ridges, back to front, each one hiding what stands behind it. */
function slices({ x, y }) {
  const { height, alongX, alongY } = surface;
  const spot = (gx, gy, z = height(gx, gy)) => [180 + (gx * 54) + (gy * 11), 136 + (gy * 27) - (z * 21)];
  const across = span(-2.5, 2.5, 16);
  const ridges = span(-2.5, 2.5, 22).map((gy) => {
    const crest = across.map((gx) => spot(gx, gy));
    return `<path d="${line(crest)}V256H${n(crest[0][0])}Z" fill="var(--plate-rim)"/>${path('plate-hair', line(crest))}`;
  });
  const z = height(x, y);
  const lean = (dx, dy, rate) => [spot(x - dx, y - dy, z - (0.7 * rate)), spot(x + dx, y + dy, z + (0.7 * rate))];
  return [
    ...ridges,
    path('plate-line plate-warm', line(across.map((gx) => spot(gx, y))), weight(2.6)),
    path('plate-line plate-cool', line(across.map((gy) => spot(x, gy))), weight(2.6)),
    path('plate-edge plate-warm', line(lean(0.7, 0, alongX(x, y))), weight(5)),
    path('plate-edge plate-cool', line(lean(0, 0.7, alongY(x, y))), weight(5)),
    bead('plate-bead', spot(x, y), 5.6, ' stroke="var(--plate-ink)" stroke-width="1.4"'),
  ];
}

/** Short strokes say which way a curve would go; one starting height picks a curve.
    The page names these colours: blue strokes, a teal curve, amber dashes. */
function slopeField({ y0 }) {
  const px = (value) => 180 + (value * 40);
  const py = (value) => 126 - (value * 34);
  const strokes = span(-4, 4, 20).flatMap((x) => span(-3, 3, 15).map((y) => {
    const lean = Math.atan(slopeAt(x, y));
    const [dx, dy] = [Math.cos(lean) * 5, Math.sin(lean) * 5];
    return line([[px(x) - dx, py(y) + dy], [px(x) + dx, py(y) - dy]]);
  }));
  const xs = span(-4, 4, 48);
  const member = (start) => line(xs.map((x) => [px(x), Math.max(-60, Math.min(330, py(solution(x, start))))]));
  const euler = [0.1, -0.1].map((step) => {
    const walk = [[0, y0]];
    for (let i = 0; i < 40; i += 1) {
      const [x, y] = walk[i];
      walk.push([x + step, y + (step * slopeAt(x, y))]);
    }
    return line(walk.filter(([, y]) => Math.abs(y) < 4).map(([x, y]) => [px(x), py(y)]));
  });
  return [
    pane('slope-window', 12, 14, 348, 240),
    seenThrough('slope-window', [
      path('plate-line plate-blue', strokes.join('')),
      path('plate-hair plate-teal', [-5, -3, -2, -1.4, -1, -0.6, 0, 1, 3].map(member).join(''), ' opacity=".34"'),
      path('plate-edge plate-dark', member(y0), weight(7)),
      path('plate-edge plate-teal', member(y0), weight(4.4)),
      `<path class="plate-warm" d="${euler.join('')}" fill="none" stroke="var(--plate-pen)" stroke-width="2.2" stroke-dasharray="7 5"/>`,
    ].join('')),
    path('plate-hair', `M12 126H348M180 14V240`, ' opacity=".7"'),
    bead('plate-bead', [180, py(y0)], 6, ' stroke="var(--plate-ink)" stroke-width="1.6"'),
    tab('y', [180, 25]), tab('x', [336, 126]),
  ];
}

/** Darts for the local push, faint lines for the flow, dashes for the path Euler steps out. */
function vectorField({ type, x, y, h, steps }) {
  const px = (value) => 180 + (value * 54);
  const py = (value) => 146 - (value * 54);
  const streams = {
    vortex: () => span(0.5, 4, 14).map((r) => `M${n(px(-r))} 146a${n(r * 54)} ${n(r * 54)} 0 1 0 ${n(r * 108)} 0a${n(r * 54)} ${n(r * 54)} 0 1 0 ${n(r * -108)} 0`),
    saddle: () => [0.2, 0.6, 1.2, 2, 3.2, 4.8].flatMap((c) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([sx, sy]) => (
      line(span(-1.5, 1.5, 12).map((k) => [px(sx * Math.sqrt(c) * Math.exp(k)), py(sy * Math.sqrt(c) * Math.exp(-k))]))))),
  }[type] || (() => count(32).map((i) => line([0.2, 4.2].map((r) => [px(Math.cos((i / 32) * TAU) * r), py(Math.sin((i / 32) * TAU) * r)]))));
  const darts = span(-2.5, 2.5, 10).flatMap((gx) => span(-2, 2, 8).map((gy) => {
    const flow = flowAt(type, gx, gy);
    const size = Math.hypot(flow.dx, flow.dy);
    if (size < 0.01) return '';
    const [ux, uy] = [flow.dx / size, -flow.dy / size];
    const [mx, my] = [px(gx), py(gy)];
    return loop([[mx + (ux * 9), my + (uy * 9)], [mx - (ux * 8) - (uy * 3.4), my - (uy * 8) + (ux * 3.4)], [mx - (ux * 8) + (uy * 3.4), my - (uy * 8) - (ux * 3.4)]]);
  }));
  const trail = traceFlow({ type, x, y, h, steps }).map(([tx, ty]) => [px(tx), py(ty)]);
  return [
    pane('flow-window', 10, 10, 350, 282),
    seenThrough('flow-window', [
      path('plate-hair', streams().join(''), ' opacity=".5"'),
      path('plate-line', 'M10 146H350M180 10V282', ' opacity=".6"'),
      `<path d="${darts.join('')}" fill="var(--plate-hair)"/>`,
      path('plate-edge plate-dark', line(trail), weight(7)),
      `<path class="plate-warm" d="${line(trail)}" fill="none" stroke="var(--plate-pen)" stroke-width="3" stroke-dasharray="8 5"/>`,
      arrival(trail),
    ].join('')),
    bead('plate-bead', trail[0], 6.6, ' stroke="var(--plate-ink)" stroke-width="1.8"'),
    tab('y', [180, 21]), tab('x', [334, 146]),
  ];
}

/** The true curve in green, Euler's steps in dashed yellow, and the gap between them. */
function stepping({ h, y0 }) {
  const px = (t) => 58 + (t * 48);
  const py = (y) => 212 - (y * 37);
  const { steps } = stepGrowth({ h, y0 });
  const exact = span(0, 6, 48).map((t) => [px(t), py(growth(t, y0))]);
  const gap = span(0, steps[steps.length - 1][0], 72).map((t) => {
    const i = Math.max(1, steps.findIndex(([end]) => end >= t));
    const [[t0, a], [t1, b]] = [steps[i - 1], steps[i] || steps[i - 1]];
    return `M${n(px(t))} ${n(py(growth(t, y0)))}V${n(py(t1 === t0 ? a : a + (((b - a) * (t - t0)) / (t1 - t0))))}`;
  });
  return [
    pane('step-window', 58, 14, 346, 212),
    path('plate-line', `M52 ${n(py(CAPACITY))}H346`, ' opacity=".7"'),
    seenThrough('step-window', [
      path('plate-hair', gap.join('')),
      path('plate-edge', line(exact), weight(3.4)),
      `<path d="${line(steps.map(([t, y]) => [px(t), py(y)]))}" fill="none" stroke="var(--plate-bead)" stroke-width="2.6" stroke-dasharray="7 5"/>`,
      ...steps.map(([t, y]) => bead('plate-bead', [px(t), py(y)], 4, ' stroke="var(--plate-deep)" stroke-width="1.4"')),
    ].join('')),
    path('plate-line', 'M58 14V212H346'),
    word('K = 4', [48, py(CAPACITY) + 4.6], 'end'), word('t', [340, 230], 'end'), word('y', [48, 24], 'end'),
  ];
}

/** Every line is as thick as the number of routes that use it. Two routes are drawn. */
function latticePaths({ right, up }) {
  const cell = Math.min(62, 222 / Math.max(right, up));
  const [left, floor] = [196 - ((right * cell) / 2), 134 + ((up * cell) / 2)];
  const spot = ([x, y]) => [left + (x * cell), floor - (y * cell)];
  const total = choose(right + up, right);
  const through = (x, y, nx, ny) => choose(x + y, x) * choose(right + up - nx - ny, right - nx);
  const roads = new Map();
  for (const x of count(right + 1)) {
    for (const y of count(up + 1)) {
      for (const [nx, ny] of [[x + 1, y], [x, y + 1]]) {
        if (nx > right || ny > up) continue;
        const width = (1 + (9 * ((through(x, y, nx, ny) / total) ** 0.8))).toFixed(1);
        roads.set(width, (roads.get(width) || '') + line([spot([x, y]), spot([nx, ny])]));
      }
    }
  }
  const eastThenNorth = [[0, 0], [right, 0], [right, up]];
  const woven = [[0, 0]];
  for (let [x, y] = [0, 0]; x < right || y < up;) {
    if (x < right && (y === up || x <= y)) x += 1; else y += 1;
    woven.push([x, y]);
  }
  return [
    `<g fill="none" stroke="var(--plate-shade)" stroke-linecap="round">${[...roads].map(([width, d]) => `<path stroke-width="${width}" d="${d}"/>`).join('')}</g>`,
    path('plate-edge plate-warm', line(eastThenNorth.map(spot)), weight(3.4)),
    path('plate-edge plate-cool', line(woven.map(spot)), weight(3.4)),
    bead('plate-bead', spot([0, 0]), 5.4), bead('plate-bead', spot([right, up]), 5.4),
    word(`${right} east`, [left + ((right * cell) / 2), floor + 24]),
    word(`${up} north`, [left - 14, floor - ((up * cell) / 2) + 4.6], 'end'),
  ];
}

export const VOICES = Object.freeze({
  boon: { gloss: 'invite', spot: [82, 84], name: [82, 28] },
  bane: { gloss: 'limit', spot: [278, 84], name: [278, 28] },
  bone: { gloss: 'hold', spot: [180, 153], name: [180, 210] },
  bonk: { gloss: 'hit', spot: [278, 222], name: [278, 286] },
  honk: { gloss: 'signal', spot: [82, 222], name: [82, 286] },
});

/** Five voices. An arrow runs from the first chosen to the second; a ring holds one. */
function voices({ first, second }) {
  const [from, to] = [VOICES[first].spot, VOICES[second].spot];
  const [cx, cy] = VOICES.bone.spot;
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const far = Math.hypot(dx, dy) || 1;
  const crossesBone = ![first, second].includes('bone') && Math.abs(((cx - from[0]) * dy) - ((cy - from[1]) * dx)) / far < 40;
  // Bone's name sits under it, so a line across the middle goes over the top, whichever way it runs.
  const bend = crossesBone ? 92 * -Math.sign(dx) : 0;
  const middle = [((from[0] + to[0]) / 2) - ((dy / far) * bend), ((from[1] + to[1]) / 2) + ((dx / far) * bend)];
  const toward = (a, b, reach) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [a[0] + (((b[0] - a[0]) / d) * reach), a[1] + (((b[1] - a[1]) / d) * reach)]; };
  const [start, end] = [toward(from, middle, 46), toward(to, middle, 50)];
  const arrow = first === second ? '' : [
    `<path d="M${at(start)}Q${at(middle)} ${at(end)}" fill="none" stroke="var(--plate-deep)" stroke-width="6"/>`,
    `<path d="M${at(start)}Q${at(middle)} ${at(end)}" fill="none" stroke="var(--plate-warm)" stroke-width="3"/>`,
    arrival([middle, middle, end]),
  ].join('');
  return [
    path('plate-hair', Object.entries(VOICES).filter(([id]) => id !== 'bone').map(([, { spot }]) => line([spot, [cx, cy]])).join(''), ' opacity=".6"'),
    ...Object.entries(VOICES).map(([id, { spot, name }]) => {
      const chosen = id === first || id === second;
      return `<g${chosen ? '' : ' opacity=".4"'}><use href="${VOICES_FILE}#${id}" x="${spot[0] - 50}" y="${spot[1] - 50}" width="100" height="100"/></g>${word(id, name)}`;
    }),
    first === second ? `<circle cx="${from[0]}" cy="${from[1]}" r="49" fill="none" stroke="var(--plate-warm)" stroke-width="3"/>` : arrow,
  ];
}

/* ── what each lab shows at rest ────────────────────────────────────────── */

export const PLATES = Object.freeze({
  'mod-clock': { ground: 'binding', height: 300, draw: modClock, rest: { modulus: 12, multiplier: 5 } },
  'trig-unit-circle': { ground: 'projection', height: 292, draw: unitCircle, rest: { degrees: 45 } },
  'calculus-relationships': { ground: 'integration', height: 218, draw: rateAndArea, rest: { x: 0 } },
  'integration-by-parts': { ground: 'integration', height: 264, draw: byParts, rest: { a: 4 } },
  'partial-derivatives': { ground: 'perspective', height: 262, draw: slices, rest: { x: 0, y: 0 } },
  'diff-eq-slope-field': { ground: 'potential', height: 254, draw: slopeField, rest: { y0: 0 } },
  'vector-field-lab': { ground: 'wonder', height: 292, draw: vectorField, rest: { type: 'vortex', x: 1, y: 1, h: 0.05, steps: 40 } },
  'numerical-stepping-lab': { ground: 'potential', height: 240, draw: stepping, rest: { h: 0.5, y0: 0.5 } },
  'lattice-paths': { ground: 'potential', height: 290, draw: latticePaths, rest: { right: 3, up: 3 } },
  'boonhonk-count': { ground: 'ground', height: 300, draw: voices, rest: { first: 'boon', second: 'honk' } },
});

export const drawPlate = (name, state = PLATES[name].rest) => PLATES[name].draw(state).filter(Boolean).join('\n');
