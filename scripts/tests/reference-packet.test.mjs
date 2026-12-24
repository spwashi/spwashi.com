import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { doorAddress, readPicture } from '../../public/js/modules/tools/picture-door.js';
import { SEATS } from '../../public/js/modules/tools/reference-tray.js';
import {
  MOST_PICTURES, emptyPacket, findPieces, midjourneyLine, packetExpression, packetSearch,
  personWords, place, putBack, readPacket, seatFor, sheetCells, sheetWords, toggleWho,
} from '../../public/js/semantic/reference-packet.js';
import { carryCast, colorWord, labelFrom, readEntry, recipeWords } from '../generate-reference-shelf.mjs';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const shelf = JSON.parse(read('public/data/reference-shelf.json')).pieces;
const cast = JSON.parse(read('public/data/lore-cast.json')).cast;
const book = { pieces: new Map(shelf.map((piece) => [piece.id, piece])), cast: new Map(cast.map((person) => [person.id, person])) };
const SITE = 'https://spwashi.com';
const ferry = 'who=boof&scene=The last ferry crosses with a lamp&like=cutout-boat,cutout-lantern&of=ground-seaweed-sheets&shape=16x9';

test('a scan is drawn from and a render is taken for its surface', () => {
  assert.equal(seatFor({ kind: 'scan' }), 'like');
  assert.equal(seatFor({ kind: 'picture' }), 'like');
  assert.equal(seatFor({ kind: 'render' }), 'of');
});

test('a packet holds four pictures, each in one seat, and three people', () => {
  let packet = emptyPacket();
  for (const id of ['a', 'b', 'c']) packet = place(packet, id, 'like').packet;
  packet = place(packet, 'a', 'of').packet;
  assert.deepEqual([packet.like, packet.of], [['b', 'c'], ['a']], 'moving a picture takes it out of its old seat');
  packet = place(packet, 'd', 'of').packet;
  const fifth = place(packet, 'e', 'of');
  assert.equal(fifth.full, true);
  assert.equal(fifth.packet.like.length + fifth.packet.of.length, MOST_PICTURES);
  assert.deepEqual(putBack(packet, 'd').of, ['a']);
  const three = ['boof', 'figure', 'mime'].reduce((held, id) => toggleWho(held, id).packet, emptyPacket());
  assert.equal(toggleWho(three, 'porter').full, true);
  assert.deepEqual(toggleWho(three, 'figure').packet.who, ['boof', 'mime']);
});

test('a search needs every word, and a name counts for more than a mention', () => {
  const pieces = [
    { id: 'told', kind: 'scan', label: 'A poem', words: 'the moon over a hill' },
    { id: 'named', kind: 'scan', label: 'Moon over a hill' },
    { id: 'cafe', kind: 'render', label: 'Café glass' },
  ];
  assert.deepEqual(findPieces(pieces, 'moon hill').map(({ id }) => id), ['named', 'told']);
  assert.deepEqual(findPieces(pieces, 'moon glass'), []);
  assert.deepEqual(findPieces(pieces, 'cafe').map(({ id }) => id), ['cafe']);
  assert.deepEqual(findPieces(pieces, '', { seat: 'of' }).map(({ id }) => id), ['cafe']);
});

test('the Midjourney line puts drawings first, words between, surfaces after --sref', () => {
  const line = midjourneyLine(readPacket(ferry, book), book, SITE);
  assert.match(line, /^https:\/\/spwashi\.com\/\S+cutout-boat-display\.webp https:\/\/\S+cutout-lantern-display\.webp Boof, a working dog/);
  assert.match(line, /The last ferry crosses with a lamp\. --sref https:\/\/\S+ground-seaweed-sheets\.webp --ar 16:9$/);
  assert.equal(midjourneyLine(emptyPacket(), book, SITE), '--ar 4:5');
});

test('a picture from the reader’s machine goes on the sheet and nowhere else', () => {
  const mine = { id: 'yours-1', kind: 'scan', label: 'mine', file: 'blob:x', width: 3, height: 4, local: true };
  const own = { ...book, pieces: new Map(book.pieces).set(mine.id, mine) };
  const packet = place(readPacket(ferry, own), mine.id, 'like').packet;
  assert.ok(packet.like.includes(mine.id));
  assert.doesNotMatch(midjourneyLine(packet, own, SITE), /blob:|yours-1/);
  assert.doesNotMatch(packetSearch(packet, own), /yours-1/);
  assert.match(sheetWords(packet, own), /at bottom left/);
});

test('a sheet holds whole pictures inside its edges, none over another', () => {
  const kinds = [{ width: 3, height: 4 }, { width: 16, height: 9 }, { width: 1, height: 1 }, { width: 5, height: 2 }];
  for (const sizes of [[0], [0, 1], [1, 3], [0, 0, 0], [3, 3, 1], [0, 1, 2, 3], [2, 2, 2, 2]].map((pick) => pick.map((at) => kinds[at]))) {
    const { width, height, cells } = sheetCells(sizes);
    assert.equal(new Set(cells.map(({ name }) => name)).size, sizes.length, 'each place has its own name');
    cells.forEach((cell, at) => {
      assert.ok(cell.x >= 27.9 && cell.y >= 27.9 && cell.x + cell.width <= width - 27.9 && cell.y + cell.height <= height - 27.9);
      assert.ok(Math.abs(cell.width / cell.height - sizes[at].width / sizes[at].height) < 0.001, 'never stretched');
      for (const other of cells.slice(at + 1)) {
        assert.ok(cell.x + cell.width <= other.x || cell.y + cell.height <= other.y, 'never overlapping');
      }
    });
  }
  assert.deepEqual(sheetCells([]).cells, []);
});

test('the address carries the packet there and back, and drops what it does not know', () => {
  const packet = readPacket(ferry, book);
  assert.deepEqual(readPacket(packetSearch(packet, book), book), packet);
  const strange = readPacket('who=nobody,boof&like=cutout-boat,../etc&of=%3Cimg%20onerror%3D1%3E&shape=9x99&scene=<b>hi</b>', book);
  assert.deepEqual([strange.who, strange.like, strange.of, strange.shape], [['boof'], ['cutout-boat'], [], '4:5']);
  assert.equal(packetExpression(packet), 'boof[the.last.ferry.crosses]{boat + lantern}<seaweed-sheets>');
});

test('the cast reads as people, without saying a thing twice', () => {
  assert.equal(cast.length, 17);
  assert.equal(personWords(book.cast.get('boof')), 'Boof, a working dog: nose first, works for the land, savoury boneberry palate; brown, tan and burnt orange');
  assert.match(personWords(book.cast.get('figure')), /one circle, one rectangle, four lines, two dots: unnamed, under the hat; ink black/);
  for (const person of cast) {
    assert.doesNotMatch(personWords(person), /undefined|,,|: ;|:.*:/, person.name);
    assert.match(person.home, /^https:\/\/lore\.land\//);
  }
});

test('every picture on the shelf ships, has an address a tool accepts, and gives nothing private away', () => {
  const tracked = new Set(execFileSync('git', ['ls-files', 'public/images'], { cwd: new URL('../../', import.meta.url), encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\n'));
  assert.ok(shelf.length > 300);
  assert.equal(new Set(shelf.map(({ id }) => id)).size, shelf.length, 'one name, one picture');
  for (const piece of shelf) {
    assert.match(piece.file, /\.(?:webp|png|jpe?g)$/);
    assert.doesNotMatch(JSON.stringify(piece), /_raw|held-|--p(?:rofile)?\b|\bm7\d{15}/, piece.id);
    if (tracked.size > 1000) assert.ok(tracked.has(piece.file.slice(1)) && tracked.has(piece.thumb.slice(1)), `${piece.id} is tracked`);
  }
});

test('every starting word finds several pictures in its own box', () => {
  for (const seat of ['like', 'of']) {
    for (const word of SEATS[seat].starts) assert.ok(findPieces(shelf, word, { seat }).length >= 3, `${word} in ${seat}`);
  }
});

test('the page reads without scripts, and never turns an address into markup', () => {
  const page = read('tools/midjourney/index.html');
  const begin = /<ul class="packet__begin">([\s\S]*?)<\/ul>/.exec(page)[1];
  const files = [...begin.matchAll(/<a href="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(files.length, 6);
  for (const file of files) assert.ok(shelf.some((piece) => piece.file === file), file);
  assert.doesNotMatch(page, /innerHTML/);
});

test('a note becomes an entry only when something beside it can be addressed', () => {
  const tracked = new Set(['public/images/assets/cutouts/cutout-boat-display.webp', 'public/images/assets/cutouts/cutout-boat-thumb.webp', 'public/images/x/only.avif']);
  const entry = readEntry('public/images/assets/cutouts/cutout-boat.spw', 'words: "A boat"\n display: { width: 677, height: 700 }', tracked);
  assert.deepEqual([entry.kind, entry.label, entry.file, entry.width], ['scan', 'Boat', '/public/images/assets/cutouts/cutout-boat-display.webp', 677]);
  assert.equal(readEntry('public/images/x/only.spw', '', tracked), null);
  assert.equal(recipeWords('moss on slate, flat light --ar 1:1 --profile abc'), 'moss on slate, flat light');
  assert.equal(labelFrom('a/ground-leaf-skin'), 'Leaf skin');
  assert.equal(colorWord('#c86d2c'), 'burnt orange');
  assert.equal(carryCast({ characters: [{ id: 'x', name: 'X', line: 'A lamp.', palette: { a: '#1b1b20' } }] }).cast[0].colors[0], 'ink black');
});

test('every picture that offers a way into a packet is on the shelf', () => {
  assert.deepEqual(readPicture('/public/images/assets/cutouts/cutout-boat-display.webp?v=2'), { id: 'cutout-boat', seat: 'like' });
  assert.deepEqual(readPicture('/public/images/assets/grounds/ground-lacquer.webp'), { id: 'ground-lacquer', seat: 'of' });
  assert.equal(readPicture('/public/images/renders/unsorted-curation/algorithm-lattice-0.webp'), null);
  const pages = execFileSync('git', ['ls-files', '*index.html'], { encoding: 'utf8', cwd: new URL('../../', import.meta.url) })
    .split('\n').filter((page) => page && !/^(?:workers|public|scripts|\.)/.test(page));
  const missing = [];
  let offered = 0;
  for (const page of pages) {
    for (const [figure] of read(page).matchAll(/<figure[\s\S]*?<\/figure>/g)) {
      for (const [, src] of figure.matchAll(/<img[^>]*?\ssrc="([^"]+)"/g)) {
        const picture = readPicture(src);
        if (!picture) continue;
        offered += 1;
        const packet = readPacket(new URL(doorAddress(picture), SITE).search, book);
        if (!packet[picture.seat].includes(picture.id)) missing.push(`${page}: ${picture.id}`);
      }
    }
  }
  assert.ok(offered > 80, `only ${offered} pictures offered`);
  assert.deepEqual(missing, []);
});

test('a packet written on the bench fills every box it names', () => {
  const written = [...read('tools/midjourney/index.html').matchAll(/href="([^"]+)" data-packet-start/g)].map(([, href]) => new URL(href.replaceAll('&amp;', '&'), SITE));
  assert.ok(written.length >= 4);
  for (const { search } of written) {
    const asked = new URLSearchParams(search);
    const packet = readPacket(search, book);
    assert.equal(packet.scene, asked.get('scene'));
    assert.equal(packet.who.join(','), asked.get('who') || '');
    assert.deepEqual([packet.like.join(','), packet.of.join(',')], [asked.get('like'), asked.get('of')]);
    assert.equal(packet.shape, (asked.get('shape') || '4x5').replace('x', ':'));
  }
});
