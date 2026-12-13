/**
 * The cauldron's state, written as one Spw expression that changes in place.
 *
 * The register expresses both what is held and the semantic relation between
 * held parts, using workbench-parseable Spw syntax:
 *
 *   .cauldron{}                                          resting: nothing held
 *   ~cauldron{topology}                                  held: one part
 *   ~cauldron[reading]{topology}                         held under a page lens
 *   *cauldron{topology, algorithm}                       connect: parallel set
 *   ?cauldron[compare]{topology <> algorithm}            compare: dialectical couple
 *   ~cauldron[sequence]{topology; algorithm}             sequence: ordered trail
 *   !cauldron[apply]{topology ~> algorithm}              apply: directed projection
 *   ^cauldron[reading.compare]{topology <> algorithm}    composed: output showing
 *
 * Each held expression sits in the braces whole so its own commas stay inside
 * its braces. A held phrase with no Spw shape is written as one identifier.
 *
 * composeLiveExpression is pure; renderLiveExpression writes it into any
 * [data-cauldron-live-expression] host, which the footer authors with a static
 * resting form so the line reads with scripts off.
 */

// Workbench relation: mutation, via the kernel. Keyed by its type names.
import { canvasHref, questPivotHref } from '/public/js/kernel/ecosystem-links.js';
import { parserHref } from '/public/js/kernel/parser-link.js';

const STATES = Object.freeze({
  '.': { operator: 'ground', word: 'resting', hint: 'nothing held' },
  '~': { operator: 'potential', word: 'held', hint: 'add another to relate, or carry as-is' },
  '*': { operator: 'value', word: 'ready', hint: 'parallel set' },
  '?': { operator: 'wonder', word: 'comparing', hint: 'couple and contrast' },
  '!': { operator: 'action', word: 'applying', hint: 'directed hinge' },
  '^': { operator: 'integration', word: 'composed', hint: 'result shown below' },
});

/** Semantic relation forms for two or more held parts. */
export const EXPRESSION_FORMS = Object.freeze({
  connect: Object.freeze({ prefix: '*', operator: 'value', joiner: ', ', word: 'ready', hint: 'parallel set' }),
  compare: Object.freeze({ prefix: '?', operator: 'wonder', joiner: ' <> ', word: 'comparing', hint: 'couple and contrast' }),
  sequence: Object.freeze({ prefix: '~', operator: 'potential', joiner: '; ', word: 'sequencing', hint: 'ordered trail' }),
  apply: Object.freeze({ prefix: '!', operator: 'action', joiner: ' ~> ', word: 'applying', hint: 'directed hinge' }),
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

function resolveModeSlot(lens = '', intent = 'connect', count = 0) {
  const cleanLens = expressionPart(lens);
  const cleanIntent = EXPRESSION_FORMS[intent] ? intent : 'connect';
  const showIntent = count >= 2 && cleanIntent !== 'connect';
  if (cleanLens && showIntent && cleanLens !== cleanIntent) return `${cleanLens}.${cleanIntent}`;
  if (cleanLens) return cleanLens;
  if (showIntent) return cleanIntent;
  return '';
}

/**
 * @param {Array<{label?: string, expression?: string}>} ingredients
 * @param {{ mixed?: boolean, intent?: string, lens?: string }} [options]
 */
export function composeLiveExpression(ingredients = [], { mixed = false, intent = 'connect', lens = '' } = {}) {
  const seen = new Set();
  const parts = [];
  for (const item of Array.isArray(ingredients) ? ingredients : []) {
    const part = heldPart(item);
    if (!part || seen.has(part)) continue;
    seen.add(part);
    parts.push(part);
  }
  const count = Array.isArray(ingredients) ? ingredients.length : 0;
  const form = EXPRESSION_FORMS[intent] || EXPRESSION_FORMS.connect;
  const joiner = count >= 2 ? form.joiner : ', ';

  let prefix = '.';
  let state = STATES['.'];
  if (count === 1) {
    prefix = '~';
    state = STATES['~'];
  } else if (count >= 2) {
    if (mixed) {
      prefix = '^';
      state = STATES['^'];
    } else {
      prefix = form.prefix;
      state = form;
    }
  }

  const mode = resolveModeSlot(lens, intent, count);
  const modeSlot = mode ? `[${mode}]` : '';
  const shown = parts.slice(0, MAX_PARTS);
  const more = parts.length - shown.length;
  const inner = shown.join(joiner) + (more > 0 ? `${joiner}+${more}` : '');

  return {
    prefix,
    operator: state.operator,
    mode,
    joiner,
    parts: shown,
    more,
    text: `${prefix}cauldron${modeSlot}{${inner}}`,
    // The carried line holds every part, so canvas / quest / parser get all of them.
    line: `${prefix}cauldron${modeSlot}{${parts.join(joiner)}}`,
    label: `${count} held, ${state.word}: ${state.hint}`,
  };
}

export function renderLiveExpression(ingredients = [], options = {}, doc = document) {
  const expression = composeLiveExpression(ingredients, options);
  doc.querySelectorAll('[data-cauldron-live-expression]').forEach((host) => {
    const op = host.querySelector('[data-cauldron-live-op]');
    const modeNode = host.querySelector('[data-cauldron-live-mode]');
    const parts = host.querySelector('[data-cauldron-live-parts]');
    if (!op || !parts) return;
    if (op.textContent !== expression.prefix) op.textContent = expression.prefix;
    op.dataset.spwOperator = expression.operator;
    if (modeNode) {
      const modeText = expression.mode ? `[${expression.mode}]` : '';
      if (modeNode.textContent !== modeText) modeNode.textContent = modeText;
      modeNode.hidden = !modeText;
    }
    const inner = expression.text.slice(expression.text.indexOf('{') + 1, -1);
    if (parts.textContent !== inner) parts.textContent = inner;
    host.title = expression.label;
  });
  // The line travels: to factshift.center's canvas, spw.quest's pivot,
  // and the site's literal Spw parser — all from one expression line.
  doc.querySelectorAll('[data-cauldron-carry]').forEach((link) => {
    const target = link.getAttribute('data-cauldron-carry');
    const href = target === 'quest'
      ? questPivotHref(expression.line)
      : target === 'parser'
        ? parserHref(expression.line, 'cauldron.spw')
        : canvasHref(expression.line);
    if (href && link.getAttribute('href') !== href) link.setAttribute('href', href);
  });
  return expression;
}
