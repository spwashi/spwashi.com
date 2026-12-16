// Read an attribute's Spw expressions the way the site does, and point out lines that break the
// authoring rules in .spw/language/scholarly-expression-utilization.spw (r5, r7). No page code.
import { shapeFromExpression } from '../../public/js/semantic/expression-query.js';
import { detectOperator, getOperatorDefinition } from '../../public/js/kernel/operator-detection.js';

/** Attributes whose values are Spw expressions. */
export const EXPRESSION_ATTRIBUTES = Object.freeze(['data-spw-semantic-expression']);

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
/** An attribute value as the browser reads it: `#&gt;card` is `#>card`. */
export function decodeEntities(value = '') {
  return String(value).replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (match, dec, hex, name) => {
    if (dec) return String.fromCodePoint(Number(dec));
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    return ENTITIES[name.toLowerCase()] ?? match;
  });
}

/** The operator a line opens with, read by the site's own table, or null. */
export function openingOperator(expression = '') {
  const line = String(expression).trim();
  if (!/^[^\p{L}\p{N}\s"'`]/u.test(line)) return null;
  const operator = detectOperator(line);
  // A sigil binds the word after it; `{"a": 1}` or a lone mark opens nothing.
  if (!operator || !/^[\p{L}\p{N}_`]/u.test(line.slice(operator.prefix.length))) return null;
  return operator;
}

/* r7: identifiers stay one or two words (three for an established compound), and English joining
   words never glue a clause into one name. These are the joining words it names, and their kin. */
const JOINING = new Set([
  'or', 'and', 'not', 'no', 'without', 'unless', 'before', 'until', 'where', 'per', 'vs',
  'of', 'the', 'in', 'into', 'to', 'for', 'with', 'by', 'from', 'on', 'at',
]);

/** The bare names in a line, leaving quoted and backtick phrases whole and unread. */
function names(line) {
  return line.replace(/(["'`])(?:(?!\1).)*\1/g, ' ').match(/[\p{L}\p{N}_]+(?:\.[\p{L}\p{N}_]+)*/gu) || [];
}

/**
 * What a line asks a reader to check against the rules.
 * `authored` is the element's own data-spw-operator, when it has one.
 */
export function expressionChecks(expression = '', { authored = '' } = {}) {
  const line = String(expression).trim();
  const checks = [];
  const seen = new Set();
  const note = (rule, token, text) => {
    if (seen.has(rule + token)) return;
    seen.add(rule + token);
    checks.push({ rule, token, text });
  };
  const opening = openingOperator(line);
  const named = authored ? getOperatorDefinition(authored) : null;
  if (opening && named && opening.type !== named.type) {
    note('operator', opening.prefix, `opens with ${opening.prefix} (${opening.label}) but the element names ${authored}`);
  }
  for (const name of names(line)) {
    const dotted = name.split('.');
    // Dots are field access: a camelCase field (eventPolicy.tokenSpans) reads as one, and numbers are not names.
    if (dotted.length > 1 && dotted.every(part => /\p{L}/u.test(part)) && !/\p{Ll}\p{Lu}/u.test(name)) {
      note('dots', name, `${name}: field access, or a phrase to spell as Spw structure?`);
    }
    for (const part of dotted) {
      const words = part.split('_').filter(Boolean);
      if (words.length < 2) continue;
      if (words.some(word => JOINING.has(word.toLowerCase()))) note('glue', part, `${part} glues a clause into one name`);
      else if (words.length > 3) note('glue', part, `${part} runs past three words`);
    }
  }
  return checks;
}

const JOIN_LABELS = Object.freeze({
  common: 'set (,)', ordinal: 'sequence (;)', project: 'relay (~>)', crawl: 'crawl',
  ident: 'one dotted name', list: 'list', none: 'one part',
});
export const joinLabel = join => JOIN_LABELS[join] || join || 'one part';

/** One expression, already decoded as the browser reads it, read into its slots, opening operator and checks. */
export function readExpression(expression = '', options = {}) {
  const line = String(expression).trim();
  const operator = openingOperator(line);
  const shape = shapeFromExpression(line);
  const subject = operator && shape.subject?.startsWith(operator.prefix)
    ? shape.subject.slice(operator.prefix.length).trim()
    : shape.subject || '';
  return {
    line, operator, subject,
    mode: shape.mode || '', scope: shape.scope || '', projection: shape.projection || '',
    parts: shape.parts || [], join: shape.join || 'none',
    compound: shape.compound ? shape.compound.operator : '',
    checks: expressionChecks(line, options),
  };
}

/** A short reading of one expression, slot by slot, in the order a reader writes them. */
export function slotLine(reading) {
  const slots = [];
  if (reading.operator) slots.push(`${reading.operator.prefix} ${reading.operator.label}`);
  if (reading.subject) slots.push(reading.subject);
  if (reading.mode) slots.push(`[${reading.mode}]`);
  if (reading.parts.length === 1 && reading.join === 'none') slots.push('{one part}');
  else if (reading.parts.length) slots.push(`{${reading.parts.length} parts, ${joinLabel(reading.join)}}`);
  if (reading.scope) slots.push(`(${reading.scope})`);
  if (reading.projection) slots.push(`<${reading.projection}>`);
  if (reading.compound) slots.push(`joined by ${reading.compound}`);
  return slots.join(' · ');
}

/** What an attribute's expressions hold together: their operators, their joins and the lines to check. */
export function expressionDigest(refs = []) {
  const operators = new Map();
  const joins = new Map();
  const flagged = [];
  let count = 0;
  for (const ref of refs) {
    if (typeof ref.value !== 'string' || !ref.value.trim()) continue;
    count += 1;
    const reading = readExpression(ref.value, { authored: ref.operator || '' });
    if (reading.operator) {
      const entry = operators.get(reading.operator.type) || { operator: reading.operator, count: 0 };
      entry.count += 1;
      operators.set(reading.operator.type, entry);
    }
    joins.set(reading.join, (joins.get(reading.join) || 0) + 1);
    if (reading.checks.length) flagged.push({ ref, reading });
  }
  const opened = [...operators.values()].reduce((sum, entry) => sum + entry.count, 0);
  return {
    count, opened,
    operators: [...operators.values()].sort((a, b) => b.count - a.count || a.operator.type.localeCompare(b.operator.type)),
    joins: [...joins].sort((a, b) => b[1] - a[1]),
    flagged,
  };
}
