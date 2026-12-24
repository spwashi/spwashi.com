/**
 * grow-lines.mjs — lines that start at a drawing and find their way along the bright parts of a picture.
 *
 * Every place in the picture costs something to cross, and a bright thread costs least. One pass works out the
 * cheapest way home from everywhere, for all the starts at once, so each start ends up owning the ground nearest it.
 * Two lines from different starts can never cross, and lines from one start join as they near it, the way roots do.
 */

/** How much each place stands out from what surrounds it, 0 to 1. */
export function ridges(gray, w, h, reach = 6) {
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    sum[(y + 1) * (w + 1) + x + 1] = gray[y * w + x] + sum[y * (w + 1) + x + 1] + sum[(y + 1) * (w + 1) + x] - sum[y * (w + 1) + x];
  }
  const out = new Float32Array(w * h); let top = 1e-6;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const x0 = Math.max(0, x - reach), x1 = Math.min(w, x + reach + 1), y0 = Math.max(0, y - reach), y1 = Math.min(h, y + reach + 1);
    const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
    const v = Math.max(0, gray[y * w + x] - mean); out[y * w + x] = v; if (v > top) top = v;
  }
  for (let i = 0; i < out.length; i += 1) out[i] = Math.min(1, out[i] / (top * 0.6));
  return out;
}

/** The cheapest way home from every place. `blocked` places are never entered. */
export function wayHome(ridge, w, h, starts, { blocked = null, pull = 14 } = {}) {
  const cost = new Float64Array(w * h).fill(Infinity), back = new Int32Array(w * h).fill(-1), owner = new Int16Array(w * h).fill(-1);
  const heap = [];
  const push = (c, i) => { heap.push([c, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let s = 2 * k + 1; if (s >= heap.length) break; if (s + 1 < heap.length && heap[s + 1][0] < heap[s][0]) s += 1; if (heap[k][0] <= heap[s][0]) break; [heap[s], heap[k]] = [heap[k], heap[s]]; k = s; } } return top; };
  starts.forEach(([x, y], n) => { const i = Math.round(y) * w + Math.round(x); cost[i] = 0; owner[i] = n; push(0, i); });
  while (heap.length) {
    const [c, i] = pop(); if (c > cost[i]) continue;
    const x = i % w, y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if ((!dx && !dy) || x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
      const j = (y + dy) * w + x + dx; if (blocked?.[j]) continue;
      const next = c + (dx && dy ? Math.SQRT2 : 1) * (1 + pull * (1 - ridge[j]) ** 2);
      if (next < cost[j]) { cost[j] = next; back[j] = i; owner[j] = owner[i]; push(next, j); }
    }
  }
  return { cost, back, owner };
}

/** Bright places kept apart from one another, brightest first: where the smaller lines end. */
export function tips(ridge, w, h, { count = 60, apart = 16, keep = () => true } = {}) {
  const order = Array.from(ridge.keys()).filter((i) => ridge[i] > 0.25 && keep(i % w, (i / w) | 0)).sort((a, b) => ridge[b] - ridge[a] || a - b);
  const got = [];
  for (const i of order) {
    const x = i % w, y = (i / w) | 0;
    if (got.every(([a, b]) => (a - x) ** 2 + (b - y) ** 2 >= apart * apart)) got.push([x, y]);
    if (got.length === count) break;
  }
  return got;
}

/** Walk every end home and count how many lines pass each place, then cut the result into strokes at the forks. */
export function strokes({ back, owner }, w, ends) {
  const flow = new Map(), kids = new Map();
  for (const [x, y, weight = 1] of ends) {
    let i = Math.round(y) * w + Math.round(x); if (owner[i] < 0) continue;
    for (; i >= 0; i = back[i]) {
      const first = !flow.has(i); flow.set(i, (flow.get(i) ?? 0) + weight);
      if (first && back[i] >= 0) kids.set(back[i], [...(kids.get(back[i]) ?? []), i]);
    }
  }
  const out = [], roots = [...flow.keys()].filter((i) => back[i] < 0);
  const stack = roots.flatMap((r) => (kids.get(r) ?? []).map((k) => [r, k]));
  while (stack.length) {
    let [from, i] = stack.pop(); const line = [from, i];
    for (;;) {
      const next = kids.get(i) ?? [];
      if (next.length !== 1) { for (const k of next) stack.push([i, k]); break; }
      [i] = next; line.push(i);
    }
    out.push({ owner: owner[i], flow: flow.get(line[1]), points: line.map((p) => [p % w, (p / w) | 0]) });
  }
  return out;
}

/** A line with the staircase taken out: drop what is nearly straight, then curve through what is left. */
export function pathOf(points, scale = 1, slack = 1.5) {
  const thin = (a, b) => {
    let far = 0, at = -1; const [x0, y0] = points[a], [x1, y1] = points[b], len = Math.hypot(x1 - x0, y1 - y0) || 1;
    for (let k = a + 1; k < b; k += 1) { const d = Math.abs((x1 - x0) * (y0 - points[k][1]) - (x0 - points[k][0]) * (y1 - y0)) / len; if (d > far) { far = d; at = k; } }
    return far > slack ? [...thin(a, at), ...thin(at, b)] : [points[b]];
  };
  const p = [points[0], ...thin(0, points.length - 1)].map(([x, y]) => [Math.round(x * scale), Math.round(y * scale)]);
  if (p.length === 2) return `M${p[0].join(' ')}L${p[1].join(' ')}`;
  let d = `M${p[0].join(' ')}`;
  for (let k = 1; k < p.length - 1; k += 1) {
    const end = k === p.length - 2 ? p[k + 1] : [Math.round((p[k][0] + p[k + 1][0]) / 2), Math.round((p[k][1] + p[k + 1][1]) / 2)];
    d += `Q${p[k].join(' ')} ${end.join(' ')}`;
  }
  return d;
}
