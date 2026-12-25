/**
 * A held thing, drawn once for every place that shows one.
 *
 * The card in the cauldron and the piece in the satchel are the same thing at
 * two sizes: its picture, or its mark when it has none; its line, whole; and
 * where it came from, as somewhere to go. The line's last mark fills as a reader
 * comes back to it after time away (tape.js keeps the count).
 *
 * Pure: strings in, markup out.
 */

import { getOperatorDefinition, detectOperator } from '../../kernel/shared.js';
import { questPivotHref } from '../../kernel/ecosystem-links.js';
import { summarizeSpw } from '../../kernel/spw-summary.js';
import { escapeHtml, inferOperator } from '../../semantic/cauldron/storage.js';
import { SNIPPETS, nextArt, readArt } from './held-art.js';
import { nextLine, readLine } from './held-line.js';
import { resolveImageThumb } from './image-ingredient.js';

const DAY = 24 * 60 * 60 * 1000;
const PAIRS = ['{}', '[]', '()', '<>'];

/** The sign a thing wears when it has no picture: its own mark, or the braces it opens with. */
export function heldMark(item = {}) {
  const line = String(item.expression || '');
  const raw = item.operator || inferOperator(line);
  const known = raw ? (getOperatorDefinition(raw) || detectOperator(raw)) : null;
  if (known?.prefix) return { sign: known.prefix, type: known.type || '' };
  const first = PAIRS
    .map((pair) => ({ pair, at: line.indexOf(pair[0]) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)[0];
  return { sign: first?.pair || '.', type: '' };
}

/** Where it came from, in words: "from The bread, 3 days ago". */
export function heldFrom(item = {}, now = Date.now()) {
  const place = item.originLabel || item.origin || item.context || item.provenance?.route || '';
  const days = item.capturedAt ? Math.floor((now - Number(item.capturedAt)) / DAY) : 0;
  return {
    place,
    href: item.provenance?.href || item.deepLink || '',
    age: days > 1 ? `${days} days ago` : days === 1 ? 'yesterday' : '',
  };
}

function figure(item, size) {
  const thumb = resolveImageThumb(item.payload?.image);
  if (thumb) {
    return `<span class="held-card__figure"><img src="${escapeHtml(thumb)}" alt="" loading="lazy" decoding="async" width="${size}" height="${size}"></span>`;
  }
  const { sign, type } = heldMark(item);
  return `<span class="held-card__figure" aria-hidden="true"><span class="held-card__sign"${type ? ` data-held-mark="${escapeHtml(type)}"` : ''}>${escapeHtml(sign)}</span></span>`;
}

/** The mark the line ends with, which is also the shape of its corner; a line with none closes like a body. */
const closingMark = (line) => /[}>)\]]$/.exec(line.trim())?.[0] || '}';

const attributes = (pairs) => Object.entries(pairs)
  .filter(([, value]) => value !== '' && value != null)
  .map(([name, value]) => ` ${name}="${escapeHtml(value)}"`)
  .join('');

/** The line, with its mark kept beside the word it marks when it wraps. */
function lineMarkup(text) {
  const head = /^[^\w\s]{1,2}\w{1,16}/.exec(text)?.[0] || '';
  return head ? `<span class="held-card__head">${escapeHtml(head)}</span>${escapeHtml(text.slice(head.length))}` : escapeHtml(text);
}

/**
 * The full card. `tape` is readTape()'s reading of how often it was returned
 * to; `uses` is how often its line was copied or sent (semantic/cauldron/uses.js).
 */
export function heldCard(item, { index = 0, tape = null, uses = 0, phase = '', now = Date.now(), art, lines } = {}) {
  const line = item.expression || '';
  const from = heldFrom(item, now);
  const picture = readArt(item, art);
  const place = !from.place ? '' : from.href
    ? `<a class="held-card__from" href="${escapeHtml(from.href)}">from ${escapeHtml(from.place)}</a>`
    : `<span class="held-card__from">from ${escapeHtml(from.place)}</span>`;
  const known = picture ? null : readLine(line, lines);
  const used = uses > 1 ? `used ${uses} times` : uses === 1 ? 'used once' : '';
  const facts = [picture?.how, picture?.since, known?.company, known?.said, used, from.age].filter(Boolean)
    .map((fact) => `<span>${escapeHtml(fact)}</span>`).join('');
  const name = picture?.name ? `<strong class="held-card__name">${escapeHtml(picture.name)}</strong>` : '';
  // [turn] carries this one line to spw.quest, where a slot at a time can change.
  const turn = questPivotHref(line);
  const verbs = [
    ...(picture ? SNIPPETS.map((mode) => `<button type="button" data-held-snippet="${mode}" data-spw-groundable="false" aria-label="Copy its ${mode}">[${mode}]</button>`) : []),
    turn && `<a href="${escapeHtml(turn)}" aria-label="Change one part of it on spw.quest">[turn]</a>`,
  ].filter(Boolean).join('');
  const modes = verbs && `<span class="held-card__modes">${verbs}</span>`;
  const title = escapeHtml(tape?.title || '');
  return `<article class="held-card${picture ? ' held-card--art' : ''}"${attributes({
    'data-spw-cauldron-ingredient': index,
    'data-spw-ingredient-state': 'collected',
    'data-spw-ingredient-phase': phase,
    'data-spw-semantic-expression': item.semanticExpression || line,
    'data-spw-source-route': item.provenance?.route,
    'data-spw-deep-link': item.deepLink,
    'data-spw-origin': item.origin,
  })} tabindex="0" aria-label="Held: ${escapeHtml(picture?.name || line)}">
    ${figure(item, picture ? 128 : 72)}
    <span class="held-card__line">${name}<span data-spw-expression title="${escapeHtml(line)}">${lineMarkup(summarizeSpw(line, 120))}</span></span>
    <span class="held-card__source">${place}${facts}${modes}</span>
    <span class="held-card__returns" style="--held-wound: ${tape?.wound || 0}" role="img" aria-label="${title}" title="${title}">${escapeHtml(closingMark(line))}</span>
    <button type="button" class="held-card__remove" data-spw-cauldron-remove="${index}" aria-label="Let go of ${escapeHtml(picture?.name || line)}">×</button>
  </article>`;
}

/** One more picture to go and find, said with where it hangs. */
export function heldNext(items, art, day) {
  const next = nextArt(items, art, day);
  if (!next?.piece) return '';
  const { src, label, href } = next.piece;
  return `<a class="held-piece held-piece--next" href="${escapeHtml(href)}">
    <span class="held-card__figure"><img src="${escapeHtml(src)}" alt="" loading="lazy" decoding="async" width="44" height="44"></span>
    <span class="held-piece__line">${next.met} of ${next.of} pictures held. Next, on ${escapeHtml(href.split('#')[0])}: ${escapeHtml(label)}</span>
  </a>`;
}

/** One more line to go and find: what makes it kin, the line, and the room that says it. */
export function heldNextLine(items, lines, day) {
  const next = nextLine(items.filter((item) => !item.payload?.image).map((item) => item.expression), lines, day);
  if (!next) return '';
  return `<a class="held-piece held-piece--next" href="${escapeHtml(next.href)}">
    ${figure({ expression: next.line }, 44)}
    <span class="held-piece__line">Also ${next.how} ${escapeHtml(next.key.replace(/_/g, ' '))}, in ${escapeHtml(next.room)}: <span class="held-piece__spw">${escapeHtml(summarizeSpw(next.line, 72))}</span></span>
  </a>`;
}

/** The small one, for a shelf: a picture or a mark, and a short line. */
export function heldPiece(item, { now = Date.now() } = {}) {
  const from = heldFrom(item, now);
  const inside = `${figure(item, 44)}<span class="held-piece__line">${escapeHtml(summarizeSpw(item.expression || '', 30))}</span>`;
  const title = escapeHtml(`${item.expression}${from.place ? `, from ${from.place}` : ''}`);
  return from.href
    ? `<a class="held-piece" href="${escapeHtml(from.href)}" title="${title}">${inside}</a>`
    : `<span class="held-piece" title="${title}">${inside}</span>`;
}
