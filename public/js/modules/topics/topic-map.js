/**
 * modules/topics/topic-map.js — how far is it from one topic to another?
 *
 * A dot is a topic page and a curve is a link one of them makes to another
 * (public/data/topic-map.json, read from the pages). Choose two and the map
 * shows the fewest links between them, in the pages' own words. The bars say
 * how many links away everything else is, so every start draws a new skyline.
 *
 * The drawing is made once, on a line 1000 long. CSS stretches it to the width
 * there is and turns it a quarter on a narrow screen, so nothing here measures
 * or redraws when a window changes, and the page is right before this file
 * arrives. `u` runs along the line; `v` runs away from it, up into the curves
 * and down into the bars.
 *
 * Everything above "on the page" is pure. scripts/generate-topic-map.mjs draws
 * with the same functions, and writes the journey the page shows at rest.
 */

import { orderForDay } from '../../kernel/day-seed.js';

const DATA = new URL('../../../data/topic-map.json', import.meta.url).href;

/** One step of a bar, in v. */
const STEP = 30;
/** Where the names begin, in v: on a wide screen by row, on a narrow one all together. */
const ROW_START = 211;
const ROW = 87;
const ROWS = 6;
const COLUMN = 204;
/** The narrowest wide drawing and the length of the tall one, in rem. topic-map.css agrees. */
const WIDE = 40;
const TALL = 27;
const LETTER = 0.44;
const RIM = 0.4;

export const round = (value) => String(Math.round(value * 10) / 10);

/* ── reading the map ─────────────────────────────────────────────────────── */

/** The data, with every topic knowing where it stands and where it leads. */
export function openMap({ topics, links, asked = [] }) {
  const slugs = topics.map(([id]) => id.split('/').pop());
  const places = topics.map(([id, name], i) => ({
    id,
    name,
    slug: slugs.indexOf(slugs[i]) === slugs.lastIndexOf(slugs[i]) ? slugs[i] : id,
    field: id.split('/')[0],
    u: ((i + 0.5) / topics.length) * 1000,
    ways: [],
  }));
  for (const [from, to, told, line, words = ''] of links) {
    // A tie goes to the way that is told best. The count always decides first.
    places[from].ways.push({ to, line, words, told, cost: 1 + [line ? 0.03 : 0.045, 0.004, 0][told] });
  }
  return { places, links, asked };
}

/** How far everything is from one topic, and by which way it is reached. */
export function reachFrom({ places }, from) {
  const cost = places.map(() => Infinity);
  const came = places.map(() => null);
  const far = places.map(() => Infinity);
  const waiting = new Set([from]);
  cost[from] = 0;
  far[from] = 0;
  while (waiting.size) {
    let here = -1;
    for (const one of waiting) if (here < 0 || cost[one] < cost[here]) here = one;
    waiting.delete(here);
    for (const way of places[here].ways) {
      const next = cost[here] + way.cost;
      if (next >= cost[way.to] - 1e-9) continue;
      cost[way.to] = next;
      far[way.to] = far[here] + 1;
      came[way.to] = { from: here, way };
      waiting.add(way.to);
    }
  }
  return { from, far, came };
}

/** The stops from the start of a reach to one topic. Each says how it hands on. */
export function wayTo(reach, to) {
  if (!Number.isFinite(reach.far[to])) return [];
  const stops = [{ place: to, way: null }];
  for (let here = to; here !== reach.from;) {
    const { from, way } = reach.came[here];
    stops.unshift({ place: from, way });
    here = from;
  }
  return stops;
}

/* ── the drawing ─────────────────────────────────────────────────────────── */

export const curve = (a, b) => `M${round(a)} 0A${round(Math.abs(a - b) / 2)} ${round(1000 * ((Math.abs(a - b) / 1000) ** 0.62))} 0 0 ${a < b ? 0 : 1} ${round(b)} 0`;
export const dot = (u) => `M${round(u)} 0h.01`;

/**
 * Where each name goes, worked out for the narrowest screen of either shape, so
 * it holds on every wider one. In the wide drawing a name takes a `row` and may
 * lean left or right of its line: no name covers another, and no line runs
 * through a name. In the tall one names move `down` or up, in rem, to clear.
 */
export function seatNames(names) {
  const seatsFor = names.map(({ name, u }) => {
    const long = name.length * LETTER + 1.4;
    const x = (u / 1000) * WIDE;
    const middle = Math.min(Math.max(x, RIM + long / 2), WIDE - RIM - long / 2);
    return [
      { x, from: middle - long / 2, to: middle + long / 2, lean: -50, half: RIM + long / 2 },
      { x, from: x, to: x + long, lean: 0, half: 0 },
      { x, from: x - long, to: x, lean: -100, half: 0 },
    ].filter(({ from, to }) => from >= 0 && to <= WIDE - RIM / 2);
  });
  const clear = (mine, theirs) => {
    if (mine.row === theirs.row) return mine.from >= theirs.to + 0.5 || theirs.from >= mine.to + 0.5;
    const [upper, lower] = mine.row < theirs.row ? [mine, theirs] : [theirs, mine];
    return lower.x <= upper.from - 0.2 || lower.x >= upper.to + 0.2;
  };
  const seat = (taken, most) => {
    if (taken.length === names.length) return taken;
    for (let row = 0; row < most; row += 1) {
      for (const one of seatsFor[taken.length]) {
        const mine = { ...one, row };
        const found = taken.every((other) => clear(mine, other)) && seat([...taken, mine], most);
        if (found) return found;
      }
    }
    return null;
  };
  let wide = null;
  for (let most = 1; most <= ROWS && !wide; most += 1) wide = seat([], most);
  wide ??= seatsFor.map(([one], i) => ({ ...one, row: i % ROWS }));

  const tall = names.map(({ name, u }, i) => ({ i, y: (u / 1000) * TALL, high: name.length > 14 ? 2.1 : 1.2 })).sort((a, b) => a.y - b.y);
  let edge = RIM;
  for (const one of tall) {
    one.top = Math.max(edge, one.y - one.high / 2);
    edge = one.top + one.high;
  }
  edge = TALL - RIM;
  for (const one of [...tall].reverse()) {
    one.top = Math.min(one.top, edge - one.high);
    edge = one.top;
  }
  const down = new Map(tall.map(({ i, top, high, y }) => [i, top + high / 2 - y]));
  return wide.map(({ row, lean, half }, i) => ({ row, lean, half, down: down.get(i) }));
}

/** Everything in the drawing that changes when a journey does. */
export function drawWay({ places }, reach, stops) {
  const names = stops.map(({ place }) => places[place]);
  const at = names.map(({ u }) => u);
  const seats = seatNames(names);
  const deep = (i) => -STEP * i;
  return {
    bars: places.map(({ u }, i) => (reach.far[i] && Number.isFinite(reach.far[i]) ? `M${round(u)} 0V${deep(reach.far[i])}` : '')).join(''),
    way: at.slice(1).map((u, i) => curve(at[i], u)).join(''),
    stops: at.map(dot).join(''),
    leadWide: seats.map(({ row }, i) => `M${round(at[i])} ${deep(i)}V${-(ROW_START + ROW * row)}`).join(''),
    leadTall: seats.map(({ down }, i) => `M${round(at[i])} ${deep(i)}V${-(COLUMN - 34)}L${round(at[i] + (down / TALL) * 1000)} ${-COLUMN}`).join(''),
    names: seats.map(({ half, lean, row, down }, i) => ({
      name: names[i].name,
      look: { '--u': `${round(at[i] / 10)}%`, '--half': `${round(half)}rem`, '--lean': `${lean}%`, '--row': `${row}`, '--down': `${round(down)}rem` },
    })),
  };
}

/* ── the words ───────────────────────────────────────────────────────────── */

const links = (n) => `${n} link${n === 1 ? '' : 's'}`;

/** A page's own line in three parts: before the linked words, the words, and after. */
export function lineParts({ line = '', words = '' } = {}) {
  const at = words ? line.indexOf(words) : -1;
  return at < 0 ? [line, '', ''] : [line.slice(0, at), words, line.slice(at + words.length)];
}

export function answer({ places }, stops, back) {
  const [first, last] = [stops[0], stops[stops.length - 1]].map(({ place }) => places[place].name);
  return { far: links(stops.length - 1), rest: `from ${first} to ${last}`, back: Number.isFinite(back) ? `${links(back)} back` : 'no way back yet' };
}

export const slugAsHandle = (slug) => slug.split('/').pop().replace(/-/g, '_');

/* ── on the page ─────────────────────────────────────────────────────────── */

/** Change the letters and leave the node. On a page this size, a new node costs a frame or more. */
const write = (node, text) => {
  if (node.firstChild) node.firstChild.data = text;
  else node.append(document.createTextNode(text));
};

/** Rows enough for a journey this long. They are made once and written over after that. */
function rowsFor(list, count, make) {
  while (list.children.length < count) list.append(make());
  return [...list.children];
}

const newName = () => {
  const row = document.createElement('li');
  row.hidden = true;
  row.append(' ');
  return row;
};

const newStop = () => {
  const row = document.createElement('li');
  row.hidden = true;
  row.append(document.createElement('a'));
  return row;
};

/** A row's line, always in the same three pieces. */
function lineOf(row) {
  let line = row.querySelector('q');
  if (!line) {
    line = document.createElement('q');
    row.append(line);
  }
  if (line.childNodes.length !== 3) line.replaceChildren(document.createTextNode(''), document.createElement('b'), document.createTextNode(''));
  return line;
}

export function initTopicMap() {
  const host = document.querySelector('.topic-map');
  const plate = host?.querySelector('.topic-map__plate');
  if (!plate) return () => {};

  const over = new AbortController();
  const { signal } = over;
  const find = (name) => host.querySelector(`.topic-map__${name}`);
  const form = find('ask');
  const { from: fromList, to: toList } = form.elements;
  const lines = { bars: find('bars'), under: find('under'), way: find('way'), stops: find('stops'), leadWide: find('lead--wide'), leadTall: find('lead--tall') };
  const slots = host.querySelectorAll('.topic-map__expr b');
  const [far, said] = find('answer').children;
  let map = null;
  let reach = null;
  let shown = -1; // the topic the drawing leads to now, chosen or pointed at
  let asked = []; // the pairs, in the order today deals them
  let turn = 0;

  const place = (slug) => map.places.findIndex((one) => one.slug === slug);
  const chosen = () => [place(fromList.value), place(toList.value)];

  const draw = (to) => {
    if (to === shown) return;
    shown = to;
    const { names, way, ...drawn } = drawWay(map, reach, wayTo(reach, to));
    for (const [name, d] of Object.entries({ ...drawn, way, under: way })) lines[name].setAttribute('d', d);
    write(slots[1], slugAsHandle(map.places[to].slug));
    rowsFor(find('names'), names.length, newName).forEach((row, i) => {
      row.hidden = !names[i];
      if (!names[i]) return;
      write(row, names[i].name);
      for (const [key, value] of Object.entries(names[i].look)) row.style.setProperty(key, value);
    });
  };

  const tell = (stops) => rowsFor(find('way-told'), stops.length, newStop).forEach((row, i) => {
    row.hidden = !stops[i];
    if (!stops[i]) return;
    const { id, name } = map.places[stops[i].place];
    row.firstElementChild.href = `/topics/${id}/`;
    write(row.firstElementChild, name);
    const line = lineOf(row);
    const parts = lineParts(stops[i].way ?? {});
    line.hidden = !parts.join('');
    line.classList.toggle('topic-map__link', !stops[i].way?.told);
    line.childNodes.forEach((piece, part) => (part === 1 ? write(piece, parts[part]) : piece.data = parts[part]));
  });

  const lookAhead = () => {
    const pair = asked[turn % asked.length];
    if (pair) write(find('next').lastElementChild, `next: ${pair.map((i) => map.places[i].name).join(' to ')}`);
  };

  /** Settle on a journey: the lists, the drawing, the words and the address. */
  const go = (from, to, { keep = true } = {}) => {
    reach = reachFrom(map, from);
    const stops = wayTo(reach, to);
    if (from === to || !stops.length) return;
    shown = -1;
    draw(to);
    tell(stops);
    const ends = [from, to].map((i) => map.places[i]);
    [fromList, toList].forEach((list, i) => { list.value = ends[i].slug; });
    write(slots[0], slugAsHandle(ends[0].slug));
    const answered = answer(map, stops, reachFrom(map, to).far[from]);
    write(far, answered.far);
    write(said, answered.rest);
    write(find('turn').lastElementChild, answered.back);
    write(find('here'), ends[0].name);
    if (!keep) return;
    const address = new URL(window.location.href);
    address.searchParams.set('from', ends[0].slug);
    address.searchParams.set('to', ends[1].slug);
    address.hash = host.id;
    window.history.replaceState(window.history.state, '', address);
  };

  /** The topic nearest the pointer, along whichever way the line runs. */
  const under = ({ clientX, clientY }) => {
    const box = plate.getBoundingClientRect();
    const tall = getComputedStyle(plate).getPropertyValue('--map-turned').trim() === '1';
    const along = tall ? (clientY - box.top) / box.height : (clientX - box.left) / box.width;
    return Math.min(map.places.length - 1, Math.max(0, Math.floor(along * map.places.length)));
  };

  const wake = () => {
    const options = map.places.map(({ slug, name }) => [name, slug]).sort((a, b) => a[0].localeCompare(b[0]));
    for (const list of [fromList, toList]) {
      const now = list.value;
      list.replaceChildren(...options.map((option) => new Option(...option)));
      list.value = now;
    }
    const [from, to] = chosen();
    asked = orderForDay(map.asked, new Date(), { salt: 'topic-map' }).filter((pair) => pair[0] !== from || pair[1] !== to);
    lookAhead();

    const query = new URL(window.location.href).searchParams;
    const [a, b] = ['from', 'to'].map((key, i) => (query.has(key) ? place(query.get(key)) : [from, to][i]));
    // Once through, so every row there will ever be is made now and not under a hand.
    const longest = 1 + Math.max(...reachFrom(map, from).far.filter(Number.isFinite), 6);
    rowsFor(find('names'), longest, newName);
    rowsFor(find('way-told'), longest, newStop).forEach(lineOf);
    if (a >= 0 && b >= 0 && a !== b) go(a, b, { keep: false });
    else go(from, to, { keep: false });

    const listen = (node, kind, act) => node.addEventListener(kind, act, { signal });
    listen(form, 'submit', (event) => event.preventDefault());
    listen(form, 'change', () => go(...chosen()));
    listen(find('turn'), 'click', () => go(...chosen().reverse()));
    listen(find('next'), 'click', () => {
      go(...asked[turn % asked.length]);
      turn += 1;
      lookAhead();
    });
    listen(plate, 'pointermove', (event) => { if (event.pointerType === 'mouse') draw(under(event)); });
    listen(plate, 'pointerleave', () => draw(chosen()[1]));
    listen(plate, 'click', (event) => go(reach.from, under(event)));
    host.dataset.topicMap = 'awake';
  };

  fetch(DATA, { signal })
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error(`the map answered ${response.status}`))))
    .then((data) => { map = openMap(data); wake(); })
    .catch((error) => { if (!signal.aborted) console.warn('[topic-map]', error.message); });

  return () => over.abort();
}
