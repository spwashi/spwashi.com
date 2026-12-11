// The units two Spw sources are compared in, and how a diff pairs them. No page code: the compare
// view, the gather view and a Node check all read these.
import { parse, readContainers } from '../../public/js/semantic/spw-workbench-reader.js';

/**
 * The AST as steps: one per distinct span that sits on one line, outer before inner, each naming the
 * nodes nested on it (Sequence › Expression › Identifier). Raw tokens (IDENTIFIER, OPERATOR) are not
 * nodes; a step's path is its outermost node's place in the tree, which is how two revisions pair.
 */
export function nodeSteps(source) {
  const bySpan = new Map();
  const walk = (node, path) => {
    // A span can run on over the space or line break after it; the step ends where its text does.
    const start = node.span?.start?.offset;
    const end = Number.isInteger(start) ? start + source.slice(start, node.span?.end?.offset).trimEnd().length : start;
    if (/^[A-Z][a-z]/.test(node.type) && Number.isInteger(start) && end > start && !source.slice(start, end).includes('\n')) {
      const step = bySpan.get(start + ':' + end);
      if (step) step.types.push(node.type);
      else bySpan.set(start + ':' + end, { start, end, types: [node.type], path: path.join('.') });
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'span' || key === 'token' || !value || typeof value !== 'object') continue;
      if (Array.isArray(value)) value.forEach((kid, i) => kid?.type && walk(kid, [...path, `${key}[${i}]`]));
      else if (value.type) walk(value, [...path, key]);
    }
  };
  const { ast } = parse(source, { eventPolicy: 'none' });
  if (ast) walk(ast, []);
  return [...bySpan.values()].sort((a, b) => a.start - b.start || b.end - a.end);
}

export const said = text => text.trim().replace(/\s+/g, ' ');
// A unit's head is what it is about: the subject before its first brace, or an expression's node type.
const headOf = text => text.trim().match(/^[^\s{[(<]+/)?.[0] ?? '';

/** The units of a source: the whole file, its blocks, its lines, or its expressions. */
export function unitsOf(source, unit) {
  if (!source.trim()) return [];
  if (unit === 'files') return [{ text: source, label: 'Whole file', head: '' }];
  const lines = source.split('\n');
  const span = (from, to) => ({
    text: lines.slice(from, to + 1).join('\n'),
    label: from === to ? `Line ${from + 1}` : `Lines ${from + 1}–${to + 1}`,
    head: headOf(lines[from]),
  });
  if (unit === 'lines') return lines.flatMap((text, i) => text.trim() ? [span(i, i)] : []);
  if (unit === 'blocks') {
    // A block is a statement and any top-level brace it opens, down to the line that closes it.
    const closes = new Map();
    for (const { pair } of readContainers(source).containers) {
      if (pair?.depth !== 0 || !pair.close) continue;
      const open = pair.open.line - 1;
      closes.set(open, Math.max(closes.get(open) ?? open, pair.close.line - 1));
    }
    const blocks = [];
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      let end = i;
      for (let j = i; j <= end; j++) end = Math.max(end, closes.get(j) ?? j);
      blocks.push(span(i, end));
      i = end;
    }
    return blocks;
  }
  // Expressions: the AST's parts of two or more tokens. A lone word is a token, which the pair view walks.
  const starts = parse(source, { eventPolicy: 'none' }).tokens
    .filter(token => token.type !== 'WHITESPACE' && token.type !== 'EOF')
    .map(token => [token.span.start.offset, token.span.end.offset]);
  return nodeSteps(source).filter(step => starts.filter(([a, b]) => a >= step.start && b <= step.end).length >= 2).map(step => ({
    text: source.slice(step.start, step.end),
    label: `${step.types.join(' › ')} · line ${source.slice(0, step.start).split('\n').length}`,
    head: step.types[0],
  }));
}

/** Two unit lists as a diff pairs them: same text first, then by head, then by position. */
export function align(a, b) {
  const n = a.length, m = b.length, w = m + 1;
  const keyA = a.map(unit => said(unit.text)), keyB = b.map(unit => said(unit.text));
  const run = new Uint32Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    run[i * w + j] = keyA[i] === keyB[j] ? run[(i + 1) * w + j + 1] + 1 : Math.max(run[(i + 1) * w + j], run[i * w + j + 1]);
  }
  const pairs = [];
  let gapA = [], gapB = [];
  const flush = () => {
    const taken = new Set(), match = new Map();
    gapA.forEach((unit, x) => {
      const y = gapB.findIndex((other, k) => !taken.has(k) && unit.head && other.head === unit.head);
      if (y >= 0) { taken.add(y); match.set(x, y); }
    });
    const restB = gapB.map((_, y) => y).filter(y => !taken.has(y));
    gapA.forEach((_, x) => { if (!match.has(x) && restB.length) { const y = restB.shift(); taken.add(y); match.set(x, y); } });
    gapA.forEach((unit, x) => pairs.push(match.has(x) ? { kind: 'changed', a: unit, b: gapB[match.get(x)] } : { kind: 'first', a: unit }));
    gapB.forEach((unit, y) => { if (!taken.has(y)) pairs.push({ kind: 'second', b: unit }); });
    gapA = []; gapB = [];
  };
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (keyA[i] === keyB[j]) { flush(); pairs.push({ kind: 'same', a: a[i++], b: b[j++] }); }
    else if (run[(i + 1) * w + j] >= run[i * w + j + 1]) gapA.push(a[i++]);
    else gapB.push(b[j++]);
  }
  gapA.push(...a.slice(i));
  gapB.push(...b.slice(j));
  flush();
  return pairs;
}
