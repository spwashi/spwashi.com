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
const wrap = (v) => ((v % TILE) + TILE) % TILE;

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
    let d1 = Infinity, d2 = Infinity, id = 0, bdx = 0, bdy = 0;
    for (let di = -1; di <= 1; di += 1) for (let dj = -1; dj <= 1; dj += 1) {
      const gi = ci + di, gj = cj + dj, wi = ((gi % count) + count) % count, wj = ((gj % count) + count) % count;
      const dx = x - (gi * step + px[wi * count + wj]), dy = y - (gj * step + py[wi * count + wj]);
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = wi * count + wj; bdx = dx; bdy = dy; } else if (d < d2) d2 = d;
    }
    cellsOf.second = d2;
    cellsOf.id = id;
    cellsOf.dx = bdx;
    cellsOf.dy = bdy;
    return d1;
  };
}
cellsOf.second = 0;
cellsOf.id = 0;
cellsOf.dx = 0;
cellsOf.dy = 0;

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
    const flute = warpedFbm(seed + 3, 4, 4, 24), frost = fbm(seed + 17, 14, 3), seedBub = cellsOf(seed + 29, 10);
    return (x, y) => {
      const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (6 * x / TILE + 0.45 * flute(x, y)));
      const caustic = Math.pow(wave, 2.2) * 0.28;
      const d1 = seedBub(x, y);
      const bubble = d1 < 2.2 ? 0.14 : d1 < 3.4 ? -0.1 : 0;
      return 0.42 + 0.24 * flute(x, y) + caustic + 0.14 * (frost(x, y) - 0.5) + bubble;
    };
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
  // Kintsugi: raku iron-charcoal stoneware (0-5), celadon mineral blush (6-7),
  // urushi lacquer bevel (8-10), molten 24k gold dust lacquer seams (11-15).
  kintsugi: [
    "#181c21", "#22272e", "#2d343d", "#3a434e",
    "#495461", "#5b6775", "#465859", "#5d7270",
    "#3d2814", "#704a18", "#9e6f24", "#c79630",
    "#e0ae42", "#f2c85e", "#fae18c", "#fff3c4",
  ].map(hexRgb),
  // Stained glass: oxidized lead came (0-2), harbor teal (3-4), molten amber (5-6),
  // Chartres cobalt (7-8), antique ruby (9-10), emerald (11-12), amethyst (13-14), clear glint (15).
  "stained-glass": [
    "#14171c", "#232830", "#38404c",
    "#155b66", "#2c8d99", "#c77a1c", "#f0ba4d",
    "#1e4687", "#487ac2", "#8c2233", "#c94759",
    "#1c6b4b", "#43a379", "#5c346e", "#9460a8",
    "#f5ead0",
  ].map(hexRgb),
  // Brocade: midnight-indigo satin (0-4), moss-teal damask leaf (5-7),
  // tarnished brass & champagne gold weft (8-13), Venetian rose-copper bud (14-15).
  brocade: [
    "#121a26", "#1a2636", "#243448", "#31455e", "#425975",
    "#264746", "#376460", "#4d827c",
    "#6e5124", "#997332", "#c29846", "#deb866", "#f2d68a", "#fcf0c2",
    "#7a363b", "#b0585a",
  ].map(hexRgb),
  // Risograph ink: warm cream paper (0-2), fluorescent coral (3-5), riso teal (6-8),
  // sunflower ochre (9-11), soy-ink overprints plum/indigo/tangerine (12-15).
  "risograph-ink": [
    "#f6f1e4", "#ede5d3", "#e0d6c0",
    "#f2a494", "#e86650", "#cc4130",
    "#8ac0c4", "#3b8c98", "#1c5f6e",
    "#f2dc86", "#e6b942", "#c49120",
    "#6b445c", "#442b47", "#251a2e", "#cf5d2b",
  ].map(hexRgb),
  // Suminagashi marbling: kozo washi cream (0-2), sumi carbon ink (3-6),
  // aizome indigo (7-10), celadon mist (11-13), persimmon vermilion thread (14-15).
  "suminagashi-marbling": [
    "#f5f0e4", "#ebe4d4", "#ddd4c1",
    "#b3b6b8", "#7b8087", "#474d54", "#21252b",
    "#8da3b5", "#56758f", "#304e69", "#1b3146",
    "#9cb2a7", "#648577", "#3a5c50",
    "#d9946a", "#b85c3a",
  ].map(hexRgb),
  // Marbled endpaper: antique cream rag (0-2), oxblood wine (3-5), Prussian navy (6-9),
  // antique gold ochre (10-12), muted sage-slate (13-15).
  "marbled-endpaper": [
    "#f3ece0", "#e6dccb", "#d6c8b2",
    "#9e4a47", "#73292b", "#4a171c",
    "#7d95a8", "#486882", "#26425c", "#16293d",
    "#e0bc68", "#ba8d36", "#8c641f",
    "#8ea193", "#5c7566", "#394f45",
  ].map(hexRgb),
  // Dichroic glass: obsidian indigo (0-2), electric cyan (3-5), violet-magenta (6-8),
  // spun gold-amber (9-11), emerald interference (12-14), prism specular (15).
  "dichroic-glass": [
    "#0d1424", "#172440", "#233861",
    "#187996", "#2db9d1", "#85eef7",
    "#5c2c91", "#a342ba", "#eb78d6",
    "#d98134", "#f5bc4c", "#fff0a6",
    "#158a74", "#42c9a3", "#a6f7dc",
    "#ffffff",
  ].map(hexRgb),
  // Patinated copper: hammered burnished copper (0-5), cuprite transition (6-8),
  // oxidized turquoise verdigris patina (9-15).
  "patinated-copper": [
    "#361c14", "#592c1c", "#824228", "#ab5d38", "#cf7e52", "#eba97c",
    "#4a4932", "#666b4c", "#7d8768",
    "#204c46", "#2e6b62", "#418a7e", "#5ca89a", "#7ec4b6", "#a5dbd0", "#cdece5",
  ].map(hexRgb),
  // Zellige: recessed lime-charcoal grout (0-1), Fez emerald (2-5), harbor turquoise (6-9),
  // cobalt lapis (10-12), hand-glazed pearl ivory (13-15).
  zellige: [
    "#212726", "#394341",
    "#145243", "#1e735d", "#2d9479", "#52b89d",
    "#1c6773", "#2d8996", "#4faab5", "#85cdd4",
    "#1c3f6e", "#2c5d99", "#4f84bf",
    "#cfc6b4", "#e6dfd0", "#f7f3e8",
  ].map(hexRgb),
  // Moth wing scales: espresso & smoky plum (0-3), dusty mauve-rose (4-7),
  // golden ochre wing band (8-11), cream-ivory edge (12-14), indigo eyespot (15).
  "moth-wing-scales": [
    "#1c1518", "#2e2228", "#47353e", "#664c58",
    "#876673", "#a88490", "#c9a5ad", "#e3c8cc",
    "#8c5d23", "#ba8332", "#deaa4c", "#f5ce7a",
    "#dbd2be", "#ede5d2", "#faf5e8", "#243347",
  ].map(hexRgb),
  // Mother of pearl: opalescent nacre ramp through pearl slate, seafoam mint, blush pearl, and ivory.
  "mother-of-pearl": [
    "#747e8c", "#8994a3", "#9cb0ba", "#a3c4c2",
    "#b6d4cf", "#cde0dc", "#dcd4e0", "#ead9e0",
    "#f2e2df", "#f5eae2", "#ecefe7", "#e0f2ed",
    "#ecf4f5", "#f5f6f1", "#fbfaf6", "#ffffff",
  ].map(hexRgb),
  // Frost ferns: midnight winter glass through cobalt rime into crystalline glacial ice needles.
  "frost-ferns": [
    "#101a29", "#17263c", "#213552", "#2d486c",
    "#3d5e88", "#5177a4", "#6b91bd", "#87abd2",
    "#a4c3e4", "#bfd9f2", "#d4e8fa", "#e3f1fc",
    "#edf7fe", "#f4faff", "#fafdff", "#ffffff",
  ].map(hexRgb),
  // Oil sheen on water: wet obsidian asphalt (0-3) + thin-film rainbow interference bands (4-15).
  "oil-sheen-on-water": [
    "#101318", "#191e26", "#232a34", "#303945",
    "#184e5c", "#1f8496", "#3bc7c9", "#5fd497",
    "#c4c947", "#e89c38", "#db4d73", "#a63ca8",
    "#643da8", "#37448f", "#1f5978", "#a8f2f2",
  ].map(hexRgb),
  // Rain on glass: moody twilight window slate (0-6), refracted drop shadow & body (7-10),
  // inverted sky highlight & crisp specular catchlights (11-15).
  "rain-on-glass": [
    "#16212c", "#1e2c3a", "#28394a", "#33485c",
    "#40586e", "#4f6980", "#617c94", "#7792a8",
    "#8fa9bd", "#a9bfd1", "#c2d5e3", "#d8e6f0",
    "#e8f1f7", "#f2f7fb", "#f8fbfe", "#ffffff",
  ].map(hexRgb),
  // Walnut burl: dark heartwood espresso through warm chestnut into honey-amber burl eyes.
  "walnut-burl": [
    "#1c110b", "#29180f", "#382115", "#4a2c1b",
    "#5c3721", "#6e4429", "#825232", "#96613c",
    "#aa7147", "#bd8353", "#cf9662", "#dfa974",
    "#ebb986", "#f4ca9c", "#f9dab6", "#fcead2",
  ].map(hexRgb),
  // Holographic foil: liquid-silver metallic base shifting across cyan, violet, rose, and champagne.
  "holographic-foil": [
    "#3a4252", "#515c70", "#6e7b91", "#8d9bb0",
    "#7ab8cc", "#94dce8", "#b3f0f2", "#c8dcf5",
    "#cbb8eb", "#e3bae6", "#f5c4d8", "#f7d4be",
    "#f7e5b7", "#e6eef2", "#f4f8fa", "#ffffff",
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
  kintsugi: {
    indexed: true,
    build(seed) {
      const shards = cellsOf(seed + 7, 5);
      const forks = cellsOf(seed + 31, 9);
      const wx = fbm(seed + 17, 4, 3);
      const wy = fbm(seed + 23, 4, 3);
      const glaze = warpedFbm(seed + 43, 6, 4, 16);
      const seamW = fbm(seed + 59, 8, 3);
      const shimmer = fbm(seed + 73, 18, 3);
      const speck = periodic(seed + 97, 96);
      return (x, y) => {
        const jx = wrap(x + (wx(x, y) - 0.5) * 24);
        const jy = wrap(y + (wy(x, y) - 0.5) * 24);
        const d1 = shards(jx, jy), d2 = cellsOf.second, id1 = cellsOf.id;
        const gap = d2 - d1;
        const w = 4.4 + 2.8 * seamW(x, y);
        const gl = shimmer(x, y);
        // Primary molten 24k gold lacquer join with dark urushi edge bevel.
        if (gap < w * 0.44) return gl > 0.58 ? 15 : 14;
        if (gap < w * 0.86) return gl > 0.62 ? 13 : gl > 0.32 ? 12 : 11;
        if (gap < w * 1.24) return gap < w * 1.04 ? 10 : gap < w * 1.15 ? 9 : 8;

        // Secondary delicate gold kintsugi hairline forks on selected fractures.
        const f1 = forks(jx, jy), f2 = cellsOf.second, id2 = cellsOf.id;
        if (mix(id2 * 61 + 3) < 0.46) {
          const fgap = f2 - f1;
          if (fgap < 1.1) return gl > 0.5 ? 14 : 13;
          if (fgap < 2.0) return 11;
          if (fgap < 2.8) return 9;
        }

        // Stoneware shard body: per-shard kiln glaze tone with subtle celadon blush & iron tooth.
        const shardTone = mix(id1 * 53 + 11);
        const g = glaze(x, y) + (shardTone - 0.5) * 0.28 + (speck(x, y) > 0.88 ? -0.18 : 0);
        if (shardTone > 0.72 && g > 0.52) return g > 0.66 ? 7 : 6;
        return Math.max(0, Math.min(5, Math.floor(clamp(g) * 6)));
      };
    },
  },
  "stained-glass": {
    indexed: true,
    build(seed) {
      const panes = cellsOf(seed + 13, 6);
      const wx = fbm(seed + 29, 4, 2);
      const wy = fbm(seed + 41, 4, 2);
      const seedWave = warpedFbm(seed + 53, 8, 3, 14);
      // Weighted toward harbor teal [3,4] and molten amber [5,6] with cathedral jewel peers.
      const JEWELS = [[3, 4], [3, 4], [5, 6], [5, 6], [7, 8], [9, 10], [11, 12], [13, 14]];
      return (x, y) => {
        const jx = wrap(x + (wx(x, y) - 0.5) * 7);
        const jy = wrap(y + (wy(x, y) - 0.5) * 7);
        const d1 = panes(jx, jy), d2 = cellsOf.second, id = cellsOf.id;
        const gap = d2 - d1;
        // Dark oxidized lead came & solder bevel framing each pane.
        if (gap < 2.2) return 0;
        if (gap < 3.4) return 1;
        if (gap < 4.5) return 2;

        const pair = JEWELS[Math.floor(mix(id * 97 + 19) * JEWELS.length)];
        const dir = mix(id * 43 + 7) > 0.5 ? x : y;
        const ripple = 0.5 + 0.5 * Math.sin(2 * Math.PI * (8 * dir / TILE + 0.65 * seedWave(x, y)));
        const glow = clamp((gap - 4.5) / 26) * 0.35 + 0.42 * seedWave(x, y) + 0.28 * ripple;
        if (glow > 0.90 && ripple > 0.86) return 15;
        return glow > 0.54 ? pair[1] : pair[0];
      };
    },
  },
  brocade: {
    indexed: true,
    build(seed) {
      const sheen = fbm(seed + 17, 6, 3);
      const slub = periodic(seed + 37, 64);
      return (x, y) => {
        const u = (2 * Math.PI * x) / TILE;
        const v = (2 * Math.PI * y) / TILE;
        // 3×3 baroque ogee damask lattice with symmetrical lotus rosettes and filigree curls.
        const nx = 3, ny = 3;
        const cu = Math.cos(nx * u), cv = Math.cos(ny * v);
        const arch = Math.abs(cu + 0.58 * cv);
        const rosette = cu * cv;
        const petals = Math.cos(2 * nx * u) * Math.cos(2 * ny * v);
        const filigree = Math.sin(2 * nx * u + ny * v) * Math.sin(2 * nx * u - ny * v);
        const twill = ((x + y) & 3) === 0 ? 1 : 0;
        const weft = ((x - y) & 3) === 0 ? 1 : 0;
        const sh = sheen(x, y);

        // Central Venetian rose-copper lotus buds inside ogee medallions.
        if (Math.abs(rosette) > 0.72 && petals > 0.15) return twill || sh > 0.55 ? 15 : 14;
        // Primary woven metallic gold ogee vines and medallion crown.
        if (arch < 0.22 || (Math.abs(rosette) > 0.46 && petals > -0.15)) {
          const ridge = arch < 0.10 || Math.abs(rosette) > 0.64;
          const idx = (ridge ? 11 : 9) + twill + (sh > 0.56 ? 1 : 0);
          return Math.min(13, idx);
        }
        // Fine curling gold filigree tendrils.
        if (Math.abs(filigree) > 0.62 && arch < 0.68) {
          return 8 + twill + (sh > 0.52 ? 1 : 0);
        }
        // Secondary moss-teal damask foliage flanking the golden arches.
        if (arch < 0.44 || (petals > 0.42 && Math.abs(rosette) > 0.18)) {
          return 5 + weft + (sh > 0.54 ? 1 : 0);
        }
        // Midnight-indigo silk satin ground with subtle woven lustre.
        const base = clamp(sh * 0.75 + (slub(x, y) - 0.5) * 0.2 + twill * 0.14);
        return Math.min(4, Math.floor(base * 5));
      };
    },
  },
  "risograph-ink": {
    indexed: true,
    build(seed) {
      const fA = warpedFbm(seed + 11, 3, 4, 24);
      const fB = warpedFbm(seed + 29, 3, 4, 24);
      const fC = warpedFbm(seed + 47, 4, 3, 18);
      const tooth = fbm(seed + 71, 24, 3);
      return (x, y) => {
        // Periodic halftone / soy-ink tooth (48 cycles = 8px clean dot pitch).
        const dot = 0.5 + 0.22 * Math.cos(2 * Math.PI * 48 * x / TILE) * Math.cos(2 * Math.PI * 48 * y / TILE);
        const screen = 0.58 * dot + 0.42 * tooth(x, y);

        // Misregistered plate coordinates: Coral (+5,-4), Teal (-5,+5), Ochre (+3,+6).
        const ax = wrap(x + 5), ay = wrap(y - 4);
        const bx = wrap(x - 5), by = wrap(y + 5);
        const cx = wrap(x + 3), cy = wrap(y + 6);

        const waveA = 0.5 + 0.5 * Math.sin(2 * Math.PI * (2 * ax / TILE + 1 * ay / TILE + 0.65 * fA(ax, ay)));
        const waveB = 0.5 + 0.5 * Math.cos(2 * Math.PI * (1 * bx / TILE - 2 * by / TILE + 0.7 * fB(bx, by)));
        const waveC = 0.5 + 0.5 * Math.sin(2 * Math.PI * (3 * cx / TILE + 0.55 * fC(cx, cy)));

        const coral = waveA > 0.34 + 0.32 * screen ? (waveA > 0.72 ? 2 : 1) : 0;
        const teal = waveB > 0.36 + 0.32 * screen ? (waveB > 0.74 ? 2 : 1) : 0;
        const ochre = waveC > 0.52 + 0.28 * screen ? 1 : 0;

        // Authentic soy-ink multiply overprints where plates cross.
        if (coral && teal && ochre) return 14;
        if (coral && teal) return coral + teal >= 3 ? 13 : 12;
        if (coral && ochre) return 15;
        if (teal && ochre) return 8;
        if (coral) return coral === 2 ? (screen > 0.55 ? 5 : 4) : 3;
        if (teal) return teal === 2 ? (screen > 0.55 ? 8 : 7) : 6;
        if (ochre) return screen > 0.56 ? 11 : screen > 0.34 ? 10 : 9;
        return tooth(x, y) > 0.62 ? 0 : tooth(x, y) > 0.28 ? 1 : 2;
      };
    },
  },
  "suminagashi-marbling": {
    indexed: true,
    build(seed) {
      const w1 = fbm(seed + 13, 3, 4);
      const w2 = fbm(seed + 31, 3, 4);
      const w3 = fbm(seed + 53, 5, 3);
      const ringBase = warpedFbm(seed + 79, 2, 4, 20);
      const bandTone = fbm(seed + 97, 3, 3);
      return (x, y) => {
        // Two-stage Japanese water-comb fluid displacement on the torus.
        const x1 = wrap(x + 28 * Math.sin(2 * Math.PI * 2 * y / TILE + 2.6 * w1(x, y)));
        const y1 = wrap(y + 24 * Math.cos(2 * Math.PI * 2 * x / TILE + 2.6 * w2(x, y)));
        const x2 = wrap(x1 + 18 * (w3(x1, y1) - 0.5));
        const y2 = wrap(y1 + 18 * (w1(y1, x1) - 0.5));

        const drop = Math.sin(2 * Math.PI * 2 * x2 / TILE) * Math.cos(2 * Math.PI * 2 * y2 / TILE);
        const stream = (drop * 0.55 + (ringBase(x2, y2) - 0.5) * 1.15) * 7.2;
        const frac = ((stream % 1) + 1) % 1;
        const zone = bandTone(x2, y2);

        // Crisp concentric floating-ink rings separated by warm kozo washi cream paper.
        if (frac < 0.27) return frac < 0.09 ? 0 : frac < 0.19 ? 1 : 2;
        if (frac < 0.34 && zone > 0.68) return frac < 0.305 ? 14 : 15;
        if (frac < 0.60) {
          const t = (frac - 0.27) / 0.33;
          if (zone < 0.38) return 3 + Math.min(3, Math.floor(t * 4));
          if (zone < 0.72) return 7 + Math.min(3, Math.floor(t * 4));
          return 11 + Math.min(2, Math.floor(t * 3));
        }
        if (frac < 0.80) return frac < 0.70 ? 1 : 0;
        const t2 = (frac - 0.80) / 0.20;
        return zone > 0.45 ? 7 + Math.min(3, Math.floor(t2 * 4)) : 4 + Math.min(2, Math.floor(t2 * 3));
      };
    },
  },
  "marbled-endpaper": {
    indexed: true,
    build(seed) {
      const w1 = fbm(seed + 19, 3, 4);
      const w2 = fbm(seed + 41, 4, 3);
      const veins = warpedFbm(seed + 67, 3, 4, 24);
      const family = fbm(seed + 83, 3, 3);
      return (x, y) => {
        // 18th-century bookbinder nonpareil comb strokes (4 sharp periodic rake teeth).
        const x1 = wrap(x + 42 * Math.sin(2 * Math.PI * 4 * y / TILE + 1.4 * w1(x, y)));
        const y1 = wrap(y + 18 * Math.cos(2 * Math.PI * 2 * x1 / TILE + 2.2 * w2(x1, y)));
        const swirl = (Math.cos(2 * Math.PI * (2 * x1 / TILE + y1 / TILE)) * 0.45 + (veins(x1, y1) - 0.5) * 1.2) * 6.4;
        const p = ((swirl % 1) + 1) % 1;
        const f = family(x1, y1);

        if (p < 0.20) return p < 0.08 ? 0 : p < 0.15 ? 1 : 2;
        if (p < 0.31) return p < 0.25 ? 10 : p < 0.28 ? 11 : 12;
        if (p < 0.62) {
          const t = (p - 0.31) / 0.31;
          if (f < 0.42) return 6 + Math.min(3, Math.floor(t * 4));
          if (f < 0.74) return 3 + Math.min(2, Math.floor(t * 3));
          return 13 + Math.min(2, Math.floor(t * 3));
        }
        if (p < 0.74) return 1;
        const t2 = (p - 0.74) / 0.26;
        return f > 0.5 ? 7 + Math.min(2, Math.floor(t2 * 3)) : 4 + Math.min(1, Math.floor(t2 * 2));
      };
    },
  },
  "dichroic-glass": {
    indexed: true,
    build(seed) {
      const facets = cellsOf(seed + 19, 7);
      const drift = warpedFbm(seed + 43, 3, 4, 22);
      // Prismatic thin-film interference loop across obsidian -> cyan -> emerald -> gold -> magenta -> indigo.
      const SPECTRUM = [0, 1, 2, 3, 4, 5, 13, 14, 11, 10, 9, 8, 7, 6, 2, 1];
      const KX = [-2, -1, 1, 2, -2, 1, -1, 2];
      const KY = [1, -2, 2, -1, -1, 2, -2, 1];
      return (x, y) => {
        const d1 = facets(x, y), d2 = cellsOf.second, id = cellsOf.id;
        const gap = d2 - d1;
        // Crisp faceted prism bevel glint along glass plane intersections.
        if (gap < 1.3) return 15;
        if (gap < 2.6) return mix(id * 37) > 0.5 ? 5 : 11;

        const k = id % KX.length;
        const phase0 = mix(id * 71 + 11) * Math.PI * 2;
        const wave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (KX[k] * x / TILE + KY[k] * y / TILE) + phase0 + 1.8 * drift(x, y));
        const shift = ((mix(id * 29 + 5) * 0.65 + wave * 0.55 + drift(x, y) * 0.25) % 1 + 1) % 1;
        return SPECTRUM[Math.floor(shift * SPECTRUM.length) % SPECTRUM.length];
      };
    },
  },
  "patinated-copper": {
    indexed: true,
    build(seed) {
      const hammer = cellsOf(seed + 5, 11);
      const ox = warpedFbm(seed + 37, 4, 5, 38);
      const streak = warpedFbm(seed + 61, 6, 4, 24);
      const grain = fbm(seed + 89, 20, 3);
      return (x, y) => {
        const d1 = hammer(x, y);
        const dimple = smooth(clamp(1 - d1 / 24));
        // Smooth organic rainwater oxidation crusts flowing over planished hammered copper.
        const drip = streak(wrap(x * 2), y);
        const patina = ox(x, y) * 0.72 + drip * 0.28 + (grain(x, y) - 0.5) * 0.14;
        if (patina > 0.52) {
          const t = clamp((patina - 0.52) / 0.34 + (grain(x, y) - 0.5) * 0.16);
          return 9 + Math.min(6, Math.floor(t * 7));
        }
        if (patina > 0.46) {
          const t = clamp((patina - 0.46) / 0.06);
          return 6 + Math.min(2, Math.floor(t * 3));
        }
        // Soft directional specular lustre on gently hammered copper sheet.
        const sheen = clamp(0.28 + 0.30 * dimple + 0.22 * drip - 0.14 * (cellsOf.dx + cellsOf.dy) / 26 + (grain(x, y) - 0.5) * 0.24);
        return Math.min(5, Math.floor(sheen * 6));
      };
    },
  },
  zellige: {
    indexed: true,
    build(seed) {
      const step = 48; // 384 / 8 = 48px exact toroidal 8×8 Moroccan tile grid
      const count = TILE / step;
      const wx = fbm(seed + 13, 8, 3);
      const wy = fbm(seed + 29, 8, 3);
      const glaze = warpedFbm(seed + 53, 8, 3, 12);
      // Kiln-varied glaze families: emerald [2..5], turquoise [6..9], cobalt [10..12], pearl ivory [13..15].
      const FAMILIES = [
        [2, 3, 4, 5], [2, 3, 4, 5],
        [6, 7, 8, 9], [6, 7, 8, 9],
        [10, 11, 12, 12],
        [13, 14, 15, 15],
      ];
      return (x, y) => {
        // Shift by half a tile (24px) so x=0 / y=0 sit cleanly mid-tile, with hand-chisel wobble.
        const sx = wrap(x + 24 + (wx(x, y) - 0.5) * 4.2);
        const sy = wrap(y + 24 + (wy(x, y) - 0.5) * 4.2);
        const tx = Math.floor(sx / step) % count;
        const ty = Math.floor(sy / step) % count;
        const lx = (sx % step) / step;
        const ly = (sy % step) / step;
        const edge = Math.min(lx, 1 - lx, ly, 1 - ly);
        if (edge < 0.036) return 0;
        if (edge < 0.056) return 1;

        const id = tx * count + ty;
        const fam = FAMILIES[Math.floor(mix(id * 89 + 17) * FAMILIES.length)];
        // Hand-dipped kiln glaze pooling + subtle top-left chisel lip highlight.
        const bevel = (0.5 - lx) * 0.22 + (0.5 - ly) * 0.22;
        const kiln = (mix(id * 41 + 3) - 0.5) * 0.34;
        const tone = clamp(0.46 + 0.36 * (glaze(x, y) - 0.5) + bevel + kiln);
        return fam[Math.min(fam.length - 1, Math.floor(tone * fam.length))];
      };
    },
  },
  "moth-wing-scales": {
    indexed: true,
    build(seed) {
      const colW = 24; // 16 scales across (384 / 24)
      const rowH = 16; // 24 staggered rows down (384 / 16 — even count wraps cleanly)
      const macro = warpedFbm(seed + 11, 2, 4, 34);
      const band = warpedFbm(seed + 37, 4, 3, 22);
      const eyeWarp = fbm(seed + 53, 6, 3);
      const spot = cellsOf(seed + 71, 2);
      return (x, y) => {
        const sy = wrap(y + 12);
        const row = Math.floor(sy / rowH) % 24;
        const fy = (sy % rowH) / rowH;
        const stagger = (row & 1) ? colW / 2 : 0;
        const sx = wrap(x + stagger);
        const fx = (sx % colW) / colW;

        // Overlapping scalloped arch from the row above.
        const prevStagger = ((row + 23) & 1) ? colW / 2 : 0;
        const px = wrap(x + prevStagger);
        const pfx = (px % colW) / colW;
        const upperReach = 0.58 * Math.sin(Math.PI * pfx);
        const inUpper = fy < upperReach;

        const scaleFx = inUpper ? pfx : fx;
        const scaleDist = inUpper ? fy / Math.max(0.08, upperReach) : (fy - upperReach) / Math.max(0.12, 1 - upperReach);
        const rib = 0.5 + 0.5 * Math.cos(Math.PI * 6 * scaleFx);
        const edgeShadow = inUpper && scaleDist > 0.84 ? -0.35 : (!inUpper && scaleDist < 0.22 ? -0.28 : 0);
        const shade = clamp(0.42 + 0.32 * (1 - Math.abs(scaleFx - 0.5) * 1.4) + 0.14 * rib + edgeShadow);

        // Organic feathered ocellus (eyespot) & sweeping smoky-plum / mauve / ochre wing markings.
        const ex = wrap(x + (eyeWarp(x, y) - 0.5) * 18);
        const ey = wrap(y + (eyeWarp(y, x) - 0.5) * 18);
        const dEye = spot(ex, ey), idEye = cellsOf.id;
        const isEye = mix(idEye * 47 + 3) < 0.55;
        const wv = macro(x, y) * 0.65 + 0.35 * Math.sin(2 * Math.PI * (2 * y / TILE + 0.55 * band(x, y)));
        if (isEye && dEye < 14) return shade > 0.55 ? 15 : 0;
        if (isEye && dEye < 21) return 12 + Math.min(2, Math.floor(shade * 3));
        if (isEye && dEye < 29) return 8 + Math.min(3, Math.floor(shade * 4));
        if (wv > 0.68) return 12 + Math.min(2, Math.floor(shade * 3));
        if (wv > 0.48) return 8 + Math.min(3, Math.floor(shade * 4));
        if (wv > 0.28) return 4 + Math.min(3, Math.floor(shade * 4));
        return Math.min(3, Math.floor(shade * 4));
      };
    },
  },
  "mother-of-pearl"(seed) {
    const lamella = warpedFbm(seed + 13, 3, 5, 36);
    const sheen = warpedFbm(seed + 41, 5, 4, 24);
    return (x, y) => {
      const l = lamella(x, y);
      const s = sheen(x, y);
      const contour = 0.5 + 0.5 * Math.sin(2 * Math.PI * (l * 4.5 + 0.35 * s));
      const iridescence = 0.5 + 0.5 * Math.cos(2 * Math.PI * (2 * x / TILE - y / TILE + 1.4 * l));
      return clamp(0.16 + 0.46 * contour + 0.28 * iridescence + 0.14 * s);
    };
  },
  "frost-ferns"(seed) {
    const frond = warpedFbm(seed + 7, 3, 4, 42);
    const branch = warpedFbm(seed + 23, 5, 4, 28);
    const fine = fbm(seed + 71, 18, 3);
    return (x, y) => {
      const f = frond(x, y);
      const b = branch(x, y);
      // Curved dendritic fern spines radiating into crisp feathered ice crystal barbs.
      const spine = Math.pow(1 - Math.abs(2 * f - 1), 3.4);
      const frondMask = smooth(clamp((1 - Math.abs(2 * f - 1) - 0.28) / 0.68));
      const barbA = Math.pow(Math.abs(Math.sin(2 * Math.PI * (12 * x / TILE + 10 * y / TILE + 3.4 * f))), 3.5);
      const barbB = Math.pow(Math.abs(Math.sin(2 * Math.PI * (10 * x / TILE - 12 * y / TILE + 3.2 * b))), 3.5);
      const sideBranch = Math.pow(1 - Math.abs(2 * b - 1), 3.0) * frondMask;
      const needle = Math.max(barbA, barbB * 0.85) * frondMask;
      return clamp(
        0.04 + 0.10 * f
        + 0.46 * spine
        + 0.38 * needle * (0.45 + 0.55 * fine(x, y))
        + 0.30 * sideBranch * (0.5 + 0.5 * barbB),
      );
    };
  },
  "oil-sheen-on-water": {
    indexed: true,
    build(seed) {
      const eddy = warpedFbm(seed + 17, 3, 5, 44);
      const film = warpedFbm(seed + 43, 5, 4, 28);
      const ripple = fbm(seed + 71, 12, 3);
      return (x, y) => {
        const e = eddy(x, y);
        const f = film(x, y);
        const r = ripple(x, y);
        // Wet obsidian water / dark asphalt frames luminous thin-film rainbow slicks.
        if (e < 0.44) return Math.min(3, Math.floor(clamp((e / 0.44) * 0.72 + r * 0.28) * 4));
        // Thin-film optical thickness sweeps smoothly across petrol-cyan-emerald-gold-magenta-violet.
        const thickness = ((e - 0.44) * 4.8 + f * 1.15) % 1;
        if (thickness > 0.92 && r > 0.62) return 15;
        return 4 + Math.min(10, Math.floor(thickness * 11));
      };
    },
  },
  "rain-on-glass"(seed) {
    const large = cellsOf(seed + 13, 7);
    const small = cellsOf(seed + 41, 14);
    const mist = warpedFbm(seed + 67, 4, 4, 18);
    const streak = fbm(seed + 89, 12, 3);
    const shadeDrop = (d1, radius, dx, dy, base) => {
      const t = d1 / radius;
      if (t > 1) return null;
      // Dark refracted lower meniscus, bright inverted sky rim, crisp upper specular pinpoint.
      const nx = dx / radius, ny = dy / radius;
      const spec = Math.hypot(nx + 0.28, ny + 0.32);
      if (spec < 0.24) return 0.98;
      if (t > 0.84) return ny > 0.1 ? 0.08 : 0.74;
      return clamp(base * 0.55 + 0.26 - 0.34 * ny - 0.12 * nx + (t > 0.62 && ny > 0.25 ? 0.28 : 0));
    };
    return (x, y) => {
      // Moody twilight glass with vertical gravity condensation streaks (exact toroidal wrap).
      const trail = streak(wrap(x * 4), y);
      const base = clamp(0.14 + 0.24 * mist(x, y) + 0.14 * trail);

      const d1 = large(x, y), id1 = cellsOf.id;
      const r1 = 8 + mix(id1 * 53 + 7) * 8;
      const hit1 = shadeDrop(d1, r1, cellsOf.dx, cellsOf.dy, base);
      if (hit1 !== null) return hit1;

      const d2 = small(x, y), id2 = cellsOf.id;
      if (mix(id2 * 37 + 11) < 0.65) {
        const r2 = 3.2 + mix(id2 * 67 + 5) * 3.8;
        const hit2 = shadeDrop(d2, r2, cellsOf.dx, cellsOf.dy, base);
        if (hit2 !== null) return hit2;
      }
      return base;
    };
  },
  "walnut-burl"(seed) {
    // Seamless swirling walnut burl figure: nested organic eddies and dark pinhole clusters with zero Voronoi seams.
    const eddy = warpedFbm(seed + 19, 4, 5, 46);
    const swirl = warpedFbm(seed + 37, 3, 5, 34);
    const cluster = warpedFbm(seed + 53, 8, 3, 18);
    const pores = fbm(seed + 79, 24, 3);
    return (x, y) => {
      const e = eddy(x, y);
      const sw = swirl(x, y);
      const cl = cluster(x, y);
      const rings = 0.5 + 0.5 * Math.sin(2 * Math.PI * (e * 5.2 + sw * 2.4 + y / TILE));
      const pin = cl > 0.77 ? smooth(clamp((cl - 0.77) / 0.14)) : 0;
      return clamp((0.18 + 0.52 * rings + 0.24 * sw - 0.14 * (1 - pores(x, y))) * (1 - 0.82 * pin));
    };
  },
  "holographic-foil"(seed) {
    const facets = cellsOf(seed + 23, 6);
    const wave = warpedFbm(seed + 47, 4, 3, 20);
    return (x, y) => {
      const d1 = facets(x, y), d2 = cellsOf.second, id = cellsOf.id;
      const tilt = (id % 2 === 0 ? 1 : -1) * (2 + (id % 3));
      const band = 0.5 + 0.5 * Math.sin(2 * Math.PI * (3 * x / TILE + tilt * y / TILE + 0.9 * wave(x, y)));
      const micro = 0.5 + 0.5 * Math.cos(2 * Math.PI * (16 * x / TILE - 16 * y / TILE));
      const bevel = d2 - d1 < 2.2 ? 0.24 : 0;
      return clamp(0.18 + 0.58 * band + 0.12 * micro + 0.12 * (wave(x, y) - 0.5) + bevel);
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
