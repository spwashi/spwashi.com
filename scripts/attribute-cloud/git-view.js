const get = id => document.getElementById(id);
const revisionSelect = get('git-revision');
const list = get('git-files');
const panel = get('git-review');
const status = get('git-status');
let toWorkbench;
let overview, files, chosen = '', revision = '', revisionRequest = 0, fileRequest = 0;

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

async function fetchChanges(params = {}) {
  const response = await fetch('/changes.json?' + new URLSearchParams(params));
  if (!response.ok) throw new Error('Change review unavailable.');
  return response.json();
}

export async function openGitView(commit, openSource) {
  toWorkbench = openSource;
  if (!overview) await refresh();
  if (!commit) return;
  const target = overview?.commits.find(item => item.id.startsWith(commit));
  if (!target) {
    status.textContent = 'That commit is outside the recent history shown here.';
    return;
  }
  revisionSelect.value = target.id;
  await selectRevision();
}

async function refresh() {
  const current = ++revisionRequest;
  status.textContent = 'Reading Git…';
  try {
    const data = await fetchChanges();
    if (current !== revisionRequest) return;
    overview = data;
    get('git-branch').textContent = data.branch === 'HEAD' ? 'Detached HEAD' : data.branch;
    if (revision && !data.commits.some(commit => commit.id === revision)) revision = '';
    revisionSelect.replaceChildren(new Option('Working tree', ''),
      ...data.commits.map(commit => new Option(`${commit.short} · ${commit.subject}`, commit.id)));
    revisionSelect.value = revision;
    await selectRevision();
  } catch {
    if (current === revisionRequest) status.textContent = 'Could not read Git. Use Refresh Git to try again.';
  }
}

async function selectRevision() {
  const request = ++revisionRequest;
  fileRequest++;
  const next = revisionSelect.value;
  if (next !== revision) chosen = '';
  revision = next;
  list.replaceChildren();
  panel.replaceChildren();
  status.textContent = 'Reading changed files…';
  try {
    const data = revision ? await fetchChanges({ revision }) : overview;
    if (request !== revisionRequest) return;
    files = data.files;
    status.textContent = files.length ? `${files.length} changed files` : 'No changed files.';
    renderFileList();
    if (chosen && files.some(file => file.path === chosen)) await selectFile(chosen);
    else panel.append(node('p', 'Choose a file to see its patch and links.'));
  } catch {
    if (request === revisionRequest) status.textContent = 'Could not read changed files.';
  }
}

function renderFileList() {
  for (const file of files) {
    const button = node('button', undefined, 'git-file');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(file.path === chosen));
    button.append(node('span', file.flags.replace(/ /g, '·'), 'git-flags'), node('span', file.path));
    button.addEventListener('click', () => {
      list.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      void selectFile(file.path);
    });
    list.append(button);
  }
}

async function selectFile(path) {
  const request = ++fileRequest;
  chosen = path;
  panel.replaceChildren(node('p', 'Reading patch and links…'));
  try {
    const data = await fetchChanges({ ...(revision && { revision }), path });
    if (request !== fileRequest) return;
    renderReview(data);
  } catch {
    if (request === fileRequest) panel.replaceChildren(node('p', 'No text review is available for this file.'));
  }
}

function pairedChange(before, after) {
  let start = 0, tail = 0;
  while (start < before.length && start < after.length && before[start] === after[start]) start++;
  while (tail < before.length - start && tail < after.length - start && before.at(-tail - 1) === after.at(-tail - 1)) tail++;
  return [start, tail];
}

function renderPatch(patch) {
  const section = node('section', undefined, 'git-patch');
  section.append(node('h3', patch.label));
  const body = node('pre');
  const rows = patch.text.trimEnd().split('\n');
  let inHunk = false;
  for (let index = 0; index < rows.length; index++) {
    const line = rows[index];
    if (line.startsWith('diff --git')) inHunk = false;
    if (line.startsWith('@@')) inHunk = true;
    if (!inHunk) continue;
    const next = rows[index + 1];
    if (line.startsWith('-') && next?.startsWith('+') && !rows[index - 1]?.startsWith('-') && !rows[index + 2]?.startsWith('+')) {
      const before = line.slice(1), after = next.slice(1);
      const [start, tail] = pairedChange(before, after);
      for (const [sign, content] of [['-', before], ['+', after]]) {
        const item = node('span', undefined, sign === '+' ? 'diff-add' : 'diff-del');
        item.append(sign + content.slice(0, start), node('mark', content.slice(start, content.length - tail)), tail ? content.slice(-tail) : '');
        body.append(item);
      }
      index++;
      continue;
    }
    const type = line.startsWith('+') ? 'diff-add' : line.startsWith('-') ? 'diff-del' : line.startsWith('@@') ? 'diff-hunk' : 'diff-context';
    body.append(node('span', line || ' ', type));
  }
  section.append(body);
  if (patch.clipped) section.append(node('p', 'Patch preview clipped.'));
  return section;
}

function renderReview({ file, patches, flow, impact }) {
  panel.replaceChildren(node('h2', file.path));
  if (file.from) panel.append(node('p', `From ${file.from}`));
  if (!revision && file.path.endsWith('.spw') && !file.flags.includes('D')) {
    const button = node('button', 'Read workspace Spw →');
    button.type = 'button';
    button.addEventListener('click', () => toWorkbench?.({
      label: file.path.split('/').at(-1), path: file.path, loadPath: true,
    }));
    panel.append(button);
  }
  if (impact) {
    const section = node('section', undefined, 'git-flow');
    section.append(node('h3', 'Workbench impact'), node('small',
      `Reader ${impact.reader.version} · ${impact.reader.commit} · ${revision ? 'parent → commit' : 'HEAD → working tree'}`));
    if (impact.skipped) section.append(node('p', impact.skipped));
    else {
      section.append(node('p', `Parse root ${impact.parseRoots.join(' → ')} · parser errors ${impact.errors.join(' → ')}`));
      section.append(node('p', impact.relations === null ? 'Container comparison unavailable for unbalanced or crossing pairs.'
        : `${impact.relationCount} named container changes · ${impact.changeCount} token counts changed within their contexts`));
      for (const relation of impact.relations ?? []) section.append(node('code', relation), document.createElement('br'));
      if (impact.relationCount > 40) section.append(node('small', 'First 40 container changes shown.'));
      if (impact.changes.length) {
        const details = node('details');
        details.append(node('summary', `Explore token changes (${impact.changes.length} of ${impact.changeCount})`));
        const list = node('ul');
        for (const change of impact.changes) {
          const row = node('li');
          const tokenButton = node('button', change.value);
          tokenButton.onclick = async () => {
            const side = change.to > change.from ? 1 : 0;
            const tokens = impact.sides[side].tokens;
            const matches = tokens.map((t, i) => t.context === change.context && t.type === change.type && t.value === change.value ? i : -1).filter(i => i >= 0);
            const { occurrenceTrace } = await import('./occurrence-trace.js');
            const trace = occurrenceTrace(impact.sides, { side, matches });
            section.querySelector('.occurrence-view')?.remove();
            section.append(trace);
            trace.scrollIntoView({ block: 'nearest' });
          };
          row.append(tokenButton, node('small', ` · ${change.type} · ${change.context} · ${change.from} → ${change.to}`));
          list.append(row);
        }
        details.append(list);
        section.append(details);
      }
    }
    if (impact.sides) {
      const open = node('button', 'Trace a token occurrence');
      section.append(open);
      open.onclick = async () => {
        open.disabled = true;
        try {
          const { occurrenceTrace } = await import('./occurrence-trace.js');
          section.querySelector('.occurrence-view')?.remove();
          open.replaceWith(occurrenceTrace(impact.sides));
        } catch {
          open.textContent = 'Retry loading Workbench trace';
          open.disabled = false;
        }
      };
    }
    panel.append(section);
  }
  const links = node('section', undefined, 'git-flow');
  links.append(node('h3', flow.route ? `Link flow for ${flow.route}` : 'Declared references'));
  if (flow.route) links.append(node('p', 'Inbound links come from authored route HTML in the current checkout.'));
  const groups = [
    ['Added', flow.added.map(link => link.target)],
    ['Removed', flow.removed.map(link => link.target)],
    ...(flow.route ? [['Links in from current routes', flow.inbound]] : []),
    [flow.route ? 'Links out' : 'References in this version', flow.outbound.map(link => link.target)],
  ];
  for (const [label, entries] of groups) {
    if (!entries.length) continue;
    const details = node('details');
    details.open = label === 'Added' || label === 'Removed';
    details.append(node('summary', `${label} · ${entries.length}`));
    const ul = node('ul');
    for (const entry of entries) {
      const row = node('li');
      const localPath = entry.startsWith('/') ? entry.split(/[?#]/)[0].replace(/^\//, '').replace(/index\.html$/, '').replace(/\/?$/, '/') + 'index.html' : '';
      const linked = files.find(item => item.path === localPath || (entry === '/' && item.path === 'index.html'));
      if (linked && linked.path !== chosen) {
        const button = node('button', entry + ' →');
        button.type = 'button';
        button.addEventListener('click', () => {
          list.replaceChildren();
          chosen = linked.path;
          renderFileList();
          void selectFile(linked.path);
        });
        row.append(button);
      } else row.textContent = entry;
      ul.append(row);
    }
    details.append(ul);
    links.append(details);
  }
  if (!links.querySelector('details')) links.append(node('p', 'No authored links or declared references found.'));
  panel.append(links);
  for (const patch of patches) panel.append(renderPatch(patch));
  if (!patches.length) panel.append(node('p', 'No text patch available.'));
  if (matchMedia('(max-width: 750px)').matches) panel.scrollIntoView({ block: 'start' });
}

get('git-refresh').addEventListener('click', refresh);
revisionSelect.addEventListener('change', selectRevision);
