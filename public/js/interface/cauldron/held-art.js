/**
 * What holding a picture gets you.
 *
 * The site already keeps a list of its pictures (data/image-tour.json, written
 * from their sidecars): a name, how each was made, where it hangs, the day it
 * went up. A held picture reads its own row from it, so its card can say what
 * it is, hand over a caption or a prompt, and point at one more like it. The
 * list is asked for the first time the cauldron opens over a held picture, and
 * nothing here waits on it.
 */

import { dealForDay } from '../../kernel/day-seed.js';
import { describeImageProvenance, imageStemFromSource } from './image-ingredient.js';

const LIST = new URL('../../../data/image-tour.json', import.meta.url);
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

let list = null;
let asked = null;

/** Rows by stem, or null until they have arrived. */
export const heldArt = () => list;

export function askForArt() {
  asked ||= fetch(LIST)
    .then((response) => (response.ok ? response.json() : null))
    .then((data) => { list = indexArt(data?.pieces); return list; })
    .catch(() => { asked = null; return null; });
  return asked;
}

export function indexArt(pieces = []) {
  return new Map((pieces || []).map((piece) => [imageStemFromSource(piece.src), piece]));
}

/** One held picture in words: its name, how it was made, and since when. */
export function readArt(item = {}, rows = list) {
  const image = item.payload?.image;
  if (!image?.stem) return null;
  const row = rows?.get(image.stem) || null;
  const [year, month] = String(row?.added || '').split('-').map(Number);
  const made = describeImageProvenance(image);
  const how = made?.kind === 'original' ? 'original, scanned'
    : made ? `made with ${made.tool || 'an image model'}` : '';
  return {
    // The list cuts a long description short; that is not a name.
    name: /(?:…|\.\.\.)$/.test(row?.label || '') ? '' : row?.label || '',
    how,
    since: year ? `here since ${MONTHS[month - 1]} ${year}` : '',
    alt: image.alt || '',
  };
}

export const SNIPPETS = Object.freeze(['line', 'caption', 'prompt']);

/** The same picture, written for what it is wanted for. */
export function heldSnippet(item = {}, mode = 'line', rows = list) {
  const line = item.expression || '';
  if (mode === 'line') return line;
  const art = readArt(item, rows);
  const shows = (art?.alt || art?.name || line).replace(/[.\s]+$/, '');
  if (mode === 'prompt') return shows === line ? line : `${shows}. ${line}`;
  const where = item.provenance?.href || item.deepLink || '';
  const facts = [art?.name && `“${art.name}”`, art?.how].filter(Boolean).join(', ');
  return [facts || shows, where && `spwashi.com${where.split('#')[0]}`].filter(Boolean).join('. ');
}

/**
 * One picture not held yet, of the same making as the newest one held: the
 * same one all day, so it can be gone to and come back from.
 */
export function nextArt(items = [], rows = list, day = new Date()) {
  if (!rows?.size) return null;
  const held = new Set(items.map((item) => item.payload?.image?.stem).filter(Boolean));
  if (!held.size) return null;
  const kind = rows.get([...held].at(-1))?.kind;
  const left = [...rows].filter(([stem, piece]) => !held.has(stem) && piece.href && (!kind || piece.kind === kind));
  const met = [...held].filter((stem) => rows.has(stem)).length;
  return { met, of: rows.size, piece: dealForDay(left.map(([, piece]) => piece), day, 1, { salt: 'held-art' })[0] || null };
}
