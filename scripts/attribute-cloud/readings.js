// Many readings of one thing, at any scale: a thread of replies, definitions quoted from papers, a
// folder of the workspace, or one file through its history. Readings of one thing fill the same
// slots, so a slot where they agree is ground, and a slot where they part is the crux. No page code.
import { readExpressionSlots } from '../../public/js/semantic/expression-query.js';
import { said, unitsOf } from './spw-units.js';

/** The slots a reading is compared in, in reading order, as a reader writes them. */
export const SLOTS = Object.freeze([
  Object.freeze({ key: 'subject', mark: 'subject' }),
  Object.freeze({ key: 'mode', mark: '[mode]' }),
  Object.freeze({ key: 'body', mark: '{body}' }),
  Object.freeze({ key: 'scope', mark: '(scene)' }),
  Object.freeze({ key: 'projection', mark: '<concept>' }),
  Object.freeze({ key: 'charge', mark: 'charge' }),
]);
const READ = ['mode', 'body', 'scope', 'projection'];

/** One reading from one line of Spw, or null when the line holds no slot to compare. */
export function readingOf(text) {
  let line = said(text);
  // Particles, comments and citations place a file; they are not readings of anything.
  // A line that opens on a closing bracket ends a block someone else began.
  // A frame mark alone (`#>notes`) places a file too; `#>card{…}` with slots is a reading of card.
  if (!line || /^(?:#[:!]|\/\/|#\s|@[\w.-]+\s*:\s*~|[}\])>])/.test(line)) return null;
  let term = '';
  // A definition: `term = reading` or `term: reading`. The term is the thing read.
  const bound = line.match(/^([^\s=:{[(<]+)\s*(?:=|:)\s+(.+)$/);
  if (bound) [, term, line] = bound;
  const slots = readExpressionSlots(line);
  if (!READ.some(key => slots[key])) return null;
  // A speaker: `ana@[…]` reads as ana; `classmate@chapter_2` as chapter_2 seen by classmate.
  let subject = said(slots.subject || '');
  let speaker = '';
  // A subject of marks alone, like the `.` of `.{…}`, charges what follows; it names nothing.
  const charge = [...(slots.charge || [])];
  if (slots.operator) charge.push(slots.operator);
  if (subject && !/[\p{L}\p{N}"`]/u.test(subject)) { charge.push(subject); subject = ''; }
  // An operator that opens the subject charges it: `?topics` and `#>card` read topics and card.
  const opening = subject.match(/^(#>|~#|[~?!*^@&=%$>]+)(?=[\p{L}\p{N}_"`])/u);
  if (opening) { charge.push(opening[1]); subject = subject.slice(opening[1].length); }
  const seen = subject.match(/^([^\s@]+)@(.*)$/);
  if (seen) [, speaker, subject] = seen;
  const projection = said(slots.projection || '');
  const thing = term || subject || (projection ? `<${projection}>` : '');
  // A thing has a name: a word or a quotation, not a lone mark.
  if (!/[\p{L}\p{N}"`]/u.test(thing)) return null;
  return {
    thing, speaker, text: line,
    subject: thing === subject ? '' : subject,
    mode: said(slots.mode || ''), body: said(slots.body || ''), scope: said(slots.scope || ''),
    projection: thing === `<${projection}>` ? '' : projection,
    charge: charge.join('.'),
  };
}

/** Every reading in a source: each line, and each block that runs over several lines read as one. */
export function readingsIn(source, origin = {}) {
  const found = [];
  source.split('\n').forEach((text, index) => {
    const reading = readingOf(text);
    if (reading) found.push({ ...reading, ...origin, line: index + 1 });
  });
  for (const block of unitsOf(source, 'blocks')) {
    if (!block.text.includes('\n')) continue;
    const reading = readingOf(block.text);
    if (reading) found.push({ ...reading, ...origin, line: Number(block.label.match(/\d+/)?.[0]) || 0, block: true });
  }
  return found;
}

/**
 * A body's parts: its top-level comma-separated items, so `{a, b}` and `{b, a}` hold the same parts.
 * A `;` sequence stays one part, because its order is part of what it says.
 */
export function partsOf(body) {
  const parts = [];
  let depth = 0, quote = '', from = 0;
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (quote) { if (c === quote && body[i - 1] !== '\\') quote = ''; continue; }
    if (c === '"' || c === '`') quote = c;
    else if ('{[(<'.includes(c)) depth++;
    else if ('}])>'.includes(c) && body[i - 1] !== '~') depth = Math.max(0, depth - 1);
    else if (c === ',' && !depth) { parts.push(body.slice(from, i)); from = i + 1; }
  }
  parts.push(body.slice(from));
  return [...new Set(parts.map(said).filter(Boolean))];
}

/** Values in a slot across readings, most common first. */
export function valuesIn(readings, key) {
  const counts = new Map();
  for (const reading of readings) if (reading[key]) counts.set(reading[key], (counts.get(reading[key]) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([value, count]) => ({ value, count }));
}

/**
 * Each slot across one thing's readings. A slot every reading fills alike is agreed; one they fill
 * differently is parted; a slot some leave empty is open where they do. In time order (one file's
 * history) a slot also says how often it changed, and the version since which it has held.
 */
export function slotsAcross(readings, { timed = false } = {}) {
  return SLOTS.map(({ key, mark }) => {
    const values = valuesIn(readings, key);
    const filled = readings.filter(reading => reading[key]).length;
    const summary = {
      key, mark, values, filled,
      state: !values.length ? 'empty' : values.length === 1 ? (filled === readings.length ? 'agreed' : 'open') : 'parted',
    };
    // A body agrees part by part: the parts every reading holds are its core, the rest belong to some.
    if (key === 'body' && summary.state === 'parted') {
      const holding = readings.filter(reading => reading.body).map(reading => partsOf(reading.body));
      const tally = new Map();
      for (const parts of holding) for (const part of parts) tally.set(part, (tally.get(part) ?? 0) + 1);
      summary.shared = [...tally].filter(([, count]) => count === readings.length).map(([part]) => part);
      summary.some = [...tally].filter(([, count]) => count < readings.length).sort((a, b) => b[1] - a[1]).map(([part, count]) => ({ part, count }));
      if (!summary.some.length && holding.length === readings.length) summary.state = 'agreed';
    }
    // Through time a slot changes between versions, not between two readings in one version.
    if (timed) {
      const versions = [];
      for (const reading of readings) {
        if (versions.at(-1)?.source !== reading.source) versions.push({ source: reading.source, first: reading, values: new Set() });
        versions.at(-1).values.add(reading[key]);
      }
      const held = version => [...version.values].sort().join('\n');
      let changes = 0, since = versions[0]?.first;
      for (let i = 1; i < versions.length; i++) {
        if (held(versions[i]) !== held(versions[i - 1])) { changes++; since = versions[i].first; }
      }
      Object.assign(summary, { changes, since });
    }
    return summary;
  }).filter(slot => slot.state !== 'empty');
}

/**
 * The thing as its readings agree on it: each agreed slot written in, each parted or open one asked
 * (`?`), so the line is a definition with its open questions in place.
 */
export function stableLine(thing, slots) {
  const at = key => slots.find(slot => slot.key === key);
  const fill = key => {
    const slot = at(key);
    if (!slot) return '';
    if (slot.state === 'agreed') return slot.shared ? slot.shared.join(', ') : slot.values[0].value;
    return slot.shared?.length ? `${slot.shared.join(', ')}, ?` : '?';
  };
  const wrap = (key, open, close) => at(key) ? `${open}${fill(key)}${close}` : '';
  const head = thing.startsWith('<') ? '' : thing;
  const subject = at('subject') ? `${head ? ' = ' : ''}${fill('subject')}` : '';
  const charge = at('charge') && at('charge').state === 'agreed' ? fill('charge') : '';
  const concept = thing.startsWith('<') ? thing : wrap('projection', '<', '>');
  return `${charge}${head}${subject}${wrap('mode', '[', ']')}${wrap('body', '{', '}')}${wrap('scope', '(', ')')}${concept}`;
}

/** Readings gathered by the thing they read: things read most widely first. */
export function gather(readings) {
  const things = new Map();
  for (const reading of readings) {
    if (!things.has(reading.thing)) things.set(reading.thing, []);
    things.get(reading.thing).push(reading);
  }
  return [...things].map(([thing, list]) => {
    const sources = new Set(list.map(reading => reading.source ?? '')).size;
    return { thing, readings: list, sources };
  }).sort((a, b) => b.sources - a.sources || b.readings.length - a.readings.length || a.thing.localeCompare(b.thing));
}
