const get = id => document.getElementById(id);
const status = get('workbench-status');
const editor = get('workbench-text');
const stage = get('canvas-stage');
const canvasStatus = get('canvas-status');
let metadata, modules, access, source, readSourceText = '', selectedToken = -1;
const tokenPageSize = 360;
let tokens = [], tokenButtons = new Map(), pageStart = 0, loaded, frame, ticket = 0, timeout, sourceRequest = 0, readRevision = 0;
let openWonder;
let experiment, drawingReady = false, observationTimer;

function renderExperiment() {
  get('canvas-experiment').hidden = !experiment;
  const table = get('experiment-results');
  const body = table.tBodies[0];
  body.replaceChildren();
  table.hidden = !experiment?.results.size;
  const compared = experiment?.results.size === 2;
  const summary = get('experiment-reading');
  summary.hidden = !compared;
  get('experiment-wonder').hidden = !compared;
  if (compared) {
    const readings = [...experiment.results.values()];
    summary.textContent = readings.some(result => result.reading === 'Complete' && result.unread > 0)
      ? 'A complete source reading can still leave unread regions in Factshift. Trace how the canvas projects the reading into regions.'
      : 'These drawings did not show unread regions alongside a complete reading. The Wonder has other cases to try.';
  }
  if (!experiment) return;
  for (const id of ['block', 'line']) {
    const result = experiment.results.get(id);
    if (!result) continue;
    const row = body.insertRow();
    const label = document.createElement('th');
    label.scope = 'row';
    label.textContent = id === 'block' ? 'Plan block' : 'Layout line';
    row.append(label);
    row.insertCell().textContent = result.reading;
    row.insertCell().textContent = result.nodes;
    const unread = row.insertCell();
    unread.textContent = result.unread;
    if (result.example) {
      const example = document.createElement('small');
      example.textContent = result.example;
      unread.append(example);
    }
  }
}

function state() {
  const ready = Boolean(metadata && editor.value.trim());
  get('canvas-load').disabled = !ready;
  get('canvas-line').disabled = !ready || !tokens[selectedToken] || readSourceText !== editor.value;
  get('canvas-reload').disabled = get('canvas-reset').disabled = !loaded;
  get('workbench-reload-file').disabled = !source?.path || source.imported;
  get('experiment-observe').disabled = !(experiment && loaded?.experiment === experiment
    && drawingReady && !observationTimer);
}

async function initialize() {
  if (metadata) return true;
  if (!access) {
    status.textContent = 'Loading the Workbench reader and local Factshift…';
    access = Promise.all([
      fetch('/workbench.json').then(response => {
        if (!response.ok) throw new Error('Local Workbench unavailable.');
        return response.json();
      }),
      modules ??= Promise.all([
        import('../../public/js/semantic/spw-workbench-reader.js'),
        import('../../public/js/kernel/ecosystem-links.js'),
      ]),
    ]).catch(error => {
      access = modules = undefined;
      throw error;
    });
  }
  try {
    const [info] = await access;
    if (!metadata) {
      metadata = info;
      const select = get('workbench-sample');
      select.append(...info.samples.map(sample => new Option(sample.label, sample.id)));
      get('workbench-paths').append(...info.paths.map(path => new Option(path)));
      get('workbench-build').textContent =
        `Workbench ${info.build.version} · ${info.build.commit.slice(0, 8)} · Factshift ${info.canvas.version} · snapshot ${info.canvas.revision} · canvas reader ${info.canvas.reader.workbench}`;
    }
    status.textContent = '';
    state();
    return true;
  } catch {
    status.textContent = 'Could not start the local Workbench. Reopen this view to retry.';
    return false;
  }
}

function setSource(next) {
  sourceRequest++;
  source = next;
  editor.value = next.text;
  const line = next.experiment && next.text.split(/\r?\n/).find(text => text.trimStart().startsWith(next.experiment + ' = '));
  experiment = line ? { block: next.text, line: line.trim(), results: new Map() } : undefined;
  get('experiment-status').textContent = experiment ? 'Load each input and record its starting drawing.' : '';
  renderExperiment();
  state();
  get('workbench-title').textContent = next.label;
  get('workbench-location').textContent = next.path
    ? next.path + (next.line ? ':' + next.line : '') : '';
  get('workbench-reason').textContent = next.reason || '';
  get('workbench-wonder').hidden = !next.wonder;
  status.textContent = '';
  void read();
}

export async function openWorkbench(next, onWonder) {
  if (onWonder) openWonder = onWonder;
  if (next && !next.loadPath) {
    get('workbench-sample').value = '';
    setSource(next);
  }
  if (!await initialize()) return;
  if (next?.loadPath) {
    get('workbench-path').value = next.path;
    await openFile(next.path, next);
    return;
  }
  if (!source && metadata.samples[0]) {
    get('workbench-sample').value = metadata.samples[0].id;
    setSource(metadata.samples[0]);
  }
}

async function openFile(path, excerpt) {
  if (!path) {
    status.textContent = 'Enter or choose a workspace .spw path.';
    return;
  }
  const request = ++sourceRequest;
  status.textContent = `Reading ${path}…`;
  try {
    const response = await fetch('/workbench-source?' + new URLSearchParams({ path }));
    if (!response.ok) throw new Error('Source unavailable.');
    const text = await response.text();
    if (request !== sourceRequest) return;
    get('workbench-sample').value = '';
    if (excerpt?.line) {
      const lines = text.split(/\r?\n/);
      const start = Math.max(0, excerpt.line - 1);
      const end = lines.findIndex((line, index) => index > start && index < start + 36 && /^\s*\}(?:\[.*\])?\s*$/.test(line));
      setSource({ ...excerpt, text: lines.slice(start, end < 0 ? start + 14 : end + 1).join('\n') });
    } else setSource({ label: path.split('/').at(-1), path, text });
    status.textContent = 'Source loaded. Load it on the canvas when ready.';
  } catch {
    if (request === sourceRequest) status.textContent = 'Could not read that workspace file. Choose a path from the list.';
  }
}

function navigateToken(index, focus = false) {
  const previous = tokenButtons.get(selectedToken);
  if (previous) {
    previous.setAttribute('aria-pressed', 'false');
    previous.tabIndex = -1;
  }
  selectedToken = Math.min(Math.max(index, -1), tokens.length - 1);
  const token = tokens[selectedToken];
  if (token && (selectedToken < pageStart || selectedToken >= pageStart + tokenPageSize)) {
    showTokenPage(Math.floor(selectedToken / tokenPageSize) * tokenPageSize);
  }
  get('workbench-prev').disabled = selectedToken <= 0;
  get('workbench-next').disabled = selectedToken >= tokens.length - 1;
  const line = token ? (source?.line || 1) + token.span.start.line - 1 : null;
  get('workbench-token').textContent = token
    ? `${selectedToken + 1} of ${tokens.length} · ${token.type} · line ${line}, column ${token.span.start.column}`
    : tokens.length ? 'Choose a token or move to the first one.' : '';
  const button = tokenButtons.get(selectedToken);
  if (button) {
    button.setAttribute('aria-pressed', 'true');
    button.tabIndex = 0;
    if (focus) button.focus({ preventScroll: true });
    button.scrollIntoViewIfNeeded?.(false);
  }
  state();
}

function showTokenPage(start) {
  pageStart = start;
  tokenButtons = new Map();
  const fragment = document.createDocumentFragment();
  const text = readSourceText;
  const stop = Math.min(start + tokenPageSize, tokens.length);
  let end = start ? tokens[start].span.start.offset : 0;
  if (start) fragment.append('…\n');
  for (let index = start; index < stop; index++) {
    const token = tokens[index];
    const from = token.span.start.offset;
    const to = token.span.end.offset;
    fragment.append(text.slice(end, from));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spw-token';
    button.classList.add('spw-token-' + token.type.toLowerCase().replace(/[^a-z0-9_-]/g, '-'));
    button.textContent = text.slice(from, to);
    button.title = token.type;
    button.tabIndex = index === start ? 0 : -1;
    button.addEventListener('click', () => navigateToken(index));
    fragment.append(button);
    tokenButtons.set(index, button);
    end = to;
  }
  fragment.append(stop < tokens.length ? '\n…' : text.slice(end));
  get('workbench-highlight').replaceChildren(fragment);
}

function renderTokens(text, result) {
  let end = 0;
  tokens = [];
  for (const token of result.tokens || []) {
    const start = token.span?.start.offset;
    const stop = token.span?.end.offset;
    if (/^(?:EOF|WHITESPACE)$/.test(token.type) || !(start >= end && stop > start && stop <= text.length)) continue;
    tokens.push(token);
    end = stop;
  }
  selectedToken = -1;
  showTokenPage(0);
  navigateToken(-1);
}

async function read() {
  const revision = ++readRevision;
  if (!await initialize() || revision !== readRevision) return;
  const [reader] = await modules;
  const text = editor.value;
  if (text.length > 65_536) {
    get('workbench-reading').textContent = 'This source is over the 65,536 character canvas limit. Read a smaller excerpt.';
    return;
  }
  try {
    const result = reader.parse(text);
    readSourceText = text;
    renderTokens(text, result);
    const complete = result.success && result.completeness?.complete;
    get('workbench-reading').textContent = `${complete ? 'Complete reading' : 'Partial reading'} · ${tokens.length} tokens`;
    const diagnostics = [...(result.errors || []), ...(result.warnings || [])];
    get('workbench-diagnostics').hidden = !diagnostics.length;
    get('workbench-diagnostic-list').replaceChildren(...diagnostics.slice(0, 20).map(entry => {
      const item = document.createElement('li');
      item.textContent = entry.message || String(entry);
      return item;
    }));
  } catch {
    get('workbench-reading').textContent = 'The Workbench reader could not read this source.';
  }
}

async function loadCanvas(text, name, reset = false, trial) {
  if (!text.trim() || !await initialize()) return;
  const [, links] = await modules;
  const carry = links.canvasHref(text, { name });
  if (trial && trial.experiment !== experiment) return;
  if (!carry) {
    canvasStatus.textContent = 'This source is too large to carry. Try one line or a smaller excerpt.';
    return;
  }
  const { search, hash } = new URL(carry);
  const url = new URL(metadata.canvas.origin);
  url.search = search;
  url.hash = hash;
  url.searchParams.set('cloudTicket', String(++ticket));
  if (reset) url.searchParams.set('reset', '1');
  loaded = { text, name, ...trial };
  drawingReady = false;
  clearTimeout(observationTimer);
  observationTimer = undefined;
  if (trial) get('experiment-status').textContent = `Loading ${name.toLowerCase()}…`;
  frame = document.createElement('iframe');
  frame.title = 'Local Factshift canvas · ' + name;
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.src = url.href;
  stage.replaceChildren(frame);
  stage.setAttribute('aria-busy', 'true');
  canvasStatus.textContent = reset ? `Resetting the canvas view · ${name}` : `Loading ${name}…`;
  clearTimeout(timeout);
  timeout = setTimeout(() => {
    stage.setAttribute('aria-busy', 'false');
    canvasStatus.textContent = 'Factshift did not report that the canvas was ready. Try Reload canvas.';
  }, 12_000);
  state();
}

window.addEventListener('message', event => {
  if (event.origin !== metadata?.canvas.origin || event.source !== frame?.contentWindow
    || event.data?.ticket !== String(ticket)) return;
  if (event.data.kind === 'factshift-preview-ready') {
    clearTimeout(timeout);
    drawingReady = true;
    stage.setAttribute('aria-busy', 'false');
    canvasStatus.textContent = `Canvas ready · ${loaded.name}`;
    if (experiment && loaded.experiment === experiment) {
      get('experiment-status').textContent = `${loaded.name} is ready. Record its starting drawing.`;
    }
  } else if (event.data.kind === 'factshift-preview-observation' && observationTimer
      && experiment && loaded.experiment === experiment) {
    clearTimeout(observationTimer);
    observationTimer = undefined;
    const { nodes, unread, example } = event.data;
    if (!Number.isInteger(nodes) || !Number.isInteger(unread) || typeof example !== 'string') return;
    experiment.results.set(loaded.specimen, { nodes, unread, example, reading: loaded.reading });
    get('experiment-status').textContent = experiment.results.size === 2
      ? 'Both drawings recorded. Reload either input to repeat the comparison.'
      : 'Drawing recorded. Load the other input to compare.';
    renderExperiment();
  }
  state();
});

async function loadExperiment(specimen) {
  const current = experiment;
  if (!current || !await initialize()) return;
  const [reader] = await modules;
  if (current !== experiment) return;
  const text = current[specimen];
  const result = reader.parse(text);
  const reading = result.success && result.completeness?.complete ? 'Complete' : 'Partial';
  await loadCanvas(text, specimen === 'block' ? 'Plan block' : 'Layout line', false, {
    experiment: current, specimen, reading,
  });
}

get('experiment-block').addEventListener('click', () => loadExperiment('block'));
get('experiment-line').addEventListener('click', () => loadExperiment('line'));
get('experiment-wonder').addEventListener('click', () => openWonder?.(source.wonder));
get('experiment-observe').addEventListener('click', () => {
  if (!experiment || loaded?.experiment !== experiment || !drawingReady || observationTimer) return;
  get('experiment-status').textContent = 'Reading the current drawing…';
  observationTimer = setTimeout(() => {
    observationTimer = undefined;
    get('experiment-status').textContent = 'The canvas did not return an observation. Try recording again.';
    state();
  }, 3_000);
  frame.contentWindow.postMessage({
    kind: 'factshift-preview-observe', ticket: String(ticket),
  }, metadata.canvas.origin);
  state();
});

get('workbench-sample').addEventListener('change', event => {
  const sample = metadata?.samples.find(item => item.id === event.target.value);
  if (sample) setSource(sample);
});
get('workbench-import').addEventListener('change', async event => {
  const file = event.target.files[0];
  if (!file) return;
  const request = ++sourceRequest;
  if (file.size > 200_000) {
    status.textContent = 'Choose a Spw file under 200 KB.';
    return;
  }
  try {
    const text = await file.text();
    if (request !== sourceRequest) return;
    get('workbench-sample').value = '';
    setSource({ label: file.name, path: file.name, imported: true, text });
  } catch {
    if (request === sourceRequest) status.textContent = 'Could not read that file.';
  }
});
get('workbench-open').addEventListener('click', () => openFile(get('workbench-path').value.trim()));
get('workbench-reload-file').addEventListener('click', () => openFile(source.path));
get('workbench-read').addEventListener('click', read);
get('workbench-wonder').addEventListener('click', () => openWonder?.(source.wonder));
get('workbench-prev').addEventListener('click', () => navigateToken(selectedToken - 1));
get('workbench-next').addEventListener('click', () => navigateToken(selectedToken + 1));
get('workbench-highlight').addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  navigateToken(Math.max(0, selectedToken + (event.key === 'ArrowRight' ? 1 : -1)), true);
});
editor.addEventListener('input', () => {
  sourceRequest++;
  get('workbench-reading').textContent = 'Draft changed. Read Spw to refresh the token view.';
  state();
});
get('canvas-load').addEventListener('click', () => loadCanvas(editor.value, source?.label || 'Draft'));
get('canvas-line').addEventListener('click', () => {
  const line = tokens[selectedToken]?.span.start.line;
  if (line) loadCanvas(editor.value.split(/\r?\n/)[line - 1], `${source?.label || 'Draft'} · line ${(source?.line || 1) + line - 1}`);
});
function reloadCanvas(reset) {
  if (!loaded) return;
  const { text, name, ...trial } = loaded;
  void loadCanvas(text, name, reset, trial.experiment === experiment ? trial : undefined);
}

get('canvas-reload').addEventListener('click', () => reloadCanvas(false));
get('canvas-reset').addEventListener('click', () => reloadCanvas(true));
