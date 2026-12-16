import postcss from 'postcss';
import ts from '@typescript/typescript6';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { parseTagAttributes } from '../typed/sitemap/helpers.mjs';

const attribute = /^(?:data|aria)-[a-z0-9]+(?:-[a-z0-9]+)*$/;
const attributeText = /(?:data|aria)-[a-z0-9]+(?:-[a-z0-9]+)*/g;

function datasetName(node) {
  if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return;
  const { expression } = node;
  if (!ts.isPropertyAccessExpression(expression) || expression.name.text !== 'dataset') return;
  const key = ts.isPropertyAccessExpression(node) ? node.name.text : literal(node.argumentExpression);
  if (key && /^[a-z][a-zA-Z0-9]*$/.test(key)) return 'data-' + key.replace(/[A-Z]/g, char => '-' + char.toLowerCase());
}

function literal(node) {
  return node && ts.isStringLiteralLike(node) ? node.text : undefined;
}

function scriptEvidence(path, source, add) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    const line = () => tree.getLineAndCharacterOfPosition(node.getStart(tree)).line + 1;
    const name = datasetName(node);
    if (name) {
      const parent = node.parent;
      const assignment = ts.isBinaryExpression(parent) && parent.left === node
        && parent.operatorToken.kind >= ts.SyntaxKind.FirstAssignment
        && parent.operatorToken.kind <= ts.SyntaxKind.LastAssignment;
      const write = assignment || ts.isDeleteExpression(parent);
      add(name, line(), 'js', write ? 'dataset write' : 'dataset read', assignment ? literal(parent.right) : undefined, write);
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const argument = literal(node.arguments[0]);
      if (argument !== undefined) {
        if (['setAttribute', 'removeAttribute', 'toggleAttribute', 'getAttribute', 'hasAttribute'].includes(method)) {
          add(argument, line(), 'js', method, method === 'setAttribute' ? literal(node.arguments[1]) : undefined,
            ['setAttribute', 'removeAttribute', 'toggleAttribute'].includes(method));
        }
        if (['matches', 'closest', 'querySelector', 'querySelectorAll'].includes(method)) {
          selectors(argument, (name, value) => add(name, line(), 'js', method, value));
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

function selectors(source, add) {
  for (const match of source.matchAll(/\[\s*((?:data|aria)-[\w-]+)\s*(?:[~|^$*]?=\s*(?:"([^"]*)"|'([^']*)'|([^\s\]]+))\s*(?:[is]\s*)?)?\]/gi)) {
    add(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4], match.index);
  }
}

export function sourceEvidence(path, source) {
  if (!/(?:data|aria)-|\bdataset\b/i.test(source)) return [];
  const lines = source.split(/\r?\n/);
  const results = new Map();
  const add = (name, line, kind, syntax, value, write = false) => {
    if (!attribute.test(name)) return;
    results.set(JSON.stringify([name, line, syntax, value]), {
      name, path, line, kind, syntax, value, write, text: lines[line - 1]?.trim() || '',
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
      for (const [name, value] of parseTagAttributes(match[0])) {
        add(name, line, 'html', '<' + match[1].toLowerCase() + '>', value);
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
