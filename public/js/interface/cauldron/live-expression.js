/**
 * The cauldron's state, written as one Spw expression that changes in place.
 *
 * The panel used to say the same thing three ways: a count sentence, a status
 * sentence, and an availability sentence. The expression carries the first of
 * those by itself: the braces hold what is held, and the prefix is the state.
 *
 *   .cauldron{}                                  resting: nothing held
 *   ~cauldron{costume}                           held: one more makes a mix
 *   *cauldron{costume, kernel[entry]{orient}}    ready: enough to mix
 *   ^cauldron{costume, kernel[entry]{orient}}    mixed: the result is shown below
 *
 * The prefixes are canon operators (ground, potential, value, integration),
 * so reading the panel teaches four of them. Words: .spw/conventions/word-sets.spw.
 *
 * Each held expression sits in the braces whole, and commas keep them company
 * (.spw/language/dot-join.spw): a reader or a canvas finds as many parts as
 * the cauldron holds. A held phrase with no Spw shape is written as one name.
 *
 * composeLiveExpression is pure; renderLiveExpression writes it into any
 * [data-cauldron-live-expression] host, which the footer authors with a static
 * resting form so the line reads with scripts off.
 */

// Workbench relation: mutation, via the kernel. Keyed by its type names.
import { canvasHref, questPivotHref } from '/public/js/kernel/ecosystem-links.js';

const STATES = Object.freeze({
  '.': { operator: 'ground', word: 'resting', hint: 'nothing held' },
  '~': { operator: 'potential', word: 'held', hint: 'one more makes a mix' },
  '*': { operator: 'value', word: 'ready', hint: 'enough to mix' },
  '^': { operator: 'integration', word: 'mixed', hint: 'the result is shown below' },
});

const MAX_PARTS = 6;
const MAX_WHOLE = 96;
const SPW_SHAPE = /[{}[\]<>()]/;
const ONE_NAME = /^[~#>!^?@*&=$%.]*[\w-]+$/;
const PAIRS = { '}': '{', ']': '[', ')': '(' };

function balanced(text) {
  const stack = [];
  for (const ch of text) {
    if (ch === '{' || ch === '[' || ch === '(') stack.push(ch);
    else if (PAIRS[ch] && stack.pop() !== PAIRS[ch]) return false;
  }
  return stack.length === 0;
}

/** A held label as an expression part: lower case, words joined by underscores. */
export function expressionPart(label = '') {
  return String(label)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28);
}

/**
 * A held item as it sits in the braces: its expression whole when it has a
 * Spw shape (or is one word) and fits, otherwise its label as one name.
 */
export function heldPart(item = {}) {
  const expression = String(item?.expression || '').replace(/\s+/g, ' ').trim();
  const whole = expression
    && expression.length <= MAX_WHOLE
    && (SPW_SHAPE.test(expression) ? balanced(expression) : ONE_NAME.test(expression));
  return whole ? expression : expressionPart(item?.label || expression);
}

/**
 * @param {Array<{label?: string, expression?: string}>} ingredients
 * @param {{ mixed?: boolean }} [options] mixed: a mix result is showing
 */
export function composeLiveExpression(ingredients = [], { mixed = false } = {}) {
  const seen = new Set();
  const parts = [];
  for (const item of Array.isArray(ingredients) ? ingredients : []) {
    const part = heldPart(item);
    if (!part || seen.has(part)) continue;
    seen.add(part);
    parts.push(part);
  }
  const count = Array.isArray(ingredients) ? ingredients.length : 0;
  const prefix = count === 0 ? '.' : count >= 2 ? (mixed ? '^' : '*') : '~';
  const shown = parts.slice(0, MAX_PARTS);
  const more = parts.length - shown.length;
  const inner = shown.join(', ') + (more > 0 ? `, +${more}` : '');
  const state = STATES[prefix];
  return {
    prefix,
    operator: state.operator,
    parts: shown,
    more,
    text: `${prefix}cauldron{${inner}}`,
    // The carried line holds every part, so the canvas gets all of them.
    line: `${prefix}cauldron{${parts.join(', ')}}`,
    label: `${count} held, ${state.word}: ${state.hint}`,
  };
}

export function renderLiveExpression(ingredients = [], options = {}, doc = document) {
  const expression = composeLiveExpression(ingredients, options);
  doc.querySelectorAll('[data-cauldron-live-expression]').forEach((host) => {
    const op = host.querySelector('[data-cauldron-live-op]');
    const parts = host.querySelector('[data-cauldron-live-parts]');
    if (!op || !parts) return;
    if (op.textContent !== expression.prefix) op.textContent = expression.prefix;
    op.dataset.spwOperator = expression.operator;
    const inner = expression.text.slice(expression.text.indexOf('{') + 1, -1);
    if (parts.textContent !== inner) parts.textContent = inner;
    host.title = expression.label;
  });
  // The line travels: to factshift.center's canvas, and to spw.quest's pivot,
  // where one slot turns at a time; both from the site's one address book.
  doc.querySelectorAll('[data-cauldron-carry]').forEach((link) => {
    const href = link.getAttribute('data-cauldron-carry') === 'quest' ? questPivotHref(expression.line) : canvasHref(expression.line);
    if (href && link.getAttribute('href') !== href) link.setAttribute('href', href);
  });
  return expression;
}
