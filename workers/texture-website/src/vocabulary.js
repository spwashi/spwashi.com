import { posturesOf } from "../../lib/postures.js";
import { STUDIES } from "./studies.js";
// texture.website's vocabulary: material words in classes, and the ladders of
// words that tune a prompt. Every word here is written into a prompt as it is,
// so each is concrete, tactile and viable for an image model. The page sketches
// a word by its class (a drawn base, then lit, worn and printed by an SVG filter);
// a word not listed still works, as a material of no known class. `science` is a
// draft note per class for students, for the creator to confirm.

export const CLASSES = Object.freeze({
  paper: {
    science: "Plant fibres felted into a sheet; how long the fibres are and how the sheet is pressed decide its tooth, its translucency and how it takes ink.",
    qualities: ["deckled edges", "visible fibre", "soft tooth", "faint ruling", "foxing"],
    materials: ["ledger paper", "kraft paper", "vellum", "mulberry paper", "parchment", "newsprint", "card stock", "tracing paper", "blueprint", "carbon copy", "marbled endpaper"],
  },
  textile: {
    science: "Yarns interlaced or looped; the weave or knit, not only the fibre, sets how a cloth drapes, catches light and wears.",
    qualities: ["tight weave", "raised pile", "slubbed yarn", "worn nap", "visible stitching"],
    materials: ["linen", "moquette", "bouclé", "brocade", "felt", "quilted satin", "gingham", "velvet", "ripstop", "tweed", "darned wool", "tapestry back"],
  },
  stone: {
    science: "Minerals bound by heat, pressure or cement; the grain size and what fills the gaps between grains decide its pattern and polish.",
    qualities: ["polished face", "honed matte", "veining", "fine aggregate", "chipped arris"],
    materials: ["marble", "terrazzo", "slate", "travertine", "granite", "rammed earth", "lime plaster", "board-formed concrete", "fossil limestone", "pumice"],
  },
  wood: {
    science: "Cellulose fibres laid down in yearly rings; cutting across, along or around the rings shows end grain, straight grain or figure.",
    qualities: ["open grain", "end grain", "oiled sheen", "saw marks", "knots"],
    materials: ["oak", "cork", "plywood edge", "walnut burl", "bamboo", "driftwood"],
  },
  metal: {
    science: "Crystals of metal, worked by hammer, roller or brush; the surface keeps every tool's direction, and air adds its own colour as patina.",
    qualities: ["brushed direction", "hammered dimples", "patina", "enamel chips", "rivets"],
    materials: ["brushed steel", "patinated copper", "enamelware", "pewter", "galvanized sheet", "chrome", "pressed tin ceiling", "gold leaf"],
  },
  glass: {
    science: "A cooled liquid with no crystal order; it bends light at every surface, so texture in glass is mostly what it does to what lies behind it.",
    qualities: ["frosted", "bubbled", "rain beads", "lead cames", "bevelled edge"],
    materials: ["rain on glass", "frosted glass", "stained glass", "bottle glass", "pressed glass", "sea glass", "dichroic glass"],
  },
  ceramic: {
    science: "Clay fired until its grains fuse; a glaze is glass melted on top, and the crackle is the glaze and body shrinking by different amounts.",
    qualities: ["crackle glaze", "grout lines", "speckled body", "unglazed foot", "drip"],
    materials: ["glazed tile", "terracotta", "porcelain", "zellige", "raku", "kintsugi"],
  },
  pigment: {
    science: "Coloured particles carried in a binder or water; how the particles settle as the carrier leaves makes washes, blooms and granulation.",
    qualities: ["granulation", "bloom edges", "misregistration", "flat ink", "brush drag"],
    materials: ["watercolour wash", "gouache", "ink bloom", "ink tide", "risograph ink", "chalk pastel", "lacquer", "suminagashi marbling", "verdigris paint"],
  },
  polymer: {
    science: "Long chain molecules, moulded or cast; the mould's surface is copied exactly, so studs, grain and gloss are all made on purpose.",
    qualities: ["moulded studs", "satin gloss", "embossed grain", "seams", "scuffs"],
    materials: ["rubber stud flooring", "vinyl", "foam", "cast resin", "linoleum", "bakelite", "holographic foil"],
  },
  organic: {
    science: "Material a living thing made: cells and fibres arranged for a job, which is why bark, crust and honeycomb pattern themselves.",
    qualities: ["growth rings", "cells", "crumb", "lichen", "fuzz"],
    materials: ["pie crust", "flour on marble", "moss", "bark", "honeycomb", "orange peel", "mother of pearl", "moth wing scales"],
  },
  phenomenon: {
    science: "Patterns no one made: water, salt, frost and oxidation arranging themselves as they move, dry or grow, each by a rule a student can name.",
    qualities: ["branching", "concentric rings", "iridescence", "crystalline edges", "ripple marks"],
    materials: ["frost ferns", "salt bloom", "oil sheen on water", "rust bloom", "tide ripples in sand", "caustic ripples", "crazed mud", "soap film", "lichen map"],
  },
});

/** A word as a path segment: lower case, hyphens for spaces. */
export const slug = (word) => word.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Every listed material: its word, its slug and its class. */
export const MATERIALS = Object.freeze(Object.entries(CLASSES).flatMap(([cls, { materials }]) => materials.map((word) => ({ word, slug: slug(word), cls }))));

/**
 * The ladders: each dimension is a row of words, written into the prompt as
 * they stand. The page reads a ladder's key from the query (light=sodium-night)
 * and sketches the word as well as writing it.
 */
export const LADDERS = Object.freeze({
  scale: ["macro", "close", "arm's length", "room", "far"],
  light: ["raking dawn", "overcast", "noon", "lamplight", "sodium night"],
  wear: ["pristine", "handled", "worn", "weathered", "ruined"],
  process: ["as found", "riso", "engraving", "relief", "posterized", "cyanotype"],
  // The inks the picture is printed in, dark to light; as drawn keeps each material's own colour.
  palette: ["as drawn", "paper and ink", "lamplight", "sodium night", "teal stripes", "lantern", "verdigris", "plum diffusion", "tidal enamel", "iridescent nacre", "celadon kiln", "obsidian and ember", "aizome indigo", "kintsugi gold", "fez zellige", "oxblood and gilt", "riso coral and teal"],
  scene: ["wall", "floor", "table", "costume", "sky", "page"],
  format: ["tile", "plate", "sheet"],
  // A lens is a genre in the making, said as an aesthetic; none leaves the sentence plain.
  lens: ["none", "risograph botanica", "civic brutalism", "lunar laundromat", "folk-tech embroidery", "deep-sea archive", "tidepool baroque", "midnight municipal"],
  // Story ladders, read in StoryDesigner@: the moment the scene holds and what someone left in it.
  beat: ["none", "arrival", "discovery", "waiting", "aftermath", "return"],
  trace: ["none", "footprints", "a dropped glove", "candle wax", "chalk marks", "pooled rain"],
  // The square style card: what its band says, and the band's tone. They shape the card, not the prompt.
  face: ["title", "prompt", "spw", "facets"],
  tone: ["paper", "ink", "signal"],
});

/**
 * The neighbours' words for a ladder, read by workers/lib/near-word.js, so a
 * link from attention.productions lands on the rung it means. Scale is the
 * focal radius: attention's shot ladder runs the same distance, extreme
 * close-up as macro out to establishing as far. A word with no rung here
 * (overhead, a low angle) leaves the ladder as it stood, and the page says so.
 */
export const NEAR = Object.freeze({
  scale: {
    aliases: {
      "extreme-close-up": "macro", ecu: "macro", detail: "macro", "close-up": "close", cu: "close", near: "close",
      medium: "arm's length", mid: "arm's length", wide: "room", establishing: "far", distant: "far",
    },
  },
  light: {
    aliases: {
      "golden-hour": "raking dawn", "raking-sun": "raking dawn", dawn: "raking dawn", sunrise: "raking dawn", sunset: "raking dawn", dusk: "raking dawn",
      "window-light": "overcast", cloudy: "overcast", diffuse: "overcast", soft: "overcast", midday: "noon", daylight: "noon", harsh: "noon",
      candlelight: "lamplight", candle: "lamplight", tungsten: "lamplight", lamp: "lamplight", neon: "sodium night", streetlight: "sodium night",
    },
  },
  format: {
    aliases: { square: "tile", widescreen: "plate", scope: "plate", photo: "plate", landscape: "plate", portrait: "sheet", vertical: "sheet", story: "sheet" },
    measures: { tile: 1, plate: 16 / 9, sheet: 0.8 },
  },
});

/** What each ladder word adds to the sentence. */
/**
 * Where the light falls from, set with attention.productions' lamp (its from=
 * ladder, the same five words). The light word keeps its colour and its
 * height; the lamp turns it (an SVG azimuth: 0 from the right, 90 from below,
 * 180 from the left, 270 from above). Behind grazes from the far edge.
 */
export const LIGHT_FROM = Object.freeze({
  above: { az: 270, says: "from above" },
  left: { az: 180, says: "from the left" },
  right: { az: 0, says: "from the right" },
  below: { az: 90, says: "from below" },
  behind: { az: 270, el: 5, says: "from behind, grazing the surface" },
});

/**
 * Each palette as stops from shadow to highlight: the stage maps the picture's
 * luminance across them (a gradient map), and the prompt names them. Teal
 * stripes and lantern are Teal Stripes Vibes' ground and lantern seeds
 * (workers/tealstripesvibes/src/vibe.js); lamplight and sodium night are
 * attention.productions' lights, fill to key (src/vocabulary.js SHAPES), each
 * with a paper highlight; paper and ink are this site's own ground and ink.
 * test/palette.test.mjs holds the borrowed ones to their sources.
 */
export const PALETTES = Object.freeze({
  "paper and ink": ["#1d1d1b", "#f2f0eb"],
  lamplight: ["#20151a", "#ffb36b", "#fff4e3"],
  "sodium night": ["#120c10", "#ff9930", "#ffe6c4"],
  "teal stripes": ["#0b3b3a", "#14b8a6", "#e6fffb"],
  lantern: ["#11302c", "#f5b041", "#5eead4"],
  verdigris: ["#14302b", "#3f7f70", "#e8f3ee"],
  "plum diffusion": ["#292d30", "#806b75", "#c3919a", "#f5ccb0"],
  "tidal enamel": ["#0a2932", "#24676a", "#a0804c", "#f1d7a7"],
  "iridescent nacre": ["#29394b", "#719b9e", "#e5a49e", "#fae8cc"],
  "celadon kiln": ["#202b24", "#60744c", "#b1a875", "#e8dfc5"],
  "obsidian and ember": ["#311e23", "#a04f35", "#da9b5c", "#f6dfbd"],
  "aizome indigo": ["#202a41", "#596987", "#aaa4ae", "#e6e1d8"],
  "kintsugi gold": ["#211f1b", "#826429", "#d2a74a", "#f3e6c1"],
  "fez zellige": ["#112838", "#236969", "#71a895", "#e8e4c8"],
  "oxblood and gilt": ["#30191d", "#803b36", "#bd8b46", "#f3dfb5"],
  "riso coral and teal": ["#1c3541", "#347a78", "#d47d76", "#f9dfc8"],
});

export const PHRASES = Object.freeze({
  scale: { macro: "macro detail", close: "close view", "arm's length": "at arm's length", room: "across a room", far: "seen from afar" },
  light: { "raking dawn": "raking dawn light", overcast: "soft overcast light", noon: "flat noon light", lamplight: "warm lamplight", "sodium night": "sodium streetlight at night" },
  wear: { pristine: "pristine", handled: "lightly handled", worn: "worn", weathered: "weathered", ruined: "ruined and broken" },
  process: { "as found": "", riso: "printed as a two-colour risograph", engraving: "rendered as a fine line engraving", relief: "in low relief", posterized: "posterized into flat tones", cyanotype: "as a cyanotype print" },
  palette: { "as drawn": "", "paper and ink": "in black ink on warm paper", lamplight: "in warm lamplit ambers", "sodium night": "in sodium orange on night black", "teal stripes": "in deep harbor teals up to sea foam", lantern: "in amber lamplight through teal glass", verdigris: "in verdigris copper greens", "plum diffusion": "in plum and moss ink on warm peach paper", "tidal enamel": "in deep teal enamel with amber highlights", "iridescent nacre": "in opal blue, blush and dawn cream", "celadon kiln": "in celadon green and aged parchment", "obsidian and ember": "in oxblood, fired clay and amber", "aizome indigo": "in indigo, lavender grey and pale fibre", "kintsugi gold": "in charcoal and warm gold", "fez zellige": "in deep blue and glazed green", "oxblood and gilt": "in oxblood and aged gilt", "riso coral and teal": "in coral and teal over warm paper" },
  scene: { wall: "for a wall", floor: "underfoot, as a floor", table: "as a tabletop", costume: "as a costume fabric", sky: "as a sky backdrop", page: "as a printed page" },
  lens: Object.fromEntries(["none", "risograph botanica", "civic brutalism", "lunar laundromat", "folk-tech embroidery", "deep-sea archive", "tidepool baroque", "midnight municipal"].map((w) => [w, w === "none" ? "" : `${w} aesthetic`])),
  beat: { none: "", arrival: "the moment someone arrives", discovery: "just before something is found", waiting: "while someone waits", aftermath: "after everyone has left", return: "as someone returns" },
  trace: { none: "", footprints: "with footprints across it", "a dropped glove": "with a dropped glove", "candle wax": "with drips of candle wax", "chalk marks": "with a child's chalk marks", "pooled rain": "with rain pooling on it" },
});

/** Each format's parameters for Midjourney; the plain prompt leaves them off. */
export const FORMATS = Object.freeze({
  tile: { lead: "seamless repeating texture of", params: "--tile --ar 1:1" },
  plate: { lead: "wide backdrop of", params: "--ar 16:9" },
  sheet: { lead: "flat sheet of", params: "--ar 4:5" },
});

/** A mark before a word is how it meets the material before it, said in the sentence and drawn as a blend. */
export const RELATIONS = Object.freeze({
  "": { says: "with", blend: "normal", opacity: 0.55 },
  ".": { says: "settled into", blend: "multiply", opacity: 0.6 },
  "^": { says: "lifted over", blend: "screen", opacity: 0.8 },
  "*": { says: "heavy with", blend: "multiply", opacity: 1 },
  "~": { says: "drifting through", blend: "soft-light", opacity: 1, drift: true },
  "=": { says: "held against", blend: "normal", opacity: 0.5 },
  "@": { says: "seen through", blend: "overlay", opacity: 0.9 },
  "?": { says: "broken by", blend: "difference", opacity: 0.8 },
  "!": { says: "cut with", blend: "hard-light", opacity: 0.8 },
  "%": { says: "measured against", blend: "luminosity", opacity: 0.9 },
});

/**
 * Prompting techniques, each said in a line and tied to where it is documented,
 * so a reader learns one with each pivot that uses it. Midjourney's docs (and the
 * third-party guide named for the V8 raw flag) were read through search on
 * 2026-11-11; parameters change between versions, so each says where to check.
 */
const DOCS = "https://docs.midjourney.com/hc/en-us/articles";
export const TECHNIQUES = Object.freeze({
  describe: { name: "Say what you want", syntax: "subject, medium, setting, light, colour, mood, composition", note: "Name what should be there rather than what should not; a few specific words beat many vague ones.", source: `${DOCS}/32023408776205-Prompt-Basics` },
  tile: { name: "Seamless tile", syntax: "--tile", note: "An image whose edges meet, for surfaces that repeat; not with draft speed.", source: `${DOCS}/32859204029709-Parameter-List` },
  permute: { name: "Permutations", syntax: "{a, b, c}", note: "Braces make one job per option; plans cap the count (4 on Basic) and they run in Fast or Turbo.", source: `${DOCS}/32761322355597-Permutations` },
  weigh: { name: "Multi-prompts and weights", syntax: "a::2 b::1", note: "A double colon weighs ideas apart; a negative weight excludes, and --no is a weight of -0.5.", source: `${DOCS}/32658968492557-Multi-Prompts-Weights` },
  exclude: { name: "Exclude", syntax: "--no text, logo", note: "Removes what keeps appearing, rather than describing around it.", source: `${DOCS}/32173351982093-No` },
  chaos: { name: "Chaos", syntax: "--chaos 0 to 100", note: "How far apart the results of one job are from each other.", source: `${DOCS}/32859204029709-Parameter-List` },
  weird: { name: "Weird", syntax: "--weird 0 to 3000", note: "Pushes toward the unusual; small values first.", source: `${DOCS}/32859204029709-Parameter-List` },
  stylize: { name: "Stylize", syntax: "--stylize 0 to 1000", note: "How strongly Midjourney's own taste is applied; 100 by default.", source: `${DOCS}/32859204029709-Parameter-List` },
  raw: { name: "Raw", syntax: "--raw (V8), --style raw (V7)", note: "Less default polish, closer to the words; the V8 flag is from a third-party guide.", source: "https://blakecrosley.com/guides/midjourney" },
  sref: { name: "Style reference", syntax: "--sref URL or code, --sw 0 to 1000", note: "Borrows a look from this tile, a studio anchor, or --sref random.", source: `${DOCS}/32180011136653-Style-Reference` },
  sw: { name: "Style weight", syntax: "--sw 0 to 1000", note: "Sets how strongly --sref steers the material (100 subtle, 250 balanced, 500–750 dominant).", source: `${DOCS}/32180011136653-Style-Reference` },
  version: { name: "Model version", syntax: "--v 8.2", note: "Pins the prompt to Midjourney V8.2 so style weight and raw flags stay predictable.", source: `${DOCS}/32859204029709-Parameter-List` },
  seed: { name: "Seed", syntax: "--seed n", note: "The same seed and prompt start from the same noise, so one change can be compared.", source: `${DOCS}/32859204029709-Parameter-List` },
});

/** Curated sibling style references (this tile, studio anchors, or random discovery). */
export const STYLE_REFS = Object.freeze({
  self: { label: "this tile", sigil: "@", url: "", sw: 250, note: "use this material's own seamless 384px tile as --sref" },
  vellum: { label: "vellum", sigil: "#", url: "https://texture.website/vellum.png", sw: 250, note: "pinned studio paper" },
  "stained-glass": { label: "teal glass", sigil: "~", url: "https://texture.website/stained-glass.png", sw: 300, note: "refracted teal and amber" },
  "risograph-ink": { label: "riso ink", sigil: "*", url: "https://texture.website/risograph-ink.png", sw: 280, note: "overprint ink grain" },
  brocade: { label: "brocade", sigil: "&", url: "https://texture.website/brocade.png", sw: 320, note: "woven sheen on dark ground" },
  kintsugi: { label: "kintsugi", sigil: "^", url: "https://texture.website/kintsugi.png", sw: 260, note: "gold-joined ceramic seams" },
  ...Object.fromEntries(STUDIES.map(({ id, label, sigil, preview, note }) => [id, { label, sigil, preview, note, url: `https://texture.website/${id}-style.jpg`, sw: 250 }])),
  random: { label: "random", sigil: "?", url: "random", sw: 250, note: "draw a new Midjourney style code" },
});

/** Superliminal Spw optical postures for material surfaces: the set's seven marks (workers/lib/postures.js), never printed glyphs. */
export const POSTURES = posturesOf({
  frame: "pinned square edges, crisp architectural boundary",
  potential: "translucent surface glow, soft internal refraction",
  probe: "raking inspection light across micro-relief",
  action: "a single struck mark, crisp impact relief catching the light",
  integration: "laminated layered strata, folded surface depth",
  confluence: "interwoven dual-material boundary and seam",
  conduit: "directional light gradient crossing the surface",
});

/** Pivots: one move each that turns a prompt into a neighbouring one, and the technique it teaches. */
export const PIVOTS = Object.freeze([
  { id: "invert", label: "invert", technique: "describe", says: "the figure becomes the ground" },
  { id: "tile", label: "tile", technique: "tile", says: "edges meet so the surface repeats" },
  { id: "permute", label: "permute", technique: "permute", says: "one ladder becomes four jobs" },
  { id: "weigh", label: "weigh", technique: "weigh", says: "the first material counts twice" },
  { id: "exclude", label: "exclude", technique: "exclude", says: "drop one quality with --no (-0.5 weight)" },
  { id: "chaos", label: "chaos", technique: "chaos", says: "results spread apart", steps: [0, 25, 50, 100] },
  { id: "weird", label: "weird", technique: "weird", says: "results turn strange", steps: [0, 250, 1000] },
  { id: "stylize", label: "stylize", technique: "stylize", says: "Midjourney's own taste, more or less", steps: [100, 250, 750, 0] },
  { id: "raw", label: "raw", technique: "raw", says: "closer to the words" },
  { id: "sref", label: "sref", technique: "sref", says: "attach this tile, a studio anchor, or random" },
  { id: "sw", label: "sw", technique: "sw", says: "how strongly --sref steers the material", steps: [250, 500, 750, 100] },
  { id: "v82", label: "v 8.2", technique: "version", says: "pin Midjourney V8.2 parameters" },
  { id: "posture", label: "posture", technique: "describe", says: "Spw optical posture (frame, hold, probe, strike, stack, bind, pass)" },
  { id: "seed", label: "seed", technique: "seed", says: "a fixed start, to compare one change" },
  { id: "lens", label: "lens", technique: "describe", says: "a genre in the making" },
]);

/** The views: a name before @ is whose eyes the page is seen through. */
export const VIEWS = Object.freeze({
  minimalist: {
    name: "Minimalist@",
    says: "the stage and one short prompt",
    brief: "Hold the picture still with one clean sentence. Press p for a bare plate.",
    pace: "quiet",
  },
  "prompt-engineer": {
    name: "PromptEngineer@",
    says: "every part of the prompt named, every pivot and technique",
    brief: "Every phrase named, every flag exposed. Change one seed or weight and compare.",
    pace: "crisp",
  },
  "story-designer": {
    name: "StoryDesigner@",
    says: "a scene with a moment and a trace",
    brief: "Begin with a room, a moment, and what was left behind on the surface.",
    pace: "measured",
  },
});
