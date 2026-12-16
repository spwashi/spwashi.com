/**
 * change-only-paths.mjs — raw DOM writes on a module's repeat paths.
 *
 * A module that declares `rests: ['change-only']` promises that a repeat pass
 * writes only what moved. The repeat passes are the ones the page runs without
 * a reader asking: a measured lane, a DOM sync task, an observer callback. This
 * reads a module's files as syntax trees, starts at every callback handed to
 * one of those, follows calls by name through the module's own files, and
 * reports each raw `x.dataset.y = …` or `x.textContent = …` it reaches.
 *
 * Not reported:
 *   - a write through a kernel helper (writeDatasetValue and its kin compare first)
 *   - a write inside its own guard: `if (el.textContent !== text) el.textContent = text`
 *   - a write in a listener registered with addEventListener, which runs when a
 *     reader acts, not when the page repeats itself
 *
 * Calls are followed by identifier, so two functions with one name in a file
 * are both followed. Method calls (`thing.sync()`) are not followed. The check
 * can therefore miss a write behind a method; it does not invent one.
 */

import { isFunction, memberName, parseScript, sourceOf, walk as visit } from './js-syntax.mjs';

/** Functions that take a callback the page will run again without a reader. */
export const REPEAT_ROOT_CALLS = Object.freeze({
  createMeasuredLane: 'measured lane',
  requestMeasuredFrame: 'measured lane',
  registerDomSyncTask: 'sync task',
  observeAddedMatches: 'observer',
  observeIntersections: 'observer',
});

export const REPEAT_ROOT_CONSTRUCTORS = Object.freeze({
  MutationObserver: 'observer',
  ResizeObserver: 'observer',
  IntersectionObserver: 'observer',
});

function readFile(file, text) {
  const { program, lineAt } = parseScript(file, text, { lang: 'js', parents: true });
  const functions = new Map();
  const imports = new Map();
  const note = (name, node) => {
    if (!functions.has(name)) functions.set(name, []);
    functions.get(name).push(node);
  };
  visit(program, (node) => {
    if (node.type === 'FunctionDeclaration' && node.id) note(node.id.name, node);
    if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && isFunction(node.init)) {
      note(node.id.name, node.init);
    }
    if (node.type === 'ImportDeclaration' && typeof node.source.value === 'string') {
      for (const specifier of node.specifiers) {
        if (specifier.type !== 'ImportSpecifier') continue;
        const imported = specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value;
        imports.set(specifier.local.name, { specifier: node.source.value, name: imported });
      }
    }
  });
  return { file, text, program, lineAt, functions, imports };
}

const isPlainCall = (node, name) => node?.type === 'CallExpression' && node.callee.type === 'Identifier' && (!name || node.callee.name === name);

/** `x.dataset.y`, `x.dataset[y]`, `x.textContent`, or `x.innerHTML` on the left of a plain `=`. */
function rawWriteTarget(node) {
  if (node.type !== 'AssignmentExpression' || node.operator !== '=') return '';
  const left = node.left;
  if (left.type !== 'MemberExpression') return '';
  const name = memberName(left);
  if (name === 'textContent') return 'textContent';
  if (name === 'innerHTML') return 'innerHTML';
  if (memberName(left.object) === 'dataset') return 'dataset';
  return '';
}

/** True when a write sits inside a `renderIfChanged(...)` callback. */
function isInsideRenderIfChanged(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isPlainCall(parent, 'renderIfChanged')) return true;
  }
  return false;
}

/** True when the write sits under `if (<same target> !== …)`: it already writes only on change. */
function isGuarded(node, text) {
  const target = sourceOf(text, node.left);
  for (let parent = node.parent; parent && !isFunction(parent); parent = parent.parent) {
    if (parent.type !== 'IfStatement') continue;
    let compares = false;
    visit(parent.test, (inner) => {
      if (
        inner.type === 'BinaryExpression'
        && (inner.operator === '!==' || inner.operator === '!=')
        && (sourceOf(text, inner.left) === target || sourceOf(text, inner.right) === target)
      ) compares = true;
    });
    if (compares) return true;
  }
  return false;
}

/**
 * @param {Map<string, string>} sources file → source text, the module's own files
 * @param {{ resolve?: (fromFile: string, specifier: string) => string | null }} [options]
 * @returns {{ file: string, line: number, text: string, kind: string, root: string, trail: string[] }[]}
 */
export function scanChangeOnlyPaths(sources, { resolve = () => null } = {}) {
  const files = new Map([...sources].map(([file, text]) => [file, readFile(file, text)]));
  const findings = new Map();
  const seen = new Set();

  const targetsOf = (name, info) => {
    const local = info.functions.get(name);
    if (local) return local.map((node) => ({ node, info }));
    const imported = info.imports.get(name);
    if (!imported) return [];
    const other = files.get(resolve(info.file, imported.specifier) || '');
    return (other?.functions.get(imported.name) || []).map((node) => ({ node, info: other }));
  };

  const follow = (name, info, root, trail) => {
    for (const target of targetsOf(name, info)) {
      const key = `${target.info.file}:${target.node.start}`;
      if (seen.has(key)) continue;
      seen.add(key);
      walk(target.node, target.info, root, [...trail, name]);
    }
  };

  function walk(node, info, root, trail) {
    const kind = rawWriteTarget(node);
    if (kind && !isGuarded(node, info.text) && !(kind === 'innerHTML' && isInsideRenderIfChanged(node))) {
      const line = info.lineAt(node.start);
      const key = `${info.file}:${line}`;
      if (!findings.has(key)) {
        findings.set(key, { file: info.file, line, text: sourceOf(info.text, node).split('\n')[0].trim(), kind, root, trail });
      }
    }
    if (node.type === 'CallExpression') {
      if (memberName(node.callee) === 'addEventListener') {
        walk(node.callee, info, root, trail);
        return;
      }
      if (isPlainCall(node)) follow(node.callee.name, info, root, trail);
    }
    visit(node, (child) => {
      if (child === node) return true;
      walk(child, info, root, trail);
      return false;
    });
  }

  const startAt = (argument, info, root) => {
    if (argument.type === 'Identifier') follow(argument.name, info, root, []);
    else walk(argument, info, root, []);
  };

  for (const info of files.values()) {
    visit(info.program, (node) => {
      if (isPlainCall(node) && REPEAT_ROOT_CALLS[node.callee.name]) {
        node.arguments.forEach((argument) => startAt(argument, info, REPEAT_ROOT_CALLS[node.callee.name]));
      }
      if (node.type === 'NewExpression' && node.callee.type === 'Identifier' && REPEAT_ROOT_CONSTRUCTORS[node.callee.name]) {
        node.arguments.forEach((argument) => startAt(argument, info, REPEAT_ROOT_CONSTRUCTORS[node.callee.name]));
      }
    });
  }

  return [...findings.values()].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line);
}
