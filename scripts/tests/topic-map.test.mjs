import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { everything, fieldsOf, handingOn, onlyWords, topicMap, wordsIn } from '../generate-topic-map.mjs';
import { drawWay, openMap, reachFrom, seatNames, wayTo } from '../../public/js/modules/topics/topic-map.js';

const data = topicMap();
const map = openMap(data);
const at = (id) => map.places.findIndex((place) => place.id === id);
const named = (stops) => stops.map(({ place }) => map.places[place].name);

test('the map, its ground and the page at rest are what the pages say today', () => {
  for (const [file, text] of everything()) assert.equal(readFileSync(file, 'utf8') === text, true, `${file} is stale: run npm run topic:map`);
});

test('a link is kept with the words it stands in', () => {
  const said = (html, link = html.match(/<a[\s\S]*?<\/a>/)) => handingOn(html, { inner: link[0].replace(/^<a[^>]*>|<\/a>$/g, ''), start: link.index, end: link.index + link[0].length });
  assert.deepEqual(said('<p>Order in space becomes order in time, as in a <a href="/x/">version history</a>. Then more.</p>'),
    { line: 'Order in space becomes order in time, as in a version history.', words: 'version history', told: 2 });
  assert.deepEqual(said('<li><a href="/x/"><strong>Forecasting</strong><span>Show the range, not only the line.</span></a></li>'),
    { line: 'Show the range, not only the line.', told: 1 });
  assert.deepEqual(said('<nav><a href="/x/">← math</a></nav>'), { words: '← math', told: 0 });
  assert.equal(said('<p>Go on to <a href="/a/">a</a>, <a href="/b/">b</a>, <a href="/c/">c</a>, <a href="/d/">d</a> and <a href="/e/">e</a> from here today.</p>').told, 0, 'a list of rooms says nothing about one of them');
  assert.equal(onlyWords('~scale_intuition', 'Scale Intuition'), '', 'a link that only names its room has nothing to add');
  assert.equal(onlyWords('next: slope language', 'Calculus'), 'slope language');
  assert.equal(wordsIn('<b>Two</b><i>pieces</i> &amp; a bit'), 'Two pieces & a bit');
});

test('names and addresses belong to one topic each', () => {
  for (const key of ['name', 'slug']) assert.equal(new Set(map.places.map((place) => place[key])).size, map.places.length, key);
  for (const { slug, name } of map.places) {
    assert.match(slug, /^[a-z0-9-]+$/, `${slug} would need its folder in the address`);
    assert.ok(name.length > 1 && name.length <= 24, `${name} is too long to stand beside a dot; give it a short name in NAMES`);
  }
});

test('every topic can be reached from every other, by as few links as there are', () => {
  for (const { u } of map.places) assert.ok(u > 0 && u < 1000);
  for (let from = 0; from < map.places.length; from += 1) {
    const reach = reachFrom(map, from);
    // A plain breadth-first count, to hold the told-best tie-break to the shortest way.
    const steps = map.places.map(() => Infinity);
    steps[from] = 0;
    for (let line = [from]; line.length;) line = line.flatMap((here) => map.places[here].ways.filter(({ to }) => steps[to] === Infinity).map(({ to }) => { steps[to] = steps[here] + 1; return to; }));
    assert.deepEqual(reach.far, steps, `from ${map.places[from].name}`);
    assert.ok(steps.every(Number.isFinite), `nothing leads from ${map.places[from].name} to ${map.places[steps.indexOf(Infinity)]?.name}`);
  }
});

test('no journey puts a name on a name, or a line through one', () => {
  const [LETTER, WIDE] = [0.44, 40];
  for (let from = 0; from < map.places.length; from += 1) {
    const reach = reachFrom(map, from);
    for (let to = 0; to < map.places.length; to += 1) {
      if (to === from) continue;
      const names = wayTo(reach, to).map(({ place }) => map.places[place]);
      const boxes = seatNames(names).map(({ lean, row, down }, i) => {
        const x = (names[i].u / 1000) * WIDE;
        const long = names[i].name.length * LETTER + 1.4;
        const start = lean === 0 ? x : lean === -100 ? x - long : Math.min(Math.max(x, 0.4 + long / 2), WIDE - 0.4 - long / 2) - long / 2;
        assert.ok(start >= 0 && start + long <= WIDE, `a name leaves the drawing: ${names[i].name}`);
        return { x, row, from: start, to: start + long, mid: (names[i].u / 1000) * 27 + down, high: names[i].name.length > 14 ? 2.1 : 1.2 };
      });
      boxes.forEach((one, i) => boxes.slice(i + 1).forEach((other) => {
        const way = `${names.map(({ name }) => name).join(' > ')}`;
        const [upper, lower] = one.row <= other.row ? [one, other] : [other, one];
        if (upper.row === lower.row) assert.ok(upper.from >= lower.to || lower.from >= upper.to, `names meet: ${way}`);
        else assert.ok(lower.x <= upper.from || lower.x >= upper.to, `a line runs through a name: ${way}`);
        assert.ok(Math.abs(one.mid - other.mid) >= (one.high + other.high) / 2 - 1e-9, `names meet on a phone: ${way}`);
      }));
    }
  }
});

test('the journeys worth taking are worth taking', () => {
  assert.ok(map.asked.length >= 8);
  for (const [from, to] of map.asked) {
    const stops = wayTo(reachFrom(map, from), to);
    const way = named(stops).join(' > ');
    assert.ok(stops.length >= 3, `${way} is next door`);
    assert.notEqual(map.places[from].field, map.places[to].field, `${way} stays in one field`);
    const told = stops.filter(({ way: hop }) => hop?.told).length;
    assert.ok(told >= Math.ceil((stops.length - 1) / 2), `${way} has too little to say for itself`);
  }
});

test('the bars count the links, and the route is drawn stop by stop', () => {
  const from = at('fields/geology');
  const reach = reachFrom(map, from);
  const stops = wayTo(reach, at('math/optimization'));
  assert.deepEqual(named(stops), ['Geology', 'Version Control', 'Develop Your Sound', 'Optimization']);
  const { bars, way, stops: dots } = drawWay(map, reach, stops);
  assert.equal(bars.match(/M/g).length, map.places.length - 1, 'every topic but the first has a bar');
  assert.equal(way.match(/A/g).length, 3);
  assert.equal(dots.match(/M/g).length, 4);
  const fields = fieldsOf(map).map(({ name }) => name);
  assert.equal(new Set(fields).size, fields.length, 'a field stands in one stretch of the line');
});
