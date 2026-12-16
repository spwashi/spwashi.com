import postcss from 'postcss';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { parseTagAttributes } from '../typed/sitemap/helpers.mjs';
import { memberName, parseScript, stringValue, walk } from '../lib/js-syntax.mjs';

const attribute = /^(?:data|aria)-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const attributeText = /(?:data|aria)-[a-z0-9]+(?:-[a-z0-9]+)*/g;
const ATTRIBUTE_CALLS = new Set(['setAttribute', 'removeAttribute', 'toggleAttribute', 'getAttribute', 'hasAttribute']);
const SELECTOR_CALLS = new Set(['matches', 'closest', 'querySelector', 'querySelectorAll']);

function datasetName(node) {
  if (node.type !== 'MemberExpression' || memberName(node.object) !== 'dataset') return;
  const key = node.computed ? stringValue(node.property) : node.property.name;
  if (key && /^[a-z][a-zA-Z0-9]*$/.test(key)) return 'data-' + key.replace(/[A-Z]/g, char => '-' + char.toLowerCase());
}

function scriptEvidence(path, source, add) {
  const { program, lineAt } = parseScript(path, source);
  walk(program, (node, parent) => {
    const line = () => lineAt(node.start);
    const name = datasetName(node);
    if (name) {
      const assignment = parent?.type === 'AssignmentExpression' && parent.left === node;
      const write = assignment || (parent?.type === 'UnaryExpression' && parent.operator === 'delete');
      add(name, line(), 'js', write ? 'dataset write' : 'dataset read', assignment ? stringValue(parent.right) : undefined, write);
    }
    // A dataset spelling held as an object key or a string (`{ spwMenuMode: … }`, `['spwMenuMode']`)
    // reaches the element through a helper, so whether it sets or reads is left open.
    const key = node.type === 'Property' && !node.computed ? node.key.name ?? stringValue(node.key)
      : node.type === 'Literal' && !(parent?.type === 'Property' && parent.key === node) ? stringValue(node) : undefined;
    if (key && /^spw[A-Z][a-zA-Z0-9]*$/.test(key)) {
      add('data-' + key.replace(/[A-Z]/g, char => '-' + char.toLowerCase()), line(), 'js', 'dataset key');
    }
    // So is a whole attribute name kept in a constant (`const ATTR = 'data-spw-…'`) for a later call.
    const called = parent?.type === 'CallExpression' && parent.arguments[0] === node && ATTRIBUTE_CALLS.has(memberName(parent.callee));
    if (node.type === 'Literal' && !called && attribute.test(stringValue(node) ?? '')) {
      add(node.value, line(), 'js', 'attribute name');
    }
    // A selector string handed to a wrapper (`safeQuery('[data-output="x"]')`) still reads it.
    const queried = parent?.type === 'CallExpression' && parent.arguments[0] === node && SELECTOR_CALLS.has(memberName(parent.callee));
    if (node.type === 'Literal' && !queried && typeof node.value === 'string' && node.value.includes('[')) {
      selectors(node.value, (name, value) => add(name, line(), 'js', 'selector string', value));
    }
    const method = node.type === 'CallExpression' ? memberName(node.callee) : undefined;
    if (method) {
      const argument = stringValue(node.arguments[0]);
      if (argument !== undefined) {
        if (ATTRIBUTE_CALLS.has(method)) {
          add(argument, line(), 'js', method, method === 'setAttribute' ? stringValue(node.arguments[1]) : undefined,
            ['setAttribute', 'removeAttribute', 'toggleAttribute'].includes(method));
        }
        if (SELECTOR_CALLS.has(method)) {
          selectors(argument, (name, value) => add(name, line(), 'js', method, value));
        }
      }
    }
  });
}

function selectors(source, add) {
  for (const match of source.matchAll(/\[\s*((?:data|aria)-[\w-]+)\s*(?:[~|^$*]?=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*(?:[is]\s*)?)?\]/gi)) {
    add(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4], match.index);
  }
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
/** An attribute value as the browser reads it: `#&gt;card` is `#>card`. */
function decodeEntities(value) {
  if (typeof value !== 'string' || !value.includes('&')) return value;
  return value.replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (match, dec, hex, name) => {
    if (dec) return String.fromCodePoint(Number(dec));
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    return ENTITIES[name.toLowerCase()] ?? match;
  });
}

export function sourceEvidence(path, source) {
  if (!/(?:data|aria)-|\bdataset\b/i.test(source) && !/\bspw[A-Z]/.test(source)) return [];
  const lines = source.split(/\r?\n/);
  const results = new Map();
  const add = (name, line, kind, syntax, value, write = false, extra = {}) => {
    if (!attribute.test(name)) return;
    results.set(JSON.stringify([name, line, syntax, value]), {
      name, path, line, kind, syntax, value, write, text: lines[line - 1]?.trim() || '', ...extra,
    });
  };

  if (/\.(js|mjs|ts)$/i.test(path)) scriptEvidence(path, source, add);
  if (/\.css$/i.test(path)) {
    postcss.parse(source, { from: path }).walkRules(rule => {
      selectors(rule.selector, (name, value, offset) => {
        const line = rule.source.start.line + rule.selector.slice(0, offset).split('\n').length - 1;
        add(name, line, 'css', 'attribute selector', value);
      });
    });
  }
  if (/\.html$/i.test(path)) {
    // Skip comments and raw-text bodies before passing opening tags to the site parser.
    const tags = /<!--[\s\S]*?(?:-->|$)|<([a-z][\w:-]*)(?=[\s/>])(?:[^"'>]|"[^"]*"|'[^']*')*>/gi;
    let line = 1;
    let end = 0;
    for (let match; (match = tags.exec(source));) {
      line += source.slice(end, match.index).split('\n').length - 1;
      end = match.index;
      if (!match[1]) continue;
      const attributes = parseTagAttributes(match[0]);
      // An expression is read beside the operator its element names, so the two can be compared.
      const operator = attributes.get('data-spw-operator');
      for (const [name, value] of attributes) {
        add(name, line, 'html', '<' + match[1].toLowerCase() + '>', decodeEntities(value), false,
          operator && name === 'data-spw-semantic-expression' ? { operator: decodeEntities(operator) } : {});
      }
      if (/^(script|style|textarea|title)$/i.test(match[1])) {
        const close = new RegExp('</' + match[1] + '\\s*>', 'ig');
        close.lastIndex = tags.lastIndex;
        tags.lastIndex = close.exec(source) ? close.lastIndex : source.length;
      }
    }
  }
  if (/\.spw$/i.test(path)) {
    for (const token of parse(source).tokens || []) {
      if (/COMMENT|WHITESPACE/.test(token.type)) continue;
      for (const match of String(token.value).matchAll(attributeText)) {
        const line = token.span.start.line + token.value.slice(0, match.index).split('\n').length - 1;
        add(match[0], line, 'spw', 'Spw ' + token.type.toLowerCase());
      }
    }
  }
  return [...results.values()];
}
