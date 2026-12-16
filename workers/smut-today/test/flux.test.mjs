// smut.today's flux: the reader's own day and hour, seeded daily choices, and
// the building every room stands in (where it is, what shows through its door
// in each part of the day, what came after, who passes by).
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { STORIES } from '../src/rooms.js';
import { BAND_LINES, BAND_WHEN, MURMURS, ROOM_WORLD } from '../src/building.js';
import { bandOf, BANDS, isLit, pickOf, readerClock, todaysWords } from '../src/flux.js';

const at = (path, timezone) => {
  const request = new Request(`https://smut.today${path}`);
  if (timezone) Object.defineProperty(request, 'cf', { value: { timezone } });
  return worker.fetch(request);
};

test('the day turns at the reader\'s own midnight, and a strange zone reads as UTC', () => {
  const t = Date.UTC(2026, 11, 5, 3, 30);
  assert.deepEqual(
    [readerClock(t).date, readerClock(t, 'America/Chicago').date, readerClock(t, 'Asia/Tokyo').date],
    ['2026-12-05', '2026-12-04', '2026-12-05'],
  );
  assert.equal(readerClock(t, 'America/Chicago').day + 1, readerClock(t, 'Asia/Tokyo').day);
  assert.equal(readerClock(t, 'America/Chicago').band, 'late');
  assert.equal(readerClock(t, 'Asia/Tokyo').band, 'daylight');
  assert.equal(readerClock(t, 'Not/AZone').zone, 'UTC');
});

test('every hour falls in exactly one part of the day', () => {
  for (let hour = 0; hour < 24; hour++) {
    const holding = BANDS.filter((band) => (hour >= band.from && hour < band.to) || (hour + 24 >= band.from && hour + 24 < band.to));
    assert.equal(holding.length, 1, `hour ${hour}`);
    assert.equal(bandOf(hour).name, holding[0].name);
  }
  assert.deepEqual([0, 4, 5, 9, 17, 21].map((hour) => bandOf(hour).name), ['late', 'small hours', 'first light', 'daylight', 'evening', 'late']);
});

test('a daily choice holds all day, moves across days, and never picks an honorific', () => {
  const list = ['a', 'b', 'c', 'd', 'e'];
  assert.equal(pickOf(list, '2026-12-05', 'k'), pickOf(list, '2026-12-05', 'k'));
  const month = Array.from({ length: 30 }, (_, i) => pickOf(list, `2026-11-${String(i + 1).padStart(2, '0')}`, 'k'));
  assert.ok(new Set(month).size >= 4, 'a month of days reaches most of the list');
  assert.equal(pickOf([], '2026-12-05', 'k'), undefined);
  for (const story of STORIES) {
    const words = todaysWords(story, '2026-12-05');
    assert.equal(words.honorific, undefined, story.slug);
    assert.ok(Object.keys(words).length >= 2, `${story.slug} turns some words by day`);
  }
});

test('the building is whole: every room has a place, a line for every hour, three afterwards, and neighbors who exist', () => {
  const slugs = new Set(STORIES.map((story) => story.slug));
  for (const band of BANDS) {
    assert.ok(BAND_LINES[band.name], `${band.name} has a corridor line`);
    assert.ok(BAND_WHEN[band.name], `${band.name} can be said after "lit"`);
    assert.ok(STORIES.some((story) => isLit(ROOM_WORLD[story.slug], band.name)), `some door is lit in ${band.name}`);
  }
  for (const story of STORIES) {
    const world = ROOM_WORLD[story.slug];
    assert.ok(world?.where, story.slug);
    for (const band of BANDS) assert.ok(world.atHour[band.name], `${story.slug} at ${band.name}`);
    assert.ok(world.lit.every((band) => BANDS.some((b) => b.name === band)), `${story.slug} is lit in real parts of the day`);
    assert.equal(world.afterward.length, 3, story.slug);
    assert.equal(world.crossings.length, 3, story.slug);
    for (const crossing of world.crossings) {
      assert.ok(slugs.has(crossing.to) && crossing.to !== story.slug, `${story.slug} → ${crossing.to}`);
    }
  }
  assert.ok(MURMURS.length >= 10);
});

test('the front page and each room follow the reader\'s hour, and only their browser keeps a copy', async () => {
  for (const zone of ['America/Chicago', 'Asia/Tokyo', 'Pacific/Auckland']) {
    const before = readerClock(Date.now(), zone);
    const res = await at('/', zone);
    const html = await res.text();
    const after = readerClock(Date.now(), zone);
    assert.equal(res.headers.get('cache-control'), 'private, max-age=300', zone);
    const band = [before.band, after.band].find((name) => html.includes(`Through the doors · ${name}`));
    assert.ok(band, `${zone}: the hour shows`);
    assert.ok(html.includes(BAND_LINES[band]), `${zone}: the corridor line for ${band}`);
    assert.ok([before.date, after.date].some((date) => html.includes(`Today · ${date}`)), `${zone}: the reader's date`);
    const lit = STORIES.filter((story) => isLit(ROOM_WORLD[story.slug], band));
    assert.equal((html.match(/class="corridor-door"[^>]*data-lit="true"/g) || []).length, lit.length, `${zone}: lit doors in the corridor`);
    assert.equal((html.match(/<span class="hidden-words">, lit now<\/span>/g) || []).length, lit.length, `${zone}: lit said in words`);
    for (const story of STORIES) assert.ok(html.includes(ROOM_WORLD[story.slug].atHour[band]), `${zone}: through ${story.slug}`);
  }

  for (const story of STORIES) {
    const world = ROOM_WORLD[story.slug];
    const html = await (await at(`/${story.slug}/`, 'Europe/Lisbon')).text();
    assert.match(html, new RegExp(`<dt>Where</dt><dd>${world.where}</dd>`), story.slug);
    assert.match(html, /<p class="through"><span class="through-band">/, story.slug);
    assert.match(html, /Its door is lit (now|(at first light|in daylight|in the evening|late|in the small hours)( and |\.))/, story.slug);
    const after = html.match(/<p class="afterward-text">([^<]+)<\/p>/)?.[1];
    assert.ok(after && world.afterward.some((line) => html.includes(line)), `${story.slug}: one of its afterwards`);
    const crossing = html.match(/<p class="crossing">[\s\S]*?href="\/([a-z-]+)\/"/)?.[1];
    assert.ok(world.crossings.some((c) => c.to === crossing), `${story.slug}: a neighbor's door`);
    assert.doesNotMatch(html, /<script>|\son[a-z]+=/i, `${story.slug}: still no inline script`);
  }
});

test('a dotted phrase starts on today\'s word and keeps every choice to tap through', async () => {
  const html = await (await at('/threshold/', 'UTC')).text();
  const words = todaysWords(STORIES.find((story) => story.slug === 'threshold'), readerClock(Date.now(), 'UTC').date);
  for (const [slot, word] of Object.entries(words)) {
    assert.match(html, new RegExp(`data-slot="${slot}" data-choices="[^"]*" title="Tap to change wording">${word}</button>`), slot);
  }
  assert.match(html, /data-slot="honorific" data-choices="([^|"]+)\|[^"]*" title="Tap to change wording">\1<\/button>/, 'an honorific starts on its authored word');
});

test('today.json carries the reader\'s hour, the lit doors, and each room\'s day', async () => {
  const body = await (await at('/today.json', 'Asia/Tokyo')).json();
  assert.ok(BANDS.some((band) => band.name === body.band));
  assert.deepEqual(body.bands, BANDS.map((band) => band.name));
  assert.deepEqual(body.lit, STORIES.filter((story) => isLit(ROOM_WORLD[story.slug], body.band)).map((story) => story.slug));
  assert.equal(body.corridor, BAND_LINES[body.band]);
  for (const story of body.stories) {
    assert.equal(story.where, ROOM_WORLD[story.slug].where);
    assert.equal(story.throughTheDoor, ROOM_WORLD[story.slug].atHour[body.band]);
    assert.ok(ROOM_WORLD[story.slug].afterward.includes(story.afterward));
  }
});
