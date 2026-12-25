/**
 * Where every line of Spw on the public pages stands.
 *
 * The expression manifest (public/js/generated/spw-expressions.js) knows a
 * line's shape and not its place. This is the other half: each line once, the
 * word it is about, what it holds, where it goes, and the rooms that say it.
 * The browser counts kin from these rows (interface/cauldron/held-line.js), so
 * no count is written here to go stale.
 */
import { indexHtmlElements } from './module-selector-audit.mjs';

const SKIP_ROUTES = [/^\/_partials\//, /^\/workers\//, /^\/offline\//, /^\/design\/(?:catalog|experiments)\//, /^\/dist/];
/** `nav[…]` says where a link goes, not something a reader would keep. */
const SKIP_WORDS = new Set(['nav']);

export const isLineRoute = (route) => !SKIP_ROUTES.some((pattern) => pattern.test(route));

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ', middot: '·', ndash: '–', mdash: '—' };
const decode = (text) => text.replace(/&(#?\w+);/g, (whole, name) => ENTITIES[name] ?? whole);

/** The room's own name: its heading when that is a name, or the last word of its address when the heading is a sentence. */
export function roomName(html, route) {
  if (route === '/') return 'Home';
  const heading = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? '';
  const name = decode(heading.replace(/<[^>]+>/g, ' ')).replace(/\s+([.,:;?!])/g, '$1').replace(/\s+/g, ' ').trim();
  if (name && name.length <= 28 && !/[.?!]$/.test(name)) return name;
  const word = route.split('/').filter(Boolean).at(-1).replace(/-/g, ' ');
  return word[0].toUpperCase() + word.slice(1);
}

/** Every line in one page, with the nearest address it can be opened at. */
export function linesOf(html) {
  const elements = indexHtmlElements(html);
  return elements.filter(({ attrs }) => attrs.get('data-spw-semantic-expression')).map((element) => {
    let at = element;
    while (at && !at.id) at = elements[at.parentIndex];
    return { line: decode(element.attrs.get('data-spw-semantic-expression')).trim(), id: at?.id || '' };
  });
}

/**
 * @param {{ route: string, html: string }[]} pages
 * @param {Record<string, { subject: string, parts?: string[], projection?: string }>} shapes the parsed manifest
 */
export function buildLineIndex(pages, shapes) {
  const rooms = {};
  const rows = new Map();
  for (const { route, html } of [...pages].sort((a, b) => (a.route < b.route ? -1 : 1))) {
    if (!isLineRoute(route)) continue;
    for (const { line, id } of linesOf(html)) {
      const shape = shapes[line];
      if (!shape?.subject || SKIP_WORDS.has(shape.subject)) continue;
      rooms[route] ??= roomName(html, route);
      if (!rows.has(line)) {
        rows.set(line, {
          line,
          word: shape.subject,
          ...(shape.parts?.length ? { holds: shape.parts } : {}),
          ...(shape.projection ? { to: shape.projection } : {}),
          at: [],
        });
      }
      const { at } = rows.get(line);
      if (!at.some((href) => href.split('#')[0] === route)) at.push(id ? `${route}#${id}` : route);
    }
  }
  return { rooms, lines: [...rows.values()] };
}

/** One row to a line of text, so a page's change is a small diff. */
export function lineIndexText({ rooms, lines }) {
  return `{"generatedBy":"scripts/build-expression-manifest.mjs","rooms":${JSON.stringify(rooms)},"lines":[\n${lines.map((row) => JSON.stringify(row)).join(',\n')}\n]}\n`;
}
