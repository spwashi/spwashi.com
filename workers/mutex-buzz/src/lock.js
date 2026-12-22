// mutex.buzz: the lock. One concept holds the frame at a time. A hold is
// time-boxed to the season clock: cycles close on the 13th, the 26th, and the
// last day of the month (UTC). When nothing else holds the lock, a laminated
// folio does, so the resting state is the work itself. Waiting holders line
// up in public.
//
// Pure, with no DOM: the carry writes the schedule and the pages' first state
// with it, the pages' script (assets/mutex.js) works out "now" with it in the
// reader's browser, and the tests read it. Copied byte for byte into assets/
// by carry.mjs. The hold's two lines come from workers/lib/hold.js; the
// browser loads that import at /lib/hold.js, which the carry copies byte for
// byte. The rule and the folios
// are the ones site-hub-next/src/mutex.js served; the folios' images are this
// host's own files now.

import { formatTurn, HOLD_MS, holdLines, holdTurn } from "../../lib/hold.js";

/** Resting holders: one laminated folio per cycle, from the September 26 release. */
export const FOLIOS = Object.freeze({
  A: { kind: "folio", title: "Lined stage facade", image: "/folios/lined-stage-facade.webp", width: 1024, height: 808, alt: "Pale yellow and violet wash over lined paper, a row of faint pencil cards above a wide stage-like facade" },
  B: { kind: "folio", title: "Teal Stripes Vibes wash", image: "/folios/teal-stripes-vibes-wash.webp", width: 803, height: 1024, alt: "Violet and teal wash over a small pink panel and a Teal Stripes Vibes label" },
  C: { kind: "folio", title: "factshift cabinet", image: "/folios/factshift-cabinet.webp", width: 795, height: 1024, alt: "The factshift.com interface drawn as a folio: its name and a wide panel over a grid of keys, washed in sea green and pink" },
});

/**
 * Agreed holds, each for one cycle: { kind, title, image, width, height, alt,
 * cycleStart: "YYYY-MM-DD" }. A hold starts at a close and releases at the
 * next. Empty today: the folios rest in the frame.
 */
export const HOLDS = Object.freeze([]);

/** Holders waiting their turn, in order. Being next is visible; nobody pays to jump it mid-cycle. */
export const QUEUE = Object.freeze([]);

/** The three cycles of a month, by the day each starts, and its name. */
export const CYCLES = Object.freeze([{ cycle: "A", from: 1, through: "13th" }, { cycle: "B", from: 14, through: "26th" }, { cycle: "C", from: 27, through: "the last day" }]);

const pad = (n) => String(n).padStart(2, "0");
export const ymd = (d) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

/** The cycle a date sits in: A to the 13th, B to the 26th, C to month's end. */
export function cycleFor(date) {
  const y = date.getUTCFullYear(), m = date.getUTCMonth(), d = date.getUTCDate();
  const index = d <= 13 ? 0 : d <= 26 ? 1 : 2;
  const since = new Date(Date.UTC(y, m, [1, 14, 27][index]));
  const releasesAt = index < 2 ? new Date(Date.UTC(y, m, [14, 27][index])) : new Date(Date.UTC(y, m + 1, 1));
  return { cycle: "ABC"[index], since, releasesAt };
}

/** What holds the lock at a moment: an agreed hold for that cycle, or the cycle's folio. */
export function holderFor(date) {
  const c = cycleFor(date);
  const holder = HOLDS.find((h) => h.cycleStart === ymd(c.since)) || FOLIOS[c.cycle];
  return { ...holder, cycle: c.cycle, since: c.since.toISOString(), releasesAt: c.releasesAt.toISOString(), queue: QUEUE.map(({ title, kind }) => ({ title, kind })) };
}

/** Every hold from one date up to another, in order, each with its holder. */
export function scheduleBetween(from, until) {
  const holds = [];
  for (let at = cycleFor(from).since; at < until; at = cycleFor(at).releasesAt) {
    const { queue, ...hold } = holderFor(at);
    holds.push(hold);
  }
  return holds;
}

/** A date as "November 14", in UTC, where the closes are kept. */
export const monthDay = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });

/** The last day a hold covers, as "November 26". */
export const lastDay = (holder) => monthDay(new Date(Date.parse(holder.releasesAt) - 1).toISOString());

/**
 * What holds now, as one line of Spw beneath lock.spw: the value mark on the
 * hold, its cycle as the mode, the holder as the body, and its days as the
 * scene, from its first day toward its last.
 */
export function nowLine(holder) {
  return holdLines(holder, holder.since)[0];
}

/** How long until a hold lets go, said plainly. */
export function untilRelease(holder, now) {
  const ms = Date.parse(holder.releasesAt) - now.getTime();
  const hours = Math.max(0, Math.round(ms / 3_600_000));
  if (hours < 1) return "releases within the hour";
  if (hours < 36) return `releases in ${hours} ${hours === 1 ? "hour" : "hours"}`;
  return `releases in ${Math.round(hours / 24)} days`;
}

/** A hold's sub-quantum: an hour. The same hour workers/lib/hold.js counts. */
export const TURN_MS = HOLD_MS;
const GOLDEN = 2.399963229728653;

/**
 * Which turn of its hold a moment is in, and what the cell shows then: the
 * holder whole on its first and last turns, and between them a detail that
 * walks the work on a golden-angle spiral, one step an hour. (fx, fy) is the
 * detail's centre, as a share of the picture; zoom is how close it comes.
 */
export function turnOf(holder, now) {
  const { index, of } = holdTurn(holder, now);
  if (index === 0 || index === of - 1) return { index, of, zoom: 1, fx: 0.5, fy: 0.5 };
  const r = 0.2 * Math.sqrt((index % 97) / 97);
  const a = index * GOLDEN;
  return { index, of, zoom: 1.8, fx: Math.round((0.5 + r * Math.cos(a)) * 1000) / 1000, fy: Math.round((0.5 + r * Math.sin(a)) * 1000) / 1000 };
}

/** The turn as a line of Spw: a measure, its place in the hold as a ratio the number reader takes. */
export const turnLine = (turn) => formatTurn(turn.index, turn.of);

/** The time left in a hold, to the second: "9d 14h 22m 05s", or "0s" once it has let go. */
export function countdown(holder, now) {
  let s = Math.max(0, Math.floor((Date.parse(holder.releasesAt) - now.getTime()) / 1000));
  const d = Math.floor(s / 86_400); s -= d * 86_400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  const two = (n) => String(n).padStart(2, "0");
  if (d) return `${d}d ${h}h ${two(m)}m ${two(s)}s`;
  if (h) return `${h}h ${two(m)}m ${two(s)}s`;
  if (m) return `${m}m ${two(s)}s`;
  return `${s}s`;
}

/** The dial's canvas and ring, in its own units. */
export const DIAL = Object.freeze({ size: 600, r: 262 });

const point = (angle, r = DIAL.r) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return [Math.round((DIAL.size / 2 + r * Math.cos(a)) * 10) / 10, Math.round((DIAL.size / 2 + r * Math.sin(a)) * 10) / 10];
};
const arc = (from, to, r = DIAL.r) => {
  const [x1, y1] = point(from, r);
  const [x2, y2] = point(to, r);
  return `M${x1} ${y1}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

/**
 * The month as a dial: the three holds as arcs around a ring, sized by their
 * days, with a gap at each close; where a moment sits on it; and the part of
 * its hold still to run. Angles start at the top and run clockwise.
 */
export function dialOf(date) {
  const y = date.getUTCFullYear(), m = date.getUTCMonth();
  const start = Date.UTC(y, m, 1);
  const end = Date.UTC(y, m + 1, 1);
  const angleOf = (t) => ((t - start) / (end - start)) * 360;
  const gap = 1.6;
  const holds = CYCLES.map(({ cycle, from }, i) => {
    const a = angleOf(Date.UTC(y, m, from));
    const b = i < 2 ? angleOf(Date.UTC(y, m, CYCLES[i + 1].from)) : 360;
    const [lx, ly] = point((a + b) / 2, DIAL.r + 28);
    return { cycle, path: arc(a + gap, b - gap), label: { x: lx, y: ly }, from: a, to: b };
  });
  const now = angleOf(date.getTime());
  const current = holds.find((h) => now >= h.from && now < h.to) ?? holds[2];
  const [nx, ny] = point(now);
  return {
    holds,
    current: current.cycle,
    needle: { x: nx, y: ny, angle: Math.round(now * 10) / 10 },
    // The rest of the hold: from now to its close.
    rest: arc(Math.min(now, current.to - gap - 0.1), current.to - gap),
    elapsed: (now - current.from) / (current.to - current.from),
  };
}

const DAY_MS = 86_400_000;

/** The ISO week a moment falls in, in UTC: { year, week }. Weeks start Monday; week 1 holds the year's first Thursday. */
export function isoWeek(date) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - weekday + 3);
  const year = day.getUTCFullYear();
  const january4 = new Date(Date.UTC(year, 0, 4));
  const week = 1 + Math.round(((day - january4) / DAY_MS - 3 + ((january4.getUTCDay() + 6) % 7)) / 7);
  return { year, week };
}

/**
 * Which day of its hold a moment is: 1 on the hold's first day. A and B run
 * thirteen days, so the day is the month's day counted modulo 13; C runs to
 * the month's end, two to five days.
 */
export function dayOf(holder, now) {
  const since = Date.parse(holder.since);
  const of = Math.round((Date.parse(holder.releasesAt) - since) / DAY_MS);
  const index = Math.min(of, Math.max(1, Math.floor((now.getTime() - since) / DAY_MS) + 1));
  return { index, of };
}

/**
 * The moment's clock as a line of Spw, beside the rule's own clock line
 * ($clock[utc]{13th, 26th, last_day}): the week, and the day of the hold.
 */
export function clockLine(holder, now) {
  const { week } = isoWeek(now);
  const day = dayOf(holder, now);
  return `$clock[utc]{w${week}, day ${day.index}/${day.of}}`;
}

/** Minutes until the cell turns to its next detail, or null on the hold's last hour. */
export function nextTurnIn(holder, now) {
  const turn = turnOf(holder, now);
  if (turn.index >= turn.of - 1) return null;
  const next = Date.parse(holder.since) + (turn.index + 1) * TURN_MS;
  return Math.max(1, Math.ceil((next - now.getTime()) / 60_000));
}

/** How long ago a moment was, said plainly. */
export function agoWords(ms) {
  const minutes = Math.max(0, Math.round(ms / 60_000));
  if (minutes < 2) return "a moment ago";
  if (minutes < 90) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 36) return `${hours} hours ago`;
  const days = Math.round(hours / 24);
  if (days < 14) return `${days} days ago`;
  return `${Math.round(days / 7)} weeks ago`;
}

/** What a reader's browser keeps of a visit, so the next one can say what changed. Nothing leaves the device. */
export function seenAt(now) {
  const holder = holderFor(now);
  return { at: now.getTime(), since: holder.since, title: holder.title, turn: turnOf(holder, now).index };
}

/**
 * The line under the holder: what changed since the reader last looked, and
 * when the next thing will. `seen` is what seenAt kept on the last visit, or
 * null on the first.
 */
export function sinceWords(seen, now) {
  const holder = holderFor(now);
  const minutes = nextTurnIn(holder, now);
  const next = minutes === null ? "The lock lets go at the close." : `The next detail turns in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
  const valid = seen && Number.isFinite(seen.at) && seen.at <= now.getTime() && typeof seen.since === "string";
  if (!valid) return `A new detail of the holder every hour, and a new holder at each close. ${next}`;
  const ago = agoWords(now.getTime() - seen.at);
  if (seen.since !== holder.since) {
    let closes = 0;
    for (let at = cycleFor(new Date(seen.at)).releasesAt; at <= now; at = cycleFor(at).releasesAt) closes += 1;
    const handed = closes === 1 && seen.title !== holder.title
      ? `${seen.title} let go, and ${holder.title} took the frame`
      : `${closes} ${closes === 1 ? "close" : "closes"} passed, and ${holder.title} holds the frame now`;
    return `Since your last look, ${ago}: ${handed}. ${next}`;
  }
  const turns = turnOf(holder, now).index - seen.turn;
  if (turns <= 0) return `Same hour as your last look. ${next}`;
  return `Since your last look, ${ago}: ${turns} new ${turns === 1 ? "detail" : "details"} of ${holder.title}. ${next}`;
}

/* ---------- Multidimensional prime subdivisions & folio seeding ---------- */

/**
 * Coprime prime-cadence subdivisions anchored to the hold's UTC start.
 * 13 minutes (780s) echoes the 13-day cycle at human-session scale while staying
 * coprime to 24h (1440m), so beat phases walk across days without locking to clock hours.
 */
export const PRIME_SUBDIVISIONS = Object.freeze([
  Object.freeze({ id: "hold", prime: 13, unit: "days", ms: 13 * DAY_MS, says: "one cycle A or B; C closes the month" }),
  Object.freeze({ id: "watch", prime: 3, unit: "hours", ms: 3 * 3_600_000, says: "eight three-hour watches around the UTC day" }),
  Object.freeze({ id: "turn", prime: 97, unit: "hours", ms: TURN_MS, says: "one hour per golden-angle detail (mod 97)" }),
  Object.freeze({ id: "beat", prime: 13, unit: "minutes", ms: 13 * 60_000, says: "thirteen-minute prime beat, coprime to 24h" }),
  Object.freeze({ id: "breath", prime: 7, unit: "seconds", ms: 7_000, says: "seven-second micro-pulse for live pacing" }),
]);

const WATCH_NAMES = Object.freeze(["deep", "before_dawn", "morning", "midday", "afternoon", "dusk", "evening", "late"]);
const WATCH_LIGHTS = Object.freeze(["night", "dawn", "daylight", "noon", "sunlit", "dusk", "lamplight", "candlelight"]);

/** Resting folio pairings across sibling hosts so each cycle seeds a coherent world. */
export const FOLIO_SYNERGIES = Object.freeze({
  A: Object.freeze({
    cycle: "A",
    folio: "Lined stage facade",
    material: "ledger-paper",
    companion: "vellum",
    vibe: "ledger",
    shot: "wide",
    register: "ruled paper, pencil cards, faint violet wash",
  }),
  B: Object.freeze({
    cycle: "B",
    folio: "Teal Stripes Vibes wash",
    material: "sea-glass",
    companion: "mulberry-paper",
    vibe: "harbor",
    shot: "close-up",
    register: "teal and violet wash over a small pink panel",
  }),
  C: Object.freeze({
    cycle: "C",
    folio: "factshift cabinet",
    material: "card-stock",
    companion: "verdigris-paint",
    vibe: "lantern",
    shot: "medium",
    register: "sea-green cabinet, grid of keys, pink wash",
  }),
});

const BEAT_MS = 13 * 60_000;
const BREATH_MS = 7_000;
const WATCH_MS = 3 * 3_600_000;

/**
 * Prime-harmonic coordinates for a moment inside its hold:
 *   - watch (0..7, 3-hour UTC slice + lighting name)
 *   - beat (13-minute prime quantum inside the hold + progress 0..1)
 *   - breath (7-second micro-pulse inside the beat)
 *   - chord: coprime residues over [3, 7, 13, 37, 97] (979,797 unique beats)
 */
export function primesOf(holder, now) {
  const since = Date.parse(holder.since);
  const until = Date.parse(holder.releasesAt);
  const elapsed = Math.max(0, Math.min(until - since - 1, now.getTime() - since));
  const beat = Math.floor(elapsed / BEAT_MS);
  const beatOf = Math.max(1, Math.ceil((until - since) / BEAT_MS));
  const beatProgress = (elapsed % BEAT_MS) / BEAT_MS;
  const beatNextSec = Math.max(1, Math.ceil((BEAT_MS - (elapsed % BEAT_MS)) / 1000));
  const breath = Math.floor((elapsed % BEAT_MS) / BREATH_MS);
  const watchIndex = Math.floor((now.getUTCHours() * 3_600_000 + now.getUTCMinutes() * 60_000) / WATCH_MS) % 8;
  const turn = turnOf(holder, now);
  const epochBeat = Math.floor(now.getTime() / BEAT_MS);
  const chord = {
    p3: epochBeat % 3,
    p7: epochBeat % 7,
    p13: beat % 13,
    p37: epochBeat % 37,
    p97: turn.index % 97,
  };
  return {
    watch: { index: watchIndex, name: WATCH_NAMES[watchIndex], light: WATCH_LIGHTS[watchIndex] },
    beat: { index: beat, of: beatOf, progress: Math.round(beatProgress * 1000) / 1000, nextSec: beatNextSec },
    breath,
    turn: turn.index,
    chord,
    epochBeat,
  };
}

/** Deterministic 32-bit FNV-1a integer + 8-hex seed derived from hold + 13-minute prime beat. */
export function seedOf(holder, now) {
  const p = primesOf(holder, now);
  const key = `${holder.cycle}|${holder.since}|${p.beat.index}|${p.chord.p13}|${p.chord.p37}|${p.chord.p97}`;
  let h = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const number = (h % 999_983) + 1; // prime modulus < 1e6, clean for --seed and ?seed=
  const hex = h.toString(16).padStart(8, "0");
  return { number, hex, key, ...p };
}

/** Parser-verified Spw line encoding the active cycle's prime beat, watch, and deterministic seed. */
export function seedLine(holder, now) {
  const s = seedOf(holder, now);
  return `=seed[${holder.cycle}]{beat_${s.beat.index + 1}, ${s.watch.name}, p${s.chord.p13}_${s.chord.p37}_${s.chord.p97}}(s${s.number})<folio>`;
}

/** Cross-host links seeded by the active cycle's folio, watch light, and prime beat. */
export function folioSynergyOf(holder, now) {
  const base = FOLIO_SYNERGIES[holder.cycle] ?? FOLIO_SYNERGIES.A;
  const seed = seedOf(holder, now);
  const light = seed.watch.light;
  const line = seedLine(holder, now);
  return {
    ...base,
    light,
    seed: seed.number,
    hex: seed.hex,
    line,
    links: {
      texture: `https://texture.website/${base.material}/~${base.companion}?light=${light}&seed=${seed.number}&format=tile`,
      vibes: `https://tealstripesvibes.com/@lock`,
      attention: `https://attention.productions/${base.vibe}?shot=${base.shot}&light=${light}`,
      canvas: `https://factshift.center/?spw=${encodeURIComponent(line)}`,
      quest: `https://spw.quest/build?script=${encodeURIComponent(line)}#build`,
    },
  };
}

/* ---------- Algopunk digital register & novel Midjourney seed forge ---------- */

export const CRT_MODULUS = 3 * 7 * 13 * 37 * 97; // 979,797 coprime beat states

/**
 * Six compositional render archetypes for Midjourney V8.2. Each translates the
 * same temporal lock beat and radial cut geometry into a distinct physical or
 * algopunk visual discipline.
 */
export const MIDJOURNEY_LENSES = Object.freeze({
  algopunk: Object.freeze({
    id: "algopunk",
    label: "Algopunk hardware plate",
    defaultAspect: "4:5",
    defaultTile: false,
    stylizeBias: 180,
    chaosBias: 12,
    weirdBias: 60,
    srefStudy: "pine-resin",
    describe: (ctx) =>
      `hand-etched copper circuit plate potted in beeswax and ${ctx.material}, ${ctx.phrase}, punchcard prime perforations (${ctx.chordTag}), phosphor oscilloscope reticle ticks, tactile brutalist bevels, dark anodized brass housing`,
  }),
  tile: Object.freeze({
    id: "tile",
    label: "Seamless material tile",
    defaultAspect: "1:1",
    defaultTile: true,
    stylizeBias: 120,
    chaosBias: 6,
    weirdBias: 0,
    srefStudy: "honeycomb-wax",
    describe: (ctx) =>
      `seamless material surface study on ${ctx.material} laminated with ${ctx.companion}, ${ctx.phrase}, subtle hand-ruled registration grain, edge-to-edge uniform relief`,
  }),
  architectural: Object.freeze({
    id: "architectural",
    label: "Cutaway chamber maquette",
    defaultAspect: "16:9",
    defaultTile: false,
    stylizeBias: 240,
    chaosBias: 10,
    weirdBias: 25,
    srefStudy: "mycelium-paper",
    describe: (ctx) =>
      `architectural scale model of a quiet sanctuary chamber cut from ${ctx.material} and ${ctx.companion}, radial skylight oculus echoing ${ctx.phrase}, raking shadow shafts, museum maquette craft`,
  }),
  botanical: Object.freeze({
    id: "botanical",
    label: "Speculative specimen folio",
    defaultAspect: "4:5",
    defaultTile: false,
    stylizeBias: 210,
    chaosBias: 14,
    weirdBias: 45,
    srefStudy: "cicada-wing",
    describe: (ctx) =>
      `archival natural-history specimen plate mounted on ${ctx.material} with translucent ${ctx.companion} wings, mineral-botanical hybrid structure showing ${ctx.phrase}, copperplate vernier ruler ticks along margin`,
  }),
  monolith: Object.freeze({
    id: "monolith",
    label: "Brutalist signal totem",
    defaultAspect: "9:16",
    defaultTile: false,
    stylizeBias: 260,
    chaosBias: 16,
    weirdBias: 40,
    srefStudy: "pine-resin",
    describe: (ctx) =>
      `weathered cast ceramic and brushed brass temporal lock monolith in still mist, recessed hexagonal aperture bearing ${ctx.phrase}, carved ${ctx.material} relief bands, quiet monumental scale`,
  }),
  "ui-artifact": Object.freeze({
    id: "ui-artifact",
    label: "Tactile synth faceplate",
    defaultAspect: "16:9",
    defaultTile: false,
    stylizeBias: 160,
    chaosBias: 8,
    weirdBias: 30,
    srefStudy: "honeycomb-wax",
    describe: (ctx) =>
      `overhead industrial design photograph of a bespoke field-recorder and clockwork synthesizer faceplate, dark walnut and ${ctx.material} inlay, engraved radial dial geometry (${ctx.phrase}), warm amber micro-LEDs and knurled brass dials`,
  }),
});

/** Optical / photographic capture finishes paired with any Midjourney lens. */
export const MIDJOURNEY_OPTICS = Object.freeze({
  macro: Object.freeze({ id: "macro", label: "100mm macro bellows", cue: "100mm macro bellows lens, crisp micro-relief texture, shallow raking edge light" }),
  flatbed: Object.freeze({ id: "flatbed", label: "Orthographic flatbed scan", cue: "orthographic high-resolution flatbed archival scan, even cross-polarized illumination, zero lens distortion" }),
  shift: Object.freeze({ id: "shift", label: "4x5 architectural shift", cue: "4x5 large-format tilt-shift film photograph, razor edge geometry, fine natural grain" }),
  copy: Object.freeze({ id: "copy", label: "Cross-polarized copy stand", cue: "cross-polarized museum copy-stand documentation, matte shadow control, true pigment fidelity" }),
  anamorphic: Object.freeze({ id: "anamorphic", label: "Anamorphic tungsten plate", cue: "anamorphic medium-format tungsten cinema plate, subtle amber halation, deep wax shadows" }),
});

export const MIDJOURNEY_ASPECTS = Object.freeze(["1:1", "4:5", "16:9", "9:16", "21:9"]);

const CYCLE_SIGNALS = Object.freeze({
  A: Object.freeze({ name: "amber-ledger", hex: "#ffc53d", ink: "#ff9f43" }),
  B: Object.freeze({ name: "phosphor-teal", hex: "#7be8c7", ink: "#a7e3b4" }),
  C: Object.freeze({ name: "logic-violet", hex: "#d9bcff", ink: "#ffc53d" }),
});

/**
 * Exact Chinese Remainder Theorem index in [0, 979,797) for a prime chord
 * (p3, p7, p13, p37, p97). Pairwise coprime inverses are precomputed constants.
 */
export function crtIndexOf({ p3, p7, p13, p37, p97 }) {
  const sum =
    p3 * 326_599 * 1 +
    p7 * 139_971 * 6 +
    p13 * 75_369 * 5 +
    p37 * 26_481 * 10 +
    p97 * 10_101 * 15;
  return ((sum % CRT_MODULUS) + CRT_MODULUS) % CRT_MODULUS;
}

/**
 * Deterministic 5x5 bilaterally symmetric algopunk cellular bit-matrix (25 booleans)
 * stepped by seed hash, prime beat, and live thread acquire count.
 */
export function cellularGlyphOf(seedNumber, acquires = 0, breath = 0) {
  let state = ((seedNumber >>> 0) ^ Math.imul((acquires + 1) >>> 0, 2654435761) ^ Math.imul((breath + 1) >>> 0, 2246822519)) >>> 0;
  const nextBit = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return ((state >>> 24) & 1) === 1;
  };
  const grid = new Array(25).fill(false);
  for (let row = 0; row < 5; row += 1) {
    const a = nextBit();
    const b = nextBit();
    const c = nextBit();
    grid[row * 5 + 0] = a;
    grid[row * 5 + 1] = b;
    grid[row * 5 + 2] = c;
    grid[row * 5 + 3] = b;
    grid[row * 5 + 4] = a;
  }
  // Keep center cell anchored so the 5x5 stamp always reads as a centered lock mark.
  grid[12] = true;
  return grid;
}

/**
 * Algopunk digital design register for any moment (or stepped beat offset).
 * Increments deterministically across cycles, hour turns, 13-minute prime beats,
 * 7-second breaths, and live thread acquires.
 */
export function registerOf(holder, now, { acquires = 0, beatOffset = 0 } = {}) {
  const steppedDate = beatOffset ? new Date(now.getTime() + beatOffset * BEAT_MS) : now;
  const activeHolder = beatOffset ? holderFor(steppedDate) : holder;
  const s = seedOf(activeHolder, steppedDate);
  const crt = crtIndexOf(s.chord);
  const revNum = ((s.epochBeat + acquires) >>> 0) & 0xffff;
  const revHex = revNum.toString(16).toUpperCase().padStart(4, "0");
  const glyph = cellularGlyphOf(s.number, acquires, s.breath);
  const signal = CYCLE_SIGNALS[activeHolder.cycle] ?? CYCLE_SIGNALS.A;
  // Deterministic Midjourney parameter drifts bounded to clean studio ranges.
  const stylize = 80 + (s.chord.p37 * 15);
  const chaos = (s.chord.p13 * 2) + s.chord.p3;
  const weird = s.chord.p7 * 25;
  return {
    holder: activeHolder,
    at: steppedDate.toISOString(),
    beatOffset,
    acquires,
    seed: s.number,
    hex: s.hex.toUpperCase(),
    revHex,
    crt,
    crtModulus: CRT_MODULUS,
    chord: s.chord,
    beat: s.beat,
    breath: s.breath,
    turn: s.turn,
    watch: s.watch,
    signal,
    glyph,
    tuning: { stylize, chaos, weird },
  };
}

/**
 * Derive a complete, novel Midjourney V8.2 prompt packet + parser-verified Spw
 * forge expression from a lock register and visual seed knobs.
 */
export function midjourneyPacket(holder, now, opts = {}) {
  const reg = registerOf(holder, now, {
    acquires: Number.isFinite(opts.acquires) ? opts.acquires : 0,
    beatOffset: Number.isFinite(opts.beatOffset) ? opts.beatOffset : 0,
  });
  const cycle = Object.hasOwn(FOLIO_SYNERGIES, opts.cycle) ? opts.cycle : reg.holder.cycle;
  const folio = FOLIO_SYNERGIES[cycle] ?? FOLIO_SYNERGIES.A;
  const lens = MIDJOURNEY_LENSES[opts.lens] ?? MIDJOURNEY_LENSES.algopunk;
  const optics = MIDJOURNEY_OPTICS[opts.optics] ?? MIDJOURNEY_OPTICS.macro;
  const aspect = MIDJOURNEY_ASPECTS.includes(opts.aspect) ? opts.aspect : lens.defaultAspect;
  const tile = typeof opts.tile === "boolean" ? opts.tile : lens.defaultTile;
  const seed = Number.isInteger(opts.seed) && opts.seed >= 0 ? opts.seed : reg.seed;
  const light = typeof opts.light === "string" && opts.light ? opts.light : reg.watch.light;
  const scale = typeof opts.scale === "string" && opts.scale ? opts.scale : "close";
  const pattern = typeof opts.pattern === "string" && opts.pattern ? opts.pattern : "seam";
  const order = Number.isInteger(opts.order) ? opts.order : 6;
  const depth = Number.isInteger(opts.depth) ? opts.depth : 3;
  const phrase = typeof opts.phrase === "string" && opts.phrase
    ? opts.phrase
    : `${order}-fold radial symmetry, ${depth} nested contours`;

  const stylize = Math.min(750, Math.max(50, Math.round((reg.tuning.stylize + lens.stylizeBias) / 2)));
  const chaos = Math.min(40, Math.max(0, Math.round((reg.tuning.chaos + lens.chaosBias) / 2)));
  const weird = lens.weirdBias > 0 ? Math.min(300, Math.round((reg.tuning.weird + lens.weirdBias) / 2)) : 0;

  const chordTag = `p${reg.chord.p13}·p${reg.chord.p37}·p${reg.chord.p97}`;
  const material = folio.material.replace(/-/g, " ");
  const companion = folio.companion.replace(/-/g, " ");
  const body = lens.describe({ material, companion, phrase, chordTag, light, scale, revHex: reg.revHex });

  const flags = [
    `--ar ${aspect}`,
    ...(tile ? ["--tile"] : []),
    `--s ${stylize}`,
    `--c ${chaos}`,
    ...(weird > 0 ? [`--w ${weird}`] : []),
    `--seed ${seed}`,
    "--v 8.2",
    "--no text, letters, logo, watermark",
  ];
  const prompt = `${body}, ${scale} framing, ${light} light, ${optics.cue} ${flags.join(" ")}`;
  const lensTag = lens.id.replace(/-/g, "_");
  const spw = `=forge[${cycle}]{${lensTag}, ${pattern}, o${order}_d${depth}}(s${seed})<mj_v8_2>`;

  return {
    register: reg,
    cycle,
    lens: lens.id,
    optics: optics.id,
    aspect,
    tile,
    seed,
    stylize,
    chaos,
    weird,
    srefStudy: lens.srefStudy,
    spw,
    prompt,
  };
}
