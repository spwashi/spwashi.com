import { produceNormalizedSourceProducts } from '../../.spw/_workbench/packages/spw-seed/src/source-normalization.ts';
import { nodeSteps } from './spw-units.js';

const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text ?? '' });
const equal = (a, b) => a && b && a.type === b.type && a.value === b.value && a.context === b.context;
const PACES = Object.freeze({ slow: 1600, steady: 900, quick: 450 });

/** The line around a span: its bounds, and the trimmed text a Factshift projection reads from `base`. */
function lineAt(source, start, end) {
  const from = source.lastIndexOf('\n', start - 1) + 1;
  const newline = source.indexOf('\n', end);
  const to = newline < 0 ? source.length : newline;
  const text = source.slice(from, to);
  return { start: from, end: to, spw: text.trim(), base: from + text.length - text.trimStart().length };
}

/** The smallest step holding [start, end), optionally of one outer type. */
const innermost = (steps, start, end, type) => steps.reduce((best, step, i) =>
  step.start <= start && end <= step.end && (!type || step.types[0] === type)
  && (best < 0 || step.end - step.start < steps[best].end - steps[best].start) ? i : best, -1);

let canvasOrigin;
const factshiftOrigin = () => canvasOrigin ??= fetch('/occurrence-canvas.json')
  .then(response => { if (!response.ok) throw Error(); return response.json(); })
  .then(data => data.origin)
  .catch(error => { canvasOrigin = undefined; throw error; });

/** Two sources side by side. `names` label the sides, `leads` names them in the player; `project` opens both canvases at once. */
export function occurrenceTrace(sides, initial, { names = ['Before', 'After'], leads = names, project: projectNow = false } = {}) {
  const root = el('section');
  root.className = 'occurrence-view';
  const [left, right] = sides.map(side => side.tokens);
  let prefix = 0, suffix = 0;
  while (equal(left[prefix], right[prefix])) prefix++;
  while (suffix < Math.min(left.length, right.length) - prefix && equal(left.at(-1-suffix), right.at(-1-suffix))) suffix++;
  // What a pick means: a token, or an AST node (a step). The player walks one of them on the leading side.
  let mode = 'tokens', lead = 1, timer = 0;
  const stepsOf = [];
  const steps = index => stepsOf[index] ??= nodeSteps(sides[index].source);

  const panels = sides.map((side, index) => {
    const panel = el('section');
    const label = el('label', names[index] + ' ');
    const select = el('select');
    select.add(new Option('No corresponding occurrence', '-1'));
    side.tokens.forEach((t, i) => select.add(new Option(`${t.value} · ${t.context} · offset ${t.start}`, String(i))));
    label.append(select);
    const reading = el('div');
    // The line's tokens are buttons: one tab stop, arrows move along the line, a press picks the occurrence.
    const excerpt = el('pre');
    excerpt.className = 'occurrence-line';
    excerpt.setAttribute('role', 'group');
    excerpt.setAttribute('aria-label', `${names[index]}: pick a token`);
    const path = el('p');
    // The canvas sits outside what a draw replaces, so a new pick moves its highlight and keeps its camera.
    const canvas = el('div');
    canvas.className = 'occurrence-canvas';
    const project = el('button', 'Project this line in Factshift');
    project.type = 'button';
    canvas.append(project);
    reading.append(excerpt, path, canvas);
    panel.append(label, reading);
    const token = prefix < side.tokens.length - suffix ? prefix : -1;
    return { panel, select, excerpt, path, canvas, project, token, step: -1, line: null, frame: null, origin: '', ticket: '', ready: false, focus: null, loads: 0 };
  });
  const note = el('p');

  // The player: back, play, next; tokens or AST nodes; a pace in words.
  const player = el('div');
  player.className = 'occurrence-player';
  player.setAttribute('role', 'group');
  player.setAttribute('aria-label', 'Play the script');
  const button = text => Object.assign(el('button', text), { type: 'button' });
  const back = button('Back'), play = button('Play'), next = button('Next');
  const by = el('select');
  by.add(new Option('tokens', 'tokens'));
  by.add(new Option('AST nodes', 'nodes'));
  const byLabel = el('label', 'Step by ');
  byLabel.append(by);
  const pace = el('select');
  for (const word of Object.keys(PACES)) pace.add(new Option(word, word));
  pace.value = 'steady';
  const paceLabel = el('label', 'Pace ');
  paceLabel.append(pace);
  const where = el('output');
  player.append(back, play, next, byLabel, paceLabel, where);
  root.append(player, note, ...panels.map(p => p.panel));

  const tell = p => p.frame.contentWindow?.postMessage({
    kind: 'factshift-preview-focus', ticket: p.ticket,
    offset: p.focus?.start ?? null, end: p.focus?.end ?? null, within: Boolean(p.focus?.within),
  }, p.origin);

  async function load(index) {
    const p = panels[index];
    const url = new URL(await factshiftOrigin());
    url.searchParams.set('spw', p.line.spw);
    p.ticket = crypto.randomUUID();
    url.searchParams.set('cloudTicket', p.ticket);
    p.origin = url.origin;
    p.ready = false;
    p.frameLine = p.line.spw;
    if (!p.frame) {
      p.frame = el('iframe');
      p.frame.title = names[index] + ' · Factshift occurrence';
      p.frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      p.canvas.replaceChildren(p.frame);
    }
    p.frame.src = url.href;
  }

  /** Point the canvas at the pick: a message when it already reads this line, a new load only for another line. */
  function follow(index, range) {
    const p = panels[index];
    p.focus = range && p.line ? { start: range[0] - p.line.base, end: range[1] - p.line.base, within: mode === 'nodes' } : null;
    if (!p.frame) return;
    if (range && p.line.spw !== p.frameLine) { load(index); return; }
    if (p.ready) tell(p);
  }

  function draw(index) {
    const p = panels[index];
    const { source, tokens } = sides[index];
    const t = mode === 'tokens' ? tokens[p.token] : null;
    const step = mode === 'nodes' ? steps(index)[p.step] : null;
    const range = t ? [t.start, t.end] : step ? [step.start, step.end] : null;
    if (range) p.line = lineAt(source, range[0], range[1]);
    else if (!p.line && tokens.length) p.line = lineAt(source, tokens[0].start, tokens[0].end);
    p.select.value = String(t ? p.token : step ? tokens.findIndex(k => k.start >= step.start && k.end <= step.end) : -1);
    p.excerpt.replaceChildren();
    if (p.line) {
      let at = p.line.start;
      for (const [i, token] of tokens.entries()) {
        if (token.start < p.line.start || token.end > p.line.end) continue;
        const pick = el('button', source.slice(token.start, token.end));
        pick.type = 'button';
        pick.dataset.index = String(i);
        pick.setAttribute('aria-pressed', String(token === t));
        if (step && token.start >= step.start && token.end <= step.end) pick.dataset.within = '';
        pick.tabIndex = -1;
        p.excerpt.append(source.slice(at, token.start), pick);
        at = token.end;
      }
      p.excerpt.append(source.slice(at, p.line.end));
      const home = p.excerpt.querySelector('[aria-pressed="true"], [data-within]') || p.excerpt.querySelector('button');
      if (home) home.tabIndex = 0;
    }
    if (t) {
      const focus = produceNormalizedSourceProducts(source, { at: t.start, eventPolicy: 'none' }).at(-1).data.focus;
      p.path.textContent = [t.type, focus.source?.node, focus.status === 'mapped'
        ? focus.onf.map(n => n.sigil + ' ' + (n.path.map(i => 'args[' + i + ']').join('.') || 'root')).join(', ')
        : focus.reason].filter(Boolean).join(' → ');
    } else if (step) {
      p.path.textContent = `${step.types.join(' › ')} · ${source.slice(step.start, step.end).trim()}`;
    } else p.path.textContent = 'No corresponding occurrence. Pick a token in the line to choose one.';
    follow(index, range);
  }

  /** Each token's line and its place on that line ("3:2"), computed once a side. */
  const places = [];
  const placesOf = side => places[side] ??= (() => {
    const { source, tokens } = sides[side];
    let line = 1, column = 0, at = 0;
    return tokens.map(token => {
      for (; at < token.start; at++) if (source[at] === '\n') { line++; column = 0; }
      return `${line}:${column++}`;
    });
  })();

  function counterpartToken(index, i) {
    const a = sides[index].tokens, b = sides[1-index].tokens;
    const width = a.length - prefix - suffix;
    if (i < 0) return { match: -1, reason: 'Choose the counterpart if the edit is ambiguous.' };
    if (i < prefix) return { match: i, reason: 'Aligned by unchanged leading sequence.' };
    if (i >= a.length - suffix) return { match: b.length - (a.length-i), reason: 'Aligned by unchanged trailing sequence.' };
    const candidates = b.map((token,j) => equal(token,a[i]) ? j : -1).filter(j => j >= prefix && j < b.length-suffix);
    if (candidates.length === 1 && a.slice(prefix,a.length-suffix).filter(t=>equal(t,a[i])).length===1) {
      return { match: candidates[0], reason: 'Matched by unique token and named context within the edit.' };
    }
    if (width===1 && b.length-prefix-suffix===1) return { match: prefix, reason: 'Compared as a single-token replacement.' };
    if (width === b.length-prefix-suffix && a.slice(prefix, a.length-suffix).every((t, k) => t.type === b[prefix+k].type)) {
      return { match: i, reason: 'Aligned by position: the changed stretch keeps the same kinds of token.' };
    }
    // Across lines (a block, a file): the same kind of token at the same place on the same line.
    const [here, there] = [placesOf(index), placesOf(1-index)];
    const j = b.findIndex((t, k) => t.type === a[i].type && there[k] === here[i]);
    if (j >= 0) return { match: j, reason: 'Aligned by place: the same kind of token at the same spot on the same line.' };
    return { match: -1, reason: 'Choose the counterpart if the edit is ambiguous.' };
  }

  function counterpartStep(index, s) {
    const a = steps(index)[s], b = steps(1-index);
    if (!a) return { match: -1, reason: 'Choose the counterpart if the edit is ambiguous.' };
    const byPath = b.findIndex(step => step.path === a.path && step.types[0] === a.types[0]);
    if (byPath >= 0) return { match: byPath, reason: `Matched by place in the tree: ${a.types[0]} at the same path in both revisions.` };
    const first = sides[index].tokens.findIndex(t => t.start >= a.start && t.end <= a.end);
    const t = sides[1-index].tokens[counterpartToken(index, first).match];
    const match = t ? innermost(b, t.start, t.end, a.types[0]) : -1;
    return match >= 0
      ? { match, reason: `Matched through the node's first token: the nearest ${a.types[0]} around its counterpart.` }
      : { match: -1, reason: `No ${a.types[0]} sits in the same place in the other revision.` };
  }

  const position = () => mode === 'tokens' ? panels[lead].token : panels[lead].step;
  const length = () => mode === 'tokens' ? sides[lead].tokens.length : steps(lead).length;
  const tellWhere = () => {
    where.textContent = position() >= 0
      ? `${mode === 'tokens' ? 'Token' : 'Node'} ${position() + 1} of ${length()} · ${leads[lead]} leads`
      : `${leads[lead]} leads`;
  };

  function pair(index) {
    const p = panels[index], other = panels[1-index];
    const { match, reason } = mode === 'tokens' ? counterpartToken(index, p.token) : counterpartStep(index, p.step);
    if (mode === 'tokens') other.token = match; else other.step = match;
    note.textContent = reason;
    draw(0); draw(1);
  }

  const lock = el('input'); lock.type = 'checkbox'; lock.checked = true;
  const control = el('label'); control.append(lock,' Match counterpart automatically'); root.prepend(control);
  const choose = index => {
    lead = index;
    if (lock.checked) pair(index); else { note.textContent = 'Comparing manually selected occurrences.'; draw(index); }
    tellWhere();
  };
  /** A token picked by hand: itself, or in node mode the smallest node around it. */
  const pickToken = (index, i) => {
    const p = panels[index], t = sides[index].tokens[i];
    if (mode === 'tokens') p.token = i;
    else p.step = t ? innermost(steps(index), t.start, t.end) : -1;
    choose(index);
  };

  function stepTo(at) {
    const p = panels[lead];
    if (mode === 'tokens') p.token = at; else p.step = at;
    choose(lead);
  }
  function stop(message) {
    clearTimeout(timer);
    timer = 0;
    play.textContent = 'Play';
    play.setAttribute('aria-pressed', 'false');
    if (message) where.textContent = message;
  }
  function tick() {
    if (!root.isConnected) { stop(); return; }
    if (position() + 1 >= length()) { stop(`End of the ${mode === 'tokens' ? 'tokens' : 'AST nodes'}. Play starts again.`); return; }
    stepTo(position() + 1);
    timer = setTimeout(tick, PACES[pace.value]);
  }
  play.onclick = () => {
    if (timer) { stop(); return; }
    if (position() < 0 || position() + 1 >= length()) stepTo(0);
    play.textContent = 'Pause';
    play.setAttribute('aria-pressed', 'true');
    timer = setTimeout(tick, PACES[pace.value]);
  };
  back.onclick = () => { stop(); stepTo(Math.max(0, position() - 1)); };
  next.onclick = () => { stop(); stepTo(Math.min(length() - 1, position() + 1)); };
  by.onchange = () => {
    mode = by.value;
    for (const [index, p] of panels.entries()) {
      const { tokens } = sides[index];
      if (mode === 'nodes') p.step = tokens[p.token] ? innermost(steps(index), tokens[p.token].start, tokens[p.token].end) : -1;
      else {
        const step = steps(index)[p.step];
        p.token = step ? tokens.findIndex(t => t.start >= step.start && t.end <= step.end) : -1;
      }
    }
    choose(lead);
  };

  for (const [index, p] of panels.entries()) {
    p.select.onchange = () => pickToken(index, Number(p.select.value));
    p.project.onclick = async () => {
      p.project.disabled = true;
      try { await load(index); }
      catch { p.project.disabled = false; p.project.textContent = 'Retry Factshift projection'; }
    };
    p.excerpt.onclick = event => {
      const pick = event.target.closest('button[data-index]');
      if (!pick) return;
      pickToken(index, Number(pick.dataset.index));
      p.excerpt.querySelector('button[tabindex="0"]')?.focus();
    };
    p.excerpt.onkeydown = event => {
      const buttons = [...p.excerpt.querySelectorAll('button')];
      const at = buttons.indexOf(document.activeElement);
      const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: buttons.length - 1 }[event.key];
      if (at < 0 || to === undefined || !buttons[to]) return;
      event.preventDefault();
      buttons[at].tabIndex = -1;
      buttons[to].tabIndex = 0;
      buttons[to].focus();
    };
  }

  const listening = new AbortController();
  addEventListener('message', event => {
    if (!root.isConnected) { stop(); listening.abort(); return; }
    const p = panels.find(p => p.frame && event.source === p.frame.contentWindow);
    if (!p || event.origin !== p.origin || event.data?.ticket !== p.ticket) return;
    if (event.data.kind === 'factshift-preview-ready') {
      p.ready = true;
      p.frame.dataset.loads = String(++p.loads);
      tell(p);
    } else if (event.data.kind === 'factshift-preview-focused') {
      p.frame.dataset.occurrence = event.data.name || '';
    }
  }, { signal: listening.signal });

  if (initial?.indices) {
    panels.forEach((panel, index) => {
      panel.token = initial.indices[index];
      draw(index);
      panel.project.click();
    });
    note.textContent = 'Following the value assigned to peer in both revisions. Pick another token in either line, or play the script.';
    tellWhere();
  } else if (initial) {
    const changed = initial.matches.find(i => i >= prefix && i < sides[initial.side].tokens.length - suffix);
    panels[initial.side].token = changed ?? initial.matches[0];
    choose(initial.side);
  } else choose(right.length-prefix-suffix > 0 ? 1 : 0);
  if (projectNow && !initial?.indices) panels.forEach(panel => panel.line && panel.project.click());
  return root;
}
