/**
 * The cauldron's state, written as one Spw expression that changes in place.
 *
 * The register expresses both what is held and the semantic relation between
 * held parts, honoring workbench delimiter physics (`{}` body vs `()` scope
 * vs `[]` lens frame) and join operators (`,`, `<>`, `;`, `~>`):
 *
 *   .cauldron{}                                       resting: nothing held
 *   ~cauldron{topology}                               held: one part
 *   ~cauldron[reading]{topology}                      held under a page lens
 *   *cauldron{topology, algorithm}                    connect: co-present set in {}
 *   ?cauldron(topology <> algorithm)                  compare: coupled in () scope
 *   ~cauldron{topology; algorithm}                    sequence: ordered schedule in {}
 *   !cauldron{topology ~> algorithm}                  apply: directed path in {}
 *   ^cauldron[reading](topology <> algorithm)         composed: lifted under lens
 *
 * Each held expression sits in the container whole so its own delimiters stay
 * intact. A held phrase with no balanced Spw shape is written as one identifier.
 *
 * composeLiveExpression is pure; renderLiveExpression writes it into any
 * [data-cauldron-live-expression] host, which the footer authors with a static
 * resting form so the line reads with scripts off.
 */

// Workbench relation: mutation, via the kernel and surface geometry scanner.
import { canvasHref, questPivotHref } from '/public/js/kernel/ecosystem-links.js';
import { parserHref } from '/public/js/kernel/parser-link.js';
import { scanSpwExpression } from '/public/js/semantic/spw-expression-geometry.js';

const STATES = Object.freeze({
  '.': { operator: 'ground', word: 'resting', hint: 'nothing held' },
  '~': { operator: 'potential', word: 'held', hint: 'add another to relate, or carry as-is' },
  '*': { operator: 'value', word: 'ready', hint: 'co-present set' },
  '?': { operator: 'wonder', word: 'comparing', hint: 'coupled in scope' },
  '!': { operator: 'action', word: 'applying', hint: 'directed path' },
  '^': { operator: 'integration', word: 'composed', hint: 'result shown below' },
});

/** Semantic relation forms for two or more held parts. */
export const EXPRESSION_FORMS = Object.freeze({
  connect: Object.freeze({ prefix: '*', operator: 'value', open: '{', close: '}', joiner: ', ', word: 'ready', hint: 'co-present set' }),
  compare: Object.freeze({ prefix: '?', operator: 'wonder', open: '(', close: ')', joiner: ' <> ', word: 'comparing', hint: 'coupled in scope' }),
  sequence: Object.freeze({ prefix: '~', operator: 'potential', open: '{', close: '}', joiner: '; ', word: 'sequencing', hint: 'ordered schedule' }),
  apply: Object.freeze({ prefix: '!', operator: 'action', open: '{', close: '}', joiner: ' ~> ', word: 'applying', hint: 'directed path' }),
});

/** The joiner a reader picked in the panel; side by side until they do. */
export function readJoin(doc = globalThis.document) {
  return doc?.querySelector?.('input[name="cauldron-join"]:checked')?.value || 'connect';
}

const MAX_PARTS = 6;
const MAX_WHOLE = 96;
const SPW_SHAPE = /[{}[\]<>()]/;
const ONE_NAME = /^[~#>!^?@*&=$%.]*[\w-]+$/;

function wrapContainer(open, inner, close) {
  if (!inner) return `${open}${close}`;
  // Prevent `(` + `(scene)...` or `...(scene)` + `)` from merging into `((` / `))` NRange tokens.
  const pad = open === '(' && (inner.startsWith('(') || inner.endsWith(')')) ? ' ' : '';
  return `${open}${pad}${inner}${pad}${close}`;
}

/** The join, said so an image model can read the relation. The Spw line stays the line. */
const SPOKEN_JOIN = Object.freeze({
  ', ': ' and ',
  ' <> ': ' against ',
  '; ': ', then ',
  ' ~> ': ' becoming ',
});

function speakPart(part) {
  if (SPW_SHAPE.test(part)) return part;
  return part.replaceAll('_', ' ');
}

/** Shown parts as plain words. Underscores open into spaces; a Spw part stays whole. */
export function promptReading({ parts = [], joiner = ', ', more = 0 } = {}) {
  if (!parts.length) return '';
  const body = parts.map(speakPart).join(SPOKEN_JOIN[joiner] || ', ');
  return more > 0 ? `${body}, +${more}` : body;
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
 * A held item as it sits in the container: its expression whole when it has a
 * balanced Spw shape (or is one word) and fits, otherwise its label as one name.
 */
export function heldPart(item = {}) {
  const expression = String(item?.expression || '').replace(/\s+/g, ' ').trim();
  const whole = expression
    && expression.length <= MAX_WHOLE
    && (SPW_SHAPE.test(expression) ? scanSpwExpression(expression).balanced : ONE_NAME.test(expression));
  return whole ? expression : expressionPart(item?.label || expression);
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
  const open = count >= 2 ? form.open : '{';
  const close = count >= 2 ? form.close : '}';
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

  const mode = expressionPart(lens);
  const modeSlot = mode ? `[${mode}]` : '';
  const shown = parts.slice(0, MAX_PARTS);
  const more = parts.length - shown.length;
  const innerShown = shown.join(joiner) + (more > 0 ? `${joiner}+${more}` : '');
  const innerLine = parts.join(joiner);
  const wrappedShown = wrapContainer(open, innerShown, close);
  const wrappedLine = wrapContainer(open, innerLine, close);

  return {
    prefix,
    operator: state.operator,
    mode,
    open,
    close,
    joiner,
    inner: wrappedShown.slice(open.length, wrappedShown.length - close.length),
    parts: shown,
    more,
    text: `${prefix}cauldron${modeSlot}${wrappedShown}`,
    // The carried line holds every part, so canvas / quest / parser get all of them.
    line: `${prefix}cauldron${modeSlot}${wrappedLine}`,
    prompt: promptReading({ parts: shown, joiner, more }),
    label: `${count} held, ${state.word}: ${state.hint}`,
  };
}

/** A held part, its mark kept beside the word it marks when the line wraps. */
function partNodes(part, doc) {
  const token = doc.createElement('span');
  token.className = 'cauldron-line__part';
  const head = /^[^\w\s]{1,2}\w{1,16}/.exec(part)?.[0] || '';
  if (!head) {
    token.textContent = part;
    return [token];
  }
  const kept = doc.createElement('span');
  kept.className = 'held-card__head';
  kept.textContent = head;
  token.append(kept, doc.createTextNode(part.slice(head.length)));
  return [token];
}

/** The inside of the line with each joiner in its own span, so the choice can be seen working. */
function joinedNodes({ inner, parts, joiner, operator }, doc) {
  const nodes = [];
  let at = 0;
  parts.forEach((part) => {
    const start = inner.indexOf(part, at);
    if (start > at) {
      const join = doc.createElement('span');
      join.className = 'cauldron-line__join';
      join.dataset.spwOperator = operator || '';
      join.textContent = inner.slice(at, start);
      nodes.push(join);
    }
    nodes.push(...partNodes(part, doc));
    at = start + part.length;
  });
  if (at < inner.length) nodes.push(doc.createTextNode(inner.slice(at)));
  return joiner ? nodes : [doc.createTextNode(inner)];
}

/** Write the shown parts into a host. Same text and same join color stay put. */
export function fillExpressionParts(node, expression, doc = document) {
  if (!node) return;
  const marked = node.querySelector('.cauldron-line__join');
  const same = node.textContent === expression.inner
    && (!expression.inner || node.querySelector('.cauldron-line__part'))
    && (!expression.inner || (marked?.dataset.spwOperator || '') === (expression.operator || ''));
  if (same) return;
  node.replaceChildren(...joinedNodes(expression, doc));
}

export function renderLiveExpression(ingredients = [], options = {}, doc = document) {
  const expression = composeLiveExpression(ingredients, options);
  doc.querySelectorAll('[data-cauldron-live-expression]').forEach((host) => {
    const op = host.querySelector('[data-cauldron-live-op]');
    const modeNode = host.querySelector('[data-cauldron-live-mode]');
    const openNode = host.querySelector('[data-half="open"]');
    const closeNode = host.querySelector('[data-half="close"]');
    const parts = host.querySelector('[data-cauldron-live-parts]');
    if (!op || !parts) return;
    if (op.textContent !== expression.prefix) op.textContent = expression.prefix;
    op.dataset.spwOperator = expression.operator;
    if (modeNode) {
      const modeText = expression.mode ? `[${expression.mode}]` : '';
      if (modeNode.textContent !== modeText) modeNode.textContent = modeText;
      modeNode.hidden = !modeText;
    }
    if (openNode && openNode.textContent !== expression.open) openNode.textContent = expression.open;
    if (closeNode && closeNode.textContent !== expression.close) closeNode.textContent = expression.close;
    fillExpressionParts(parts, expression, doc);
    host.title = expression.label;
  });
  doc.querySelectorAll('[data-cauldron-live-prompt]').forEach((gloss) => {
    if (gloss.textContent !== expression.prompt) gloss.textContent = expression.prompt;
    gloss.hidden = !expression.prompt;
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
