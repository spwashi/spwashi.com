// What a wish, a table and the twelve lines hold, without the page: how they
// travel in a link, how they read as plain text, and how dated notes find their month.
//
// As with the card, the words ride after the # and nothing here sends or stores.
import { dayKey, icsText, oneNote, readDay, sayDay } from './card.js';

export const LINE_LIMIT = 140;
const LONGEST = 16000;
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const line = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, LINE_LIMIT);

const pack = (value) => {
  let bytes = '';
  for (const byte of new TextEncoder().encode(JSON.stringify(value))) bytes += String.fromCharCode(byte);
  return btoa(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unpack = (fragment) => {
  const text = String(fragment ?? '').replace(/^#/, '');
  if (text.length > LONGEST || !/^[\w-]{8,}$/.test(text)) return null;
  try {
    const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
    return Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
};

// --- a table -----------------------------------------------------------------

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** 18:30 as a person says it. */
export const sayTime = (time) => (TIME.test(time) ? new Date(2027, 0, 1, ...time.split(':').map(Number)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');
export const sayWhen = ({ day, time }) => {
  const date = readDay(day);
  return date ? `${date.toLocaleDateString('en-US', { weekday: 'long' })}, ${sayDay(day)}${TIME.test(time) ? `, ${sayTime(time)}` : ''}` : '';
};

export const packTable = ({ dish, day, time, bring, ask, from }) => pack(['table', line(dish), readDay(day) ? day : '', TIME.test(time) ? time : '', line(bring), line(ask), line(from)]);
export function unpackTable(fragment) {
  const held = unpack(fragment);
  if (held?.[0] !== 'table' || held.length !== 7 || !held.every((part) => typeof part === 'string')) return null;
  const [, dish, day, time, bring, ask, from] = held;
  if (!line(dish) || !readDay(day) || (time && !TIME.test(time))) return null;
  return { dish: line(dish), day, time, bring: line(bring), ask: line(ask), from: line(from) };
}

/** The meal as a calendar entry: two hours at the table, or the whole day when no hour was set. */
export function tableNote(link, table, now = new Date()) {
  const date = readDay(table.day);
  if (!date) return '';
  const plain = table.day.replaceAll('-', '');
  const when = TIME.test(table.time)
    ? [`DTSTART:${plain}T${table.time.replace(':', '')}00`, 'DURATION:PT2H']
    : [`DTSTART;VALUE=DATE:${plain}`, 'DURATION:P1D'];
  return oneNote('table', table.day, [
    ...when, `SUMMARY:${icsText(table.dish)}`,
    `DESCRIPTION:${icsText([table.bring && `Please bring ${table.bring}`, table.ask, link].filter(Boolean).join('\n'))}`,
  ], now);
}

// --- a wish, passed on -------------------------------------------------------

/** `hands` is how many people have made one in this line, the sender included. */
const MOST_HANDS = 999;
export const packBoon = ({ thanks, wish, from, hands = 1 }) => pack(['boon', line(thanks), line(wish), line(from), hands]);
export function unpackBoon(fragment) {
  const held = unpack(fragment);
  if (held?.[0] !== 'boon' || held.length !== 5 || !held.slice(1, 4).every((part) => typeof part === 'string')) return null;
  const [, thanks, wish, from, hands] = held;
  if (!line(wish) || !Number.isInteger(hands) || hands < 1 || hands > MOST_HANDS) return null;
  return { thanks: line(thanks), wish: line(wish), from: line(from), hands };
}

/** The one you make next. What you were sent is what reached you. */
export const nextBoon = ({ from, hands }) => ({ thanks: from ? line(`A wish from ${from}`) : 'A wish from someone', wish: '', from: '', hands: Math.min(hands + 1, MOST_HANDS) });

export const sayHands = (hands) => (hands < 2 ? '' : hands === 2 ? 'Passed on once before it reached you.' : `Passed on ${hands - 1} times before it reached you.`);

/** The same day next year, saying what reached you. */
export function boonNote(link, { thanks, wish }, now = new Date()) {
  const day = dayKey(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()));
  return oneNote('boon', day, [
    `DTSTART;VALUE=DATE:${day.replaceAll('-', '')}`, 'DURATION:P1D',
    `SUMMARY:${icsText(thanks ? `A year ago: ${thanks}` : wish)}`, `DESCRIPTION:${icsText(`${wish}\n${link}`)}`, `URL:${link}`,
  ], now);
}

// --- the year in twelve lines ------------------------------------------------

export const packYear = ({ year, lines }) => pack(['year', Number(year), ...MONTH_NAMES.map((_, i) => line(lines[i]))]);
export function unpackYear(fragment) {
  const held = unpack(fragment);
  if (held?.[0] !== 'year' || held.length !== 14 || !Number.isInteger(held[1]) || held[1] < 1900 || held[1] > 2200) return null;
  const lines = held.slice(2);
  return lines.every((part) => typeof part === 'string') ? { year: held[1], lines: lines.map(line) } : null;
}

/** The year as plain text; a month with nothing in it is left out. */
export const yearText = ({ year, lines }) => `${[`${year}`, '', ...lines.map((words, i) => line(words) && `${MONTH_NAMES[i]}: ${line(words)}`).filter(Boolean)].join('\n')}\n`;

const WORDS = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const AFTER = '(?=$|[\\s:,;.\\-–—\\])|])';
const CLOCK = '(?:[T ]\\d{1,2}:\\d{2}(?::\\d{2})?(?:\\.\\d+)?(?:\\s*[ap]m)?)?(?:\\s*(?:Z|[+-]\\d{2}:?\\d{2}))?';
const NUMERIC = new RegExp(`^(\\d{4})[-/.](\\d{1,2})(?:[-/.]\\d{1,2})?${CLOCK}${AFTER}`, 'i');
const SLASHED = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}|\d{2}))?(?=$|[\s:,;.\-–—\])|])/;
const MONTH_FIRST = new RegExp(`^${WORDS}\\.?(?:\\s+(\\d{1,2})(?:st|nd|rd|th)?)?${CLOCK}(?:,?\\s+(\\d{4}))?${CLOCK}${AFTER}`, 'i');
const DAY_FIRST = new RegExp(`^(\\d{1,2})(?:st|nd|rd|th)?\\s+${WORDS}\\.?(?:,?\\s+(\\d{4}))?${CLOCK}${AFTER}`, 'i');
const MEASURE = /^\d\/\d\s*(?:cups?|c|tsps?|tbsps?|teaspoons?|tablespoons?|pounds?|lbs?|oz|ounces?|inch(?:es)?|gallons?|quarts?|pints?)\b/i;
const monthOf = (word) => MONTH_NAMES.findIndex((name) => name.toLowerCase().startsWith(word.toLowerCase().slice(0, 3)));

/** The date a line opens with, and what follows it; null when it opens with something else. */
export function readOpening(text) {
  const start = text.replace(/^[\s>*#•\-–[(|]+/, '').replace(/^date:\s*/i, '').replace(/^(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?\.?,?\s+/i, '');
  const found = (match, month, year) => {
    if (month < 0 || month > 11) return null;
    const full = year ? Number(year.length === 2 ? `20${year}` : year) : null;
    return { month, year: full, rest: start.slice(match[0].length).replace(/^[\s\]):,;.|\-–—]+/, '').trim() };
  };
  let m = NUMERIC.exec(start);
  if (m) return found(m, Number(m[2]) - 1, m[1]);
  m = !MEASURE.test(start) && SLASHED.exec(start);
  if (m) return found(m, Number(Number(m[1]) > 12 ? m[2] : m[1]) - 1, m[3]);
  m = MONTH_FIRST.exec(start);
  // "May" opens a wish as often as a date, so a bare month needs a colon or a line to itself.
  if (m && (m[2] || m[3] || /^\s*(?:$|:)/.test(start.slice(m[0].length)))) return found(m, monthOf(m[1]), m[3]);
  m = DAY_FIRST.exec(start);
  return m ? found(m, monthOf(m[2]), m[3]) : null;
}

/**
 * Sort pasted notes into their months. A line takes the date it opens with; a
 * line with no date belongs to the last date above it. When the notes cover
 * several years, the one with the most lines is kept, unless one is asked for.
 */
export function sortByMonth(text, wanted = null) {
  const kept = [];
  let unplaced = 0;
  let at = null;
  for (const raw of String(text ?? '').slice(0, 400000).split(/\r\n?|\n/)) {
    if (!raw.trim() || /^\s*(?:commit [0-9a-f]{7,}|author:|merge:)/i.test(raw)) continue;
    const opening = readOpening(raw);
    if (opening) at = { month: opening.month, year: opening.year ?? at?.year ?? null };
    const words = line(opening ? opening.rest : raw.replace(/^[\s>*#•\-–]+/, ''));
    if (!words) continue;
    if (at) kept.push({ ...at, words }); else unplaced += 1;
  }
  const count = new Map();
  for (const { year } of kept) if (year) count.set(year, (count.get(year) ?? 0) + 1);
  const year = (wanted && count.has(wanted) ? wanted : null) ?? [...count].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? null;
  const months = MONTH_NAMES.map(() => []);
  let elsewhere = 0;
  for (const note of kept) {
    if (note.year && note.year !== year) elsewhere += 1;
    else if (!months[note.month].includes(note.words)) months[note.month].push(note.words);
  }
  return { year, months, unplaced, elsewhere };
}
