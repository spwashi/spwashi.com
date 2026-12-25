/**
 * comb — the parts of a day's comb that need no disk and no clock: the
 * sentences of a page with the line each stands on, which of them soften what
 * they say, and which are newer than the creator's last reading.
 */

const BLOCK = 'p|li|h[1-6]|dt|dd|figcaption|summary|blockquote|legend|label|td|th';
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', rarr: '→', larr: '←', mdash: '—', ndash: '–', hellip: '…', times: '×', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”' };

const plain = (html) => html
  .replace(/<[^>]+>/g, ' ')
  .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
  .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
  .replace(/&(\w+);/g, (whole, name) => ENTITIES[name] ?? whole)
  .replace(/\s+/g, ' ')
  .replace(/\s+([.,;:!?])/g, '$1')
  .trim();

/** [{ line, end, text }] for each block of words inside <main>. */
export function pageSentences(html) {
  const blank = (match) => match.replace(/[^\n]/g, ' ');
  const quiet = html.replace(/<!--[\s\S]*?-->/g, blank).replace(/<(script|style|template|svg|pre|code)\b[\s\S]*?<\/\1>/gi, blank);
  const open = quiet.search(/<main\b/i);
  const close = quiet.search(/<\/main>/i);
  if (open < 0) return [];
  const lineAt = (offset) => quiet.slice(0, offset).split('\n').length;
  const inner = new RegExp(`<(?:${BLOCK})\\b`, 'i');
  const blocks = new RegExp(`<(${BLOCK})\\b[^>]*>((?:(?!<(?:${BLOCK})\\b)[\\s\\S])*?)</\\1>`, 'gi');
  const found = [];
  for (const match of quiet.matchAll(blocks)) {
    if (match.index < open || (close > 0 && match.index > close) || inner.test(match[2])) continue;
    const text = plain(match[2]);
    if (text.split(' ').length < 4) continue;
    found.push({ line: lineAt(match.index), end: lineAt(match.index + match[0].length), text });
  }
  return found;
}

/** Words that take back part of what a sentence says. */
export const HEDGES = Object.freeze(['might', 'maybe', 'perhaps', 'possibly', 'probably', 'somewhat', 'sort of', 'more or less', 'in some ways', 'in a way', 'seems to', 'seem to', 'tends to', 'tend to', 'could be', 'may be', 'can be seen as', 'I think', 'I guess', 'I hope', 'hopefully', 'arguably', 'at least for now', 'not quite']);
const HEDGE = new RegExp(`\\b(${[...HEDGES].sort((a, b) => b.length - a.length).join('|')})\\b`, 'i');

export const hedgeIn = (text) => HEDGE.exec(text)?.[1].toLowerCase() || '';

/** Each sentence with the newest day any of its lines was written. */
export function dated(sentences, days) {
  return sentences.map((sentence) => ({
    ...sentence,
    day: days.slice(sentence.line - 1, sentence.end).reduce((newest, day) => (day > newest ? day : newest), ''),
  }));
}

/** The first attribute or class a module's selector asks for, to find its pages by. */
export const selectorNeedle = (selector = '') => /\[([\w-]+)/.exec(selector)?.[1] || /\.([\w-]+)/.exec(selector)?.[1] || /#([\w-]+)/.exec(selector)?.[1] || '';
