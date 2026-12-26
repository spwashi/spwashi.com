import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { wayAround } from '../../public/js/modules/home/study-turn.js';
import { STUDIES } from '../../workers/texture-website/src/studies.js';
import { MATERIALS } from '../../workers/texture-website/src/vocabulary.js';

/* Home stands a painting beside a material and says what both have. Each pair
   is written once, in the page, and every word in it but that one belongs to
   the place it leads to. */

const text = (html) => html.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const home = readFileSync('index.html', 'utf8');
const opening = home.slice(home.indexOf('<div class="home-opening-studies"'));
const atRest = opening.match(/Both have <b>([^<]+)<\/b>/)[1];
const LINK = /<a href="([^"]+)"><picture>(?:<source type="image\/avif" srcset="([^"]+)">)?<img src="([^"]+)" width="\d+" height="\d+" alt="([^"]+)"><\/picture>([^<]+)<\/a>/g;
const pairs = opening.match(/<template data-home-studies>([\s\S]*?)<\/template>/)[1].split('</p>').slice(0, -1).map((row) => {
  const [painting, material] = [...row.matchAll(LINK)].map(([, href, avif, src, alt, name]) => ({ href: href.replace(/&amp;/g, '&'), avif, src, alt, name: text(name) }));
  return { both: row.match(/<b>([^<]+)<\/b>/)[1], painting, material };
});
/* The list of published pictures, not the files: the pre-push checkout leaves most of the files out. */
const pictures = new Set(JSON.parse(readFileSync('public/data/image-resources.json', 'utf8')).images.map(({ path }) => path));

test('seven pairs wait behind the one at rest, and no two share the same thing', () => {
  assert.equal(pairs.length, 7);
  assert.equal(new Set([atRest, ...pairs.map(({ both }) => both)]).size, 8);
  assert.equal(new Set(pairs.map(({ painting }) => painting.href)).size, 7);
  assert.equal(new Set(pairs.map(({ material }) => material.name)).size, 7);
});

test('a painting lands on itself, and is called what its own page calls it', () => {
  const folios = readFileSync('design/folios/index.html', 'utf8');
  for (const { both, painting } of pairs) {
    const [page, id] = painting.href.split('#');
    assert.equal(page, '/design/folios/', both);
    const face = folios.match(new RegExp(`<li class="panel-face" id="${id}">[\\s\\S]*?</li>`))?.[0];
    assert.ok(face, `${both}: ${painting.href} has no such painting`);
    assert.equal(painting.name, text(face.match(/<span>([\s\S]*?)<\/span>/)[1]), both);
    assert.equal(painting.alt, face.match(/alt="([^"]*)"/)[1], both);
    assert.equal(painting.src, `/public/images/assets/panels/${id}-display.webp`, both);
  }
});

test('a material opens on its own study, laid into a ground the studio knows', () => {
  for (const { both, material } of pairs) {
    const at = new URL(material.href);
    assert.equal(at.host, 'texture.website', both);
    const study = STUDIES.find(({ id }) => id === at.searchParams.get('sref'));
    assert.equal(material.name.toLowerCase(), study?.label, both);
    const ground = at.pathname.split('/')[1];
    assert.ok(MATERIALS.some(({ slug }) => slug === ground), `${both}: ${ground} is not a listed material, so it is drawn plain`);
  }
});

test('every picture is published, in each format the page offers', () => {
  for (const { painting, material } of pairs) {
    for (const { src, avif } of [painting, material]) {
      assert.ok(pictures.has(src), src);
      if (avif) assert.ok(pictures.has(avif), avif);
    }
  }
});

test('the day deals the order, and the way around leads back to the pair at rest', () => {
  const rest = { both: atRest };
  const days = [new Date(2026, 11, 26), new Date(2026, 11, 27), new Date(2027, 0, 3)];
  const ways = days.map((day) => wayAround(rest, pairs, day).map(({ both }) => both));
  for (const way of ways) {
    assert.equal(way[0], atRest);
    assert.equal(new Set(way).size, 8);
  }
  assert.ok(new Set(ways.map((way) => way[1])).size > 1, 'another day starts with another pair');
});

test('the words a turn rewrites are each one piece of text', () => {
  // study-turn.js writes into the text that is there; a tag inside one of these would be left behind
  const seats = opening.slice(0, opening.indexOf('<template'));
  assert.equal(seats.match(/<strong>[^<]+<\/strong>/g).length, 2);
  assert.match(seats, /<p role="status">Both have <b>[^<]+<\/b>\.<\/p>\s*<button type="button" hidden>Next: <i>[^<]+<\/i><\/button>/);
});
