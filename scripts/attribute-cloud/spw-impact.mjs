import {
  parse, readContainers, relateContainers, describeContainerRelation,
  containerPathText, SPW_PARSER_BUILD,
} from '../../public/js/semantic/spw-workbench-reader.js';

function inspect(source) {
  const parsed = parse(source, { eventPolicy: 'none' });
  const reading = readContainers(source);
  const counts = new Map();
  const tokens = [];
  const stack = [];
  let next = 0;
  for (const token of parsed.tokens) {
    if (token.type === 'WHITESPACE' || token.type === 'EOF') continue;
    const offset = token.span.start.offset;
    while (next < reading.containers.length && reading.containers[next].pair.open.at <= offset) {
      const container = reading.containers[next++];
      while (stack.length && stack.at(-1).pair.close.at < container.pair.open.at) stack.pop();
      stack.push(container);
    }
    while (stack.length && stack.at(-1).pair.close.at < offset) stack.pop();
    const context = stack.length ? containerPathText(stack.at(-1)) : 'file';
    tokens.push({ type: token.type, value: token.value, start: offset, end: token.span.end.offset, context });
    const key = JSON.stringify([context, token.type, token.value]);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return { reading, counts, tokens, errors: parsed.errors.length, root: parsed.ast?.type ?? 'unavailable' };
}

export function spwImpact(before, after) {
  const reader = SPW_PARSER_BUILD;
  if (Math.max(before.length, after.length) > 100000) return { reader, skipped: 'Source exceeds the 100,000-character interactive limit.' };
  const left = inspect(before);
  const right = inspect(after);
  const relations = relateContainers(left.reading, right.reading);
  const changes = [];
  for (const key of new Set([...left.counts.keys(), ...right.counts.keys()])) {
    const from = left.counts.get(key) ?? 0;
    const to = right.counts.get(key) ?? 0;
    if (from !== to) {
      const [context, type, value] = JSON.parse(key);
      changes.push({ context, type, value, from, to });
    }
  }
  const structural = relations?.filter(r => r.kind !== 'shared').map(describeContainerRelation);
  return {
    reader, sides: [{ source: before, tokens: left.tokens }, { source: after, tokens: right.tokens }], parseRoots: [left.root, right.root], errors: [left.errors, right.errors],
    relations: structural?.slice(0, 40) ?? null, relationCount: structural?.length,
    changes: changes.slice(0, 60), changeCount: changes.length,
  };
}
