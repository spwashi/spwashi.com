// A folded card, without the page: what it holds, how it travels, when it opens.
//
// The words ride in the part of an address after the #, which a browser keeps
// to itself. Nothing here sends, stores or reads anything.

export const FACE_LIMIT = 280;
/** The first day of spring, 2027. */
export const FIRST_OPENING = '2027-03-20';

const tidy = (text) => String(text ?? '').replace(/\r\n?/g, '\n').trim().slice(0, FACE_LIMIT);

/** A real calendar day written YYYY-MM-DD, or null. */
export function readDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value ?? ''));
  if (!m) return null;
  const day = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return day.getFullYear() === Number(m[1]) && day.getMonth() === Number(m[2]) - 1 && day.getDate() === Number(m[3]) ? day : null;
}

const pad = (n) => String(n).padStart(2, '0');
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const sayDay = (key, locale = 'en-US') => readDay(key)?.toLocaleDateString(locale, { month: 'long', day: 'numeric', year: 'numeric' }) ?? '';

/** Card to fragment: base64url over UTF-8, so any language survives the trip. */
export function packCard({ leaving, carrying, opens }) {
  const bytes = new TextEncoder().encode(JSON.stringify([1, tidy(leaving), tidy(carrying), readDay(opens) ? opens : FIRST_OPENING]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Fragment to card, or null for anything that is not one. */
export function unpackCard(fragment) {
  const text = String(fragment ?? '').replace(/^#/, '');
  if (!/^[\w-]{8,8000}$/.test(text)) return null;
  try {
    const bytes = Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const [version, leaving, carrying, opens] = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (version !== 1 || typeof leaving !== 'string' || typeof carrying !== 'string' || !readDay(opens)) return null;
    return { leaving: tidy(leaving), carrying: tidy(carrying), opens };
  } catch {
    return null;
  }
}

/** Is today on or after the day it opens? */
export const isTime = (opens, now = new Date()) => dayKey(now) >= opens;

/**
 * How far the fold lines up, 0 to 1. A charge needs both faces: the emptier
 * one decides, and one honest word on each is enough.
 */
export function chargeOf(leaving, carrying) {
  const full = 5;
  return Math.min(1, Math.min(tidy(leaving).length, tidy(carrying).length) / full);
}

/** The way mark i leans before anything is written, in degrees; the same each visit. */
export function restingLean(i) {
  const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return Math.round(((x - Math.floor(x)) * 2 - 1) * 150);
}

export const icsText = (text) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
/** RFC 5545 folds lines at 75 octets, counted in bytes so no letter is cut in half. */
export function icsLine(line) {
  let out = '';
  let room = 75;
  for (const letter of line) {
    const size = new TextEncoder().encode(letter).length;
    if (size > room) {
      // A space at the break moves down, so no line ends in one.
      const space = out.endsWith(' ') && !out.endsWith('\n ');
      out = `${space ? out.slice(0, -1) : out}\r\n ${space ? ' ' : ''}`;
      room = space ? 73 : 74;
    }
    out += letter;
    room -= size;
  }
  return out;
}

/** A calendar file holding one note. `rows` are the parts that differ: when, and what it says. */
export const oneNote = (from, day, rows, now = new Date()) => [
  'BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//newyear.life//${from}//EN`, 'BEGIN:VEVENT',
  `UID:${day.replaceAll('-', '')}-${now.getTime().toString(36)}@newyear.life`,
  `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
  ...rows, 'END:VEVENT', 'END:VCALENDAR',
].map(icsLine).join('\r\n') + '\r\n';

/** One all-day calendar note on the day it opens. The words stay in the link. */
export function calendarNote(link, opens, now = new Date()) {
  const day = readDay(opens);
  if (!day) return '';
  const next = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  const plain = (date) => dayKey(date).replaceAll('-', '');
  return oneNote('fold', opens, [
    `DTSTART;VALUE=DATE:${plain(day)}`, `DTEND;VALUE=DATE:${plain(next)}`,
    'SUMMARY:Open the card you folded', `DESCRIPTION:${icsText(link)}`, `URL:${link}`,
  ], now);
}
