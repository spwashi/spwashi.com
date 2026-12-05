// Craft words belong to the material, not to the shader. Their positions map
// onto the shader's existing relief, sheen and movement dimensions.
const CLASS_CRAFT = {
  paper: ["~", ["fibre", "fine fibre", "long fibre", "deckled fibre"], ["tooth", "smooth", "soft tooth", "rough tooth"], ["press", "loose", "pressed", "burnished"]],
  textile: ["&", ["weave", "plain weave", "twill", "raised weave"], ["thread", "cotton", "silk", "metallic thread"], ["drape", "still", "folded", "flowing"]],
  stone: ["^", ["grain", "fine grain", "mixed grain", "coarse grain"], ["finish", "honed", "satin", "polished"], ["edge", "soft edge", "cut edge", "chipped edge"]],
  wood: ["^", ["grain", "straight grain", "end grain", "figured grain"], ["finish", "raw", "oiled", "polished"], ["cut", "sawn", "planed", "carved"]],
  metal: ["!", ["tooling", "brushed", "planished", "etched"], ["finish", "matte", "burnished", "mirror"], ["patina", "fresh", "weathered", "oxidized"]],
  glass: ["@", ["surface", "smooth", "seeded", "pressed"], ["clarity", "frosted", "translucent", "clear"], ["light", "muted", "backlit", "refracted"]],
  ceramic: ["^", ["body", "porcelain", "stoneware", "raku"], ["glaze", "matte", "satin", "gloss"], ["surface", "smooth", "crackle", "dripped"]],
  pigment: ["~", ["mark", "wash", "bloom", "granulation"], ["ink", "matte ink", "satin ink", "wet ink"], ["flow", "still", "drifting", "flowing"]],
  polymer: ["^", ["mould", "smooth", "embossed", "moulded"], ["finish", "matte", "satin", "gloss"], ["surface", "flat", "layered", "sculpted"]],
  organic: ["~", ["growth", "fine cells", "branching", "layered growth"], ["surface", "dry", "soft sheen", "iridescent"], ["trace", "still", "weathered", "scattered"]],
  phenomenon: ["~", ["pattern", "fine traces", "branching", "concentric"], ["light", "diffuse", "grazing", "iridescent"], ["movement", "still", "drifting", "flowing"]],
};
const CRAFT = {
  kintsugi: ["^", ["seam", "hairline", "gilded", "flooded"], ["alloy", "vermilion urushi", "silver", "24k gold"], ["clay", "porcelain", "celadon", "raku charcoal"]],
  "stained-glass": ["@", ["came", "copper foil", "zinc", "lead"], ["glass", "cathedral", "seedy", "opalescent"], ["glow", "muted", "backlit", "stained"]],
  "suminagashi-marbling": ["~", ["comb", "still rings", "feather", "nonpareil", "wave"], ["ink", "sumi and indigo", "persimmon", "celadon"], ["paper", "kozo washi", "raw mulberry"]],
  terrazzo: ["^", ["aggregate", "fine sand", "venetian", "palladiana"], ["polish", "honed", "eggshell", "mirror"], ["binder", "lime travertine", "charcoal", "terracotta"]],
  brocade: ["&", ["motif", "ogee damask", "jacquard", "lampas"], ["thread", "aged brass", "spun gold", "silver"], ["ground", "midnight silk", "voided velvet"]],
  "patinated-copper": ["!", ["tooling", "planished", "brushed", "etched"], ["oxidation", "fresh burnish", "verdigris edge", "full crust"], ["finish", "matte", "satin", "burnished"]],
  "risograph-ink": ["*", ["register", "tight", "drifted", "misregistered"], ["screen", "soy grain", "halftone", "flat"], ["plates", "coral and teal", "ochre and plum"]],
  "marbled-endpaper": ["~", ["comb", "stone", "feather", "nonpareil"], ["ink", "indigo", "ochre", "carmine"], ["paper", "smooth", "laid", "fibrous"]],
  "dichroic-glass": ["?", ["surface", "smooth", "faceted", "fluted"], ["shift", "subtle", "opalescent", "iridescent"], ["light", "diffuse", "grazing", "refracted"]],
  zellige: ["#", ["edge", "hand cut", "chipped", "uneven"], ["glaze", "matte", "satin", "gloss"], ["joint", "fine", "close", "wide"]],
  "salt-bloom": ["~", ["growth", "fine crystals", "branching bloom", "salt crust"], ["surface", "dry", "soft sheen", "iridescent"], ["trace", "still", "weathered", "scattered"]],
  "moth-wing-scales": ["?", ["pattern", "fine scales", "overlapping scales", "raised scales"], ["shift", "muted", "opalescent", "iridescent"], ["light", "diffuse", "grazing", "refracted"]],
  "frost-ferns": ["~", ["growth", "fine crystals", "branching ferns", "dense frost"], ["light", "diffuse", "grazing", "refracted"], ["trace", "still", "weathered", "scattered"]],
  "oil-sheen-on-water": ["~", ["pattern", "thin film", "concentric film", "broken film"], ["shift", "muted", "opalescent", "iridescent"], ["flow", "still", "drifting", "flowing"]],
  "rain-on-glass": ["@", ["surface", "mist", "beads", "running drops"], ["clarity", "frosted", "translucent", "clear"], ["flow", "still", "drifting", "flowing"]],
  "walnut-burl": ["^", ["grain", "fine figure", "swirling burl", "knotted burl"], ["finish", "raw", "oiled", "polished"], ["cut", "sawn", "planed", "carved"]],
};

const PAIRINGS = {
  paper: "ink-bloom", textile: "patinated-copper", stone: "sea-glass", wood: "brushed-steel",
  metal: "linen", glass: "glazed-tile", ceramic: "linen", pigment: "mulberry-paper",
  polymer: "frosted-glass", organic: "vellum", phenomenon: "pressed-glass",
  kintsugi: "walnut-burl", "stained-glass": "patinated-copper", "suminagashi-marbling": "mulberry-paper",
  terrazzo: "sea-glass", brocade: "gold-leaf", "risograph-ink": "vellum", zellige: "patinated-copper",
};

export function craftFor(material) {
  const profile = CRAFT[material?.slug] ?? CLASS_CRAFT[material?.cls];
  if (!profile) return null;
  const [sigil, ...dimensions] = profile;
  return { sigil, pairing: PAIRINGS[material.slug] ?? PAIRINGS[material.cls], dimensions: dimensions.map(([key, ...words]) => ({ key, words })) };
}

const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function craftValues(profile, params) {
  return Object.fromEntries((profile?.dimensions ?? []).map(({ key, words }) => [key, words.find((word) => slug(word) === params.get(`craft-${key}`)) ?? words[0]]));
}

export function craftGradients(profile, values, gradients) {
  if (!profile) return gradients;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const channels = {
    fibre: "relief", tooth: "relief", press: "relief", weave: "relief", thread: "luster", drape: "drift",
    grain: "relief", finish: "luster", edge: "relief", cut: "relief", tooling: "relief", patina: "luster",
    surface: "relief", clarity: "luster", light: "luster", body: "relief", glaze: "luster", mark: "relief",
    ink: "luster", flow: "drift", mould: "relief", growth: "relief", trace: "drift", pattern: "relief", movement: "drift",
    seam: "relief", alloy: "luster", clay: "relief", came: "relief", glass: "luster", glow: "luster",
    comb: "drift", paper: "relief", aggregate: "relief", polish: "luster", binder: "relief",
    motif: "relief", ground: "relief", oxidation: "luster", register: "relief", screen: "relief", plates: "luster",
    shift: "luster", joint: "relief",
  };
  const result = { ...gradients };
  for (const dim of profile.dimensions) {
    const i = dim.words.indexOf(values[dim.key]);
    const channel = channels[dim.key];
    if (channel) result[channel] = clamp(result[channel] + (Math.max(0, i) / Math.max(1, dim.words.length - 1)) * 0.18);
  }
  return result;
}
