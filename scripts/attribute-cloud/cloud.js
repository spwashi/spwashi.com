import { focuses, scopeEvidence } from './focus.js';
import { investigations } from './investigations.js';
import { openWorkbench } from './workbench.js';
import { openGitView } from './git-view.js';
import { arrange, familySizes, stemOf, usageOf } from './families.js';
import { operatorLens, operatorTypes } from './operator-lens.js';
// The site's own operator colors: chips inside a .spw-source wear them through data-op.
import '../../public/css/components/spw-source.css';
import { readCatalogState, stepIndex, writeCatalogState } from './catalog-url.js';
import { EXPRESSION_ATTRIBUTES, decodeEntities, expressionDigest, joinLabel, readExpression, slotLine } from './expression-lens.js';
(() => {
  const $ = id => document.getElementById(id);
  const labels = {js:'JS / TS', html:'HTML', css:'CSS', spw:'.spw'};
  let files = new Map(), workspaceFiles = new Map(), index = new Map(), selected = '', sourceFilter = 'all';
  let focus = 'all', units = [], preferredUnit = '';
  let currentView = 'start', activeQuestion = '', investigationNotes = {};
  let workspaceStatus = 'Loading workspace sources…';
  let scopedIndex = new Map();
  let evidenceLimit = 24;
  let wonders = [], wonderStatus = 'Loading Wonders…', activeWonder = null, wonderLimit = 24;
  let wonderRevision = 0, wondersDirty = true, workspaceDirty = true;
  let workspaceRevision = 0, workspacePending;
  const kind = path => /\.html$/i.test(path) ? 'html' : /\.css$/i.test(path) ? 'css' : /\.spw$/i.test(path) ? 'spw' : /\.(?:js|mjs|ts)$/i.test(path) ? 'js' : '';
  function names(line) {
    const found = new Set(line.match(/(?:data|aria)-[a-z0-9]+(?:-[a-z0-9]+)*/gi) || []);
    for (const match of line.matchAll(/\bdataset\s*(?:\?\.|\.)\s*([a-z][A-Za-z0-9]*)/g)) found.add('data-' + match[1].replace(/[A-Z]/g, c => '-' + c.toLowerCase()));
    return found;
  }
  async function load(list, replace) {
    if (replace) files = new Map();
    for (const file of list) {
      const path = file.webkitRelativePath || file.name;
      if (!kind(path) || /(?:^|\/)(?:node_modules|dist|\.git|_workbench|bundles)\//.test(path) || file.size > 2000000) continue;
      files.set(path, await file.text());
    }
    rebuild();
  }
  const lenses = new Map();
  const lensOf = name => {
    if (!lenses.has(name)) lenses.set(name, operatorLens(index.get(name)));
    return lenses.get(name);
  };
  function operatorChip(operator, count) {
    const chip = element('span', undefined, 'op-chip spw-role-operator');
    chip.dataset.op = operator.type;
    chip.title = `${operator.label}: ${operator.interaction}`;
    chip.append(element('b', operator.prefix), ` ${operator.label}`);
    if (count !== undefined) chip.append(element('small', ` ×${count.toLocaleString()}`));
    return chip;
  }
  function updateOperatorOptions() {
    const select = $('operator');
    const previous = select.value;
    const present = new Set();
    for (const name of index.keys()) for (const { operator } of lensOf(name) || []) present.add(operator.type);
    select.replaceChildren(new Option('Any values', ''), new Option('Values name an operator', '*'),
      ...operatorTypes.filter(operator => present.has(operator.type))
        .map(operator => new Option(`${operator.prefix} ${operator.label}`, operator.type)));
    if ([...select.options].some(option => option.value === previous)) select.value = previous;
  }
  function rebuild() {
    index = new Map();
    lenses.clear();
    const sources = new Map([...workspaceFiles, ...files]);
    for (const [path, source] of sources) {
      if (Array.isArray(source)) {
        for (const item of source) {
          if (!index.has(item.name)) index.set(item.name, []);
          index.get(item.name).push(item);
        }
        continue;
      }
      source.split(/\r?\n/).forEach((line, i) => {
        for (const name of names(line)) {
          const key = name.toLowerCase();
          if (!index.has(key)) index.set(key, []);
          const type = kind(path);
          index.get(key).push({
            path, line: i + 1, text: line.trim(), kind: type,
            syntax: 'text match', ...evidence(key, line, type),
          });
        }
      });
    }
    workspaceStatus = '';
    updateOperatorOptions();
    render();
  }
  async function refreshWorkspace() {
    if (workspacePending) return workspacePending;
    workspaceDirty = false;
    const revision = ++workspaceRevision;
    workspaceStatus = 'Reading workspace sources…';
    render();
    workspacePending = (async () => {
      try {
        const response = await fetch('/workspace.json');
        if (!response.ok) throw new Error('Workspace unavailable.');
        const sources = await response.json();
        if (revision !== workspaceRevision) return;
        workspaceFiles = new Map(sources.files);
        units = sources.units;
        updateWorkerOptions();
        rebuild();
      } catch {
        workspaceStatus = 'Workspace load failed. Reopen this view to retry or import files below.';
        workspaceDirty = true;
        render();
      } finally {
        workspacePending = undefined;
      }
    })();
    return workspacePending;
  }

  if (import.meta.hot) {
    let workspaceTimer, wonderTimer;
    import.meta.hot.on('cloud:workspace-change', () => {
      workspaceDirty = true;
      if (currentView !== 'catalog') return;
      clearTimeout(workspaceTimer);
      workspaceTimer = setTimeout(async () => {
        if (workspacePending) await workspacePending;
        if (workspaceDirty && currentView === 'catalog') await refreshWorkspace();
      }, 150);
    });
    import.meta.hot.on('cloud:review-change', () => {
      if (currentView === 'investigation') refreshInvestigations();
    });
    import.meta.hot.on('cloud:wonders-change', () => {
      wondersDirty = true;
      if (!['investigation', 'wonders'].includes(currentView)) return;
      clearTimeout(wonderTimer);
      wonderTimer = setTimeout(refreshWonders, 150);
    });
  }
  function evidence(name, line, type) {
    const property = name.startsWith('data-') ? name.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase()) : '__no_dataset__';
    const token = type === 'js' ? `(?:${name}|${property})` : name;
    // A value runs to its own closing quote, so `model[\x60a b\x60]` inside "…" stays whole.
    const assignment = new RegExp(`\\b${token}\\b\\s*(?:[~|^$*]?=\\s*(?!=|>)|["']\\s*,\\s*)\\s*(["'\x60])((?:(?!\\1).)*)\\1`);
    const raw = type === 'spw' ? undefined : line.match(assignment)?.[2];
    const value = type === 'html' && raw !== undefined ? decodeEntities(raw) : raw;
    if (type === 'html' && name === 'data-spw-semantic-expression') {
      const operator = line.match(/\bdata-spw-operator\s*=\s*(["'])((?:(?!\1).)*)\1/)?.[2];
      if (operator) return { value, write: false, operator: decodeEntities(operator) };
    }
    const write = type === 'js' && new RegExp(
      `\\bdataset\\s*\\.\\s*${property}\\b\\s*(?:\\?\\?=|\\|\\|=|&&=|=(?!=|>))|\\bdelete\\s+[^;]*\\bdataset\\.${property}\\b|\\b(?:setAttribute|toggleAttribute|removeAttribute)\\s*\\(\\s*["']${name}["']`
    ).test(line);
    return { value, write };
  }
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function updateWorkerOptions() {
    const select = $('unit');
    const previous = preferredUnit || select.value;
    preferredUnit = '';
    select.replaceChildren(new Option('All units and shared kit', ''), ...units.map(unit =>
      new Option(unit.hosts.join(', ') || unit.id, unit.id)));
    if (units.some(unit => unit.id === previous)) select.value = previous;
  }

  const focusSelect = $('focus');
  for (const [id, item] of Object.entries(focuses)) {
    focusSelect.add(new Option(item.label, id));
  }
  focusSelect.addEventListener('change', () => {
    focus = focusSelect.value;
    selected = '';
    sourceFilter = 'all';
    recordCatalog(true);
    render();
  });

  function catalogState() {
    return {
      query: $('search').value.trim(), focus, usage: $('usage').value, limit: $('limit').value,
      unit: preferredUnit || $('unit').value, selected,
    };
  }
  function applyCatalogState(state) {
    $('search').value = state.query;
    focus = Object.hasOwn(focuses, state.focus) ? state.focus : 'all';
    focusSelect.value = focus;
    $('usage').value = [...$('usage').options].some(option => option.value === state.usage) ? state.usage : '';
    $('limit').value = [...$('limit').options].some(option => option.value === state.limit) ? state.limit : '60';
    // Units arrive with the workspace, so the wanted unit waits in preferredUnit until then.
    preferredUnit = state.unit;
    if ([...$('unit').options].some(option => option.value === state.unit)) $('unit').value = state.unit;
    selected = state.selected;
    // As a click would: writes first where there are any; details() falls back to all.
    sourceFilter = state.selected ? 'write' : 'all';
    evidenceLimit = 24;
  }
  // Choosing an attribute or a scope is a step Back returns to; typing and filters only revise the current step.
  function recordCatalog(push = false) {
    if (currentView !== 'catalog') return;
    const state = catalogState();
    const url = writeCatalogState(state) + location.hash;
    if (!push && url === location.search + location.hash) return;
    history[push ? 'pushState' : 'replaceState']({ view: 'catalog', catalog: state }, '', url);
  }

  const startingCatalog = readCatalogState(location.search);
  history.replaceState(startingCatalog ? { view: 'catalog', catalog: startingCatalog } : { view: 'start' }, '');
  $('arc-back').addEventListener('click', () => history.back());
  window.addEventListener('popstate', event => {
    const view = event.state?.view || 'start';
    if (view === 'investigation' && event.state?.question) {
      activeQuestion = event.state.question;
      renderInvestigation(activeQuestion);
    }
    const returning = view === 'catalog' && currentView === 'catalog';
    if (view === 'catalog' && event.state?.catalog) applyCatalogState(event.state.catalog);
    if (returning) {
      render();
      $('cloud').querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    } else showView(view, false);
  });

  function showView(view, record = true) {
    if (record && view !== currentView) {
      if (view === 'catalog') {
        const state = catalogState();
        history.pushState({ view, catalog: state }, '', writeCatalogState(state));
      } else history.pushState({ view, question: activeQuestion }, '', location.pathname);
    }
    currentView = view;
    $('arc-back').hidden = view === 'start';
    for (const id of ['start', 'investigation', 'workbench', 'wonders', 'changes', 'catalog', 'compare']) $(id).hidden = id !== view;
    $('view-location').textContent = {
      start: '', investigation: 'Investigation', workbench: 'Spw reader → Factshift',
      wonders: 'Wonder → probe', changes: 'Git → changed files', catalog: 'Attribute → source evidence',
      compare: 'Spw → side by side',
    }[view];
    if (view === 'catalog') {
      if (workspaceDirty) void refreshWorkspace();
      else render();
    }
    if (['investigation', 'wonders'].includes(view) && wondersDirty) void refreshWonders();
    const heading = $(view).querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  async function refreshInvestigations() {
    try {
      const response = await fetch('/investigations.json');
      if (!response.ok) throw new Error('Investigation references unavailable.');
      investigationNotes = await response.json();
      if (currentView === 'investigation') renderInvestigation(activeQuestion);
    } catch {
      // The curated questions, probes, and file references still work.
    }
  }

  function action(label, run, className) {
    const button = element('button', label, className);
    button.type = 'button';
    button.addEventListener('click', run);
    return button;
  }

  let sourceRequest = 0;
  async function readSource(path, line) {
    const request = ++sourceRequest;
    const dialog = $('source-dialog');
    const lines = $('source-lines');
    $('source-title').textContent = line ? `${path}:${line}` : path;
    lines.textContent = 'Loading source…';
    if (!dialog.open) dialog.showModal();
    try {
      const response = await fetch('/review-source?' + new URLSearchParams({ path }));
      if (!response.ok) throw new Error('Could not open this source.');
      const source = await response.text();
      if (request !== sourceRequest) return;
      if (!line) {
        lines.textContent = source;
      } else {
        const rows = source.split(/\r?\n/);
        const start = Math.max(0, line - 9);
        lines.textContent = rows.slice(start, line + 8)
          .map((row, offset) => `${start + offset + 1 === line ? '›' : ' '} ${start + offset + 1}  ${row}`).join('\n');
      }
      lines.scrollTop = 0;
    } catch {
      if (request === sourceRequest) lines.textContent = 'Source unavailable in this checkout.';
    }
  }

  async function refreshWonders() {
    wondersDirty = false;
    const revision = ++wonderRevision;
    try {
      const response = await fetch('/wonders.json');
      if (!response.ok) throw new Error('Wonder harvest unavailable.');
      const rows = await response.json();
      if (revision !== wonderRevision) return;
      activeWonder = activeWonder && rows.find(row => row.id === activeWonder.id && row.file === activeWonder.file);
      wonders = rows;
      wonderStatus = '';
    } catch {
      if (revision !== wonderRevision) return;
      wonderStatus = 'Could not load the Wonder harvest.';
      wondersDirty = true;
    }
    if (currentView === 'wonders') renderWonders();
    if (currentView === 'investigation') renderRelatedWonders(activeQuestion);
  }

  function wonderButton(wonder, onSelect) {
    const button = action(undefined, onSelect, 'wonder-choice');
    button.append(element('strong', wonder.question));
    const probes = wonder.probes.length;
    button.append(element('small', `${wonder.lifecycle} · ${probes ? probes + (probes === 1 ? ' probe' : ' probes') : 'no probe'}`));
    return button;
  }

  function renderRelatedWonders(id) {
    const host = $('related-wonders');
    const item = investigations[id];
    const related = wonders.filter(wonder => focuses[id].paths.test(wonder.file) || wonder.file === item.plan)
      .sort((a, b) => Number(b.file === item.plan) - Number(a.file === item.plan));
    host.replaceChildren();
    host.hidden = related.length === 0;
    if (!related.length) return;
    host.append(element('h2', 'Related Wonders'));
    const list = element('div', undefined, 'related-wonders');
    for (const wonder of related.filter(row => ['open', 'probed'].includes(row.lifecycle)).slice(0, 3)) {
      list.append(wonderButton(wonder, () => {
        $('wonder-search').value = wonder.id;
        $('wonder-stage').value = '';
        $('probe-filter').value = '';
        activeWonder = wonder;
        showView('wonders');
        renderWonders();
        $('wonder-reading').querySelector('h2')?.focus();
      }));
    }
    if (!list.childElementCount) {
      host.hidden = true;
      return;
    }
    host.append(list);
  }

  function renderWonderReading() {
    const panel = $('wonder-reading');
    panel.replaceChildren();
    if (!activeWonder) {
      panel.append(element('p', 'Choose a Wonder to read its probes.'));
      return;
    }
    const wonder = activeWonder;
    const heading = element('h2', wonder.question);
    heading.tabIndex = -1;
    panel.append(heading, element('p', wonder.probed ? `${wonder.lifecycle} · last recorded probe ${wonder.probed}` : wonder.lifecycle));
    for (const [label, value] of [
      ['Tension', wonder.tension], ['Hypothesis', wonder.hypothesis], ['Expected result', wonder.expect],
    ]) {
      if (value) panel.append(element('h3', label), element('p', value));
    }
    panel.append(element('h3', wonder.probes.length === 1 ? 'Probe' : 'Probes'));
    if (!wonder.probes.length) panel.append(element('p', 'No probe recorded.'));
    for (const { kind, safe, probe, held } of wonder.probes) {
      const block = element('article', undefined, 'probe');
      block.append(element('small', kind === 'read' ? 'Reading' : safe ? 'Runnable in the Wonder CLI' : `Command held by the Wonder CLI · ${held}`));
      block.append(element(kind === 'read' ? 'p' : 'code', probe));
      panel.append(block);
    }
    const outcome = wonder.retired || wonder.answer;
    if (outcome) panel.append(element('h3', wonder.retired ? 'Retired because' : 'Recorded answer'), element('p', outcome));
    panel.append(action('Read Wonder in Workbench', () => showWorkbench({
      label: wonder.question, path: wonder.file, line: wonder.line, loadPath: true,
    })));
    panel.append(action(`Read source · ${wonder.file}:${wonder.line}`, () => readSource(wonder.file, wonder.line), 'file-link'));
  }

  function renderWonders() {
    const query = $('wonder-search').value.trim().toLowerCase();
    const stage = $('wonder-stage').value;
    const probeFilter = $('probe-filter').value;
    const results = wonders.filter(wonder =>
      (!stage || wonder.lifecycle === stage)
      && (!query || [wonder.question, wonder.id, wonder.file].some(text => text.toLowerCase().includes(query)))
      && (!probeFilter || (probeFilter === 'missing' ? !wonder.probes.length :
        wonder.probes.some(probe => probeFilter === 'read' ? probe.kind === 'read' : probe.safe))));
    $('wonder-status').textContent = wonderStatus || `${results.length} of ${wonders.length} Wonders`;
    if (activeWonder && !results.includes(activeWonder)) activeWonder = null;
    if (!activeWonder && query) activeWonder = results.find(wonder => wonder.id.toLowerCase() === query);
    const list = $('wonder-list');
    list.replaceChildren();
    for (const wonder of results.slice(0, wonderLimit)) {
      const button = wonderButton(wonder, () => {
        activeWonder = wonder;
        list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        renderWonderReading();
        if (matchMedia('(max-width: 750px)').matches) $('wonder-reading').querySelector('h2')?.focus();
      });
      button.setAttribute('aria-pressed', String(wonder === activeWonder));
      list.append(button);
    }
    if (results.length > wonderLimit) list.append(action('Show more', () => {
      const firstNew = wonderLimit;
      wonderLimit += 24;
      renderWonders();
      list.children[firstNew]?.focus();
    }));
    if (!results.length && !wonderStatus) list.append(element('p', 'No Wonders match these filters.'));
    renderWonderReading();
  }

  function searchWonders(query) {
    $('wonder-search').value = query;
    $('wonder-stage').value = '';
    $('probe-filter').value = '';
    activeWonder = wonders.find(wonder => wonder.id === query);
    wonderLimit = 24;
    showView('wonders');
    renderWonders();
  }

  function showWorkbench(next) {
    showView('workbench');
    void openWorkbench(next, searchWonders);
  }

  function showChanges(commit) {
    showView('changes');
    void openGitView(commit, next => showWorkbench(next));
  }

  function inspectQuestion(id, item) {
    focus = id;
    focusSelect.value = id;
    $('search').value = '';
    selected = item.attribute || '';
    sourceFilter = item.attribute ? 'write' : 'all';
    if (item.unit) {
      preferredUnit = item.unit;
      if (units.some(unit => unit.id === item.unit)) $('unit').value = item.unit;
    }
    showView('catalog');
    render();
  }

  function renderInvestigation(id) {
    const item = investigations[id];
    const notes = investigationNotes[id] || {};
    const view = $('investigation');
    const intro = element('header', undefined, 'intro');
    intro.append(element('p', item.perspective, 'perspective'), element('h1', item.question), element('p', item.intent));
    const review = element('section', undefined, 'review-grid');
    const history = element('div');
    history.append(element('h2', 'What changed'), element('p', notes.commit || 'Historical reference'),
      action(`Review commit ${item.change} →`, () => showChanges(item.change)));
    const probe = element('div');
    probe.append(element('h2', 'What to check'), element('p', item.probe));
    review.append(history, probe);

    const sources = element('section');
    sources.append(element('h2', 'Follow the evidence'));
    const list = element('ul', undefined, 'source-list');
    for (const [label, path] of item.sources) {
      const row = element('li');
      row.append(action(label, () => readSource(path)), element('small', path));
      list.append(row);
    }
    sources.append(list, action('Inspect attribute evidence', () => inspectQuestion(id, item), 'primary'));

    const comparison = element('section');
    comparison.id = 'structure-comparison';
    comparison.append(element('h2', 'Compare structures'), element('p', item.difference));
    const pair = element('div', undefined, 'comparison');
    for (const [title, expression, href] of [
      [notes.planExpression ? 'Plan expression' : 'Plan reading', notes.planned || item.planned, notes.plannedHref],
      ['Implementation reading', item.observed, notes.observedHref],
    ]) {
      const card = element('article');
      card.append(element('h3', title), element('code', expression));
      card.append(action('Read in Workbench', () => showWorkbench({
        label: `${focuses[id].label} · ${title.toLowerCase()}`, text: expression,
        reason: item.difference, wonder: id === 'workers' ? 'wonder_factshift_frames_channels' : id,
      })));
      if (href) {
        const link = element('a', 'Open in Factshift ↗');
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.setAttribute('aria-label', `Open ${title.toLowerCase()} in Factshift in a new tab`);
        card.append(' ', link);
      }
      pair.append(card);
    }
    comparison.append(pair);
    if (notes.slots?.some(slots => Object.keys(slots).length)) {
      const [plannedSlots, implementedSlots] = notes.slots;
      const disclosure = element('details');
      disclosure.append(element('summary', 'Compare parsed slots'));
      const table = element('table');
      const header = table.createTHead().insertRow();
      for (const title of ['Slot', 'Plan', 'Implementation']) {
        const cell = element('th', title);
        cell.scope = 'col';
        header.append(cell);
      }
      const body = table.createTBody();
      for (const name of new Set([...Object.keys(plannedSlots), ...Object.keys(implementedSlots)])) {
        const row = body.insertRow();
        const cell = element('th', name);
        cell.scope = 'row';
        row.append(cell);
        for (const slots of notes.slots) row.insertCell().append(element('code', slots[name] || '—'));
      }
      disclosure.append(table);
      comparison.append(disclosure);
    }
    const plan = element('details');
    plan.append(element('summary', 'Read the plan reference'));
    if (notes.review) plan.append(element('p', notes.review));
    if (notes.field) plan.append(element('p', `${notes.field.name} = ${notes.field.raw}`, 'plan-field'));
    plan.append(action(item.plan, () => readSource(item.plan, notes.field?.line), 'file-link'));
    comparison.append(plan);
    const related = element('section');
    related.id = 'related-wonders';
    const sections = id === 'workers' ? [comparison, related, sources] : [sources, related, comparison];
    view.replaceChildren(action('← All questions', () => showView('start')), intro, review, ...sections);
    renderRelatedWonders(id);
  }

  for (const [id, item] of Object.entries(investigations)) {
    const button = action(undefined, () => {
      activeQuestion = id;
      renderInvestigation(id);
      showView('investigation');
      void refreshInvestigations();
    }, 'question');
    button.append(element('small', focuses[id].label, 'perspective'),
      element('strong', item.question), element('span', item.perspective, 'question-audience'),
      element('span', 'Investigate →', 'question-action'));
    $('questions').append(button);
  }

  const carry = $('carry-report');
  $('carry-open').addEventListener('click', () => {
    showChanges('bf377b269');
    carry.open = true;
    carry.querySelector('summary').focus();
  });
  carry.addEventListener('toggle', async () => {
    if (!carry.open || carry.dataset.loaded) return;
    carry.dataset.loaded = 'pending';
    const body = $('carry-content');
    body.textContent = 'Reading the carry and app commits…';
    try {
      const response = await fetch('/factshift-carry.json');
      if (!response.ok) throw new Error();
      const report = await response.json();
      body.replaceChildren(
        element('h3', 'Reader used by app ' + report.app),
        element('p', report.reader + ' · Workbench ' + report.workbench.slice(0, 12)),
        element('small', report.releasePath + ' at ' + report.app),
        element('p', 'Runtime pin ' + report.runtime.slice(0, 12) + ' · reader checksum ' + (report.digestMatches ? 'verified' : 'differs from release')),
        element('p', 'Carry manifest ' + (report.manifestMatches ? 'agrees' : 'differs') + ' · ' + report.declared.release + ' at ' + report.declared.workbench),
        element('small', report.manifestPath + ' at ' + report.commit.slice(0, 9)),
        element('h3', 'Replay the carried canvas'),
        element('p', 'From the site repository, serve the assets recorded in the carry commit.'),
        element('pre', report.reproduce),
      );
      const replay = element('a', 'Open the repeated-rice example');
      replay.href = 'http://127.0.0.1:4181/?spw=' + encodeURIComponent('pantry{rice, oats, rice, *seed}');
      body.append(replay, element('p', 'Select each rice node and open Source trace. The first should show args[1].args[0] and the second args[1].args[2].'));
      carry.dataset.loaded = 'yes';
    } catch {
      delete carry.dataset.loaded;
      body.textContent = 'Could not read the carry or its app checkout. Reopen this report to retry.';
    }
  });
  $('changes-tab').addEventListener('click', () => showChanges());
  $('compare-tab').addEventListener('click', async () => {
    showView('compare');
    await (await import('./compare.js')).openCompare();
  });
  $('workbench-tab').addEventListener('click', () => showWorkbench());
  $('wonder-tab').addEventListener('click', () => {
    showView('wonders');
    renderWonders();
  });
  for (const [id, event] of [['wonder-search', 'input'], ['wonder-stage', 'change'], ['probe-filter', 'change']]) {
    $(id).addEventListener(event, () => {
      wonderLimit = 24;
      renderWonders();
    });
  }
  $('catalog-tab').addEventListener('click', () => showView('catalog'));

  function render() {
    const query = $('search').value.trim().toLowerCase();
    const view = focuses[focus];
    const unit = focus === 'workers' ? units.find(item => item.id === $('unit').value) : undefined;
    $('focus-title').textContent = view.label;
    $('scope-description').textContent = view.description;
    $('worker-controls').hidden = focus !== 'workers';
    $('worker-summary').textContent = unit
      ? [unit.dir, unit.tier && `Serving tier: ${unit.tier}`, unit.script?.length && `Script exceptions: ${unit.script.join(', ')}`].filter(Boolean).join(' · ')
      : `${units.length} units in the local cluster inventory`;
    $('worker-next').textContent = unit?.next || 'The local check reads worker configs, carries, and tests.';
    scopedIndex = new Map([...index].map(([name, refs]) => [name, scopeEvidence(refs, focus, unit)]).filter(([, refs]) => refs.length));
    const usageFilter = $('usage').value;
    const operatorFilter = $('operator').value;
    const carries = name => {
      if (!operatorFilter) return true;
      const lens = lensOf(name);
      return Boolean(lens) && (operatorFilter === '*' || lens.some(({ operator }) => operator.type === operatorFilter));
    };
    // Usage counts the whole workspace: a focus can leave out the file that sets what it reads.
    const matches = [...scopedIndex].filter(([name]) => name.includes(query) && (!usageFilter || usageOf(index.get(name)) === usageFilter) && carries(name))
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
    const max = Number($('limit').value);
    const entries = matches.slice(0, max);
    if (selected && !entries.some(([name]) => name === selected)) {
      const current = matches.find(([name]) => name === selected);
      if (current) entries.splice(max - 1, 1, current);
      else if (!workspaceStatus) selected = '';
    }
    const operatorLabel = operatorTypes.find(operator => operator.type === operatorFilter)?.label;
    const operatorNote = operatorFilter === '*' ? ' whose values name an operator'
      : operatorLabel ? ` whose values name the ${operatorLabel} operator` : '';
    const usageNote = ({ unset: ' with no setter found', unread: ' with no reader found' }[usageFilter] || '') + operatorNote;
    $('status').textContent = workspaceStatus || `${entries.length} shown · ${matches.length}${usageNote} of ${scopedIndex.size} attributes in this focus · ${index.size} workspace total`;
    const sizes = familySizes(scopedIndex.keys());
    const heaviest = Math.max(1, ...entries.map(([, refs]) => refs.length));
    const cloud = $('cloud');
    cloud.replaceChildren();
    if (!selected && entries.length) {
      selected = entries[0][0];
      sourceFilter = entries[0][1].some(ref => ref.write) ? 'write' : 'all';
      evidenceLimit = 24;
    }
    if (!entries.length) cloud.append(element('p', workspaceStatus || (usageFilter || operatorFilter
      ? 'No attribute in this scope matches those filters.' : 'No matching attribute evidence in this scope.')));
    // A family heading belongs to the scope, not to the screen: an attribute keeps its family
    // whatever the search or Show limit leaves visible.
    for (const [family, group] of arrange(entries, sizes)) {
      let parent = cloud;
      if (family) {
        const section = element('section', undefined, 'family');
        parent = element('div', undefined, 'members');
        const heading = element('h3');
        const word = family.slice(stemOf(family).length);
        heading.append(element('span', stemOf(family), 'stem'), word ? word + '-' : '');
        const total = sizes.get(family);
        if (group.length < total) heading.append(element('small', ` ${group.length} of ${total} shown`));
        section.append(heading, parent);
        cloud.append(section);
      }
      for (const [name, refs] of group) {
        const button = action(undefined, () => {
          cloud.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
          button.setAttribute('aria-pressed', 'true');
          selected = name;
          evidenceLimit = 24;
          sourceFilter = refs.some(ref => ref.write) ? 'write' : 'all';
          recordCatalog(true);
          details();
          if (matchMedia('(max-width: 750px)').matches) {
            $('details').scrollIntoView({ block: 'start' });
            $('details').querySelector('h2')?.focus({ preventScroll: true });
          }
        }, 'member');
        button.setAttribute('aria-pressed', String(name === selected));
        const label = element('strong');
        label.append(element('span', stemOf(name), 'stem'), name.slice(stemOf(name).length));
        button.append(label);
        const composition = element('span', undefined, 'composition');
        composition.setAttribute('aria-hidden', 'true');
        // Bar length is use on a log scale against the busiest visible attribute; colours are file kinds.
        composition.style.inlineSize = `${Math.max(8, 100 * Math.log1p(refs.length) / Math.log1p(heaviest))}%`;
        const marks = element('span', undefined, 'marks');
        for (const [type, label] of Object.entries(labels)) {
          const count = refs.filter(ref => ref.kind === type).length;
          if (!count) continue;
          const segment = element('span', undefined, type);
          segment.style.flexGrow = count;
          composition.append(segment);
          marks.append(element('span', `${label} ${count.toLocaleString()}`, type));
        }
        button.append(composition, marks);
        const lens = lensOf(name);
        if (lens) {
          const sigils = element('span', undefined, 'op-sigils spw-source');
          sigils.setAttribute('aria-label', 'Values name ' + lens.map(({ operator }) => operator.label).join(', '));
          for (const { operator } of lens.slice(0, 6)) {
            const sigil = element('span', operator.prefix, 'spw-role-operator');
            sigil.dataset.op = operator.type;
            sigils.append(sigil);
          }
          button.append(sigils);
        }
        const usage = usageOf(index.get(name));
        if (usage) button.append(element('span', usage === 'unset' ? 'no setter found' : 'no reader found', 'usage-flag'));
        parent.append(button);
      }
    }
    details();
    recordCatalog();
  }
  function details() {
    const box = $('details');
    box.replaceChildren();
    box.scrollTop = 0;
    const refs = scopedIndex.get(selected);
    if (!refs) {
      box.textContent = 'Choose an attribute to see where it appears and what writes it.';
      return;
    }
    const writes = refs.filter(ref => ref.write);
    const header = element('header');
    const title = element('h2', selected);
    title.tabIndex = -1;
    header.append(action('↑ Back to attributes', () => {
      $('cloud').querySelector('[aria-pressed="true"]')?.focus();
    }, 'back-to-attributes'), title);
    header.append(element('p', `${refs.length.toLocaleString()} references across ${new Set(refs.map(ref => ref.path)).size} files · ${writes.length} likely write sites`));
    const usage = usageOf(index.get(selected) || refs);
    if (usage) header.append(element('p', usage === 'unset'
      ? 'No setter found: CSS or scripts read it, but no markup carries it and no script sets it by name. A name built at run time would not show here.'
      : 'No reader found: markup or scripts set it, but no CSS selector or script looks for it by name. A name built at run time would not show here.', 'usage-note'));
    const lens = lensOf(selected);
    if (lens) {
      const chips = element('p', undefined, 'op-chips spw-source');
      chips.append(element('span', 'Values name these operators · ', 'op-chips-label'));
      for (const { operator, count } of lens) chips.append(operatorChip(operator, count));
      header.append(chips);
    }
    // Expressions are read as Spw, slot by slot; any other value is counted as it is written.
    const expressive = EXPRESSION_ATTRIBUTES.includes(selected);
    const digest = expressive ? expressionDigest(refs) : null;
    const flagged = new Set(digest ? digest.flagged.map(({ ref }) => ref) : []);
    if (digest?.count) {
      const summary = element('div', undefined, 'expression-digest spw-source');
      summary.append(element('p', `${digest.count.toLocaleString()} expressions · ${digest.opened.toLocaleString()} open with an operator · `
        + digest.joins.map(([join, count]) => `${count.toLocaleString()} ${joinLabel(join)}`).join(' · ')));
      if (digest.operators.length) {
        const chips = element('p', undefined, 'op-chips');
        chips.append(element('span', 'Opening operators · ', 'op-chips-label'));
        for (const { operator, count } of digest.operators) chips.append(operatorChip(operator, count));
        summary.append(chips);
      }
      summary.append(element('p', digest.flagged.length
        ? `${digest.flagged.length.toLocaleString()} to check against the authoring rules: dots that may not be field access, names that glue a clause, or an opening sigil that differs from the element's operator. Choose "To check" to see them.`
        : 'Every expression keeps to the authoring rules this view knows: dots for field access, short names, and an opening sigil that matches the element.', 'usage-note'));
      header.append(summary);
    } else {
      const values = new Map();
      for (const { value } of refs) {
        if (value !== undefined && value.length <= 80) values.set(value, (values.get(value) || 0) + 1);
      }
      if (values.size) {
        const top = [...values].sort((a, b) => b[1] - a[1]).slice(0, 6);
        header.append(element('p', 'Most common values · ' + top.map(([value, count]) => `${JSON.stringify(value)} ×${count}`).join(' · ')));
      }
    }
    const filters = element('div', undefined, 'evidence-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Source evidence');
    const options = [['write', 'Writes', writes.length], ['all', 'All', refs.length]];
    if (flagged.size) options.push(['check', 'To check', flagged.size]);
    for (const [type, label] of Object.entries(labels)) options.push([type, label, refs.filter(ref => ref.kind === type).length]);
    if (!options.some(([type, , count]) => type === sourceFilter && count)) sourceFilter = 'all';
    for (const [type, label, count] of options) {
      if (!count) continue;
      const button = action(`${label} ${count.toLocaleString()}`, () => {
        sourceFilter = type;
        evidenceLimit = 24;
        details();
        box.querySelector('[aria-pressed="true"]')?.focus();
      });
      button.setAttribute('aria-pressed', String(type === sourceFilter));
      filters.append(button);
    }
    header.append(filters);
    box.append(header);
    const visible = refs.filter(ref => sourceFilter === 'all' || (sourceFilter === 'write' ? ref.write
      : sourceFilter === 'check' ? flagged.has(ref) : ref.kind === sourceFilter));
    const priority = ref => ref.write ? -1 : Object.keys(labels).indexOf(ref.kind);
    visible.sort((a, b) => priority(a) - priority(b));
    const perFile = new Map();
    for (const { path, write } of visible) {
      const count = perFile.get(path) || { lines: 0, writes: 0 };
      count.lines += 1;
      count.writes += write ? 1 : 0;
      perFile.set(path, count);
    }
    const groups = new Map();
    for (const item of visible.slice(0, evidenceLimit)) {
      if (!groups.has(item.path)) {
        const group = element('section', undefined, 'evidence-file');
        const heading = element('h3', item.path, item.kind);
        const { lines, writes } = perFile.get(item.path);
        heading.append(element('small', ` · ${lines} ${lines === 1 ? 'line' : 'lines'}${writes ? ` · ${writes} likely ${writes === 1 ? 'write' : 'writes'}` : ''}`));
        group.append(heading);
        groups.set(item.path, group);
        box.append(group);
      }
      const row = element('article');
      const label = `Line ${item.line}`;
      const location = workspaceFiles.has(item.path) && !files.has(item.path)
        ? action(label, () => readSource(item.path, item.line), 'source-jump')
        : element('small', label);
      row.append(location, element('small', ` ${item.syntax}${item.write ? ' · likely write' : ''}`));
      const code = element('code');
      const datasetKey = selected.startsWith('data-') ? selected.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase()) : null;
      const spellings = [selected, datasetKey].filter(Boolean);
      const matcher = new RegExp(`(?<![\\w-])(?:${spellings.join('|')})(?![\\w-])`, 'g');
      let end = 0;
      for (const match of item.text.matchAll(matcher)) {
        code.append(item.text.slice(end, match.index), element('mark', match[0]));
        end = match.index + match[0].length;
      }
      code.append(item.text.slice(end));
      row.append(code);
      if (expressive && typeof item.value === 'string' && item.value.trim()) {
        const reading = readExpression(item.value, { authored: item.operator || '' });
        const read = element('p', undefined, 'expression-reading');
        read.append(element('code', reading.line), element('small', ' ' + slotLine(reading)));
        for (const check of reading.checks) read.append(element('span', check.text, 'expression-check'));
        row.append(read);
      }
      groups.get(item.path).append(row);
    }
    if (visible.length > evidenceLimit) {
      const next = action(`Show more · ${evidenceLimit} of ${visible.length.toLocaleString()}`, () => {
        const top = box.scrollTop;
        evidenceLimit += 24;
        details();
        box.scrollTop = top;
        box.querySelector('.evidence-more')?.focus({ preventScroll: true });
      }, 'evidence-more');
      box.append(next);
    }
  }
  $('folder').addEventListener('change', event => load(event.target.files, true));
  $('extra').addEventListener('change', event => load(event.target.files, false));
  $('search').addEventListener('input', render);
  $('unit').addEventListener('change', () => {
    preferredUnit = '';
    render();
  });
  $('cloud').addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !event.target.matches('.member')) return;
    const members = [...$('cloud').querySelectorAll('.member')];
    const next = stepIndex(event.key, members.indexOf(event.target), members.length);
    if (next < 0) return;
    event.preventDefault();
    members[next].focus();
    members[next].scrollIntoView({ block: 'nearest' });
  });
  document.addEventListener('keydown', event => {
    if (event.key !== '/' || currentView !== 'catalog' || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest('input, textarea, select, [contenteditable]') || $('source-dialog').open) return;
    event.preventDefault();
    $('search').focus();
    $('search').select();
  });
  $('limit').addEventListener('change', render);
  $('usage').addEventListener('change', render);
  $('operator').addEventListener('change', render);
  if (startingCatalog) {
    applyCatalogState(startingCatalog);
    showView('catalog', false);
  }
})();

const questExample = document.querySelector('#quest-occurrence');
questExample.addEventListener('toggle', async () => {
  const reading = questExample.querySelector('.quest-reading');
  if (!questExample.open || reading.dataset.loaded) return;
  reading.dataset.loaded = 'pending';
  reading.textContent = 'Reading the Quest commit…';
  try {
    const [response, { occurrenceTrace }] = await Promise.all([
      fetch('/quest-occurrence.json'), import('./occurrence-trace.js'),
    ]);
    if (!response.ok) throw Error();
    const example = await response.json();
    const citation = document.createElement('p');
    citation.textContent = example.commit.slice(0, 9) + ' · ' + example.path +
      ' · parent line ' + example.lines[0] + ' → commit line ' + example.lines[1];
    reading.replaceChildren(citation, occurrenceTrace(example.sides, { indices: example.indices }));
    reading.dataset.loaded = 'ready';
  } catch {
    delete reading.dataset.loaded;
    reading.textContent = 'Could not read the Quest example. Close and reopen to retry.';
  }
});
if (location.hash === '#quest-occurrence') questExample.open = true;
