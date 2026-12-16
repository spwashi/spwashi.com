// The attribute index keeps its place in the address: search, scope, usage, Show limit,
// worker unit and the chosen attribute. Defaults stay out, so a plain visit stays plain.
const FIELDS = [['q', 'query', ''], ['scope', 'focus', 'all'], ['usage', 'usage', ''], ['show', 'limit', '60'], ['unit', 'unit', ''], ['attr', 'selected', '']];

export function readCatalogState(search = '') {
  const params = new URLSearchParams(search);
  if (params.get('view') !== 'catalog') return null;
  return Object.fromEntries(FIELDS.map(([key, field, fallback]) => [field, params.get(key) ?? fallback]));
}

export function writeCatalogState(state = {}) {
  const params = new URLSearchParams({ view: 'catalog' });
  for (const [key, field, fallback] of FIELDS) {
    const value = String(state[field] ?? fallback);
    if (value !== fallback) params.set(key, value);
  }
  return '?' + params;
}

// Arrow keys step through the visible attributes in reading order; Home and End jump to the ends.
export function stepIndex(key, current, count) {
  if (!count) return -1;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
  if (!step) return -1;
  return Math.min(count - 1, Math.max(0, current + step));
}
