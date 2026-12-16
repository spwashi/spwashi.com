import { gather, readingsIn, slotsAcross, stableLine } from './readings.js';

const get = id => document.getElementById(id);
const el = (tag, text, className) => {
  const node = Object.assign(document.createElement(tag), { textContent: text ?? '' });
  if (className) node.className = className;
  return node;
};
const ROWS = 200;
const from = get('gather-from');
const text = get('gather-text');
const folder = get('gather-folder');
const file = get('gather-file');
const limit = get('gather-limit');
const status = get('gather-status');
const list = get('gather-things');
const reading = get('gather-reading');
let things = [], timed = false, chosen = '', toPair;
/** Values a reader settled for a parted slot, by thing and slot: the line then reads with them in. */
const pins = new Map();
const pinKey = (thing, key) => `${thing}\n${key}`;
const clip = (value, size = 90) => value.length > size ? `${value.slice(0, size - 1)}…` : value;

/** Where a reading came from, as its row names it. */
const whereOf = r => r.revision ? `${r.revision} · ${r.date}` : r.source === 'pasted' ? `line ${r.line}` : `${r.source}:${r.line}`;

function showFrom() {
  for (const [id, shown] of [['gather-folder-label', 'folder'], ['gather-file-label', 'history'], ['gather-limit-label', 'history']]) get(id).hidden = from.value !== shown;
  text.hidden = from.value !== 'paste';
  get('gather-text-label').hidden = from.value !== 'paste';
}

async function run() {
  status.textContent = 'Gathering…';
  let readings = [];
  timed = false;
  try {
    if (from.value === 'paste') {
      readings = readingsIn(text.value, { source: 'pasted' });
    } else if (from.value === 'folder') {
      const response = await fetch('/spw-corpus?' + new URLSearchParams({ prefix: folder.value.trim() }));
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      readings = data.files.flatMap(({ path, source }) => readingsIn(source, { source: path }));
      status.dataset.scope = `${data.files.length} of ${data.total} files under ${folder.value.trim() || 'the workspace'}`;
    } else {
      const response = await fetch('/spw-history?' + new URLSearchParams({ path: file.value.trim(), limit: limit.value }));
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      timed = true;
      readings = data.versions.flatMap(version => readingsIn(version.source, {
        source: version.revision, revision: version.revision, date: version.date, message: version.subject,
      }));
      status.dataset.scope = `${data.versions.length} versions of ${data.path}`;
    }
  } catch (error) {
    status.textContent = error.message || 'Could not gather those readings.';
    return;
  }
  // Through time a thing moved when a slot changed between versions; that count ranks it.
  things = gather(readings).map(thing => {
    const slots = slotsAcross(thing.readings, { timed });
    const moved = timed ? slots.reduce((sum, slot) => sum + slot.changes, 0) : 0;
    return { ...thing, slots, moved };
  });
  pins.clear();
  // Through time, the things that moved come first; across sources, the things read most widely.
  if (timed) things.sort((a, b) => b.moved - a.moved || b.sources - a.sources);
  const shared = things.filter(thing => (timed ? thing.moved : thing.readings.length > 1));
  const scope = from.value === 'paste' ? 'the pasted lines' : status.dataset.scope;
  status.textContent = `${readings.length} readings of ${things.length} things in ${scope}; ${shared.length} ${timed ? 'changed' : 'read more than once'}.`;
  chosen = (shared[0] ?? things[0])?.thing ?? '';
  renderList();
  renderThing();
}

function renderList() {
  list.replaceChildren();
  for (const thing of things.slice(0, 300)) {
    const crux = timed ? thing.slots.find(slot => slot.changes) : thing.slots.find(slot => slot.state === 'parted');
    const row = el('button', '', 'compare-pair');
    row.type = 'button';
    row.setAttribute('aria-current', String(thing.thing === chosen));
    const count = timed
      ? `in ${thing.sources} versions${thing.moved ? ` · ${thing.moved} slot ${thing.moved === 1 ? 'change' : 'changes'}` : ''}`
      : `${thing.readings.length} readings${thing.sources > 1 ? ` · ${thing.sources} sources` : ''}`;
    const kind = timed ? (crux ? `moved at ${crux.mark}` : 'held') : crux ? `parts at ${crux.mark}` : thing.readings.length > 1 ? 'agrees' : 'read once';
    row.append(el('span', kind, `compare-kind ${crux ? 'gather-parted' : ''}`),
      el('span', clip(thing.thing, 60), 'compare-where'), el('code', count));
    row.onclick = () => { chosen = thing.thing; renderList(); renderThing(); };
    list.append(row);
  }
  if (things.length > 300) list.append(el('p', `${things.length - 300} more things read once or twice.`));
}

/** What a slot says across readings; each value a parted slot holds can be picked into the line. */
function slotSays(thing, slot) {
  const dd = el('dd');
  if (slot.state === 'agreed') {
    dd.textContent = `agreed: ${clip(slot.shared ? slot.shared.join(', ') : slot.values[0].value, 200)}`;
    return dd;
  }
  const key = pinKey(thing, slot.key);
  dd.append(`${slot.state}: `);
  if (slot.shared) dd.append(`all hold ${clip(slot.shared.join(', ') || 'nothing', 120)}; `);
  for (const { value, count } of slot.values.slice(0, 8)) {
    const pick = el('button', `${clip(value, 60)} ×${count}`, 'gather-pick');
    pick.type = 'button';
    pick.title = value;
    pick.setAttribute('aria-pressed', String(pins.get(key) === value));
    pick.onclick = () => {
      if (pins.get(key) === value) pins.delete(key); else pins.set(key, value);
      renderThing();
    };
    dd.append(pick, ' ');
  }
  if (slot.values.length > 8) dd.append(`${slot.values.length - 8} more`);
  if (slot.filled < slot.readings) dd.append(` · empty in ${slot.readings - slot.filled}`);
  return dd;
}

function renderThing() {
  reading.replaceChildren();
  const thing = things.find(item => item.thing === chosen);
  if (!thing) return;
  const slots = slotsAcross(thing.readings, { timed }).map(slot => ({ ...slot, readings: thing.readings.length }));
  reading.append(el('h2', thing.thing));

  // The line its readings agree on, each parted slot asked unless the reader picked a value for it.
  const picked = slots.filter(slot => pins.has(pinKey(thing.thing, slot.key)));
  const line = stableLine(thing.thing, slots.map(slot => picked.includes(slot)
    ? { ...slot, state: 'agreed', shared: undefined, values: [{ value: pins.get(pinKey(thing.thing, slot.key)), count: 0 }] }
    : slot));
  const stable = el('div', '', 'gather-stable');
  const copy = el('button', 'Copy');
  copy.type = 'button';
  copy.onclick = async () => { try { await navigator.clipboard.writeText(line); copy.textContent = 'Copied'; } catch { copy.textContent = 'Select and copy'; } };
  const parted = slots.filter(slot => slot.state !== 'agreed').length - picked.length;
  stable.append(el('span', picked.length
    ? `What they agree on, with ${picked.length} picked${parted ? `; ? where they still part` : ''}`
    : 'What they agree on, ? where they part'), el('code', line), copy);
  reading.append(stable);

  const summary = el('dl', '', 'gather-slots');
  for (const slot of slots) {
    const row = el('div', '', `gather-${slot.state}`);
    const says = slotSays(thing.thing, slot);
    if (timed && slot.changes !== undefined) {
      says.append(slot.changes ? ` · changed ${slot.changes} ${slot.changes === 1 ? 'time' : 'times'}, holding since ${slot.since.revision} (${slot.since.date})` : ' · never changed');
    }
    row.append(el('dt', slot.mark), says);
    summary.append(row);
  }
  reading.append(summary);

  // Every reading, a slot to a column; a value keeps its shade down the column, so agreement reads as one colour.
  const keys = slots.map(slot => slot.key);
  const table = el('table', '', 'gather-table');
  const head = el('tr');
  head.append(el('th', ''), el('th', timed ? 'Version' : 'Where'), el('th', 'Who'), ...slots.map(slot => {
    const th = el('th', slot.mark);
    if (slot.state !== 'agreed') th.className = 'gather-crux';
    return th;
  }));
  const shade = new Map(keys.map(key => [key, new Map()]));
  const body = el('tbody');
  let previous = '';
  for (const [index, r] of thing.readings.slice(0, ROWS).entries()) {
    const row = el('tr');
    if (timed && r.text === previous) row.className = 'gather-same';
    previous = r.text;
    const pick = el('input');
    pick.type = 'checkbox';
    pick.value = String(index);
    pick.setAttribute('aria-label', `Choose ${whereOf(r)}`);
    const choose = el('td');
    choose.append(pick);
    const where = el('td', whereOf(r));
    if (r.message) where.title = r.message;
    row.append(choose, where, el('td', r.speaker ? `${r.speaker}@` : ''), ...keys.map(key => {
      const value = r[key];
      const cell = el('td', clip(value ?? '', 160));
      if (value?.length > 160) cell.title = value;
      if (value) {
        const shades = shade.get(key);
        if (!shades.has(value)) shades.set(value, shades.size % 6);
        cell.dataset.shade = String(shades.get(value));
      }
      return cell;
    }));
    body.append(row);
  }
  const thead = el('thead');
  thead.append(head);
  table.append(thead, body);
  const wrap = el('div', '', 'gather-table-wrap');
  wrap.append(table);
  const pair = el('button', 'Compare the two chosen');
  pair.type = 'button';
  pair.disabled = true;
  table.onchange = () => {
    const picked = [...table.querySelectorAll('input:checked')];
    pair.disabled = picked.length !== 2;
  };
  pair.onclick = () => {
    const [a, b] = [...table.querySelectorAll('input:checked')].map(input => thing.readings[Number(input.value)]);
    toPair?.({ text: a.text, label: whereOf(a) }, { text: b.text, label: whereOf(b) });
  };
  reading.append(pair, wrap);
  if (thing.readings.length > ROWS) reading.append(el('p', `Showing ${ROWS} of ${thing.readings.length} readings.`));
}

/** Open the view once: the workspace's folders and files for the pickers, and a way back to a pair. */
let ready;
export function openGather(paths, comparePair) {
  toPair = comparePair;
  ready ??= (() => {
    const folders = [...new Set(paths.flatMap(path => {
      const parts = path.split('/').slice(0, -1);
      return parts.map((_, i) => parts.slice(0, i + 1).join('/') + '/').slice(0, 3);
    }))].sort();
    get('gather-folders').replaceChildren(...folders.map(path => new Option(path)));
    from.onchange = showFrom;
    get('gather-run').onclick = run;
    for (const input of [folder, file, limit]) input.onkeydown = event => { if (event.key === 'Enter') run(); };
    showFrom();
  })();
}
