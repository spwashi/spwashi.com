// The folded card: what goes into the link comes back out of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PACE, breathOf, climb, heightOf, monthsBehind, rising, setting } from '../assets/breath.js';
import { lightOn } from '../light.mjs';
import { FACE_LIMIT, FIRST_OPENING, calendarNote, chargeOf, isTime, packCard, readDay, restingLean, sayDay, unpackCard } from '../assets/card.js';

const file = (name) => readFileSync(new URL(`../assets/${name}`, import.meta.url), 'utf8');

test('a card survives its link, in any language', () => {
  const card = { leaving: 'rushing\nthe dough', carrying: 'ọdún tuntun 🌱 “bread” + / =', opens: '2027-03-20' };
  const packed = packCard(card);
  assert.match(packed, /^[\w-]+$/);
  assert.deepEqual(unpackCard(`#${packed}`), card);
  assert.deepEqual(unpackCard(packCard({ leaving: 'x'.repeat(900), carrying: '', opens: 'never' })), { leaving: 'x'.repeat(FACE_LIMIT), carrying: '', opens: FIRST_OPENING });
});

test('anything that is not a card is not opened', () => {
  const pack = (value) => btoa(JSON.stringify(value)).replace(/=+$/, '');
  for (const bad of ['', '#', '#card', '#%3Cscript%3E', `#${'a'.repeat(9000)}`, pack([2, 'a', 'b', '2027-03-20']), pack([1, {}, 'b', '2027-03-20']), pack([1, 'a', 'b', '2027-02-30']), pack({ leaving: 'a' })]) assert.equal(unpackCard(bad), null, bad.slice(0, 30));
});

test('it opens on its own day, in the reader’s own place', () => {
  assert.equal(isTime('2027-03-20', new Date(2027, 2, 19, 23, 59)), false);
  assert.equal(isTime('2027-03-20', new Date(2027, 2, 20, 0, 0)), true);
  assert.equal(readDay('2027-13-01'), null);
  assert.equal(sayDay('2027-03-20'), 'March 20, 2027');
});

test('one side alone holds nothing; the emptier side decides', () => {
  assert.equal(chargeOf('a whole paragraph about the year that is ending now', ''), 0);
  assert.equal(chargeOf('     ', 'x'.repeat(100)), 0);
  assert.equal(chargeOf('xy', 'x'.repeat(200)), 0.4);
  assert.equal(chargeOf('Rushing', 'Bread'), 1);
  assert.equal(restingLean(3), restingLean(3));
  assert.ok(new Set(Array.from({ length: 39 }, (_, i) => restingLean(i))).size > 30, 'they lean every which way');
});

test('the calendar note names the day and carries only the link', () => {
  const link = `https://newyear.life/#${packCard({ leaving: 'a secret', carrying: 'b', opens: '2027-12-31' })}`;
  const note = calendarNote(link, '2027-12-31', new Date(Date.UTC(2026, 11, 24)));
  assert.match(note, /DTSTART;VALUE=DATE:20271231\r\n/);
  assert.match(note, /DTEND;VALUE=DATE:20280101\r\n/);
  assert.ok(note.split('\r\n').every((line) => line.length <= 75));
  assert.ok(note.replace(/\r\n /g, '').includes(link));
  assert.doesNotMatch(note, /a secret/);
});

test('the page loads only its own files, keeps no words, and may be found', () => {
  const page = file('index.html');
  const script = file('fold.js') + file('card.js') + file('walk.js') + file('breath.js');
  assert.doesNotMatch(page, /noindex|style="|<script(?![^>]*src=)/);
  assert.doesNotMatch(script, /localStorage|sessionStorage|fetch\(|innerHTML|sendBeacon|document\.cookie/);
  assert.match(file('_headers'), /script-src 'self'/);
  assert.doesNotMatch(file('_headers'), /noindex/);
  for (const id of new Set([...script.matchAll(/\$\('#([\w-]+)'\)/g)].map((m) => m[1]))) assert.match(page, new RegExp(`id="${id}"`), id);
});

test('the sun only goes forward, and letting go early has no jolt in it', () => {
  for (const at of [0.05, 0.3, 0.6, 0.95, 1]) {
    const [from, speed] = [rising(at), climb(at) * 1.4];
    assert.equal(setting(from, speed, 0), from);
    assert.equal(setting(from, speed, 1), 1);
    let before = from;
    for (let s = 0.01; s <= 1.001; s += 0.01) { const day = setting(from, speed, s); assert.ok(day >= before - 1e-9 && day <= 1 + 1e-9, `${at} ${s}`); before = day; }
    const step = 1e-5;
    assert.ok(Math.abs((setting(from, speed, step) - from) / step - speed) < 0.01, 'it leaves at the speed it had');
  }
  assert.deepEqual([rising(0), rising(1), climb(0), climb(1)], [0, 0.5, 0, 0]);
  assert.deepEqual([heightOf(0), heightOf(0.5)], [0, 1]);
});

test('a breath is as long as its day, and twelve take about two minutes', () => {
  const whole = (month) => { const { rise, set } = breathOf(lightOn(2027, month, 21).minutes); assert.ok(set > rise); return rise + set; };
  assert.ok(whole(6) > 1.6 * whole(12));
  const all = Array.from({ length: 12 }, (_, i) => whole(i + 1)).reduce((a, b) => a + b, 0) + 11 * 1400;
  assert.ok(all > 105e3 && all < 130e3, String(all));
  assert.equal(breathOf(600).rise + breathOf(600).set, 10 * PACE);
});

test('the walk covers the year behind the reader, and New Year’s Day still looks back on all of it', () => {
  const year = Array.from({ length: 12 }, (_, i) => i);
  for (const day of [new Date(2026, 11, 25), new Date(2027, 0, 1), new Date(2027, 0, 15)]) assert.deepEqual(monthsBehind(day), year, String(day));
  assert.deepEqual(monthsBehind(new Date(2027, 5, 20)), [6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5]);
  assert.equal(new Set(monthsBehind(new Date(2027, 1, 3))).size, 12);
});

test('the front page can be read and written on without a script', () => {
  const page = file('index.html');
  assert.equal(page.match(/<li data-slug="/g).length, 12);
  assert.equal(page.match(/<path pathLength="1"/g).length, 12);
  assert.match(file('fold.css'), /@media \(scripting: none\)/);
});
