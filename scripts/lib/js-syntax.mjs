/**
 * js-syntax.mjs — read a script file as an ESTree syntax tree.
 *
 * TypeScript 7's package no longer parses a single file in-process, so the
 * scripts that only read code use Rolldown's parser (oxc), which vite already
 * installs. Offsets are UTF-16, the same units as String#slice.
 *
 * A file with a syntax error comes back with `errors` set and whatever the
 * parser recovered; callers that report on code treat an unparseable file as
 * having nothing to report, as they did before.
 */

import { parseSync } from 'rolldown/utils';

const SKIP = new Set(['type', 'start', 'end', 'range', 'loc', 'parent']);

/**
 * @param {string} filename decides js or ts when `lang` is not given
 * @param {string} text
 * @param {{ lang?: 'js' | 'jsx' | 'ts' | 'tsx' | 'dts', parents?: boolean }} [options]
 */
export function parseScript(filename, text, { lang, parents = false } = {}) {
  const result = parseSync(filename, text, lang ? { lang, sourceType: 'module' } : { sourceType: 'module' });
  if (parents) {
    walk(result.program, (node, parent) => {
      Object.defineProperty(node, 'parent', { value: parent, enumerable: false, configurable: true, writable: true });
    });
  }
  return { ...result, text, lineAt: lineIndex(text) };
}

/** Each child node of `node`, in source order. */
export function childrenOf(node) {
  const children = [];
  for (const key of Object.keys(node)) {
    if (SKIP.has(key)) continue;
    const value = node[key];
    if (Array.isArray(value)) {
      for (const item of value) if (item && typeof item.type === 'string') children.push(item);
    } else if (value && typeof value.type === 'string') {
      children.push(value);
    }
  }
  return children.sort((a, b) => a.start - b.start);
}

/** Depth-first, parents before children. Return false from `enter` to skip a node's children. */
export function walk(node, enter, parent = null) {
  if (enter(node, parent) === false) return;
  for (const child of childrenOf(node)) walk(child, enter, node);
}

/** offset → 1-based line. */
export function lineIndex(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return (offset) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= offset) low = mid;
      else high = mid - 1;
    }
    return low + 1;
  };
}

/** The string a literal or a template without substitutions spells, else undefined. */
export function stringValue(node) {
  if (!node) return undefined;
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0]?.value.cooked ?? undefined;
  return undefined;
}

/** `a.b`, not `a[b]`: the property's name, else undefined. */
export function memberName(node) {
  if (node?.type !== 'MemberExpression' || node.computed) return undefined;
  return node.property.name;
}

export const isFunction = (node) => node?.type === 'ArrowFunctionExpression'
  || node?.type === 'FunctionExpression'
  || node?.type === 'FunctionDeclaration';

export const sourceOf = (text, node) => text.slice(node.start, node.end);

/**
 * The module specifiers a file names: static imports, `export … from`, and
 * `import()` or `require()` with a literal argument, in source order.
 */
export function moduleReferences(filename, text) {
  const { program, module } = parseScript(filename, text);
  const found = [
    ...module.staticImports.map((item) => ({ start: item.start, value: item.moduleRequest.value })),
    ...module.staticExports.flatMap((item) => item.entries
      .filter((entry) => entry.moduleRequest)
      .map((entry) => ({ start: item.start, value: entry.moduleRequest.value }))),
  ];
  walk(program, (node) => {
    const argument = node.type === 'ImportExpression' ? node.source
      : node.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === 'require' ? node.arguments[0]
        : undefined;
    const value = stringValue(argument);
    if (value !== undefined) found.push({ start: node.start, value });
  });
  return [...new Set(found.sort((a, b) => a.start - b.start).map((item) => item.value))];
}
