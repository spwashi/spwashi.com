// The day's picture. An empty path used to walk the catalog in order and leave
// every ladder on the same defaults (close, overcast, handled, wall, tile), so
// each morning was the same sentence with the next noun. The day now picks both
// materials and the look. A ladder named in the query keeps the reader's word.
//
// The walk is a coprime step through each list, so a cycle of the list visits
// every item once, and tomorrow is never today's material or today's word.
//
// This file is served at /daily.js and imported by texture.js. Node tests import
// it too, so it stays free of the document. A neighbour's word for a ladder
// (attention.productions' close-up, golden hour, widescreen) is read as its
// nearest rung by workers/lib/near-word.js, which the browser loads at
// /lib/near-word.js.

import { nearWord } from "../../lib/near-word.js";

export const DAY_KEYS = ["scale", "light", "wear", "process", "scene", "format"];
/**
 * The rungs a morning may open on. Every rung is still one tap away, but the
 * day's picture should read as a material: not a speck (macro stays) nor a
 * room, not ruined, not at night, not a sky. A ladder not named here is free.
 */
export const DAY_RUNGS = Object.freeze({
  scale: ["macro", "close", "arm's length"],
  light: ["raking dawn", "overcast", "noon", "lamplight"],
  wear: ["pristine", "handled", "worn", "weathered"],
  process: ["as found", "riso", "engraving", "relief"],
  scene: ["wall", "floor", "table", "page"],
});
/** The four mode words, in the order the line is read: distance, then light, wear, process. */
export const MODE_KEYS = ["scale", "light", "wear", "process"];
/** Marks that read as a meeting of two materials. `?` has to be escaped in a path. */
export const DAY_MARKS = ["~", "*", "^", "@", "="];
export const DEFAULTS = { scale: "close", light: "overcast", wear: "handled", process: "as found", palette: "as drawn", scene: "wall", format: "tile", lens: "none", beat: "none", trace: "none", face: "title", tone: "paper" };

// Starting points, not automatic overrides: a material can invite a treatment
// while the reader's current composition stays theirs until they choose it.
const MATERIAL_TREATMENTS = {
  paper: ["celadon kiln", "overcast", "engraving"], textile: ["aizome indigo", "raking dawn", "relief"],
  stone: ["obsidian and ember", "raking dawn", "relief"], wood: ["celadon kiln", "lamplight", "as found"],
  metal: ["verdigris", "raking dawn", "as found"], glass: ["iridescent nacre", "overcast", "as found"],
  ceramic: ["tidal enamel", "raking dawn", "as found"], pigment: ["plum diffusion", "overcast", "riso"],
  polymer: ["aizome indigo", "noon", "posterized"], organic: ["celadon kiln", "raking dawn", "as found"],
  phenomenon: ["iridescent nacre", "overcast", "as found"],
};
const MATERIAL_EXCEPTIONS = {
  "sea-glass": ["tidal enamel", "overcast", "as found"],
  "stained-glass": ["lantern", "lamplight", "as found"],
  "ink-tide": ["plum diffusion", "overcast", "as found"],
  "terracotta": ["obsidian and ember", "raking dawn", "relief"],
  "moth-wing-scales": ["aizome indigo", "raking dawn", "as found"],
};
export function materialTreatment(material) {
  const treatment = MATERIAL_EXCEPTIONS[material?.slug] ?? MATERIAL_TREATMENTS[material?.cls];
  if (!treatment) return null;
  const [palette, light, process] = treatment;
  return { palette, light, process };
}

/** A public image URL or style code is copied into the prompt, never fetched for the preview. */
export function customStyleReference(value) {
  const text = String(value ?? "").trim();
  if (/^\d{1,20}$/.test(text)) return text;
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

/** Read only supported flags; unrecognized prompt text is left untouched. */
export function parseMidjourneyInput(value) {
  const text = String(value ?? "").trim();
  const direct = customStyleReference(text);
  if (direct) return { "sref-url": direct, sref: null };
  const changes = {};
  const limits = { sw: 1000, stylize: 1000, weird: 3000, chaos: 100, seed: 4294967295 };
  for (const match of text.matchAll(/(?:^|\s)--(sref|sw|stylize|weird|chaos|seed|v)\s+(\S+)/gi)) {
    const key = match[1].toLowerCase(), token = match[2];
    if (key === "sref") {
      const ref = customStyleReference(token);
      if (ref) { changes["sref-url"] = ref; changes.sref = null; }
      else if (token === "random") { changes.sref = "random"; changes["sref-url"] = null; }
    } else if (key === "v") {
      if (token === "8.2") changes.v = token;
    } else if (/^\d+$/.test(token) && Number(token) <= limits[key]) changes[key] = token;
  }
  if (/(?:^|\s)--raw(?:\s|$)/i.test(text)) changes.raw = "1";
  return changes;
}

/** Physical distance rungs from farthest to closest (matches attention.productions' shot depth). */
export const SCALE_ORDER = Object.freeze(["far", "room", "arm's length", "close", "macro"]);

/** Step physical scale "in" (toward macro) or "out" (toward far); null past either end. */
export function stepScale(scale, direction) {
  const i = SCALE_ORDER.indexOf(scale);
  if (i === -1) return null;
  const next = i + (direction === "in" ? 1 : -1);
  return SCALE_ORDER[next] ?? null;
}

/**
 * Map a normalized stage point (nx, ny in -1..1 from center) to a live SVG
 * feDistantLight azimuth/elevation and its canonical `from=` direction.
 */
export function lightFromVector(nx, ny) {
  const dist = Math.hypot(nx, ny);
  if (dist < 0.22) return { from: "behind", az: 270, el: 5 };
  const az = Math.round((((Math.atan2(ny, nx) * 180) / Math.PI) + 360) % 360) % 360;
  const el = Math.round(Math.max(10, Math.min(60, 56 - Math.min(1.2, dist) * 38)));
  const from = (az < 45 || az >= 315) ? "right" : az < 135 ? "below" : az < 225 ? "left" : "above";
  return { from, az, el };
}

export const slug = (word) => word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const dayNumber = (iso) => Math.floor(Date.parse(`${iso}T00:00:00Z`) / 86400000);
export const isoOf = (n) => new Date(n * 86400000).toISOString().slice(0, 10);
export const mix = (n) => { let x = Math.imul((n ^ (n >>> 16)) >>> 0, 0x45d9f3b); x = Math.imul((x ^ (x >>> 16)) >>> 0, 0x45d9f3b); return (x ^ (x >>> 16)) >>> 0; };
const gcd = (a, b) => { let x = Math.abs(a), y = Math.abs(b); while (y) { const t = x % y; x = y; y = t; } return x || 1; };
const mod = (a, n) => ((a % n) + n) % n;

/**
 * A step that shares no factor with n, and is not 1 when the list is longer
 * than two, so the walk is a permutation and not the list in order.
 */
export function strideFor(n, salt) {
  if (n <= 1) return 1;
  let step = (mix(salt) % (n - 1)) + 1;
  for (let guard = 0; guard < n && (gcd(step, n) !== 1 || (n > 2 && step === 1)); guard += 1) step = (step % (n - 1)) + 1;
  return gcd(step, n) === 1 ? step : 1;
}

/** Item `day` of a coprime walk. n days hold each item once. */
export function pickAt(list, day, salt) {
  const n = list.length;
  if (!n) return undefined;
  const step = strideFor(n, salt);
  const start = mix(salt + 1) % n;
  return list[mod(start + mod(day, n) * step, n)];
}

/** Two materials from different classes, met by a mark. Both come from the date, not from catalog order. */
export function daily(vocab, day) {
  const all = vocab.materials;
  const first = pickAt(all, day, 1);
  const classes = [...new Set(all.map((m) => m.cls))].filter((cls) => cls !== first.cls);
  const cls = pickAt(classes, day, 2);
  const pool = all.filter((m) => m.cls === cls);
  return [{ mark: "", material: first }, { mark: pickAt(DAY_MARKS, day, 4), material: pickAt(pool, day, 3) }];
}

/**
 * The composition as one line in slot order, word[mode]{body}(scene)<concept>.
 * Scale sits in the mode with the light, the wear and the process, so the line
 * a reader carries to factshift.center or spw.quest still holds the look.
 * Mode after the body held nothing there (2026-11-11).
 */
export function lineOf(state) {
  const [first, ...rest] = state.layers;
  const layers = rest.reduceRight((acc, { material, mark }) => `${mark}${material.slug}${acc ? `{${acc}}` : ""}`, "");
  const traits = Object.entries(state.craft?.values ?? {}).map(([key, value]) => `${key}=${slug(value)}`);
  const inner = [layers, ...traits].filter(Boolean).join(", ");
  const extras = ["palette", "lens", "beat", "trace"]
    .filter((key) => state.ladders[key] && state.ladders[key] !== DEFAULTS[key])
    .map((key) => `${key}-${slug(state.ladders[key])}`);
  if (state.params?.sref) extras.push(`study-${slug(state.params.sref)}`);
  else if (state.params?.srefCustom) extras.push("study-custom");
  else if (state.localStudySrc) extras.push("study-local");
  const mode = [...MODE_KEYS.map((key) => slug(state.ladders[key])), ...extras].join(", ");
  const view = state.view && state.view !== "studio" ? `${state.view}@ ` : "";
  return `${view}${first?.mark || state.craft?.profile?.sigil || ""}${first?.material?.slug ?? "texture"}[${mode}]${inner ? `{${inner}}` : ""}(${slug(state.ladders.scene)})<${slug(state.ladders.format)}>`;
}

/**
 * Ladder words for a picture. A query value wins (its own word, or a
 * neighbour's read as the nearest rung), then a roll, then the day's word when
 * the path is empty. A path of the reader's own keeps the standing defaults
 * until a word is written into the query. Each word taken as another, or left
 * unread, goes into `reads` when one is given, so the page can say so.
 */
export function laddersFor(vocab, { day, roll, query, byDay, reads = null }) {
  const dayN = dayNumber(day);
  const ladders = {};
  Object.entries(vocab.ladders).forEach(([key, words], i) => {
    const near = nearWord(query.get(key), words, vocab.near?.[key]);
    if (near && near.how !== "exact") reads?.push({ key, ...near });
    const asked = near?.word ?? undefined;
    const rolled = Number.isFinite(roll) ? words[mix(roll + i * 97) % words.length] : null;
    const fromDay = byDay && DAY_KEYS.includes(key) ? pickAt(DAY_RUNGS[key]?.filter((w) => words.includes(w)) ?? words, dayN, 100 + i) : null;
    ladders[key] = asked ?? rolled ?? fromDay ?? DEFAULTS[key];
  });
  return ladders;
}
