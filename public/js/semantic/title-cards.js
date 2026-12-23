/**
 * title-cards.js: one title, set the way thirteen kinds of film would set it.
 *
 * lore.land is two books of thirteen chapters, and chapter 13 ends on a rule:
 * "Every trope you sample must be returned changed, with interest." So thirteen
 * genres are cast twice, once in each book. Twenty-six chapters also make
 * twenty-six fortnights, which is a year less one day.
 *
 * This file knows the genres, the cast, the calendar and how a title breaks in
 * each genre. It builds plain descriptions of elements, so the generator can
 * write them into the page and the module can build them in it. How a card
 * looks is components/title-cards.css.
 */

export const GENRES = Object.freeze({
  nature: 'nature film',
  musical: 'musical',
  western: 'western',
  heist: 'heist',
  courtroom: 'courtroom',
  romance: 'romance',
  noir: 'noir',
  horror: 'horror',
  mystery: 'mystery',
  silent: 'silent film',
  epic: 'epic',
  home: 'home movie',
  science: 'science fiction',
});

/** A genre for each chapter, 1 to 26. Every genre comes once in each book. */
export const CAST = Object.freeze([
  'nature', 'musical', 'western', 'heist', 'courtroom', 'romance', 'noir', 'horror', 'mystery', 'silent', 'epic', 'home', 'science',
  'noir', 'western', 'epic', 'science', 'silent', 'nature', 'romance', 'mystery', 'heist', 'home', 'courtroom', 'horror', 'musical',
]);

export const CHAPTERS = CAST.length;
const BOOK = CHAPTERS / 2;
const YEAR = 2027;
const FORTNIGHT = 14;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** The other chapter a chapter's genre is cast in. */
export function pairOf(chapter) {
  const genre = CAST[chapter - 1];
  return chapter > BOOK ? CAST.indexOf(genre) + 1 : CAST.lastIndexOf(genre) + 1;
}

/** Book One samples a genre; Book Two returns it. */
export const visitOf = (chapter) => (chapter > BOOK ? 'returned' : 'sampled');

/** The first day of a chapter's fortnight. Chapter 27 is the one day over. */
export function opensOn(chapter) {
  const day = new Date(Date.UTC(YEAR, 0, 1 + (chapter - 1) * FORTNIGHT));
  const month = MONTHS[day.getUTCMonth()];
  return { iso: day.toISOString().slice(0, 10), said: `${month} ${day.getUTCDate()}`, stamp: `${month.slice(0, 3).toUpperCase()} ${day.getUTCDate()} ${YEAR}` };
}

/** Which chapter a calendar day falls in: 0 before the year, 27 on its last day and after. */
export function chapterOn(now) {
  const days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(YEAR, 0, 1)) / 864e5);
  return days < 0 ? 0 : Math.min(CHAPTERS + 1, Math.floor(days / FORTNIGHT) + 1);
}

/** `?chapter=8&as=horror`. An address that names nothing real names nothing. */
export function readCard(search = '') {
  const asked = new URLSearchParams(search);
  const chapter = Number(asked.get('chapter'));
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > CHAPTERS) return null;
  const as = asked.get('as');
  return { chapter, genre: Object.hasOwn(GENRES, as ?? '') ? as : CAST[chapter - 1] };
}

export function cardSearch({ chapter, genre }) {
  return genre === CAST[chapter - 1] ? `?chapter=${chapter}` : `?chapter=${chapter}&as=${genre}`;
}

/** The card's own line of Spw: `chapter_8[horror]{ sampled }`. */
export function cardExpression({ chapter, genre }) {
  return `chapter_${chapter}[${GENRES[genre].replace(' ', '_')}]{ ${genre === CAST[chapter - 1] ? visitOf(chapter) : 'recast'} }`;
}

/* --------------------------------------------------------------- setting */

const SMALL = new Set(['a', 'an', 'and', 'at', 'by', 'in', 'into', 'of', 'off', 'on', 'or', 'that', 'the', 'to', 'who']);
const isSmall = (word) => SMALL.has(word.toLowerCase().replace(/\W/g, ''));

/** Wood type: small words share a catch line, big ones fill the measure. */
export function posterLines(title) {
  const lines = [];
  for (const word of title.split(' ')) {
    const small = isSmall(word);
    const last = lines.at(-1);
    if (last && last.small === small && (small || last.text.length + word.length < 14)) last.text += ` ${word}`;
    else lines.push({ text: word, small });
  }
  return lines;
}

/** Two voices: the title parts where its halves come out closest in length. */
export function halves(title) {
  const words = title.split(' ');
  let best = 1;
  const gap = (at) => Math.abs(words.slice(0, at).join(' ').length - words.slice(at).join(' ').length) + (isSmall(words[at - 1]) ? 3 : 0);
  for (let at = 2; at < words.length; at += 1) if (gap(at) < gap(best)) best = at;
  return [words.slice(0, best).join(' '), words.slice(best).join(' ')];
}

/** Stops on a floor plan, by share of the card. The route visits them in order. */
const STOPS = Object.freeze({
  few: [[8, 14], [42, 24], [71, 13], [64, 50], [13, 62]],
  many: [[8, 12], [38, 10], [66, 20], [72, 44], [41, 38], [10, 52], [14, 70], [48, 68]],
});

const el = (tag, attributes, ...children) => ({ tag, attributes, children: children.flat() });
const words = (title, name) => title.split(' ').flatMap((word, index) => [...(index ? [' '] : []), el('span', { class: name, style: `--i: ${index}` }, word)]);

function poster(title) {
  const lines = posterLines(title);
  const leads = lines.filter((line) => !line.small).length;
  const [top, tall, catchTall, gap] = [8, 69, 6.4, 2.6];
  const lead = (tall - (lines.length - leads) * catchTall - (lines.length - 1) * gap) / leads;
  let y = top;
  let nth = 0;
  return el('svg', { class: 'title-card__poster', viewBox: '0 0 160 90', 'aria-hidden': 'true' }, lines.flatMap((line) => {
    const high = line.small ? catchTall : lead;
    const base = (y + high).toFixed(2);
    const middle = (y + high / 2 + 0.4).toFixed(2);
    y += high + gap;
    if (!line.small) {
      nth += 1;
      return [el('text', { x: '10', y: base, 'font-size': (high / 0.7).toFixed(2), textLength: '140', lengthAdjust: 'spacingAndGlyphs', class: nth === 2 || leads === 1 ? 'red' : 'ink' }, line.text.toUpperCase())];
    }
    const half = line.text.length * 1.9 + 4;
    return [
      el('path', { d: `M10 ${middle}H${(80 - half).toFixed(1)}M${(80 + half).toFixed(1)} ${middle}H150` }),
      el('text', { x: '80', y: base, 'font-size': (high / 0.72).toFixed(2), 'text-anchor': 'middle', class: 'catch' }, line.text),
    ];
  }));
}

function plan(title, returned) {
  const list = title.split(' ');
  const stops = (list.length > STOPS.few.length ? STOPS.many : STOPS.few).slice(0, list.length).map(([x, y], index) => [Math.min(returned ? 78 - x : x, 86 - list[index].length * 2.85), y]);
  return [
    el('svg', { class: 'title-card__route', viewBox: '0 0 160 90', 'aria-hidden': 'true' },
      el('path', { d: `M${stops.map(([x, y]) => `${(x * 1.6 + 4).toFixed(1)} ${(y * 0.9 + 4).toFixed(1)}`).join('L')}` })),
    el('span', { class: 'title-card__title' }, list.flatMap((word, index) => [...(index ? [' '] : []),
      el('span', { class: 'stop', style: `--x: ${stops[index][0]}; --y: ${stops[index][1]}` }, word)])),
  ];
}

/** What a card holds: a title, and one line about what happens. */
export function cardParts({ title, line, genre, visit = 'sampled' }) {
  const said = el('span', { class: 'title-card__line' }, line);
  if (genre === 'western') return [el('span', { class: 'title-card__title' }, title), poster(title), said];
  if (genre === 'heist') return [...plan(title, visit === 'returned'), said];
  if (genre === 'romance') {
    const [one, two] = halves(title);
    return [el('span', { class: 'title-card__title' }, el('span', { class: 'half' }, one), ' ', el('span', { class: 'half' }, two)), said];
  }
  return [el('span', { class: 'title-card__title' }, words(title, 'word')), said];
}

/** The attributes a card carries for its own setting. */
export function cardAttributes({ chapter, title, genre }) {
  return {
    class: 'title-card',
    'data-genre': genre,
    'data-visit': visitOf(chapter),
    'data-chapter': String(chapter),
    'data-title': title,
    'data-stamp': opensOn(chapter).stamp,
    style: `--words: ${title.split(' ').length}; --letters: ${title.length}`,
  };
}

const escapeText = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function toMarkup(part) {
  if (typeof part === 'string') return escapeText(part);
  const attributes = Object.entries(part.attributes).map(([name, value]) => ` ${name}="${escapeText(value)}"`).join('');
  return `<${part.tag}${attributes}>${part.children.map(toMarkup).join('')}</${part.tag}>`;
}

export function toNode(part, page = document) {
  if (typeof part === 'string') return page.createTextNode(part);
  const drawn = ['svg', 'path', 'text'].includes(part.tag);
  const node = drawn ? page.createElementNS('http://www.w3.org/2000/svg', part.tag) : page.createElement(part.tag);
  for (const [name, value] of Object.entries(part.attributes)) node.setAttribute(name, value);
  node.append(...part.children.map((child) => toNode(child, page)));
  return node;
}
