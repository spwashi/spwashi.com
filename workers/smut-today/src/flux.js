/**
 * When things show. The day and the hour are the reader's own: the request
 * says which time zone it comes from, the worker reads the clock there, and
 * keeps nothing. With no time zone (a test, a proxy) the clock is UTC.
 *
 *   daily   which room leads, the murmur, the word each dotted phrase starts
 *           on, the afterward and the crossing each room shows
 *   hourly  the part of the day (five bands), which doors are lit, and what
 *           each room shows through its door
 *
 * A daily choice is seeded by the date and the thing chosen, so it holds all
 * day, differs from tomorrow's, and two rooms never turn in lockstep.
 */

/** The five parts of a day, by the reader's hour. `to` may pass midnight. */
export const BANDS = Object.freeze([
  { name: "first light", from: 5, to: 9 },
  { name: "daylight", from: 9, to: 17 },
  { name: "evening", from: 17, to: 21 },
  { name: "late", from: 21, to: 25 },
  { name: "small hours", from: 1, to: 5 },
]);

export function bandOf(hour) {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  return BANDS.find((band) => (h >= band.from && h < band.to) || (h + 24 >= band.from && h + 24 < band.to)) ?? BANDS[1];
}

function partsAt(now, timeZone) {
  const format = (zone) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(now))
      .reduce((parts, { type, value }) => ({ ...parts, [type]: value }), {});
  try {
    return { ...format(timeZone || "UTC"), zone: timeZone || "UTC" };
  } catch {
    return { ...format("UTC"), zone: "UTC" };
  }
}

/** The reader's date, hour and band, and a day number that turns at their own midnight. */
export function readerClock(now = Date.now(), timeZone = "") {
  const parts = partsAt(now, timeZone);
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  const hour = Number(parts.hour) % 24;
  return {
    date,
    hour,
    band: bandOf(hour).name,
    day: Math.floor(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)) / 86400000),
    zone: parts.zone,
  };
}

/** FNV-1a, 32 bits: a small, steady hash for seeded choices. */
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** One of `list`, the same all day for this key, another tomorrow. */
export function pickOf(list, date, key) {
  if (!list?.length) return undefined;
  return list[hash(`${date}:${key}`) % list.length];
}

const SLOT = /\{slot:([a-zA-Z0-9_-]+)\|([^}]+)\}/g;

/* What the reader is called, or calls someone, is theirs to choose: the day
   never picks an honorific, so it starts on the authored first word until a
   tap changes it. */
const STEADY = new Set(["honorific"]);

/** The word each of a room's dotted phrases starts on today, by slot name. */
export function todaysWords(story, date) {
  const words = {};
  const texts = (story.body || []).flatMap((item) => (typeof item === "string" ? [item] : [item.text, item.beat?.alt].filter(Boolean)));
  for (const text of texts) {
    for (const [, slot, choices] of String(text).matchAll(SLOT)) {
      if (words[slot] || STEADY.has(slot)) continue;
      words[slot] = pickOf(choices.split("|").filter(Boolean), date, `${story.slug}:${slot}`);
    }
  }
  return words;
}

/** Whether a room's door is lit in this band. */
export const isLit = (world, band) => Boolean(world?.lit?.includes(band));
