/**
 * paper-holds.test.mjs: a sheet keeps its paper while somebody touches it.
 *
 * Words sit on paper and never on the ground. material.css lays that paper as a
 * background-color. A frame, card or lede is "charged" as soon as a pointer
 * rests on it, so a rule for that moment which fills the same slot takes the
 * paper away: for three days a mouse over Services showed the tile through the
 * prices. A reaction may draw at the edge, or lay an image or an inset shadow
 * over the paper. This reads the layers that outrank the paper and names any
 * rule that fills its slot instead.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';

const CSS = new URL('../../public/css/', import.meta.url);
const OUTRANKS_PAPER = ['effects', 'handles', 'ornament', 'routes'];

/** What a whole sheet can wear. Chips, topics and living terms are words, and may take a wash. */
const SHEET = /\.spw-frame(?![\w-])|\[data-spw-(?:form|region|semantic-expression)\b|\[data-spw-kind="frame"\]/;
const HELD = /:(?:hover|active|focus|focus-visible|focus-within|target)(?![\w-])|\[data-(?:state|spw-active|spw-attention|spw-charge|spw-gesture)\b/;
const WORD = /^(?:a|abbr|button|code|dfn|em|kbd|mark|small|span|strong|time)(?![\w-])|\.(?:spw-chip|spw-topic|spec-pill|syntax-token|frame-sigil)(?![\w-])/;

/** Split on commas that are not inside brackets. */
const list = (selector) => {
  const out = [''];
  let depth = 0;
  for (const char of selector) {
    if ('(['.includes(char)) depth += 1;
    if (')]'.includes(char)) depth -= 1;
    if (char === ',' && depth === 0) out.push('');
    else out[out.length - 1] += char;
  }
  return out.map((part) => part.trim()).filter(Boolean);
};

/** Open the first :is() or :where() into one selector for each thing it names. */
const open = (selector) => {
  const at = selector.match(/:(?:is|where)\(/);
  if (!at) return [selector];
  const from = at.index + at[0].length;
  let to = from;
  for (let depth = 1; to < selector.length && depth; to += 1) {
    if (selector[to] === '(') depth += 1;
    if (selector[to] === ')') depth -= 1;
  }
  return list(selector.slice(from, to - 1))
    .flatMap((part) => open(selector.slice(0, at.index) + part + selector.slice(to)));
};

/** The thing a selector paints: whatever follows its last combinator. */
const subject = (selector) => {
  let depth = 0;
  for (let i = selector.length - 1; i >= 0; i -= 1) {
    if (')]'.includes(selector[i])) depth += 1;
    if ('(['.includes(selector[i])) depth -= 1;
    if (depth === 0 && /[\s>+~]/.test(selector[i])) return selector.slice(i + 1);
  }
  return selector;
};

const takesPaper = (text) => {
  const found = [];
  postcss.parse(text).walkRules((rule) => {
    if (!rule.nodes.some((node) => node.prop === 'background' || node.prop === 'background-color')) return;
    const sheets = list(rule.selector).flatMap(open).map(subject).filter((part) => {
      const worn = part.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
      return SHEET.test(worn) && HELD.test(worn) && !WORD.test(worn) && !part.includes('::');
    });
    if (sheets.length) found.push({ line: rule.source.start.line, sheet: sheets[0] });
  });
  return found;
};

const sheetsIn = (folder) => readdirSync(new URL(`${folder}/`, CSS), { recursive: true })
  .filter((file) => file.endsWith('.css'))
  .map((file) => `${folder}/${file}`);

test('a sheet keeps its paper while it is hovered, held or charged', () => {
  const taken = OUTRANKS_PAPER.flatMap(sheetsIn).flatMap((file) => (
    takesPaper(readFileSync(new URL(file, CSS), 'utf8')).map(({ line, sheet }) => `${file}:${line} ${sheet}`)
  ));
  assert.deepEqual(taken, [], 'draw the reaction over the paper: an edge, a background-image, or an inset shadow');
});

test('the reader can tell a sheet from a word, and an edge from a fill', () => {
  const taken = (css) => takesPaper(css).length;
  assert.equal(taken(':where([data-spw-form="brace"][data-spw-charge]) { background-color: teal }'), 1);
  assert.equal(taken('.note code:hover, [data-spw-semantic-expression]:is(:hover, :focus-visible) { background: teal }'), 1);
  assert.equal(taken(':where(html[data-spw-playing="on"] .spw-frame[data-state~="active"]) { background: linear-gradient(teal, white) }'), 1);
  assert.equal(taken(':where([data-spw-form="brace"][data-spw-charge]) { box-shadow: inset 0 0 0 100vmax teal }'), 0);
  assert.equal(taken('.spw-frame[data-state~="active"] { background-image: linear-gradient(teal, white) }'), 0);
  assert.equal(taken('.spw-frame:hover .spw-chip { background: teal }'), 0);
  assert.equal(taken('a[data-spw-semantic-expression]:hover { background: teal }'), 0);
  assert.equal(taken('.spw-frame:hover::before { background: teal }'), 0);
});
