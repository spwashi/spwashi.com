/**
 * What holding a line gets you.
 *
 * The site keeps a list of the lines its pages say and the rooms that say them
 * (data/spw-lines.json). A held line reads the list and can say how much
 * company it has, and name one more to go and find: about the same word, or
 * holding the same thing, or going to the same place. Everything it says is
 * counted from the list. The list is asked for the first time the cauldron
 * opens over a held line.
 *
 * Pure but for the one fetch.
 */
import { dealForDay } from '../../kernel/day-seed.js';

const LIST = new URL('../../../data/spw-lines.json', import.meta.url);

let index = null;
let asked = null;

export const heldLines = () => index;

export function askForLines() {
  asked ||= fetch(LIST)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => { index = indexLines(data); return index; })
    .catch(() => { asked = null; return null; });
  return asked;
}

/** A word without the mark in front of it: #>home_frame and home_frame are one word. */
export const plainWord = (word = '') => String(word).replace(/^[^\p{L}\p{N}]+/u, '').replace(/_/g, ' ');

const group = (rows, keysOf) => {
  const groups = new Map();
  for (const row of rows) {
    for (const key of new Set(keysOf(row))) {
      if (key) groups.set(key, [...(groups.get(key) || []), row]);
    }
  }
  return groups;
};

export function indexLines(data) {
  const rows = data?.lines || [];
  return {
    rooms: data?.rooms || {},
    rows,
    byLine: new Map(rows.map((row) => [row.line, row])),
    // The ways two lines are kin, nearest first.
    kin: [
      { how: 'about', of: (row) => [plainWord(row.word)], groups: group(rows, (row) => [plainWord(row.word)]) },
      { how: 'holding', of: (row) => row.holds || [], groups: group(rows, (row) => row.holds || []) },
      { how: 'going to', of: (row) => [row.to], groups: group(rows, (row) => [row.to]) },
    ],
  };
}

/** One held line in a few words: how many rooms say it, how many lines share its word. */
export function readLine(line, from = index) {
  const row = from?.byLine.get(line);
  if (!row) return null;
  const word = plainWord(row.word);
  const lines = from.kin[0].groups.get(word)?.length || 1;
  return {
    word,
    company: lines === 1 ? `the only line about ${word}` : `one of ${lines} lines about ${word}`,
    said: row.at.length > 1 ? `said in ${row.at.length} rooms` : '',
  };
}

/**
 * One line not held yet and kin to the newest one held that has any: the same
 * one all day. Kin by word first, then by what it holds, then by where it goes.
 */
export function nextLine(lines = [], from = index, day = new Date()) {
  if (!from) return null;
  const held = new Set(lines);
  for (const line of [...held].reverse()) {
    const row = from.byLine.get(line);
    if (!row) continue;
    for (const { how, of, groups } of from.kin) {
      for (const key of of(row)) {
        const kin = (groups.get(key) || []).filter((other) => !held.has(other.line));
        if (!kin.length) continue;
        const next = dealForDay(kin, day, 1, { salt: `held-line:${key}` })[0];
        const href = next.at[0];
        return { how, key, line: next.line, href, room: from.rooms[href.split('#')[0]] || href };
      }
    }
  }
  return null;
}
