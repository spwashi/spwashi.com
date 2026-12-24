/**
 * reference-tray.js — fill four boxes, take the packet to an image tool.
 *
 * The packet is one sentence: someone, in what happens, drawn like a scan, made
 * of a render. Each box is a seat. The open seat decides what the shelf below
 * it shows, so there is one shelf to learn. Everything the sentence turns into
 * is worked out in semantic/reference-packet.js; this file only draws it.
 *
 * The address holds the packet, so a packet can be linked, kept or handed over.
 * Pictures added from the reader's machine stay in this tab: they go on the
 * sheet, never into an address. The authored list in the host is the reading
 * with scripts off, and comes back when the module leaves.
 */

import { copyWithFallback } from '../../kernel/copy.js';
import { prefersReducedMotion } from '../../kernel/dom-contracts.js';
import {
  SHAPES, emptyPacket, findPieces, midjourneyLine, midjourneyParts, packetExpression, packetSearch,
  place, putBack, readPacket, sheetCells, sheetOrder, sheetWords, toggleWho, withoutAddress,
} from '../../semantic/reference-packet.js';

const HOST_SELECTOR = '[data-reference-tray]';
const SHELF = new URL('../../../data/reference-shelf.json', import.meta.url).href;
const CAST = new URL('../../../data/lore-cast.json', import.meta.url).href;
export const SEED_KEY = 'spw-packet-seed';
const PACKET_KEYS = ['who', 'scene', 'like', 'of', 'shape', 'words'];
const STEP = 24;
/* A line copied from a local preview still has to work in someone else's machine. */
const PUBLIC_ORIGIN = () => new URL(document.querySelector('link[rel="canonical"]')?.href || window.location.href).origin;

/* Starting words are ones the shelf answers with several pictures; the test counts them. */
export const SEATS = Object.freeze({
  who: Object.freeze({ empty: 'someone', shelf: 'Who is in it' }),
  scene: Object.freeze({ joiner: 'in', empty: 'what happens' }),
  like: Object.freeze({ joiner: 'drawn like', empty: 'a scan', shelf: 'Draw from', starts: Object.freeze(['lore', 'boonhonk', 'boat', 'moon', 'lantern', 'mime']) }),
  of: Object.freeze({ joiner: 'made of', empty: 'a render', shelf: 'Take the surface from', starts: Object.freeze(['paper', 'gold', 'cells', 'amber', 'copper', 'leaf']) }),
});

function make(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (name === 'class') node.className = value;
    else if (name === 'data') Object.assign(node.dataset, value);
    else if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (name in node) node[name] = value;
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.flat().filter((child) => child || child === 0));
  return node;
}

const readSeed = () => {
  try {
    const seed = JSON.parse(sessionStorage.getItem(SEED_KEY) || 'null');
    sessionStorage.removeItem(SEED_KEY);
    return seed;
  } catch {
    return null;
  }
};

function mountTray(host, book) {
  const authored = [...host.childNodes];
  const leaving = new AbortController();
  const { signal } = leaving;
  const blobs = [];
  const pieces = [...book.pieces.values()];
  let packet = readPacket(window.location.search, book);
  let open = packet.like.length && !packet.of.length ? 'of' : 'like';
  let query = { like: '', of: '' };
  let shown = STEP;
  let drawing = 0;
  const origin = PUBLIC_ORIGIN();

  const status = make('p', { class: 'packet__status', role: 'status' });
  const say = (text) => { status.textContent = text; };

  /* ── the sentence ─────────────────────────────────────────────────────── */

  const seats = {};
  const seat = (name) => {
    const { empty, joiner } = SEATS[name];
    const held = make('div', { class: 'packet__held' });
    let box;
    if (name === 'scene') {
      const field = make('textarea', { class: 'packet__scene', rows: 3, maxLength: 400, id: 'packet-scene', oninput: () => change({ ...packet, scene: field.value }, '', { keepField: true }) });
      box = make('div', { class: 'packet__seat', data: { seat: name } }, make('label', { class: 'packet__open', htmlFor: 'packet-scene' }, empty), field);
      seats[name] = { box, field };
    } else {
      const opener = make('button', { type: 'button', class: 'packet__open', 'aria-controls': 'packet-shelf', onclick: () => openSeat(name) }, empty);
      box = make('div', { class: 'packet__seat', data: { seat: name } }, opener, held);
      // A click anywhere on the box opens it; the button carries the name and the keyboard.
      box.addEventListener('click', (event) => { if (!event.target.closest('button, a, img')) openSeat(name); });
      seats[name] = { box, held, opener };
    }
    return joiner ? make('div', { class: 'packet__join' }, make('span', { class: 'joining-word' }, joiner), box) : box;
  };

  const picture = (piece) => make('figure', { class: 'packet__picture' },
    // The full file, so dragging it out of the page hands over the picture and not its thumb.
    make('img', { src: piece.file, alt: piece.label, draggable: true, decoding: 'async', width: piece.width || undefined, height: piece.height || undefined }),
    make('button', { type: 'button', class: 'packet__back', 'aria-label': `Put ${piece.label} back`, onclick: () => change(putBack(packet, piece.id), `${piece.label} is back on the shelf.`) }, '×'));

  function drawSeats() {
    seats.who.held.replaceChildren(...packet.who.map((id) => book.cast.get(id)).map((person) => make('button', {
      type: 'button', class: 'packet__name', 'aria-label': `Let ${person.name} go`, onclick: () => change(toggleWho(packet, person.id).packet, `${person.name} left the packet.`),
    }, person.name)));
    for (const name of ['like', 'of']) seats[name].held.replaceChildren(...packet[name].map((id) => picture(book.pieces.get(id))));
    for (const [name, { box, opener }] of Object.entries(seats)) {
      box.dataset.filled = String(name === 'scene' ? Boolean(packet.scene.trim()) : packet[name].length > 0);
      box.toggleAttribute('data-open', name === open);
      opener?.setAttribute('aria-expanded', String(name === open));
    }
  }

  /* ── the shelf ────────────────────────────────────────────────────────── */

  const shelfHead = make('div', { class: 'packet__find' });
  const shelfList = make('ul', { class: 'packet__pieces' });
  const more = make('button', { type: 'button', class: 'packet__act', onclick: () => { shown += STEP; drawShelf(); } }, 'More');
  const shelf = make('div', { class: 'packet__shelf', id: 'packet-shelf', role: 'group' }, shelfHead, shelfList, more);

  const search = make('input', { type: 'search', class: 'packet__query', id: 'packet-query', autocomplete: 'off', spellcheck: false, oninput: () => ask(search.value) });
  const ask = (text) => {
    query = { ...query, [open]: text };
    if (search.value !== text) search.value = text;
    shown = STEP;
    drawShelf();
  };

  const files = make('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { bring([...files.files]); files.value = ''; } });
  const yours = make('button', { type: 'button', class: 'packet__act', onclick: () => files.click() }, 'Add your own');

  function openSeat(name) {
    open = name;
    shown = STEP;
    drawSeats();
    drawHead();
    drawShelf();
  }

  function drawHead() {
    const { shelf: title, starts } = SEATS[open];
    shelf.setAttribute('aria-label', title);
    if (open === 'who') {
      shelfHead.replaceChildren(make('strong', { class: 'packet__title' }, title), make('a', { class: 'packet__from', href: 'https://lore.land/characters/' }, 'the cast of lore.land'));
      return;
    }
    search.value = query[open];
    shelfHead.replaceChildren(
      make('label', { class: 'packet__title', htmlFor: 'packet-query' }, title), search,
      make('div', { class: 'packet__starts' }, starts.map((word) => make('button', { type: 'button', class: 'packet__start', onclick: () => ask(query[open] === word ? '' : word) }, word))),
      yours, files,
    );
  }

  const pressed = (id) => (open === 'who' ? packet.who : packet[open]).includes(id);

  const personItem = (person) => make('li', {}, make('button', {
    type: 'button', class: 'packet__person', data: { id: person.id }, onclick: () => {
      const next = toggleWho(packet, person.id);
      change(next.packet, next.full ? 'Three is a full scene. Let one go first.' : '');
    },
  }, make('strong', {}, person.name), ' ', make('span', {}, person.line)));

  const pieceItem = (piece) => make('li', {}, make('button', {
    type: 'button', class: 'packet__piece', title: piece.words || undefined, data: { id: piece.id, kind: piece.kind }, onclick: () => pick(piece.id),
  }, make('img', { src: piece.thumb, alt: '', loading: 'lazy', decoding: 'async', width: piece.width || undefined, height: piece.height || undefined }), make('span', {}, piece.label)));

  function drawShelf() {
    if (open === 'who') {
      shelfList.className = 'packet__people';
      shelfList.replaceChildren(...[...book.cast.values()].map(personItem));
      more.hidden = true;
    } else {
      const found = findPieces(pieces, query[open], { seat: open });
      shelfList.className = 'packet__pieces';
      shelfList.replaceChildren(...found.slice(0, shown).map(pieceItem));
      if (!found.length) shelfList.replaceChildren(make('li', { class: 'packet__none' }, `Nothing here says “${query[open]}”.`));
      more.hidden = found.length <= shown;
      for (const start of shelfHead.querySelectorAll('.packet__start')) start.setAttribute('aria-pressed', String(start.textContent === query[open]));
    }
    drawPressed();
  }

  function drawPressed() {
    for (const item of shelfList.querySelectorAll('[data-id]')) item.setAttribute('aria-pressed', String(pressed(item.dataset.id)));
  }

  function pick(id) {
    if (packet[open].includes(id)) {
      change(putBack(packet, id), `${book.pieces.get(id).label} is back on the shelf.`);
      return;
    }
    const next = place(packet, id, open);
    change(next.packet, next.full ? 'Four pictures is the most an edit takes. Put one back first.' : '');
  }

  async function bring(chosen) {
    if (open === 'who') openSeat('like');
    for (const file of chosen.filter(({ type }) => type.startsWith('image/'))) {
      const address = URL.createObjectURL(file);
      blobs.push(address);
      const seen = new Image();
      seen.src = address;
      try { await seen.decode(); } catch { say(`${file.name} did not open as a picture.`); continue; }
      const piece = { id: `yours-${blobs.length}`, kind: open === 'of' ? 'render' : 'scan', label: file.name.replace(/\.[a-z0-9]+$/i, ''), file: address, thumb: address, width: seen.naturalWidth, height: seen.naturalHeight, local: true };
      book.pieces.set(piece.id, piece);
      pieces.unshift(piece);
      const next = place(packet, piece.id, open);
      change(next.packet, next.full ? 'Four pictures is the most an edit takes. Yours is waiting on the shelf.' : `${piece.label} stays in this tab.`);
    }
    drawShelf();
  }

  /* ── what the sentence turns into ─────────────────────────────────────── */

  const line = make('p', { class: 'packet__text', tabIndex: 0 });
  const noAddress = make('p', { class: 'packet__hint' });
  const canvas = make('canvas', { class: 'packet__sheet', role: 'img' });
  const words = make('p', { class: 'packet__text', tabIndex: 0 });
  const act = (label, run, stuck = 'That did not go through. Select the text and copy it by hand.') => make('button', {
    type: 'button', class: 'packet__act', onclick: async () => { try { say(await run() || ''); } catch { say(stuck); } },
  }, label);
  const sheetFile = async () => {
    await drawSheet();
    const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.92); });
    const name = [...packet.who, ...packet.like, ...packet.of].join('-').replace(/[^a-z0-9-]+/gi, '').slice(0, 80);
    return new File([blob], `packet-${name || 'sheet'}.jpg`, { type: 'image/jpeg' });
  };
  const save = act('Save the sheet', async () => {
    const file = await sheetFile();
    const link = make('a', { href: URL.createObjectURL(file), download: file.name });
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
    return `Saved ${file.name}.`;
  });
  const send = act('Send both to an app', async () => {
    const file = await sheetFile();
    try { await navigator.share({ files: [file], text: words.textContent }); } catch (error) { if (error?.name !== 'AbortError') throw error; }
    return '';
  });
  send.hidden = !navigator.canShare?.({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] });

  async function drawSheet() {
    const turn = ++drawing;
    const order = sheetOrder(packet, book);
    const { width, height, cells } = sheetCells(order);
    canvas.hidden = save.hidden = !order.length;
    if (!order.length) return;
    const loaded = await Promise.all(order.map(async (piece) => {
      const image = new Image();
      image.src = piece.file;
      await image.decode().catch(() => {});
      return image;
    }));
    if (turn !== drawing) return;
    canvas.width = width;
    canvas.height = Math.round(height);
    const pen = canvas.getContext('2d');
    pen.fillStyle = '#ece7dc';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    cells.forEach((cell, at) => { if (loaded[at].naturalWidth) pen.drawImage(loaded[at], cell.x, cell.y, cell.width, cell.height); });
    canvas.setAttribute('aria-label', `One sheet: ${order.map((piece, at) => `${piece.label}, ${cells[at].name.replace('the picture ', '')}`).join('; ')}`);
  }

  const shapes = make('fieldset', { class: 'packet__shapes' }, make('legend', {}, 'Shape'), SHAPES.map((shape) => {
    const [w, h] = shape.split(':').map(Number);
    const drawn = make('span', { class: 'packet__shape' });
    drawn.style.aspectRatio = `${w} / ${h}`;
    drawn.style[w >= h ? 'inlineSize' : 'blockSize'] = '1.35em';
    return make('label', {}, make('input', { type: 'radio', name: 'packet-shape', value: shape, onchange: () => change({ ...packet, shape }) }), drawn, shape);
  }));
  const own = make('input', { type: 'checkbox', onchange: () => change({ ...packet, words: own.checked }) });

  function drawOut() {
    line.replaceChildren(...midjourneyParts(packet, book, origin).flatMap(({ seat: from, text }, at) => {
      const cut = /^https?:/.test(text) ? text.lastIndexOf('/') + 1 : 0;
      return [at ? ' ' : '', make('span', { data: { from } }, cut ? make('span', { class: 'packet__base' }, text.slice(0, cut)) : '', text.slice(cut))];
    }));
    const mine = withoutAddress(packet, book).length;
    noAddress.textContent = mine
      ? `${mine === 1 ? 'Your own picture has' : 'Your own pictures have'} no address. Drag ${mine === 1 ? 'it' : 'them'} in beside the line.`
      : 'Scans lead the line and renders follow --sref. In the editor, drag the pictures in instead.';
    words.textContent = sheetWords(packet, book);
    for (const input of shapes.querySelectorAll('input')) input.checked = input.value === packet.shape;
    own.checked = packet.words;
    host.dataset.spwSemanticExpression = packetExpression(packet);
    drawSheet();
  }

  const link = act('Copy a link to this packet', async () => {
    await copyWithFallback(window.location.href);
    return 'The link holds the whole packet.';
  }, 'The address bar holds the whole packet. Copy it from there.');
  const again = act('Start over', () => { change(emptyPacket(), 'Four empty boxes.'); });

  function change(next, said, { keepField = false } = {}) {
    packet = next;
    if (!keepField) seats.scene.field.value = packet.scene;
    drawSeats();
    drawPressed();
    drawOut();
    if (said !== undefined) say(said);
    const params = new URLSearchParams(window.location.search);
    PACKET_KEYS.forEach((key) => params.delete(key));
    const rest = params.toString();
    const mine = packetSearch(packet, book);
    const asked = [mine, rest].filter(Boolean).join('&');
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${asked ? `?${asked}` : ''}${window.location.hash}`);
  }

  /** What the cauldron held: its pictures take their seats and its words become the scene. */
  function plant(seed) {
    if (!seed) return;
    let next = { ...packet, scene: packet.scene || String(seed.drafts?.[0] || '').slice(0, 400) };
    for (const id of seed.pictures || []) {
      const piece = book.pieces.get(id);
      if (piece) next = place(next, id, piece.kind === 'render' ? 'of' : 'like').packet;
    }
    change(next, 'From the cauldron.');
  }

  host.replaceChildren(
    make('div', { class: 'packet__line', role: 'group', 'aria-label': 'The packet, as one sentence' }, seat('who'), seat('scene'), seat('like'), seat('of')),
    shelf,
    make('div', { class: 'packet__settings' }, shapes, make('label', { class: 'packet__own' }, own, 'Add the pictures’ own words'), link, again, status),
    make('div', { class: 'packet__out' },
      make('section', { class: 'packet__tool' }, make('h3', {}, 'Midjourney'), line,
        make('div', { class: 'packet__acts' }, act('Copy the line', async () => { await copyWithFallback(midjourneyLine(packet, book, origin)); return 'Copied. Paste it where you write prompts.'; })), noAddress),
      make('section', { class: 'packet__tool' }, make('h3', {}, 'Grok Imagine'), canvas, words,
        make('div', { class: 'packet__acts' }, save, act('Copy the words', async () => { await copyWithFallback(words.textContent); return 'Copied. Upload the sheet beside them.'; }), send))),
  );
  host.dataset.referenceTrayState = 'open';
  seats.scene.field.value = packet.scene;
  drawSeats();
  drawHead();
  drawShelf();
  drawOut();
  plant(readSeed());

  // A packet written on the page fills the boxes in place; without this it is still a link that opens the same packet.
  host.parentElement?.addEventListener('click', (event) => {
    const start = event.target.closest?.('a[data-packet-start]');
    if (!start || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    change(readPacket(new URL(start.href).search, book), `${start.querySelector('strong')?.textContent || 'The packet'}. Change any box.`);
    openSeat(packet.who.length ? 'like' : 'who');
    host.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, { signal });
  document.addEventListener('spw:packet-seed', () => plant(readSeed()), { signal });
  host.addEventListener('dragover', (event) => { if (event.dataTransfer?.types.includes('Files')) event.preventDefault(); }, { signal });
  host.addEventListener('drop', (event) => {
    const dropped = [...(event.dataTransfer?.files || [])];
    if (!dropped.length) return;
    event.preventDefault();
    const over = event.target.closest?.('[data-seat="like"], [data-seat="of"]')?.dataset.seat;
    if (over && over !== open) openSeat(over);
    bring(dropped);
  }, { signal });
  host.addEventListener('paste', (event) => {
    const pasted = [...(event.clipboardData?.files || [])];
    if (pasted.length) { event.preventDefault(); bring(pasted); }
  }, { signal });

  return () => {
    leaving.abort();
    blobs.forEach((address) => URL.revokeObjectURL(address));
    host.replaceChildren(...authored);
    delete host.dataset.referenceTrayState;
  };
}

export async function initReferenceTray(host = document.querySelector(HOST_SELECTOR)) {
  if (!host || host.dataset.referenceTrayState) return () => {};
  host.dataset.referenceTrayState = 'opening';
  try {
    const [shelf, cast] = await Promise.all([SHELF, CAST].map(async (address) => {
      const response = await fetch(address);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json();
    }));
    return mountTray(host, {
      pieces: new Map(shelf.pieces.map((piece) => [piece.id, piece])),
      cast: new Map(cast.cast.map((person) => [person.id, person])),
    });
  } catch {
    host.dataset.referenceTrayState = 'failed';
    return () => { delete host.dataset.referenceTrayState; };
  }
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'reference-tray',
  mount: (_ctx, root) => initReferenceTray(root?.matches?.(HOST_SELECTOR) ? root : undefined),
  describes: 'packet[who]{like}<of> pick a scan to draw from and a render for the surface, and carry both to an image tool',
});
