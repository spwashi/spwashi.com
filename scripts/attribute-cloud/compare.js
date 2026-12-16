import { spwImpact } from './spw-impact.mjs';
import { occurrenceTrace } from './occurrence-trace.js';
import { align, said, unitsOf } from './spw-units.js';

const get = id => document.getElementById(id);
const el = (tag, text, className) => {
  const node = Object.assign(document.createElement(tag), { textContent: text ?? '' });
  if (className) node.className = className;
  return node;
};
const SIDES = Object.freeze(['First', 'Second']);
const UNIT_LIMIT = 2000;
const KIND_SAYS = Object.freeze({ same: 'same', changed: 'changed', first: 'only in First', second: 'only in Second' });
const sides = SIDES.map((name, index) => ({
  name, path: get(`compare-path-${index}`), rev: get(`compare-rev-${index}`), text: get(`compare-text-${index}`),
  load: get(`compare-load-${index}`), origin: get(`compare-origin-${index}`), from: '',
}));
const unitSelect = get('compare-unit');
const status = get('compare-status');
const list = get('compare-pairs');
const reading = get('compare-reading');
const showSame = get('compare-same');
let pairs = [], chosen = -1, ready, paths = [];

/** Two sources, or many readings: the same comparison at two scales. */
function showScale(many) {
  get('scale-pair').setAttribute('aria-pressed', String(!many));
  get('scale-many').setAttribute('aria-pressed', String(many));
  get('compare-pair-ui').hidden = many;
  get('compare-many-ui').hidden = !many;
  if (many) import('./gather.js').then(({ openGather }) => openGather(paths, comparePair));
}

/** Two readings chosen from many, opened as a pair. */
export function comparePair(a, b) {
  for (const [side, source] of [[sides[0], a], [sides[1], b]]) {
    side.text.value = source.text;
    side.from = source.label;
    side.origin.textContent = source.label;
  }
  unitSelect.value = 'lines';
  showScale(false);
  compare();
  get('compare-reading').scrollIntoView({ block: 'start' });
}

async function loadSide(side) {
  const path = side.path.value.trim(), rev = side.rev.value.trim();
  if (!path) { status.textContent = `${side.name}: name a workspace .spw file.`; return; }
  side.load.disabled = true;
  try {
    const response = await fetch('/spw-at?' + new URLSearchParams({ path, rev }));
    const body = await response.text();
    if (!response.ok) throw Error(body);
    side.text.value = body;
    side.from = `${path} @ ${response.headers.get('X-Spw-Revision') || rev || 'working tree'}`;
    side.origin.textContent = side.from;
    compare();
  } catch (error) {
    status.textContent = `${side.name}: ${error.message || 'could not read that source.'}`;
  } finally { side.load.disabled = false; }
}

function compare() {
  const [a, b] = sides.map(side => side.text.value);
  if (!a.trim() || !b.trim()) {
    pairs = [];
    list.replaceChildren();
    reading.replaceChildren();
    status.textContent = 'Load a file or paste Spw on both sides.';
    return;
  }
  const unit = unitSelect.value;
  const [unitsA, unitsB] = [unitsOf(a, unit), unitsOf(b, unit)];
  if (unitsA.length > UNIT_LIMIT || unitsB.length > UNIT_LIMIT) {
    status.textContent = `Over ${UNIT_LIMIT} ${unit} on a side. Compare by blocks or lines instead.`;
    return;
  }
  pairs = align(unitsA, unitsB);
  const count = kind => pairs.filter(pair => pair.kind === kind).length;
  const noun = count => `${count} ${count === 1 ? unit.replace(/s$/, '') : unit}`;
  status.textContent = `${noun(unitsA.length)} against ${unitsB.length}: ${count('changed')} changed, ${count('same')} same, ${count('first')} only in First, ${count('second')} only in Second.`;
  const first = pairs.findIndex(pair => pair.kind !== 'same');
  chosen = first >= 0 ? first : 0;
  renderList();
  openPair(chosen);
}

function renderList() {
  list.replaceChildren();
  const hidden = showSame.checked ? 0 : pairs.filter(pair => pair.kind === 'same').length;
  showSame.parentElement.lastChild.textContent = ` Show the ${pairs.filter(pair => pair.kind === 'same').length} that match`;
  for (const [index, pair] of pairs.entries()) {
    if (pair.kind === 'same' && !showSame.checked) continue;
    const row = el('button', '', `compare-pair compare-${pair.kind}`);
    row.type = 'button';
    row.setAttribute('aria-current', String(index === chosen));
    const where = pair.kind === 'changed' && pair.a.label !== pair.b.label ? `${pair.a.label} → ${pair.b.label}` : (pair.a ?? pair.b).label;
    row.append(el('span', KIND_SAYS[pair.kind], 'compare-kind'), el('span', where, 'compare-where'));
    for (const unit of [pair.a, pair.b]) if (unit && (pair.kind !== 'same' || unit === pair.a)) row.append(el('code', said(unit.text).slice(0, 90)));
    row.onclick = () => { chosen = index; renderList(); openPair(index); };
    list.append(row);
  }
  if (!list.children.length) list.append(el('p', hidden ? 'Every unit matches. Show them to open one.' : 'Nothing to compare.'));
}

function openPair(index) {
  const pair = pairs[index];
  reading.replaceChildren();
  if (!pair) return;
  const names = sides.map(side => side.from ? `${side.name} · ${side.from}` : side.name);
  if (!pair.a || !pair.b) {
    const side = pair.a ? 0 : 1;
    reading.append(el('h2', `${pair.kind === 'first' ? 'Only in First' : 'Only in Second'} · ${(pair.a ?? pair.b).label}`),
      el('p', `${names[1 - side]} has nothing here.`), el('pre', (pair.a ?? pair.b).text));
    return;
  }
  const impact = spwImpact(pair.a.text, pair.b.text);
  if (impact.skipped) { reading.append(el('p', impact.skipped)); return; }
  reading.append(el('h2', `${KIND_SAYS[pair.kind]} · ${pair.a.label === pair.b.label ? pair.a.label : `${pair.a.label} → ${pair.b.label}`}`),
    occurrenceTrace(impact.sides, undefined, { names, leads: SIDES, project: true }));
}

/** Open the view: the workspace's .spw paths for the pickers, then whatever both sides already hold. */
export function openCompare() {
  ready ??= (async () => {
    for (const [index, side] of sides.entries()) {
      side.load.onclick = () => loadSide(side);
      side.text.oninput = () => { side.from = side.from && !side.from.endsWith(' (edited)') ? side.from + ' (edited)' : side.from || 'pasted'; side.origin.textContent = side.from; };
      side.path.onkeydown = side.rev.onkeydown = event => { if (event.key === 'Enter') loadSide(sides[index]); };
    }
    unitSelect.onchange = compare;
    showSame.onchange = renderList;
    get('compare-run').onclick = compare;
    get('scale-pair').onclick = () => showScale(false);
    get('scale-many').onclick = () => showScale(true);
    try {
      const response = await fetch('/workbench.json');
      if (!response.ok) throw Error();
      ({ paths } = await response.json());
      get('compare-paths').replaceChildren(...paths.map(path => new Option(path)));
    } catch {
      status.textContent = 'Workspace files are unavailable; paste Spw on both sides instead.';
    }
  })();
  return ready;
}
