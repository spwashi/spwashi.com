/**
 * render-cuts.mjs — the arithmetic of cutting a render into parts a page can use.
 *
 * Pure functions over { w, h, px } where px is a Float32Array of RGB in 0..1
 * (alpha travels beside it as its own plane). Nothing here reads a file, so the
 * tests can hand it a small picture and check the answer. scripts/cut-render.mjs
 * does the reading and writing.
 *
 *   even(pic)            take the slow light out, so the page can supply its own
 *   evenMiddle(pic)      the same, for the plain middle of a painted frame
 *   joinX / joinY(pic)   lay one edge over the other and cut where they agree
 *   tile(pic)            both joins: the picture meets itself on every side
 *   grow(pic, from, to)  a painted frame in three: a head, a stretch that repeats, a foot
 *   lift(pic, opts)      part the figures from a plain ground: an alpha plane
 *   pieces(alpha)        the separate figures in that plane, as boxes
 *   pigments(pic, n)     the n colors the picture is mostly made of
 */

export const blank = (w, h) => ({ w, h, px: new Float32Array(w * h * 3) });

export const crop = (pic, x0, y0, w, h) => {
  const out = blank(w, h);
  for (let y = 0; y < h; y += 1) {
    const from = ((y0 + y) * pic.w + x0) * 3;
    out.px.set(pic.px.subarray(from, from + w * 3), y * w * 3);
  }
  return out;
};

export const place = (into, part, x0, y0) => {
  for (let y = 0; y < part.h; y += 1) {
    into.px.set(part.px.subarray(y * part.w * 3, (y + 1) * part.w * 3), ((y0 + y) * into.w + x0) * 3);
  }
  return into;
};

const turn = (pic) => {
  const out = blank(pic.h, pic.w);
  for (let y = 0; y < pic.h; y += 1) for (let x = 0; x < pic.w; x += 1) {
    const a = (y * pic.w + x) * 3, b = (x * pic.h + y) * 3;
    out.px[b] = pic.px[a]; out.px[b + 1] = pic.px[a + 1]; out.px[b + 2] = pic.px[a + 2];
  }
  return out;
};

/** One pass of a box blur along x, wrapping at the edges. Three passes read as a soft lens. */
const smear = (src, w, h, r) => {
  const out = new Float32Array(src.length);
  const n = 2 * r + 1;
  for (let y = 0; y < h; y += 1) for (let c = 0; c < 3; c += 1) {
    const at = (x) => src[(y * w + ((x % w) + w) % w) * 3 + c];
    let sum = 0;
    for (let x = -r; x <= r; x += 1) sum += at(x);
    for (let x = 0; x < w; x += 1) { out[(y * w + x) * 3 + c] = sum / n; sum += at(x + r + 1) - at(x - r); }
  }
  return out;
};

export const blur = (pic, r) => {
  let p = pic;
  for (let i = 0; i < 2; i += 1) {
    p = turn({ w: p.w, h: p.h, px: smear(p.px, p.w, p.h, r) });
    p = turn({ w: p.w, h: p.h, px: smear(p.px, p.w, p.h, r) });
  }
  return p;
};

/** Take out the slow change of light and color across the picture. `keep` leaves some of it in. */
export const even = (pic, keep = 0.15, reach = 0.22) => {
  const slow = blur(pic, Math.max(2, Math.round(Math.min(pic.w, pic.h) * reach)));
  const mean = [0, 0, 0];
  for (let i = 0; i < pic.px.length; i += 1) mean[i % 3] += pic.px[i];
  const count = pic.w * pic.h;
  const out = blank(pic.w, pic.h);
  for (let i = 0; i < pic.px.length; i += 1) {
    const m = mean[i % 3] / count;
    out.px[i] = Math.min(1, Math.max(0, pic.px[i] - (slow.px[i] - m) * (1 - keep)));
  }
  return out;
};

/** Even only the plain middle of a painted frame, fading to nothing at its ornament. `rim` is that ornament's share of each side. */
export const evenMiddle = (pic, rim = 0.12) => {
  const flat = even(pic, 0.06, 0.16), out = blank(pic.w, pic.h);
  const ramp = (v) => { const t = Math.min(1, Math.max(0, (Math.min(v, 1 - v) - rim * 0.55) / (rim * 0.6))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < pic.h; y += 1) for (let x = 0; x < pic.w; x += 1) {
    const m = ramp(x / pic.w) * ramp(y / pic.h), i = (y * pic.w + x) * 3;
    for (let c = 0; c < 3; c += 1) out.px[i + c] = pic.px[i + c] * (1 - m) + flat.px[i + c] * m;
  }
  return out;
};

/**
 * The cheapest way down a strip of differences, moving at most one column a row.
 * `loop` asks that it start and end in the same column, so a join that wraps
 * around the other way does not show a step.
 */
export const cheapestPath = (cost, w, h, loop = false) => {
  const walk = (start) => {
    const sum = new Float32Array(w * h).fill(Infinity), back = new Int8Array(w * h);
    for (let x = 0; x < w; x += 1) sum[x] = start === null || x === start ? cost[x] : Infinity;
    for (let y = 1; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      let best = Infinity, step = 0;
      for (let d = -1; d <= 1; d += 1) {
        const p = x + d;
        if (p >= 0 && p < w && sum[(y - 1) * w + p] < best) { best = sum[(y - 1) * w + p]; step = d; }
      }
      sum[y * w + x] = best + cost[y * w + x]; back[y * w + x] = step;
    }
    let end = 0, total = Infinity;
    for (let x = 0; x < w; x += 1) {
      const far = start === null || Math.abs(x - start) <= 1;
      if (far && sum[(h - 1) * w + x] < total) { total = sum[(h - 1) * w + x]; end = x; }
    }
    const path = new Int32Array(h);
    for (let y = h - 1, x = end; y >= 0; y -= 1) { path[y] = x; x += back[y * w + x]; }
    return { path, total };
  };
  if (!loop) return walk(null).path;
  let best = null;
  const tries = Math.min(12, w - 2);
  for (let i = 1; i <= tries; i += 1) {
    const got = walk(Math.round((i * (w - 1)) / (tries + 1)));
    if (!best || got.total < best.total) best = got;
  }
  return best.path;
};

/** Make the left edge continue the right one: overlap them, cut along the path where they differ least. */
export const joinX = (pic, share = 0.24, { feather = 3, loop = false } = {}) => {
  const ov = Math.max(4, Math.round(pic.w * share)), W = pic.w - ov;
  const cost = new Float32Array(ov * pic.h);
  for (let y = 0; y < pic.h; y += 1) for (let x = 0; x < ov; x += 1) {
    const a = (y * pic.w + x) * 3, b = (y * pic.w + W + x) * 3;
    let e = 0;
    for (let c = 0; c < 3; c += 1) e += (pic.px[a + c] - pic.px[b + c]) ** 2;
    const rim = Math.min(x, ov - 1 - x) < feather + 1 ? 1 : 0; // never cut on the rim: the feather needs room
    cost[y * ov + x] = e + rim;
  }
  const path = cheapestPath(cost, ov, pic.h, loop);
  const out = crop(pic, 0, 0, W, pic.h);
  for (let y = 0; y < pic.h; y += 1) for (let x = 0; x < ov && x < W; x += 1) {
    const t = Math.min(1, Math.max(0, (x - path[y] + feather) / (2 * feather)));
    if (t >= 1) continue;
    const a = (y * pic.w + x) * 3, b = (y * pic.w + W + x) * 3, o = (y * W + x) * 3;
    for (let c = 0; c < 3; c += 1) out.px[o + c] = pic.px[b + c] * (1 - t) + pic.px[a + c] * t;
  }
  return out;
};

export const joinY = (pic, share, opts) => turn(joinX(turn(pic), share, opts));

export const tile = (pic, share = 0.24, opts = {}) => joinY(joinX(pic, share, opts), share, { ...opts, loop: true });

/** How visible the join is: the step across the wrap, over the ordinary step between neighbours. 1 is invisible. */
export const seam = (pic) => {
  const step = (x0, x1) => {
    let s = 0;
    for (let y = 0; y < pic.h; y += 1) for (let c = 0; c < 3; c += 1) s += Math.abs(pic.px[(y * pic.w + x0) * 3 + c] - pic.px[(y * pic.w + x1) * 3 + c]);
    return s;
  };
  let inside = 0;
  for (let x = 0; x + 1 < pic.w; x += 1) inside += step(x, x + 1);
  return step(pic.w - 1, 0) / (inside / (pic.w - 1) || 1e-6);
};

/**
 * Cut a painted frame in three so it can stand any height: a head, a stretch that
 * repeats, and a foot. All three run the full width, so nothing has to match
 * sideways; the page scales them together to the width it has.
 *
 * `from` and `to` are rows in the plain part of the sides. The stretch is what lies
 * between them, ended so that it runs back into its own beginning, and the foot
 * begins the way the stretch does. Head, stretch and foot therefore meet in every
 * order: a taller frame has more root in it, where a stretched one would smear.
 */
export const grow = (pic, from, to, share = 0.34) => {
  const ov = Math.max(6, Math.round((to - from) * share)), feather = 3, side = turn(pic), h = pic.h, w = pic.w;
  const band = (row) => { const cost = new Float32Array(ov * w); return { cost, at: (x, k, c) => side.px[(x * h + row + k) * 3 + c] }; };
  // Two passages: the end of the stretch into the rows above `from`, and `from` into the rows below `to`.
  const pass = (first, then) => {
    const A = band(first), B = band(then), cost = A.cost;
    for (let x = 0; x < w; x += 1) for (let k = 0; k < ov; k += 1) {
      let e = Math.min(k, ov - 1 - k) < feather + 1 ? 1 : 0;
      for (let c = 0; c < 3; c += 1) e += (A.at(x, k, c) - B.at(x, k, c)) ** 2;
      cost[x * ov + k] = e;
    }
    const path = cheapestPath(cost, ov, w), out = blank(ov, w);
    for (let x = 0; x < w; x += 1) for (let k = 0; k < ov; k += 1) {
      const t = Math.min(1, Math.max(0, (k - path[x] + feather) / (2 * feather)));
      for (let c = 0; c < 3; c += 1) out.px[(x * ov + k) * 3 + c] = A.at(x, k, c) * (1 - t) + B.at(x, k, c) * t;
    }
    return turn(out);
  };
  const head = crop(pic, 0, 0, w, from);
  const stretch = crop(pic, 0, from, w, to - from);
  place(stretch, pass(to - ov, from - ov), 0, to - from - ov);
  const foot = crop(pic, 0, to, w, h - to);
  place(foot, pass(from, to), 0, 0);
  return { head, stretch, foot };
};

/* Color as the eye spaces it: OKLab. */
const line = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const bend = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export const lab = (r, g, b) => {
  const R = line(r), G = line(g), B = line(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
};
export const rgb = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s].map((v) => bend(Math.min(1, Math.max(0, v))));
};

/** The colors the picture is mostly made of, most first: k-means over a thin sample, seeded by spread. */
export const pigments = (pic, n = 6, passes = 14) => {
  const step = Math.max(1, Math.floor(Math.sqrt((pic.w * pic.h) / 5000)));
  const pts = [];
  for (let y = 0; y < pic.h; y += step) for (let x = 0; x < pic.w; x += step) { const i = (y * pic.w + x) * 3; pts.push(lab(pic.px[i], pic.px[i + 1], pic.px[i + 2])); }
  const gap = (p, q) => (p[0] - q[0]) ** 2 * 0.7 + (p[1] - q[1]) ** 2 * 3 + (p[2] - q[2]) ** 2 * 3;
  const seeds = [pts[Math.floor(pts.length / 2)]];
  while (seeds.length < n) seeds.push(pts.reduce((far, p) => { const d = Math.min(...seeds.map((s) => gap(p, s))); return d > far.d ? { p, d } : far; }, { p: pts[0], d: -1 }).p);
  let mid = seeds, size = [];
  for (let k = 0; k < passes; k += 1) {
    const sum = mid.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let at = 0, d = Infinity; mid.forEach((m, i) => { const g = gap(p, m); if (g < d) { d = g; at = i; } }); const s = sum[at]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3] += 1; }
    mid = sum.map((s, i) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : mid[i])); size = sum.map((s) => s[3]);
  }
  return mid.map((m, i) => ({ L: m[0], C: Math.hypot(m[1], m[2]), h: ((Math.atan2(m[2], m[1]) * 180) / Math.PI + 360) % 360, share: size[i] / pts.length })).sort((a, b) => b.share - a.share);
};

/**
 * Part figures from a plain ground. The ground is learned from the rim of the
 * picture, block by block, so a ground that slowly darkens still counts as one.
 * Lightness weighs little, so a cast shadow stays with the ground it falls on.
 */
export const lift = (pic, { near = 0.045, far = 0.075, light = 0.3, blocks = 6, seeds = [] } = {}) => {
  const { w, h } = pic, n = w * h;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0; i < n; i += 1) { const c = lab(pic.px[i * 3], pic.px[i * 3 + 1], pic.px[i * 3 + 2]); L[i] = c[0]; A[i] = c[1]; B[i] = c[2]; }
  const known = [];
  const learn = (x0, y0, bw, bh) => { let l = 0, a = 0, b = 0, k = 0; for (let y = y0; y < y0 + bh; y += 2) for (let x = x0; x < x0 + bw; x += 2) { const i = y * w + x; l += L[i]; a += A[i]; b += B[i]; k += 1; } known.push([l / k, a / k, b / k, x0 + bw / 2, y0 + bh / 2]); };
  const m = Math.max(6, Math.round(Math.min(w, h) * 0.02));
  for (let i = 0; i < blocks; i += 1) { const bw = Math.floor(w / blocks), bh = Math.floor(h / blocks); learn(i * bw, 0, bw, m); learn(i * bw, h - m, bw, m); learn(0, i * bh, m, bh); learn(w - m, i * bh, m, bh); }
  for (const [x, y] of seeds) learn(Math.max(0, Math.round(x * w) - m), Math.max(0, Math.round(y * h) - m), m * 2, m * 2);
  const off = new Float32Array(n);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const i = y * w + x; let best = Infinity;
    for (const k of known) { const d = Math.sqrt(((L[i] - k[0]) * light) ** 2 + (A[i] - k[1]) ** 2 + (B[i] - k[2]) ** 2); if (d < best) best = d; }
    off[i] = best;
  }
  // The ground is what can be reached from the rim without crossing a figure.
  const ground = new Uint8Array(n), queue = new Int32Array(n); let head = 0, tail = 0;
  const visit = (i) => { if (!ground[i] && off[i] < far) { ground[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < w; x += 1) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y += 1) { visit(y * w); visit(y * w + w - 1); }
  for (const [x, y] of seeds) visit(Math.round(y * h) * w + Math.round(x * w));
  while (head < tail) { const i = queue[head++], x = i % w; if (x) visit(i - 1); if (x < w - 1) visit(i + 1); if (i >= w) visit(i - w); if (i < n - w) visit(i + w); }
  const alpha = new Float32Array(n);
  for (let i = 0; i < n; i += 1) alpha[i] = ground[i] ? Math.min(1, Math.max(0, (off[i] - near) / (far - near))) * 0.0 : 1;
  return soften(alpha, w, h);
};

/** Round a hard mask: blur a little, then lift the middle, which also shaves the one-pixel halo. */
export const soften = (alpha, w, h, r = 1.6) => {
  const k = Math.ceil(r), out = new Float32Array(alpha.length), tmp = new Float32Array(alpha.length);
  const pass = (src, dst, dx, dy) => { for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { let s = 0, c = 0; for (let d = -k; d <= k; d += 1) { const X = x + d * dx, Y = y + d * dy; if (X >= 0 && X < w && Y >= 0 && Y < h) { s += src[Y * w + X]; c += 1; } } dst[y * w + x] = s / c; } };
  pass(alpha, tmp, 1, 0); pass(tmp, out, 0, 1);
  for (let i = 0; i < out.length; i += 1) out[i] = Math.min(1, Math.max(0, (out[i] - 0.52) / 0.36));
  return out;
};

/** The separate figures in a mask, largest first, as boxes with their own labels. Specks are dropped. */
export const pieces = (alpha, w, h, { least = 0.004, join = 0 } = {}) => {
  const label = new Int32Array(w * h), boxes = [], queue = new Int32Array(w * h);
  for (let s = 0; s < label.length; s += 1) {
    if (alpha[s] < 0.5 || label[s]) continue;
    const id = boxes.length + 1; let head = 0, tail = 0, x0 = w, y0 = h, x1 = 0, y1 = 0; label[s] = id; queue[tail++] = s;
    while (head < tail) {
      const i = queue[head++], x = i % w, y = (i - x) / w;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1 - join; dy <= 1 + join; dy += 1) for (let dx = -1 - join; dx <= 1 + join; dx += 1) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!label[j] && alpha[j] >= 0.5) { label[j] = id; queue[tail++] = j; } }
    }
    boxes.push({ id, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1, area: tail });
  }
  return { label, boxes: boxes.filter((b) => b.area > least * w * h).sort((a, b) => b.area - a.area) };
};

/** Fill every hole in a figure that the ground cannot reach (a gap in a mask is nearly always a mistake). */
export const fill = (alpha, w, h) => {
  const seen = new Uint8Array(w * h), queue = new Int32Array(w * h); let head = 0, tail = 0;
  const visit = (i) => { if (!seen[i] && alpha[i] < 0.5) { seen[i] = 1; queue[tail++] = i; } };
  for (let x = 0; x < w; x += 1) { visit(x); visit((h - 1) * w + x); }
  for (let y = 0; y < h; y += 1) { visit(y * w); visit(y * w + w - 1); }
  while (head < tail) { const i = queue[head++], x = i % w; if (x) visit(i - 1); if (x < w - 1) visit(i + 1); if (i >= w) visit(i - w); if (i < w * h - w) visit(i + w); }
  return alpha.map((a, i) => (a < 0.5 && !seen[i] ? 1 : a));
};
