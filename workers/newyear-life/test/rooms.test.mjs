// The year's pages, the table and the twelve lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { icsLine } from '../assets/card.js';
import { LINE_LIMIT, MONTH_NAMES, boonNote, nextBoon, packBoon, packTable, packYear, readOpening, sayHands, sayWhen, sortByMonth, tableNote, unpackBoon, unpackTable, unpackYear, yearText } from '../assets/note.js';
import { gained, lightOn } from '../light.mjs';
import { ADDRESSES, calendar, pages, sitemap } from '../pages.mjs';
import { MONTHS, NEW_YEARS } from '../year.mjs';

const file = (name) => readFileSync(new URL(`../assets/${name}`, import.meta.url), 'utf8');

test('twelve months, each with every part, and every wish starts the same way', () => {
  assert.deepEqual(MONTHS.map((m) => m.name), MONTH_NAMES);
  for (const m of MONTHS) {
    for (const part of ['practice', 'ground', 'wish', 'notice', 'tend', 'sill', 'share', 'write', 'look']) assert.ok(m[part]?.length > 3, `${m.name} ${part}`);
    assert.match(m.wish, /^May .+\.$/);
    assert.match(m.write, /\?$/);
    assert.match(m.look, /\?$/);
    assert.ok(m.write.length <= LINE_LIMIT && m.sources.length, m.name);
  }
  assert.equal(new Set(MONTHS.map((m) => m.practice)).size, 12);
  assert.equal(NEW_YEARS.length, 13, 'the page is called Thirteen new years');
});

test('daylight matches the almanac for Chicago', () => {
  const near = (value, wanted) => assert.ok(Math.abs(value - wanted) <= 2, `${value} is not near ${wanted}`);
  near(lightOn(2027, 6, 21).minutes, 15 * 60 + 14);
  near(lightOn(2027, 12, 21).minutes, 9 * 60 + 8);
  near(lightOn(2027, 3, 20).noon, 48);
  assert.ok(gained(2027, 1) > 0 && gained(2027, 7) < 0);
  // Three months south of the equator is the same light.
  near(lightOn(2027, 6, 21, -41.88).minutes, lightOn(2027, 12, 21).minutes);
});

test('a page can be found, says what it is, and leads somewhere that exists', () => {
  const printed = new Map([['/', file('index.html')], ...pages().map(([name, html]) => [`/${name.replace(/index\.html$/, '')}`, html])]);
  assert.deepEqual([...printed.keys()].sort(), [...ADDRESSES].sort());
  const seen = { title: new Set(), description: new Set() };
  const headers = file('_headers');
  for (const [address, html] of printed) {
    const title = /<title>(.+?)<\/title>/.exec(html)[1];
    const description = /name="description" content="(.+?)"/.exec(html)[1];
    assert.ok(title.length <= 80 && !seen.title.has(title), title);
    assert.ok(description.length >= 60 && description.length <= 165 && !seen.description.has(description), `${address} ${description.length}`);
    seen.title.add(title); seen.description.add(description);
    assert.equal(html.match(/<h1[ >]/g).length, 1, address);
    assert.ok(html.includes(`rel="canonical" href="https://newyear.life${address}"`), address);
    assert.ok(sitemap().includes(`<loc>https://newyear.life${address}</loc>`), address);
    assert.ok(headers.includes(`\n${address}\n`), `${address} needs its headers`);
    assert.doesNotMatch(html, /noindex|style="|<script(?![^>]*src=)|undefined|\[object/);
    const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    assert.equal(ids.size, [...html.matchAll(/ id="/g)].length, `${address} repeats an id`);
    for (const [, to] of html.matchAll(/<a [^>]*href="(\/[^"]*)"/g)) {
      const [place, part] = to.split('#');
      if (/\.\w+$/.test(place)) { assert.ok(headers.includes(`\n${place}\n`), to); continue; }
      assert.ok(printed.has(place), `${address} leads to ${to}`);
      // /boon/ reads a month's name itself, to start from that month's wish.
      if (place === '/boon/' && part) assert.ok(MONTHS.some((m) => m.slug === part), to);
      else if (part) assert.ok(printed.get(place).includes(` id="${part}"`), `${address} leads to ${to}`);
    }
    for (const [, src] of html.matchAll(/<script type="module" src="\/([^"]+)"/g)) {
      for (const [, id] of file(src).matchAll(/\$\('#([\w-]+)'\)/g)) assert.ok(ids.has(id), `${src} asks ${address} for #${id}`);
    }
  }
  assert.match(file('robots.txt'), /Sitemap: https:\/\/newyear\.life\/sitemap\.xml/);
});

test('the scripts keep nothing and send nothing', () => {
  for (const name of ['note.js', 'hand.js', 'boon.js', 'table.js', 'summary.js', 'today.js', 'breath.js', 'walk.js', 'day.js']) assert.doesNotMatch(file(name), /localStorage|sessionStorage|fetch\(|innerHTML|sendBeacon|document\.cookie/, name);
});

test('an invitation survives its link; anything else is not one', () => {
  const table = { dish: 'Phở & bread 🍞', day: '2027-01-02', time: '18:30', bring: 'a chair', ask: 'What are you keeping?', from: 'Ọlá' };
  const packed = packTable(table);
  assert.match(packed, /^[\w-]+$/);
  assert.deepEqual(unpackTable(`#${packed}`), table);
  assert.equal(sayWhen(table), 'Saturday, January 2, 2027, 6:30 PM');
  for (const bad of ['', '#march', '#september', packTable({ ...table, dish: ' ' }), packTable({ ...table, day: 'soon' }), packYear({ year: 2026, lines: [] })]) assert.equal(unpackTable(bad), null, bad);
  const note = tableNote(`https://newyear.life/table/#${packed}`, table, new Date(Date.UTC(2026, 11, 25)));
  assert.match(note, /DTSTART:20270102T183000\r\nDURATION:PT2H\r\nSUMMARY:Phở/);
  assert.match(tableNote('x', { ...table, time: '' }), /DTSTART;VALUE=DATE:20270102/);
});

test('a wish survives its link, and each one passed on adds a pair of hands', () => {
  const first = { thanks: 'A ride home in the rain', wish: MONTHS[6].wish, from: 'Ọlá 🌱', hands: 1 };
  assert.deepEqual(unpackBoon(`#${packBoon(first)}`), first);
  const second = { ...nextBoon(first), wish: MONTHS[7].wish };
  assert.deepEqual([second.thanks, second.from, second.hands], ['A wish from Ọlá 🌱', '', 2]);
  assert.equal(nextBoon({ from: '', hands: 1 }).thanks, 'A wish from someone');
  assert.deepEqual([1, 2, 3].map(sayHands), ['', 'Passed on once before it reached you.', 'Passed on 2 times before it reached you.']);
  assert.equal(unpackBoon(packBoon(nextBoon({ from: '', hands: 999 }))), null, 'a wish still has to be written');
  assert.equal(nextBoon({ from: '', hands: 999 }).hands, 999);
  for (const bad of ['', '#march', packTable({ dish: 'Soup', day: '2027-01-02' }), packBoon({ ...first, wish: ' ' }), packBoon({ ...first, hands: 0 }), packBoon({ ...first, hands: 'many' })]) assert.equal(unpackBoon(bad), null, bad);
  const note = boonNote('https://newyear.life/boon/#x', first, new Date(2026, 11, 25));
  assert.match(note, /DTSTART;VALUE=DATE:20271225\r\nDURATION:P1D\r\nSUMMARY:A year ago: A ride home in the rain\r\n/);
});

test('the site wishes people well and sends nobody to a help line', () => {
  for (const [name, html] of pages()) assert.doesNotMatch(html, /href="tel:|hotline|988|211|crisis/i, name);
});

test('twelve lines survive their link and read as plain text', () => {
  const lines = MONTH_NAMES.map((name, i) => (i % 2 ? '' : `${name} “bread” 🌱`));
  assert.deepEqual(unpackYear(packYear({ year: 2026, lines })), { year: 2026, lines });
  assert.equal(unpackYear(packYear({ year: 2026, lines: Array(12).fill('x'.repeat(900)) })).lines[11].length, LINE_LIMIT);
  assert.equal(unpackYear(packYear({ year: 20260, lines })), null);
  assert.equal(yearText({ year: 2026, lines: ['Bread', ...Array(10).fill(''), 'Soup'] }), '2026\n\nJanuary: Bread\nDecember: Soup\n');
  const full = packYear({ year: 2026, lines: Array(12).fill('é'.repeat(LINE_LIMIT)) });
  assert.ok(unpackYear(full), 'a full year in accented letters still opens');
});

test('a dated note finds its month, however the date is written', () => {
  const month = (text) => { const found = readOpening(text); return found && [found.month + 1, found.year, found.rest]; };
  assert.deepEqual(month('2026-03-14 planted peas'), [3, 2026, 'planted peas']);
  assert.deepEqual(month('- 2026-03-14T10:20:30-06:00: planted peas'), [3, 2026, 'planted peas']);
  assert.deepEqual(month('3/14/26 planted peas'), [3, 2026, 'planted peas']);
  assert.deepEqual(month('14/3/2026 planted peas'), [3, 2026, 'planted peas']);
  assert.deepEqual(month('March 14: planted peas'), [3, null, 'planted peas']);
  assert.deepEqual(month('Sat, Mar 14th, 2026 - planted peas'), [3, 2026, 'planted peas']);
  assert.deepEqual(month('14 March planted peas'), [3, null, 'planted peas']);
  assert.deepEqual(month('Date:   Sat Mar 14 10:22:01 2026 -0600'), [3, 2026, '']);
  assert.deepEqual(month('## May'), [5, null, '']);
  assert.deepEqual(month('Sept. 3 school'), [9, null, 'school']);
  for (const plain of ['May it rain the week you plant', 'march around the block', '3/4 cup flour', '1/2 tsp salt', 'decide on beans', '13/45 no', 'planted peas on March 14']) assert.equal(readOpening(plain), null, plain);
});

test('pasted notes sort themselves, and one year is kept', () => {
  const sorted = sortByMonth(['before any date', '# January', '- soup', '- soup', '2026-03-14 peas', 'and radishes', '2025-07-04 someone else’s year', 'commit 42153b9b7aa', 'Author: A Person', 'Date:   Mon Aug 3 09:00:00 2026 -0500', '', '    Fix the gate', '3/4 cup flour'].join('\n'));
  assert.equal(sorted.year, 2026);
  assert.deepEqual(sorted.months[0], ['soup']);
  assert.deepEqual(sorted.months[2], ['peas', 'and radishes']);
  assert.deepEqual(sorted.months[7], ['Fix the gate', '3/4 cup flour']);
  assert.deepEqual([sorted.unplaced, sorted.elsewhere], [1, 1]);
  assert.equal(sortByMonth('2025-07-04 a\n2026-01-01 b\n2026-01-02 c', 2025).months[6][0], 'a');
  assert.equal(sortByMonth('nothing here').months.flat().length, 0);
});

test('the calendar has one note a month, every year, and no letter is cut in half', () => {
  const note = calendar();
  assert.equal(note.match(/BEGIN:VEVENT/g).length, 12);
  assert.equal(note.match(/RRULE:FREQ=YEARLY/g).length, 12);
  for (const row of note.split('\r\n')) assert.ok(new TextEncoder().encode(row).length <= 75, row);
  for (const text of [note.replaceAll('\r', ''), ...pages().map(([, html]) => html)]) assert.doesNotMatch(text, /[ \t]$/m, 'no printed line ends in a space');
  assert.equal(icsLine(`X:${'ʻ’🌱'.repeat(40)}`).replaceAll('\r\n ', ''), `X:${'ʻ’🌱'.repeat(40)}`);
});
