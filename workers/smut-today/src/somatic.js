/**
 * Somatic architecture & fantasy vocabulary for smut.today.
 *
 * Desire rarely works as a binary switch. This module gives authors, critics,
 * and private readers a shared, non-clinical language across two structures:
 *
 *   1. Six preference gradients (tempo, pressure, voice, structure, warmth, edge),
 *      each with five plain-English stations so in-between states have names.
 *   2. Seven somatic phases (arrive -> notice -> hinge -> build -> brink -> crest -> land),
 *      governing how a scene breathes, pauses at consent, holds the shelf, and lands.
 *
 * Kept pure and self-contained so the exact same pacing and gradient math can
 * run both in the Worker (SSR / today.json / tests) and inside /app.js.
 */

export const GRADIENTS = Object.freeze([
  {
    key: "tempo",
    name: "Tempo",
    low: "held back",
    high: "immediate",
    stations: ["still", "unhurried", "measured", "urgent", "immediate"],
    authorNote: "Controls how long the room lets distance stay unbroken before contact accelerates.",
    criticAsk: "Is the speed earned by concrete details in the room, or merely declared?",
  },
  {
    key: "pressure",
    name: "Contact",
    low: "hovering",
    high: "pinned",
    stations: ["hovering", "light", "steady", "firm", "pinned"],
    authorNote: "Names the physical weight of touch: breath over skin versus hipbones held against oak.",
    criticAsk: "Can you feel the weight of each hand, or do bodies float without gravity?",
  },
  {
    key: "voice",
    name: "Voice",
    low: "spare",
    high: "unedited",
    stations: ["quiet", "spare", "candid", "blunt", "unedited"],
    authorNote: "Tracks how much speech carries the heat—from dry understatement to unedited filth.",
    criticAsk: "When arousal climbs, does the spoken voice still belong to the same mouth?",
  },
  {
    key: "structure",
    name: "Frame",
    low: "unguarded",
    high: "scored",
    stations: ["loose", "unguarded", "attentive", "directed", "scored"],
    authorNote: "Measures whether the scene improvises through familiarity or moves inside explicit terms.",
    criticAsk: "Where does agreement live—in an unspoken habit, a quick check, or a spoken clause?",
  },
  {
    key: "warmth",
    name: "Witness",
    low: "cool & watched",
    high: "close & laughing",
    stations: ["cool", "taut", "open", "warm", "nested"],
    authorNote: "Distinguishes cool composure and open-eyed tension from domestic humor and tenderness.",
    criticAsk: "Does the emotional temperature stay honest to the relationship established on line one?",
  },
  {
    key: "edge",
    name: "Edge",
    low: "straight through",
    high: "held at the shelf",
    stations: ["direct", "rolling", "drawn", "edged", "held"],
    authorNote: "Governs whether momentum breaks cleanly forward or stops right at the threshold to build charge.",
    criticAsk: "When the scene holds back, what new information arrives inside the pause?",
  },
]);

export const GRADIENT_KEYS = Object.freeze(GRADIENTS.map((g) => g.key));

export const DEFAULT_GRADIENT = Object.freeze({
  tempo: 50,
  pressure: 50,
  voice: 50,
  structure: 50,
  warmth: 50,
  edge: 50,
});

export const GRADIENT_PRESETS = Object.freeze({
  unhurried: {
    label: "No hurry",
    note: "Held-back tempo, cool witness, long pauses at the shelf.",
    values: { tempo: 18, pressure: 55, voice: 30, structure: 58, warmth: 32, edge: 82 },
  },
  immediate: {
    label: "All at once",
    note: "Fast lock, heavy hands, blunt voice, straight through the break.",
    values: { tempo: 88, pressure: 85, voice: 88, structure: 20, warmth: 42, edge: 22 },
  },
  close: {
    label: "Close & laughing",
    note: "Familiar warmth, unguarded timing, candid speech, soft landing.",
    values: { tempo: 50, pressure: 46, voice: 64, structure: 22, warmth: 92, edge: 48 },
  },
  scored: {
    label: "Inked terms",
    note: "Spoken clauses, composed stillness, exact syntax held to the brink.",
    values: { tempo: 24, pressure: 70, voice: 74, structure: 94, warmth: 24, edge: 92 },
  },
});

export const PHASES = Object.freeze([
  {
    key: "arrive",
    label: "Arrive",
    paceFactor: 1.0,
    role: "Ground the room: temperature, smell, and an object clock that measures time without telling the reader how to feel.",
  },
  {
    key: "notice",
    label: "Notice",
    paceFactor: 1.08,
    role: "First breach of ordinary distance—cool skin, caught lip, stolen olive, tilted chin—before the scene names itself.",
  },
  {
    key: "hinge",
    label: "Hinge",
    paceFactor: 1.24,
    role: "Consent made legible inside the heat. The moment either person could still step back, which makes staying electric.",
  },
  {
    key: "build",
    label: "Build",
    paceFactor: 0.94,
    role: "Rhythm and attention narrow. Concrete mechanics replace summary so the reader's body tracks weight, angle, and breath.",
  },
  {
    key: "brink",
    label: "Brink",
    paceFactor: 1.32,
    role: "The shelf. Syntax tightens or stalls; a pause or spoken demand multiplies charge right before release.",
  },
  {
    key: "crest",
    label: "Crest",
    paceFactor: 0.86,
    role: "Release without euphemism or performance: unguarded sound, pulse emptying, the other body still present in the room.",
  },
  {
    key: "land",
    label: "Land",
    paceFactor: 1.26,
    role: "Gravity returns. Water, cloth, sweater, or ink closes the nervous-system loop so the scene belongs to real adults.",
  },
]);

export const PHASE_MAP = Object.freeze(Object.fromEntries(PHASES.map((p) => [p.key, p])));

/**
 * Which somatic gradient a word-slot naturally tracks.
 * Note: `honorific` is intentionally excluded—what someone calls you is never
 * auto-tuned by a slider or calendar; it changes only on an explicit tap or Spw line.
 */
export const SLOT_AXIS = Object.freeze({
  touch: "pressure",
  grip: "pressure",
  hold: "pressure",
  weight: "pressure",
  paceWord: "tempo",
  speed: "tempo",
  rhythm: "tempo",
  cadence: "tempo",
  temperature: "warmth",
  aftertaste: "warmth",
  gaze: "warmth",
  closeness: "warmth",
  sound: "voice",
  speech: "voice",
  praise: "voice",
  stance: "structure",
  checkWord: "structure",
  order: "structure",
  rule: "structure",
  pause: "edge",
  tease: "edge",
  climb: "edge",
});

export function clampGradientValue(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 50;
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function normalizeGradient(input = {}) {
  const out = {};
  for (const key of GRADIENT_KEYS) {
    out[key] = Object.hasOwn(input, key) ? clampGradientValue(input[key]) : DEFAULT_GRADIENT[key];
  }
  return out;
}

export function stationWord(axisKey, value) {
  const axis = GRADIENTS.find((g) => g.key === axisKey);
  if (!axis) return "";
  const v = clampGradientValue(value);
  const idx = Math.min(axis.stations.length - 1, Math.floor((v / 100) * axis.stations.length));
  return axis.stations[idx];
}

/**
 * Measure how close a reader's dialed gradient sits to a room's authored profile.
 * Returns { score: 0..100, closest: [axisKey, ...], contrast: axisKey, summary: string }.
 */
export function gradientFit(dial = DEFAULT_GRADIENT, profile = DEFAULT_GRADIENT) {
  const d = normalizeGradient(dial);
  const p = normalizeGradient(profile);
  const diffs = GRADIENTS.map((g) => ({
    key: g.key,
    name: g.name.toLowerCase(),
    diff: Math.abs(d[g.key] - p[g.key]),
    roomWord: stationWord(g.key, p[g.key]),
    dialWord: stationWord(g.key, d[g.key]),
    delta: p[g.key] - d[g.key],
  }));
  const meanDiff = diffs.reduce((acc, item) => acc + item.diff, 0) / diffs.length;
  const score = Math.max(0, Math.min(100, Math.round(100 - meanDiff)));
  const byClose = [...diffs].sort((a, b) => a.diff - b.diff);
  const byFar = [...diffs].sort((a, b) => b.diff - a.diff);
  const near = byClose.filter((x) => x.diff <= 26).slice(0, 2);
  const far = byFar[0];

  let summary;
  if (!near.length) {
    summary = `A deliberate contrast: ${far.roomWord} on ${far.name} instead of ${far.dialWord}.`;
  } else if (far.diff <= 24) {
    summary = `Sits close to your dial—especially ${near.map((x) => `${x.roomWord} ${x.name}`).join(" and ")}.`;
  } else {
    summary = `Matches your ${near.map((x) => `${x.roomWord} ${x.name}`).join(" and ")}; leans ${far.roomWord} on ${far.name}.`;
  }

  return {
    score,
    closest: near.map((x) => x.key),
    contrast: far.diff > 24 ? far.key : null,
    summary,
  };
}

/**
 * Pick a word-slot choice along a reader's dialed gradient when choices are
 * ordered from low pole to high pole (never used for honorifics).
 */
export function pickSlotForGradient(slotName, choices = [], dial = null) {
  if (!dial || !choices.length) return choices[0] || "";
  const axis = SLOT_AXIS[slotName];
  if (!axis || !Object.hasOwn(dial, axis)) return choices[0] || "";
  const v = clampGradientValue(dial[axis]);
  const idx = Math.min(choices.length - 1, Math.floor((v / 100) * choices.length));
  return choices[idx] || choices[0] || "";
}

/**
 * Convert a chosen station index inside a gradient-ordered word slot back into
 * a 0..100 axis value so tuning a sentence smoothly steers room pacing.
 */
export function slotDialValue(idx, count) {
  if (!Number.isFinite(idx) || !Number.isFinite(count) || count <= 1) return 50;
  const clamped = Math.max(0, Math.min(count - 1, idx));
  return Math.round((clamped / (count - 1)) * 100);
}

/**
 * Somatic beat timing for "Timed unfold": breathes with the paragraph's phase,
 * its word weight, and any dialed tempo/edge gradient.
 */
export function phaseDelayMs({ baseMs = 2000, jitterMs = 600, phase = "build", words = 42, idx = 0, dial = null } = {}) {
  const phaseDef = PHASE_MAP[phase] || PHASE_MAP.build;
  const weight = Math.min(1.45, Math.max(0.65, words / 42));
  const wave = ((idx * 37) % 100) / 100 - 0.5;
  let tempoScale = 1;
  let edgeBoost = 1;
  if (dial) {
    const tempo = clampGradientValue(dial.tempo);
    const edge = clampGradientValue(dial.edge);
    /* Low tempo stretches pauses up to 1.38x; high tempo tightens down to 0.62x. */
    tempoScale = 1.38 - (tempo / 100) * 0.76;
    /* High edge lingers specifically on the hinge and brink beats. */
    if (phase === "hinge" || phase === "brink") {
      edgeBoost = 0.85 + (edge / 100) * 0.5;
    }
  }
  const raw = baseMs * weight * phaseDef.paceFactor * tempoScale * edgeBoost + wave * jitterMs;
  return Math.max(550, Math.min(9500, Math.round(raw)));
}

/**
 * Craft families for the shared Fantasy Lexicon (/lexicon/).
 * Organizes concrete phrases from the rooms by what they actually do in a scene.
 */
export const LEXICON_FAMILIES = Object.freeze([
  {
    key: "clock",
    title: "Threshold & object clock",
    gloss: "Real objects keep time so the narrator never has to announce that a scene is slow or urgent.",
    entries: [
      { phrase: "ticking back toward room temperature", room: "after-hours", note: "Cooling iron gives a slow scene an audible countdown." },
      { phrase: "green vacancy sign", room: "dispatch", note: "Cheap motel light anchors speed in a place rather than a blur." },
      { phrase: "where all the drawers stick", room: "threshold", note: "Domestic friction establishes years of shared history in five words." },
      { phrase: "timer face-down", room: "dossier", note: "Hidden duration turns time itself into a negotiated instrument." },
    ],
  },
  {
    key: "hinge",
    title: "The hinge: consent as heat",
    gloss: "Permission works best when refusal stays visibly possible—that clarity is what lets the floor drop.",
    entries: [
      { phrase: "nobody washed away", room: "after-hours", note: "Unfinished work on skin signals who stayed on purpose." },
      { phrase: "deadbolt thrown", room: "dispatch", note: "A single mechanical click separates the highway from unedited speech." },
      { phrase: "polite fiction", room: "threshold", note: "Naming the pretext out loud turns affectionate teasing into explicit intent." },
      { phrase: "hands open palms-up", room: "dossier", note: "Posture carries a spoken clause into the body before anyone touches." },
    ],
  },
  {
    key: "contact",
    title: "Contact, weight & specificity",
    gloss: "Precision about temperature, pressure, and angle replaces generic anatomical shorthand.",
    entries: [
      { phrase: "flat of her tongue", room: "after-hours", note: "Surface area and pace carry more charge than intensity adjectives." },
      { phrase: "rough-knuckled and hot", room: "dispatch", note: "Texture plus temperature makes a hand immediately legible on skin." },
      { phrase: "specific education", room: "threshold", note: "Familiar touch reads hotter when it proves attention over time." },
      { phrase: "kept your head all week", room: "dossier", note: "Acknowledgment of the waiting between scenes extends the room across days." },
    ],
  },
  {
    key: "land",
    title: "Landing & nervous-system return",
    gloss: "How two bodies come down determines whether a fantasy feels complete or cut off at climax.",
    entries: [
      { phrase: "without letting go", room: "after-hours", note: "Small sustained contact after release keeps slowness intact outdoors." },
      { phrase: "without a word", room: "dispatch", note: "Quiet practical care balances a scene driven by noisy spoken heat." },
      { phrase: "unmatched socks", room: "threshold", note: "Ordinary comedy brings tenderness back without sentimentality." },
      { phrase: "in wet black ink", room: "dossier", note: "Closing a ritual in the same material grammar that opened it keeps the contract whole." },
    ],
  },
]);

export const CRITIQUE_QUESTIONS = Object.freeze([
  {
    title: "Does the room keep time?",
    ask: "Point to the concrete object or sensory shift that carries pace—cooling iron, a deadbolt, a cold burner, a timer face-down. If the prose only says 'slowly' or 'urgently', the clock is missing.",
  },
  {
    title: "Where is the hinge?",
    ask: "Find the exact sentence where either body could still walk out and chooses not to. Strong erotic tension lives in visible agency, not inevitability.",
  },
  {
    title: "Does the voice survive peak arousal?",
    ask: "Read only the dialogue (use the Voices toggle inside any room). Does the person at the brink still sound like the person who opened the door, or did they flatten into generic porn cadence?",
  },
  {
    title: "Which gradient is carrying the heat, and which is holding restraint?",
    ask: "Most memorable scenes pull two gradients in opposite directions—e.g. urgent tempo paired with spare voice, or scored structure paired with warm praise.",
  },
  {
    title: "Does the landing belong to the same bodies?",
    ask: "Check the last paragraph: water, cloth, coffee, a joke, a coat sleeve. Aftercare works when it stays in the room's actual voice instead of switching to a PSA.",
  },
]);

/** Serialize pure gradient/pacing helpers for inclusion inside /app.js. */
export function serializeSomaticClient() {
  const fn = (f) => f.toString().replace(/^export\s+/, "");
  return [
    `const GRADIENTS = ${JSON.stringify(GRADIENTS)};`,
    `const GRADIENT_KEYS = ${JSON.stringify(GRADIENT_KEYS)};`,
    `const DEFAULT_GRADIENT = ${JSON.stringify(DEFAULT_GRADIENT)};`,
    `const GRADIENT_PRESETS = ${JSON.stringify(GRADIENT_PRESETS)};`,
    `const PHASE_MAP = ${JSON.stringify(PHASE_MAP)};`,
    `const SLOT_AXIS = ${JSON.stringify(SLOT_AXIS)};`,
    fn(clampGradientValue),
    fn(normalizeGradient),
    fn(stationWord),
    fn(gradientFit),
    fn(pickSlotForGradient),
    fn(slotDialValue),
    fn(phaseDelayMs),
  ].join("\n  ");
}
