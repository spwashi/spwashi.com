#!/usr/bin/env node
/**
 * topic-map.json: which topic pages link to which, and the words they do it in.
 *
 * Read from the pages, never written by hand. A link counts when it stands in a
 * page's <main>; the line kept with it is the sentence, or the card's own line,
 * that the link stands in. The Spw operator pages all link to one another, so
 * they count as their atlas.
 *
 * The map is drawn by public/js/modules/topics/topic-map.js. This script writes
 * the data, the faint drawing of every link, and the journey /topics/ shows
 * before any script runs.
 *
 *   npm run topic:map             write all three
 *   npm run topic:map -- --check  exit 1 when one of them is stale
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  answer, curve, dot, drawWay, lineParts, openMap, reachFrom, round, slugAsHandle, wayTo,
} from '../public/js/modules/topics/topic-map.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA = 'public/data/topic-map.json';
export const GROUND = 'public/data/topic-map.svg';
export const PAGE = 'topics/index.html';

/** The hub is where the map is, and search is a tool. Neither is a topic. */
const ASIDE = new Set(['search']);
const OPERATORS = /^software\/spw\/operators(?:\/|$)/;

/**
 * Left to right on a wide screen, top to bottom on a phone. Fields that link to
 * each other most stand side by side. A field missing here goes to the end.
 */
export const FIELDS = [
  'film', 'architecture', 'site-design', 'craft', 'materials', 'pedagogy', 'fields', 'andragogy', 'knowledge-bases',
  'software', 'math', 'biochemistry', 'mental-health', 'nutrition', 'hypermedia', 'slop',
];

/** Shorter names, where a page's own would not fit beside a dot. */
const NAMES = {
  'film/scene-composition': 'Scene Composition',
  'knowledge-bases/markdown': 'Markdown',
  nutrition: 'Nutrition',
  'software/algorithms': 'Algorithms',
  'software/browser': 'Browser',
  'software/browser/platform-apis': 'Web Platform',
  'software/browser/security-model': 'Browser Security',
  'software/browser/typescript': 'TypeScript',
  'software/differential-lambda-calculus': 'Lambda Calculus',
  'software/geometry': 'Hyperbolic Geometry',
};

/** Journeys worth taking. The first is the one the page shows at rest. */
export const ASKED = [
  ['math/forecasting', 'film'],
  ['fields/geology', 'math/optimization'],
  ['film/scene-composition/fermentation-hold', 'math/differential-equations'],
  ['fields/electrical-engineering', 'knowledge-bases/markdown'],
  ['software/security', 'nutrition'],
  ['software/text-editing/note-taking', 'film/scene-composition'],
  ['slop', 'math/calculus'],
  ['fields/teaching', 'software/renderers'],
  ['math/number-theory', 'mental-health'],
  ['film/scene-composition/reduction-beat', 'software/differential-lambda-calculus'],
  ['fields/counseling', 'craft/svg'],
  ['biochemistry', 'fields/industrial-engineering'],
];

const LONGEST = 180;
const SHORTEST = 28;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', mdash: '—', ndash: '–', hellip: '…', middot: '·', larr: '←', rarr: '→', eacute: 'é', egrave: 'è' };
const decode = (text) => text.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (whole, dec, hex, name) => (
  dec ? String.fromCodePoint(Number(dec)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name] ?? whole
));
const INLINE = /<(\/?)(?:a|abbr|b|cite|code|em|i|mark|q|small|span|strong|sub|sup|time|var)\b[^>]*>/g;

/** The words in some markup. Two pieces that touch get a space between them. */
export const wordsIn = (html) => decode(html
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(INLINE, (_, close) => (close ? '\u0002' : '\u0001'))
  .replace(/<[^>]+>/g, ' ')
  .replace(/\u0002\s*\u0001/g, ' ')
  .replace(/[\u0001\u0002]/g, ''))
  .replace(/\s+/g, ' ')
  .trim();

const BLOCK = /<(p|li|dd|dt|td|figcaption|blockquote|article|div|nav|section)\b[^>]*>/g;

/** The nearest block that holds a stretch of markup, with its tag. */
function holding(html, start, end) {
  const from = Math.max(0, start - 6000);
  let held = null;
  for (const open of html.slice(from, start).matchAll(BLOCK)) {
    const tag = open[1];
    const inside = from + open.index + open[0].length;
    const pairs = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g');
    pairs.lastIndex = inside;
    let depth = 1;
    for (let found = pairs.exec(html); found; found = pairs.exec(html)) {
      depth += found[1] ? -1 : 1;
      if (depth) continue;
      if (found.index >= end) held = { tag, start: inside, end: found.index };
      break;
    }
  }
  return held;
}

const sentences = (text) => text.match(/[^.!?]*(?:[.!?](?!["”’)]*(?:\s|$))[^.!?]*)*[.!?]+["”’)]*|[^.!?]+$/g)?.map((one) => one.trim()) ?? [];
const fits = (line) => line.length >= SHORTEST && line.length <= LONGEST;

/** What a page says as it hands a reader on: { line, words }, or only the words. */
export function handingOn(main, link) {
  const words = wordsIn(link.inner);
  const bare = { words, told: 0 };
  // A card: its name in bold, then its line.
  const card = link.inner.match(/<\/(?:strong|b)>([\s\S]*)$/);
  const cardLine = card && /<(?:strong|b)\b/.test(link.inner) ? wordsIn(card[1]).replace(/^[#>~*?!@&^%.\s]*[#>~*?!@&^%][\w-]*\s+(?=[A-Z])/, '') : '';
  if (fits(cardLine)) return { line: cardLine, told: 1 };

  const block = holding(main, link.start, link.end);
  if (!block || !/^(?:p|li|dd|td|figcaption|blockquote)$/.test(block.tag)) return bare;
  const inner = main.slice(block.start, block.end);
  const around = wordsIn(inner.replace(/<a\b[\s\S]*?<\/a>/g, ' '));
  if (around.length < SHORTEST - 4) return bare;
  const whole = wordsIn(inner);
  // The link stands first and names what follows: keep what follows.
  if (whole.startsWith(words)) {
    const rest = whole.slice(words.length).trim();
    const after = sentences(rest.replace(/^[#>~*?!@&^%][\w-]*\s+(?=[A-Z])/, ''))[0] ?? '';
    if (/^[A-Z“"]/.test(after) && fits(after)) return { line: after, told: 1 };
  }
  const line = sentences(whole).find((one) => one.includes(words)) ?? '';
  // A sentence that only lists rooms says nothing about this one.
  const links = [...inner.matchAll(/<a\b[\s\S]*?<\/a>/g)].filter((one) => line.includes(wordsIn(one[0]))).length;
  if (!fits(line) || links > 4) return bare;
  return { line, words, told: 2 };
}

/** A link with no sentence keeps its words, unless they only name the room it opens. */
export function onlyWords(words, name) {
  const plain = words.replace(/[#>~*?!@&^%(){}[\]←↑→↗]/g, ' ').replace(/_/g, ' ').replace(/^\s*(?:route|next|anchor|open)\s*:/i, '').replace(/\s+/g, ' ').trim();
  const [said, called] = [plain, name].map((text) => text.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim());
  return !said || said.includes(called) || called.includes(said) ? '' : plain;
}

const LINK = /<a\b([^>]*?)href="\/topics\/([^"#?]*)([^"]*)"[^>]*>([\s\S]*?)<\/a>/g;
const topicOf = (route) => {
  const topic = route.replace(/\/+$/, '');
  return OPERATORS.test(topic) ? 'software/spw' : topic;
};

function pagesUnder(folder) {
  return readdirSync(path.join(ROOT, 'topics', folder), { withFileTypes: true }).flatMap((entry) => {
    if (!entry.isDirectory()) return [];
    const topic = folder ? `${folder}/${entry.name}` : entry.name;
    return [...(existsSync(path.join(ROOT, 'topics', topic, 'index.html')) ? [topic] : []), ...pagesUnder(topic)];
  });
}

const attribute = (html, name) => decode(html.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? '');

/** The page's own short name: what its header calls it, or its breadcrumb up to the colon. */
const SHELVES = new Set(['Topics', 'Software', 'Film', 'Craft', 'Math']);
export function nameOf(topic, html) {
  if (NAMES[topic]) return NAMES[topic];
  const header = decode(html.match(/<spw-site-header\b[^>]*?\bcurrent="([^"]*)"/)?.[1] ?? '').trim();
  const borrowed = SHELVES.has(header) && (topic.includes('/') || header === 'Topics');
  return header && !borrowed ? header : attribute(html, 'breadcrumb_label').split(':')[0].trim();
}

const rank = (field) => (FIELDS.includes(field) ? FIELDS.indexOf(field) : FIELDS.length);

export function readTopics() {
  const pages = new Map(pagesUnder('')
    .filter((topic) => !ASIDE.has(topic) && !OPERATORS.test(topic))
    .map((topic) => [topic, readFileSync(path.join(ROOT, 'topics', topic, 'index.html'), 'utf8')])
    .filter(([, html]) => html.includes('<main')));

  const found = new Map(); // 'from>to' → the best telling
  for (const [from, html] of pages) {
    const main = html.slice(html.indexOf('<main'), html.lastIndexOf('</main>'));
    for (const link of main.matchAll(LINK)) {
      const to = topicOf(link[2]);
      if (to === from || !pages.has(to)) continue;
      const said = handingOn(main, { inner: link[4], start: link.index, end: link.index + link[0].length });
      const key = `${from}>${to}`;
      const kept = found.get(key);
      const better = !kept || said.told > kept.told || (said.told === kept.told && Math.abs((said.line ?? '').length - 80) < Math.abs((kept.line ?? '').length - 80));
      if (better) found.set(key, said);
    }
  }
  return { pages, found };
}

/** Topics of a field stand in the order that keeps their own links short. */
function inOrder(topics, found) {
  const near = new Map(topics.map((topic) => [topic, []]));
  for (const key of found.keys()) {
    const [from, to] = key.split('>');
    near.get(from).push(to);
    near.get(to).push(from);
  }
  const field = (topic) => topic.split('/')[0];
  let order = [...topics].sort((a, b) => rank(field(a)) - rank(field(b)) || field(a).localeCompare(field(b)) || a.localeCompare(b));
  for (let pass = 0; pass < 24; pass += 1) {
    const at = new Map(order.map((topic, i) => [topic, i]));
    const pull = new Map(order.map((topic) => {
      const kin = near.get(topic);
      return [topic, kin.length ? kin.reduce((sum, other) => sum + at.get(other), 0) / kin.length : at.get(topic)];
    }));
    order = [...order].sort((a, b) => rank(field(a)) - rank(field(b)) || field(a).localeCompare(field(b)) || pull.get(a) - pull.get(b) || a.localeCompare(b));
  }
  return order;
}

export function topicMap() {
  const { pages, found } = readTopics();
  const topics = inOrder([...pages.keys()], found);
  const at = new Map(topics.map((topic, i) => [topic, i]));
  const names = topics.map((topic) => nameOf(topic, pages.get(topic)));
  const links = [...found].map(([key, said]) => {
    const [from, to] = key.split('>').map((topic) => at.get(topic));
    return [from, to, said.told, said.line ?? onlyWords(said.words, names[to]), ...(said.line && said.words ? [said.words] : [])];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return {
    about: 'Which topic pages link to which, read from the pages by scripts/generate-topic-map.mjs. A link is [from, to, how it is told, the line, the linked words]; told is 2 for a sentence, 1 for a card’s line, 0 for the words alone, or nothing when they only name the topic.',
    topics: topics.map((topic, i) => [topic, names[i]]),
    asked: ASKED.map((pair) => pair.map((topic) => at.get(topic))),
    links,
  };
}

/** One row per topic and per link, so a change in one page reads as one line. */
export const dataText = (map) => {
  const rows = (list) => `[\n${list.map((row) => `  ${JSON.stringify(row)}`).join(',\n')}\n ]`;
  return `{\n "about": ${JSON.stringify(map.about)},\n "topics": ${rows(map.topics)},\n "asked": ${JSON.stringify(map.asked)},\n "links": ${rows(map.links)}\n}\n`;
};

/* ── what the page holds before any script runs ──────────────────────────── */

/** A field needs this many topics before its name fits beside them. */
const FIELD_NAMED = 4;
const esc = (text) => String(text).replace(/[&<>"]/g, (mark) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[mark]));

/** The stretches of the line that belong to one field. */
export function fieldsOf({ places }) {
  const fields = [];
  places.forEach(({ field, u }) => {
    const last = fields[fields.length - 1];
    if (last?.name === field) Object.assign(last, { to: u, count: last.count + 1 });
    else fields.push({ name: field, from: u, to: u, count: 1 });
  });
  return fields;
}

/** Every link at once, for the ground. Eight sheets, so crossings add up. */
function groundFile(map) {
  const sheets = Array.from({ length: 8 }, () => []);
  map.links.forEach(([from, to], i) => sheets[i % sheets.length].push(curve(map.places[from].u, map.places[to].u)));
  const half = 500 / map.places.length;
  const edges = fieldsOf(map).filter(({ count }) => count >= FIELD_NAMED).flatMap(({ from, to }) => [from - half, to + half]);
  const path = (d) => `<path vector-effect="non-scaling-stroke" d="${d}"/>`;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg">',
    '    <!-- Every link between topic pages, drawn by scripts/generate-topic-map.mjs. Colour comes from the plate it is placed on. -->',
    `    <g id="links">${sheets.map((sheet) => path(sheet.join(''))).join('')}</g>`,
    `    <g id="fields">${path([...new Set(edges.map(round))].map((u) => `M${u} 0V1000`).join(''))}</g>`,
    `    <g id="topics">${path(map.places.map(({ u }) => dot(u)).join(''))}</g>`,
    '</svg>',
    '',
  ].join('\n');
}

const nameMarkup = ({ name, look }) => `<li style="${Object.entries(look).map((pair) => pair.join(':')).join(';')}">${esc(name)}</li>`;

function stopMarkup({ id, name }, way) {
  const [before, words, after] = lineParts(way ?? {});
  const line = `${esc(before)}${words && `<b>${esc(words)}</b>`}${esc(after)}`;
  return `<li><a href="/topics/${id}/">${esc(name)}</a>${line && `<q${way.told ? '' : ' class="topic-map__link"'}>${line}</q>`}</li>`;
}

/** The whole passage as the page holds it at rest. */
function restingMarkup(map, from, to) {
  const reach = reachFrom(map, from);
  const stops = wayTo(reach, to);
  const drawn = drawWay(map, reach, stops);
  const said = answer(map, stops, reachFrom(map, to).far[from]);
  const [first, last] = [map.places[from], map.places[to]];
  const next = map.asked[1]?.map((i) => map.places[i].name).join(' to ') ?? '';
  const end = (label, name, { slug, name: chosen }) => `<label class="topic-map__end"><span>${label}</span><select name="${name}"><option value="${esc(slug)}" selected>${esc(chosen)}</option></select></label>`;
  const stroke = (kind, d) => `<path class="topic-map__${kind}" d="${d}"/>`;
  const fields = fieldsOf(map).filter(({ count }) => count >= FIELD_NAMED);
  return `            <h2 id="topic-map-title">How far apart are two topics?</h2>
            <form class="topic-map__ask" autocomplete="off">
                ${end('From', 'from', first)}
                ${end('To', 'to', last)}
                <button type="button" class="topic-map__turn">Turn around <span class="topic-map__peek">${esc(said.back)}</span></button>
                <button type="button" class="topic-map__next">Another pair <span class="topic-map__peek">next: ${esc(next)}</span></button>
            </form>
            <p class="topic-map__answer" role="status"><strong>${esc(said.far)}</strong> <span class="topic-map__said">${esc(said.rest)}</span></p>
            <figure class="topic-map__figure spw-plate-figure">
                <div class="topic-map__plate spw-plate-art spw-plate--potential" aria-hidden="true">
                    <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
                        <g class="topic-map__line">
                            <use class="topic-map__fields" href="/${GROUND}#fields"/>
                            <use class="topic-map__links" href="/${GROUND}#links"/>
                            ${stroke('bars', drawn.bars)}
                            <use class="topic-map__topics" href="/${GROUND}#topics"/>
                            ${stroke('lead topic-map__lead--wide', drawn.leadWide)}
                            ${stroke('lead topic-map__lead--tall', drawn.leadTall)}
                            ${stroke('under', drawn.way)}
                            ${stroke('way', drawn.way)}
                            ${stroke('stops', drawn.stops)}
                        </g>
                    </svg>
                    <ul class="topic-map__field-names">${fields.map(({ name, from: a, to: b }) => `<li style="--u:${round((a + b) / 20)}%">${esc(name)}</li>`).join('')}</ul>
                    <ol class="topic-map__names">${drawn.names.map(nameMarkup).join('')}</ol>
                </div>
                <p class="topic-map__expr" aria-hidden="true"><code>~[way]{<b>${slugAsHandle(first.slug)}</b> ~&gt; <b>${slugAsHandle(last.slug)}</b>}</code></p>
                <figcaption>Each dot is a topic and each curve is a link between two of them. The bars count how many links away everything is from <b class="topic-map__here">${esc(first.name)}</b>. <span class="topic-map__press">Press the map to go somewhere else.</span></figcaption>
            </figure>
            <ol class="topic-map__way-told">
                ${stops.map(({ place, way }) => stopMarkup(map.places[place], way)).join('\n                ')}
            </ol>`;
}

const RESTS = /(<!-- topic-map: drawn by scripts\/generate-topic-map\.mjs -->)[\s\S]*?(<!-- \/topic-map -->)/;

export function everything() {
  const map = topicMap();
  const open = openMap(map);
  const page = readFileSync(path.join(ROOT, PAGE), 'utf8');
  return new Map([
    [DATA, dataText(map)],
    [GROUND, groundFile(open)],
    [PAGE, page.replace(RESTS, (_, start, end) => `${start}\n${restingMarkup(open, ...map.asked[0])}\n            ${end}`)],
  ]);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const stale = [...everything()].filter(([file, text]) => !existsSync(path.join(ROOT, file)) || readFileSync(path.join(ROOT, file), 'utf8') !== text);
  if (process.argv.includes('--check')) {
    console.log(stale.length ? `[topic-map] stale: ${stale.map(([file]) => file).join(', ')}; run npm run topic:map` : '[topic-map] current');
    process.exit(stale.length ? 1 : 0);
  }
  for (const [file, text] of stale) writeFileSync(path.join(ROOT, file), text);
  console.log(stale.length ? `[topic-map] wrote ${stale.map(([file]) => file).join(', ')}` : '[topic-map] current');
}
