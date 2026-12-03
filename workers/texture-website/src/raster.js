// A material word drawn as a square image, at build time, with nothing but Node.
// Midjourney takes an image by its address, so every listed material gets a file
// it can fetch (/terrazzo.png) and use as a style reference or image prompt; the
// page draws the same file, so the image a reader copies is the one they see.
//
// Each class has a pattern written as lightness over the tile; the word gives the
// hue (the same hash the page uses, with a few material-specific choices). Noise is periodic over the tile, so tiles
// repeat without a seam. The PNG is indexed, sixteen tones of one hue at four bits
// a pixel, which keeps a 384px tile to tens of kilobytes. Same word, same bytes.
import { deflateSync } from "node:zlib";

export const TILE = 384;
const SAT = { paper: 22, textile: 48, stone: 10, wood: 42, metal: 6, glass: 30, ceramic: 52, pigment: 72, polymer: 18, organic: 46, phenomenon: 36 };
const MATERIAL_HUES = { "ink-tide": 323, "caustic-ripples": 184 };
const MATERIAL_SATURATION = { "ink-tide": 34 };

export const hash = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
const mix = (n) => { let x = Math.imul((n ^ (n >>> 16)) >>> 0, 0x45d9f3b); x = Math.imul((x ^ (x >>> 16)) >>> 0, 0x45d9f3b); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (t) => t * t * (3 - 2 * t);

/** Value noise with `cells` lattice cells across the tile, wrapping at its edges; the lattice is computed once. */
function periodic(seed, cells) {
  const lattice = new Float64Array(cells * cells);
  for (let i = 0; i < cells; i += 1) for (let j = 0; j < cells; j += 1) lattice[i * cells + j] = mix(seed * 7919 + i * 104729 + j * 1299709);
  const scale = cells / TILE;
  return (x, y) => {
    const fx = x * scale, fy = y * scale;
    const i = Math.floor(fx), j = Math.floor(fy), u = smooth(fx - i), v = smooth(fy - j);
    const i0 = ((i % cells) + cells) % cells, j0 = ((j % cells) + cells) % cells, i1 = (i0 + 1) % cells, j1 = (j0 + 1) % cells;
    const a = lattice[i0 * cells + j0], b = lattice[i1 * cells + j0], c = lattice[i0 * cells + j1], d = lattice[i1 * cells + j1];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

/** Octaves of periodic noise, coarse to fine, 0 to 1. */
function fbm(seed, base, octaves) {
  const layers = Array.from({ length: octaves }, (_, k) => periodic(seed + k, base * 2 ** k));
  return (x, y) => { let sum = 0, amp = 0.5, norm = 0; for (const n of layers) { sum += amp * n(x, y); norm += amp; amp /= 2; } return sum / norm; };
}

/** Domain-warped periodic fBm: bends coordinates seamlessly on the torus for organic veins, blooms, and ripples. */
function warpedFbm(seed, base, octaves, strength = 22) {
  const wx = fbm(seed + 101, Math.max(2, Math.floor(base / 2)), 3);
  const wy = fbm(seed + 211, Math.max(2, Math.floor(base / 2)), 3);
  const field = fbm(seed, base, octaves);
  return (x, y) => field(
    (x + (wx(x, y) - 0.5) * strength + TILE) % TILE,
    (y + (wy(x, y) - 0.5) * strength + TILE) % TILE,
  );
}

/**
 * Nearest and second-nearest jittered points on a wrapping grid, for cells and
 * drops: one point a cell, computed once, the 3×3 around a pixel searched.
 * Returns d1 and leaves d2 in `cellsOf.second`, so no pixel allocates.
 */
function cellsOf(seed, count) {
  const step = TILE / count;
  const px = new Float64Array(count * count), py = new Float64Array(count * count);
  for (let i = 0; i < count; i += 1) for (let j = 0; j < count; j += 1) {
    px[i * count + j] = (0.15 + 0.7 * mix(seed + i * 31 + j * 17)) * step;
    py[i * count + j] = (0.15 + 0.7 * mix(seed + i * 13 + j * 47 + 5)) * step;
  }
  return (x, y) => {
    const ci = Math.floor(x / step), cj = Math.floor(y / step);
    let d1 = Infinity, d2 = Infinity, id = 0;
    for (let di = -1; di <= 1; di += 1) for (let dj = -1; dj <= 1; dj += 1) {
      const gi = ci + di, gj = cj + dj, wi = ((gi % count) + count) % count, wj = ((gj % count) + count) % count;
      const dx = x - (gi * step + px[wi * count + wj]), dy = y - (gj * step + py[wi * count + wj]);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = wi * count + wj; } else if (d < d2) d2 = d;
    }
    cellsOf.second = d2;
    cellsOf.id = id;
    return d1;
  };
}
cellsOf.second = 0;
cellsOf.id = 0;

/** Each class as lightness over the tile, 0 dark to 1 light. */
const PATTERNS = {
  paper(seed) { const n = fbm(seed, 6, 5); return (x, y) => 0.8 + 0.18 * (n(x, y) - 0.5) - (y % 32 < 1.2 ? 0.22 : 0); },
  textile(seed) {
    const n = fbm(seed, 12, 3), w = 12;
    return (x, y) => { const over = (Math.floor(x / w) + Math.floor(y / w)) % 2; const t = over ? Math.sin(Math.PI * (x % w) / w) : Math.sin(Math.PI * (y % w) / w); return 0.35 + 0.4 * t + 0.15 * (n(x, y) - 0.5); };
  },
  stone(seed) {
    const n = warpedFbm(seed, 4, 4, 24), vein = warpedFbm(seed + 9, 3, 4, 34), grit = periodic(seed + 21, 96);
    return (x, y) => { const v = Math.abs(vein(x, y) - 0.5) < 0.014 ? -0.32 : 0; return 0.62 + 0.3 * (n(x, y) - 0.5) + v + (grit(x, y) > 0.86 ? -0.25 : 0); };
  },
  wood(seed) {
    const n = warpedFbm(seed, 3, 4, 18), streak = periodic(seed + 3, 64);
    return (x, y) => 0.5 + 0.23 * Math.sin(2 * Math.PI * (y / 22 + 3.2 * n(x, y))) + 0.11 * (streak(x, y) - 0.5);
  },
  metal(seed) {
    const brush = fbm(seed, 2, 3), fine = periodic(seed + 5, 192), ridge = periodic(seed + 19, 48);
    return (x, y) => 0.64 + 0.15 * Math.cos(2 * Math.PI * x / TILE) + 0.12 * (brush(x * 0.25, y) - 0.5) + 0.12 * (fine(x * 0.05, y) - 0.5) + 0.06 * (1 - Math.abs(2 * ridge(x * 0.12, y) - 1));
  },
  glass(seed) {
    const drops = cellsOf(seed, 8), n = fbm(seed, 4, 3);
    return (x, y) => { const d1 = drops(x, y); const base = 0.45 + 0.3 * ((x + y) / (2 * TILE)) + 0.1 * (n(x, y) - 0.5); if (d1 > 9) return base; return d1 < 3 ? 0.95 : 0.3; };
  },
  ceramic(seed) {
    const crack = cellsOf(seed, 6), n = fbm(seed, 4, 3), tile = 96;
    return (x, y) => { if (x % tile < 3 || y % tile < 3) return 0.22; const d1 = crack(x, y), d2 = cellsOf.second; return 0.72 + 0.08 * (n(x, y) - 0.5) - (d2 - d1 < 1.8 ? 0.28 : 0); };
  },
  pigment(seed) {
    const blooms = cellsOf(seed, 3), n = warpedFbm(seed, 6, 4, 28), grain = periodic(seed + 7, 128);
    return (x, y) => { const d1 = blooms(x, y); const bloom = Math.max(0, 1 - d1 / 72); return 0.9 - 0.46 * bloom * (0.7 + 0.6 * n(x, y)) - (grain(x, y) > 0.8 ? 0.06 : 0) - (Math.abs(d1 - 72) < 2.2 ? 0.14 : 0); };
  },
  polymer(seed) {
    const n = fbm(seed, 8, 3), step = 48;
    return (x, y) => { const cx = (x % step) - step / 2, cy = (y % step) - step / 2, d = Math.hypot(cx, cy); if (d < 14) return 0.62 - 0.25 * (cy / 14); return d < 16 ? 0.18 : 0.3 + 0.05 * (n(x, y) - 0.5); };
  },
  organic(seed) {
    const cells = cellsOf(seed, 10), n = warpedFbm(seed, 6, 4, 16);
    return (x, y) => { const d1 = cells(x, y), d2 = cellsOf.second; const wall = d2 - d1 < 2.6 ? 0.36 : 0; return 0.62 + 0.14 * (n(x, y) - 0.5) - wall - 0.1 * Math.min(1, d1 / 20); };
  },
  phenomenon(seed) {
    const base = warpedFbm(seed, 3, 4, 28), ridge = warpedFbm(seed + 17, 6, 4, 18), fine = periodic(seed + 41, 64);
    return (x, y) => {
      const b = base(x, y);
      const r = 1 - Math.abs(2 * ridge(x, y) - 1);
      const rim = Math.exp(-Math.pow((b - 0.56) / 0.11, 2));
      return 0.34 + 0.34 * b + 0.22 * rim * r + 0.08 * (fine(x, y) - 0.5);
    };
  },
};

const hexRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/**
 * Curated 16-entry RGB palettes for multi-mineral or atmospherically nuanced materials.
 * Indexed patterns return an integer palette index 0..15 directly; scalar patterns map 0..1 across the ramp.
 */
const SPECIAL_PALETTES = {
  // Venetian terrazzo: warm honed travertine cement (0-3) + terracotta, ochre, charcoal basalt,
  // verdigris serpentine, Carrara ivory, and dusty rose marble chips (4-15).
  terrazzo: [
    "#efeae0", "#e6dfd2", "#dcd4c4", "#cec4b2",
    "#c26b4c", "#a35136", "#d4a65a", "#b6853c",
    "#444b52", "#2f353b", "#648377", "#4a675c",
    "#f8f5ee", "#ece6da", "#c7978b", "#a9776b",
  ].map(hexRgb),
  // Coastal salt bloom (efflorescence): quiet damp coastal slate (0-5) through misty pearl (6-10)
  // into luminous chalky salt frost and crystalline rim highlights (11-15).
  "salt-bloom": [
    "#2f3c44", "#3b4a54", "#495a64", "#596c77",
    "#6c7f8a", "#81939d", "#96a6af", "#aab7bf",
    "#bcc7cd", "#cdd5da", "#dce2e5", "#e7ecee",
    "#eff2f3", "#f4f6f6", "#f8f9f8", "#fcfdfc",
  ].map(hexRgb),
};

// Toroidal sketches with material-specific geometry: Venetian terrazzo chips,
// coastal crystalline salt efflorescence, ink contours, and crossed caustic ridges.
const SPECIAL_PATTERNS = {
  terrazzo: {
    indexed: true,
    build(seed) {
      const large = cellsOf(seed + 11, 9);
      const med = cellsOf(seed + 29, 16);
      const fine = cellsOf(seed + 53, 30);
      const warpX = fbm(seed + 71, 6, 3);
      const warpY = fbm(seed + 89, 6, 3);
      const grain = fbm(seed + 97, 16, 3);
      const vein = fbm(seed + 113, 12, 3);
      // 6 mineral chip families, each with [light, shaded] palette indices.
      const CHIPS = [[4, 5], [6, 7], [8, 9], [10, 11], [12, 13], [14, 15]];
      const chipColor = (cellId, salt, x, y) => {
        const pair = CHIPS[Math.floor(mix(cellId * 131 + salt) * CHIPS.length)];
        return vein(x, y) > 0.52 ? pair[0] : pair[1];
      };
      return (x, y) => {
        // Gentle domain jitter gives Voronoi chips irregular fractured marble facets.
        const jx = (x + (warpX(x, y) - 0.5) * 9 + TILE) % TILE;
        const jy = (y + (warpY(x, y) - 0.5) * 9 + TILE) % TILE;

        // Layer 1: primary Venetian marble shards — angular Voronoi polygons without circular clipping.
        const d1L = large(jx, jy), d2L = cellsOf.second, idL = cellsOf.id;
        if (mix(idL * 97 + 1) < 0.56) {
          const inset = 6.8 + mix(idL * 59 + 3) * 7.5;
          if (d2L - d1L > inset) return chipColor(idL, 17, x, y);
        }

        // Layer 2: medium companion fractured chips.
        const d1M = med(jx, jy), d2M = cellsOf.second, idM = cellsOf.id;
        if (mix(idM * 83 + 5) < 0.48) {
          const inset = 4.6 + mix(idM * 37 + 9) * 4.8;
          if (d2M - d1M > inset) return chipColor(idM, 41, x, y);
        }

        // Layer 3: fine mineral speckles.
        const d1F = fine(x, y), d2F = cellsOf.second, idF = cellsOf.id;
        if (mix(idF * 67 + 13) < 0.36 && d2F - d1F > 3.2) {
          return chipColor(idF, 73, x, y);
        }

        // Cement matrix: warm honed limestone with delicate mineral tooth (indices 0..3).
        const g = grain(x, y);
        if (g < 0.24) return 3;
        if (g < 0.54) return 2;
        if (g < 0.82) return 1;
        return 0;
      };
    },
  },
  "salt-bloom"(seed) {
    // Coastal mineral efflorescence: lacy evaporative tide colonies, feathery
    // frost tendrils, delicate crystalline ridges, and powdery mineral margins.
    const colony = warpedFbm(seed + 7, 3, 5, 38);
    const feathers = warpedFbm(seed + 23, 7, 4, 26);
    const needles = warpedFbm(seed + 41, 14, 3, 14);
    const powder = fbm(seed + 67, 24, 3);
    return (x, y) => {
      const c = colony(x, y);
      const f = feathers(x, y);
      const n = needles(x, y);
      // Evaporative crust concentrates along organic lacy colony boundaries.
      const margin = Math.exp(-Math.pow((c - 0.54) / 0.095, 2));
      const interior = smooth(clamp((c - 0.50) / 0.34));
      const lace = Math.pow(1 - Math.abs(2 * f - 1), 1.8);
      const frost = Math.pow(1 - Math.abs(2 * n - 1), 2.4);
      const fineDust = (powder(x, y) - 0.5) * 0.14;
      return clamp(
        0.16 + 0.16 * c
        + 0.42 * interior * (0.62 + 0.38 * powder(x, y))
        + 0.38 * margin * (0.45 + 0.55 * lace)
        + 0.24 * frost * (0.25 + 0.75 * Math.max(interior, margin))
        + fineDust,
      );
    };
  },
  "ink-tide"(seed) {
    const field = warpedFbm(seed, 3, 5, 30);
    return (x, y) => {
      const value = field(x, y);
      const contour = Math.sin(2 * Math.PI * value * 5);
      return 0.68 + 0.24 * (value - 0.5) - 0.13 * contour;
    };
  },
  "caustic-ripples"(seed) {
    const field = warpedFbm(seed, 4, 4, 22);
    return (x, y) => {
      const bend = field(x, y) - 0.5;
      const a = Math.cos(2 * Math.PI * (5 * x / TILE + 2 * y / TILE + bend));
      const b = Math.cos(2 * Math.PI * (2 * x / TILE - 4 * y / TILE - bend));
      return 0.43 + 0.15 * a + 0.15 * b + 0.3 * Math.pow(Math.max(0, a * b), 4);
    };
  },
};

function hslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)))));
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc32 = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/** A material as PNG bytes: sixteen tones (curated multi-mineral palette or word hue), four bits a pixel. */
export function materialPng(material) {
  const h = MATERIAL_HUES[material.slug] ?? hash(material.slug) % 360;
  const s = MATERIAL_SATURATION[material.slug] ?? SAT[material.cls] ?? 30;
  const seed = hash(material.slug) % 100000;
  const special = SPECIAL_PATTERNS[material.slug];
  const indexed = Boolean(special && typeof special === "object" && special.indexed);
  const sample = indexed ? special.build(seed) : (special ?? PATTERNS[material.cls] ?? PATTERNS.paper)(seed);
  const row = 1 + TILE / 2;
  const raw = Buffer.alloc(row * TILE);
  for (let y = 0; y < TILE; y += 1) {
    raw[y * row] = 0;
    for (let x = 0; x < TILE; x += 2) {
      const a = indexed ? (sample(x, y) & 15) : Math.round(clamp(sample(x, y)) * 15);
      const b = indexed ? (sample(x + 1, y) & 15) : Math.round(clamp(sample(x + 1, y)) * 15);
      raw[y * row + 1 + x / 2] = (a << 4) | b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(TILE, 0); ihdr.writeUInt32BE(TILE, 4);
  ihdr[8] = 4; ihdr[9] = 3; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const paletteBytes = SPECIAL_PALETTES[material.slug]
    ? SPECIAL_PALETTES[material.slug].flat()
    : Array.from({ length: 16 }, (_, i) => hslToRgb(h, s, 16 + i * 5.2)).flat();
  const palette = Buffer.from(paletteBytes);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("PLTE", palette), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
