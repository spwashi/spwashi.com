/**
 * reference-packet.js — someone, doing something, drawn like a scan, made of a render.
 *
 * A packet is one sentence with four seats:
 *
 *   who    the cast of lore.land, up to three
 *   scene  what happens, in the reader's words
 *   like   pictures to draw from: the creator's scans go here first
 *   of     pictures to take the surface from: renders go here first
 *
 * This file turns that sentence into what each image tool reads. Midjourney
 * takes picture addresses at the front of the line and surface addresses after
 * --sref; its editor takes four pictures, so a packet holds four. Grok Imagine
 * takes uploads, so the same pictures are laid out on one sheet and named by
 * where they lie. Letters on the sheet would end up in the picture.
 *
 * Nothing here touches the page. The tray is modules/tools/reference-tray.js.
 */

export const MOST_PICTURES = 4;
export const MOST_PEOPLE = 3;
export const SHAPES = Object.freeze(['4:5', '1:1', '9:16', '16:9', '3:2']);

export const emptyPacket = () => ({ who: [], scene: '', like: [], of: [], shape: SHAPES[0], words: false });

const fold = (text) => String(text || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');
const tidy = (text) => String(text || '').replace(/\s+/g, ' ').trim();
const lowerFirst = (text) => (/^(?:A|An|The|One|Could|Keeps?|Stands|Drives|Sets|Works|Tends|Silent|Clowns)\b/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text);
const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

/** The ground may be rendered; the figure is drawn by hand. */
export const seatFor = (piece) => (piece?.kind === 'render' ? 'of' : 'like');

/** Put a picture in a seat, or say why not. A picture sits in one seat at a time. */
export function place(packet, id, seat) {
  const without = putBack(packet, id);
  if (without.like.length + without.of.length >= MOST_PICTURES) return { packet, full: true };
  return { packet: { ...without, [seat]: [...without[seat], id] }, full: false };
}

export function putBack(packet, id) {
  return { ...packet, like: packet.like.filter((held) => held !== id), of: packet.of.filter((held) => held !== id) };
}

export function toggleWho(packet, id) {
  if (packet.who.includes(id)) return { packet: { ...packet, who: packet.who.filter((held) => held !== id) }, full: false };
  if (packet.who.length >= MOST_PEOPLE) return { packet, full: true };
  return { packet: { ...packet, who: [...packet.who, id] }, full: false };
}

/** Every word asked for has to be there; the closer it sits to the name, the higher the picture. */
export function findPieces(pieces, query = '', { seat = '' } = {}) {
  const asked = fold(query).split(/[^a-z0-9]+/).filter(Boolean);
  const wanted = seat ? pieces.filter((piece) => seatFor(piece) === seat) : pieces;
  if (!asked.length) return wanted;
  const starts = (text, word) => new RegExp(`(?:^|[^a-z0-9])${word}`).test(text);
  return wanted
    .map((piece, order) => {
      const label = fold(piece.label);
      const tags = fold((piece.tags || []).join(' '));
      const rest = fold(`${piece.words || ''} ${piece.recipe || ''}`);
      let score = 0;
      for (const word of asked) {
        const found = (starts(label, word) ? 6 : 0) + (starts(tags, word) ? 3 : 0) + (starts(rest, word) ? 2 : 0);
        if (!found) return null;
        score += found;
      }
      return { piece, score, order };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ piece }) => piece);
}

/** Boof → "Boof, a working dog: nose first, works for the land, savoury boneberry palate; brown, tan and burnt orange" */
export function personWords(person) {
  if (!person) return '';
  // The first clause of the line. One that only opens with the name again says nothing new.
  const clause = tidy(person.line).split(/(?<=[a-z”"])\.\s|[:;]\s/)[0].replace(/\.$/, '');
  const noun = fold(person.name).split(/\s+/).at(-1);
  const first = fold(clause).startsWith(noun) ? '' : lowerFirst(clause);
  const said = fold(`${person.name} ${first}`);
  const carriage = (person.traits || []).filter((trait) => !said.includes(fold(trait))).slice(0, 3).join(', ');
  const colors = list(person.colors || []);
  return `${person.name}${first ? `, ${first}` : ''}${carriage ? `: ${carriage}` : ''}${colors ? `; ${colors}` : ''}`;
}

const sentence = (text) => (text ? `${text.replace(/[.\s]+$/, '')}.` : '');

/** The writing, in the order a picture is read: who, what happens, then what it is made of. */
function writing(packet, book) {
  const people = packet.who.map((id) => personWords(book.cast.get(id))).filter(Boolean);
  const own = packet.words
    ? [...packet.like, ...packet.of].map((id) => book.pieces.get(id)).map((piece) => piece?.recipe || piece?.words || '').filter(Boolean)
    : [];
  return { people, scene: tidy(packet.scene), own };
}

const pictures = (packet, book, seat) => packet[seat].map((id) => book.pieces.get(id)).filter(Boolean);
const addressOf = (piece, origin) => (piece.local ? '' : new URL(piece.file, origin).href);

/**
 * The Midjourney line in parts, so the page can color each by its seat.
 * A picture from the reader's own machine has no address and is left for them to drag in.
 */
export function midjourneyParts(packet, book, origin) {
  const { people, scene, own } = writing(packet, book);
  const like = pictures(packet, book, 'like').map((piece) => addressOf(piece, origin)).filter(Boolean);
  const of = pictures(packet, book, 'of').map((piece) => addressOf(piece, origin)).filter(Boolean);
  return [
    ...like.map((text) => ({ seat: 'like', text })),
    ...people.map((text) => ({ seat: 'who', text: sentence(text) })),
    ...(scene ? [{ seat: 'scene', text: sentence(scene) }] : []),
    ...own.map((text) => ({ seat: 'own', text: sentence(text) })),
    ...(of.length ? [{ seat: 'flag', text: '--sref' }, ...of.map((text) => ({ seat: 'of', text }))] : []),
    { seat: 'flag', text: `--ar ${packet.shape}` },
  ];
}

export const midjourneyLine = (packet, book, origin) => midjourneyParts(packet, book, origin).map((part) => part.text).join(' ');

export const withoutAddress = (packet, book) => [...pictures(packet, book, 'like'), ...pictures(packet, book, 'of')].filter((piece) => piece.local);

const ratio = ({ width, height }) => (width && height ? width / height : 1);
const PLACES = Object.freeze({
  1: ['the picture'],
  2: ['the picture on the left', 'the picture on the right'],
  '1+1': ['the upper picture', 'the lower picture'],
  3: ['the picture on the left', 'the picture in the middle', 'the picture on the right'],
  '1+2': ['the picture at the top', 'the picture at bottom left', 'the picture at bottom right'],
  '2+2': ['the picture at top left', 'the picture at top right', 'the picture at bottom left', 'the picture at bottom right'],
});

function sheetRows(sizes) {
  const across = sizes.reduce((sum, size) => sum + ratio(size), 0);
  if (sizes.length === 4) return [sizes.slice(0, 2), sizes.slice(2)];
  if (sizes.length === 3 && across > 3.6) return [sizes.slice(0, 1), sizes.slice(1)];
  if (sizes.length === 2 && sizes.every((size) => ratio(size) > 1.5)) return [sizes.slice(0, 1), sizes.slice(1)];
  return [sizes];
}

/**
 * Where each picture lies on a sheet. Pictures in a row share one height and fill
 * the width, whole and never cropped, and each place has a name a sentence can use.
 */
export function sheetCells(sizes, { width = 1600, gap = 28, tallest = 1100 } = {}) {
  if (!sizes.length) return { width, height: 0, cells: [] };
  const rows = sheetRows(sizes);
  const names = PLACES[rows.map((row) => row.length).join('+')];
  const cells = [];
  let y = gap;
  for (const row of rows) {
    const across = row.reduce((sum, size) => sum + ratio(size), 0);
    const height = Math.min((width - gap * (row.length + 1)) / across, tallest);
    let x = (width - height * across - gap * (row.length - 1)) / 2;
    for (const size of row) {
      cells.push({ name: names[cells.length], x, y, width: height * ratio(size), height });
      x += height * ratio(size) + gap;
    }
    y += height + gap;
  }
  return { width, height: y, cells };
}

export const sheetOrder = (packet, book) => [...pictures(packet, book, 'like'), ...pictures(packet, book, 'of')];

/** The same packet in plain sentences, for a tool that is handed the sheet. */
export function sheetWords(packet, book) {
  const order = sheetOrder(packet, book);
  const { people, scene, own } = writing(packet, book);
  const { cells } = sheetCells(order);
  const named = (seat) => cells.filter((cell, at) => packet[seat].includes(order[at].id)).map((cell) => cell.name);
  const like = named('like');
  const of = named('of');
  const said = [];
  if (like.length) said.push(`Draw from ${list(like)}: keep the line, the lettering and the wobble.`);
  if (of.length) said.push(`Take material, color and light from ${list(of)}.`);
  if (people.length) said.push(`In it: ${people.join('. ')}.`);
  if (scene) said.push(sentence(scene));
  said.push(...own.map(sentence));
  if (order.length > 1) said.push('Make one new picture, not a collage.');
  said.push(`Shape ${packet.shape}.`);
  return said.join(' ');
}

/** The packet as Spw: who[scene]{like}<of>. */
export function packetExpression(packet) {
  const short = (id) => id.replace(/^(?:folio|panel|pad|prime|cutout|ground|scrap)-/, '');
  const scene = fold(packet.scene).split(/[^a-z0-9]+/).filter((word) => word.length > 2).slice(0, 4).join('.');
  return `${packet.who.join('+') || 'someone'}[${scene || 'what happens'}]{${packet.like.map(short).join(' + ')}}<${packet.of.map(short).join(' + ')}>`;
}

/** The address is the packet. Pictures from the reader's machine stay out of it. */
export function packetSearch(packet, book) {
  const params = new URLSearchParams();
  const kept = (ids) => ids.filter((id) => !book?.pieces.get(id)?.local);
  if (packet.who.length) params.set('who', packet.who.join(','));
  if (tidy(packet.scene)) params.set('scene', tidy(packet.scene).slice(0, 400));
  if (kept(packet.like).length) params.set('like', kept(packet.like).join(','));
  if (kept(packet.of).length) params.set('of', kept(packet.of).join(','));
  if (packet.shape !== SHAPES[0]) params.set('shape', packet.shape.replace(':', 'x'));
  if (packet.words) params.set('words', '1');
  return params.toString().replace(/%2C/g, ',');
}

/** Read an address back. A name the shelf does not know is dropped, never guessed. */
export function readPacket(search, book) {
  const params = new URLSearchParams(search);
  const ids = (key, known) => [...new Set((params.get(key) || '').split(',').map((id) => id.trim()).filter((id) => known.has(id)))];
  let packet = { ...emptyPacket(), who: ids('who', book.cast).slice(0, MOST_PEOPLE), scene: tidy(params.get('scene')).slice(0, 400), words: params.get('words') === '1' };
  for (const seat of ['like', 'of']) for (const id of ids(seat, book.pieces)) packet = place(packet, id, seat).packet;
  const shape = (params.get('shape') || '').replace('x', ':');
  return SHAPES.includes(shape) ? { ...packet, shape } : packet;
}
