/**
 * What an expression is, and which room says something kin to it.
 *
 * The title and the floating note both read this. A path (`~>`), an order
 * (`;`), and company (`,`) come from the line. A room comes from the line
 * list the site already keeps. Nothing here writes storage or invents a trail.
 */

import { describeSpwExpression } from '/public/js/semantic/spw-expression-geometry.js';

const FORM_WORD = Object.freeze({
  frame: 'mode',
  body: 'direction',
  scope: 'scene',
  capsule: 'concept',
  scene: 'scene',
  stream: 'stream',
  couple: 'couple',
});

const plainWord = (word = '') => String(word).replace(/^[^\p{L}\p{N}]+/u, '').replace(/_/g, ' ').trim().toLowerCase();

function rowsOf(catalog) {
  if (!catalog) return [];
  if (Array.isArray(catalog.lines)) return catalog.lines;
  if (Array.isArray(catalog.rows)) return catalog.rows;
  return [];
}

function formPhrase(forms = []) {
  const words = [];
  for (const form of forms) {
    const word = FORM_WORD[form];
    if (word && !words.includes(word)) words.push(word);
  }
  if (!words.length) return 'a line';
  if (words.length === 1) return words[0];
  return `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
}

function seatOf(geometry) {
  const tokens = geometry.tokens || [];
  const at = tokens.findIndex((token) => token.type === 'operator' && token.value === '@' && token.start > 0);
  if (at < 0) return '';
  const seat = tokens.slice(at + 1).find((token) => token.type === 'text' && token.value.trim());
  return seat?.value.trim().match(/[A-Za-z_][\w-]*/)?.[0] || '';
}

function holderOf(geometry) {
  const tokens = geometry.tokens || [];
  const at = tokens.findIndex((token) => token.type === 'operator' && token.value === '@' && token.start > 0);
  if (at < 0) return geometry.root || '';
  const holder = tokens.slice(0, at).reverse().find((token) => token.type === 'text' && token.value.trim());
  return holder?.value.trim().match(/[A-Za-z_][\w-]*$/)?.[0] || geometry.root || '';
}

/** Who the line is, and how its parts sit together. */
export function expressionReading(source = '') {
  const text = String(source || '').trim();
  const geometry = describeSpwExpression(text);
  const holder = holderOf(geometry);
  const seat = seatOf(geometry);
  const who = holder && seat ? `${holder} at ${seat}` : (geometry.root || 'this line');
  let how = formPhrase(geometry.forms);
  if (text.includes(',')) how = 'in company';
  if (text.includes(';')) how = 'in order';
  if (text.includes('~>')) how = 'a path';
  return { who, how, root: geometry.root || '', seat, geometry };
}

/** The hover note: the reading, and the room Enter opens when one is known. */
export function expressionTitle(source = '', place = null) {
  const { who, how } = expressionReading(source);
  const room = place?.room || '';
  return room ? `${who}, ${how}. Opens ${room}.` : `${who}, ${how}.`;
}

function bodyWords(geometry) {
  const words = new Set();
  for (const token of geometry.tokens || []) {
    if (token.type !== 'text') continue;
    for (const word of token.value.toLowerCase().split(/[^a-z0-9_-]+/)) {
      if (word.length >= 3) words.add(word);
    }
  }
  return words;
}

function scoreRow(row, geometry, words) {
  const line = String(row?.line || '');
  if (!line) return 0;
  if (line === geometry.source.trim()) return 100;
  const word = plainWord(row.word);
  const root = plainWord(geometry.root);
  let score = 0;
  if (root && word === root) score = 50;
  const capsule = plainWord(geometry.channels?.[0] || '');
  if (capsule && plainWord(row.to || '') === capsule) score += 30;
  const holds = new Set((row.holds || []).map((held) => plainWord(held)));
  if (root && holds.has(root)) score += 20;
  for (const held of words) {
    if (held !== root && holds.has(held)) score += 5;
  }
  return score;
}

/**
 * Up to three rooms kin to this line. A different page ranks ahead of another
 * hash on the page you are already on. `here` is that page, path and hash.
 */
export function expressionPlaces(source = '', catalog = null, here = '') {
  const geometry = describeSpwExpression(String(source || '').trim());
  const words = bodyWords(geometry);
  const herePath = String(here || '').split('#')[0];
  const rooms = catalog?.rooms || {};
  const ranked = rowsOf(catalog)
    .map((row) => ({ row, score: scoreRow(row, geometry, words) }))
    .filter((entry) => entry.score >= 20);

  const candidates = [];
  for (const { row, score } of ranked) {
    for (const href of row.at || []) {
      if (!href || href === here) continue;
      candidates.push({
        href,
        score,
        line: row.line,
        room: rooms[href.split('#')[0]] || '',
        other: href.split('#')[0] !== herePath,
      });
    }
  }
  candidates.sort((a, b) => b.score - a.score || Number(b.other) - Number(a.other));

  const places = [];
  const seen = new Set();
  for (const candidate of candidates) {
    if (seen.has(candidate.href)) continue;
    seen.add(candidate.href);
    places.push({ href: candidate.href, room: candidate.room, line: candidate.line });
    if (places.length >= 3) break;
  }
  return places;
}

/**
 * The semantic popover's one sentence. An authored expression is the note.
 * A heading is the note. A generic kind does not become a climate essay.
 */
export function semanticNote({ expression = '', meaning = '', kind = '', token = '' } = {}) {
  const line = String(expression || '').trim();
  if (line) return line;
  const said = String(meaning || '').trim();
  const host = String(kind || '').trim();
  if (said && said.toLowerCase() !== host.toLowerCase()) return said;
  const name = String(token || '').trim() || host;
  if (!name) return '';
  return host ? `${name} on this ${host}.` : name;
}
