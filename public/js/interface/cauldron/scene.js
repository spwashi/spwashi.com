/** A command and its touch controls use the same detail, lens and local day.
 * A preview never writes to the gathering. Only Save does. */
const OPENINGS = [
  ['a pie plate with two names on it', 'Both owners must be present to cut the pie. One name belongs to a ship. Who signs for the ship?'],
  ['a library card in a borrowed coat', 'The town library lends coats with every book. What does the librarian find in a returned pocket?'],
  ['a crate that became a bookshelf', 'The grocer wants his crate back. The town says a library can’t be moved. How many books make a library?'],
  ['a chair facing away from the table', 'Whoever sits here must tell the truth. Why does the host keep it facing the wall?'],
  ['the key to a door that was bricked up', 'Only the keyholder can order the wall torn down. Why does the mason give the key to the gardener?'],
  ['a receipt for a free meal', 'Every free meal needs a sponsor. Why does the baker sign the name of a river?'],
  ['a map with one house rubbed out', 'The post office only delivers to houses on the map. Where do the letters pile up?'],
];

const QUESTIONS = {
  rule: [
    'The council says only the finder may keep it. Who has to leave it behind?',
    'The library will lend it out only in pairs. Who can no longer borrow it?',
    'At sundown it belongs to the town. What happens in the last minute of daylight?',
  ],
  debt: [
    'A trader offers a story in exchange. What must he leave out to make the trade fair?',
    'The baker calls it a gift. What stops the person across the counter from accepting?',
    'Someone returns it repaired. What did the repair erase, and what would it cost to put back?',
  ],
  rumor: [
    'Three people claim they left it here. Which one knows what was underneath?',
    'Someone says it was here before the town. What might the town historian find in the archives?',
    'By morning every household has one. Who insists theirs is the original?',
  ],
};

const CAMPAIGN = new Map([
  ['town-atlas-title', {
    detail: 'the last slice of pie', mode: 'rumor',
    question: 'Everyone says the baker left it for Deskar. Who needs him to believe she threw it away?',
    href: '/play/rpg-wednesday/cast/', link: 'Meet the trader →',
  }],
  ['cast-title', {
    detail: 'a slice of pie with no price', mode: 'debt',
    question: 'Deskar offers a story for the slice. The baker has heard the beginning. What ending would she pay for?',
    href: '/play/rpg-wednesday/world/', link: 'Try the town’s rule →',
  }],
  ['world-title', {
    detail: 'the last slice on the bakery shelf', mode: 'rule',
    question: 'A gift becomes a find the moment it touches the bin. Who builds a shelf on the lid?',
    href: '/town/#town-origin', link: 'Find the first table →',
  }],
]);

export function dailyScene(page, date = new Date()) {
  // Local calendar days stay adjacent across daylight saving changes.
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  const route = CAMPAIGN.get(page);
  const [detail, question] = OPENINGS[day % OPENINGS.length];
  return { detail: route?.detail || detail, question: route?.question || question, mode: route?.mode || 'rule', day };
}

export function castScene(command, seed) {
  const match = /^cast\s+(rule|debt|rumor)(?:\s+(.+))?$/i.exec(command.trim());
  if (!match) return null;
  const mode = match[1].toLowerCase();
  const detail = match[2] || seed.detail;
  const questions = QUESTIONS[mode];
  const question = seed.question && detail === seed.detail && mode === seed.mode
    ? seed.question : questions[seed.day % questions.length];
  return { mode, detail, question, text: `${detail}\n${question}` };
}

// Plain details and optional keyboard shortcuts share the same preview.
export function draftScene(value, mode, seed, saved) {
  const detail = value.trim();
  if (!detail) return null;
  if (mode === 'note') return { detail, mode, question: '', text: detail };
  const shortcut = castScene(detail, seed);
  const next = shortcut || castScene('cast ' + mode + ' ' + detail, seed);
  if (saved?.detail === next.detail && saved.mode === next.mode) {
    next.question = saved.question;
    next.text = next.detail + '\n' + next.question;
  }
  return next;
}

export function sceneText(scene, answer) {
  return [scene.text, answer.trim()].filter(Boolean).join('\n\n');
}

export function bindSceneForm({ read, keep, capacity }) {
  const form = document.querySelector('#cauldron-scene');
  if (!form) return;
  const field = form.querySelector('input');
  const answer = form.querySelector('textarea');
  const source = form.querySelector('select');
  const result = form.querySelector('output');
  const status = form.querySelector('[role="status"]');
  const save = form.querySelector('button[name="keep"]');
  const copy = form.querySelector('button[name="copy"]');
  const modes = form.querySelectorAll('button[name="mode"]');
  const controller = new AbortController();
  const listen = (node, type, handler) => node.addEventListener(type, handler, { signal: controller.signal });
  const page = document.querySelector('main h1')?.id;
  const route = CAMPAIGN.get(page);
  if (route) {
    const next = form.querySelector('a');
    next.href = route.href;
    next.textContent = route.link;
  }
  let seed = dailyScene(page);
  // Start in neutral note mode with no pre-filled fiction prompt; fiction prompts
  // remain available when the reader explicitly chooses "Write fiction".
  let mode = 'note';
  let scene;
  let held = [];
  let saved;
  field.value = '';

  function preview() {
    scene = draftScene(field.value, mode, seed, saved);
    status.textContent = '';
    result.textContent = mode === 'note' ? '' : (scene?.question || 'Choose a detail for this fictional scene.');
    for (const button of modes) button.setAttribute('aria-pressed', String(button.value === scene?.mode));
    save.disabled = copy.disabled = !scene;
  }

  function refresh(items) {
    const selected = source.value;
    if (source.options.length && items.length === held.length &&
      items.every((item, i) => item.expression === held[i].expression && item.label === held[i].label)) return;
    held = items;
    const options = items.map(item => {
      const note = item.scene;
      const kind = note?.mode === 'note' ? 'Note' : 'Fiction';
      const label = note ? kind + ' · ' + note.detail + ' · ' + note.answer.slice(0, 40) : 'Story from detail · ' + item.label;
      return new Option(label, item.expression);
    });
    source.replaceChildren(new Option('Take notes', 'note'), new Option('Write fiction', 'fiction'), ...options);
    if (selected === 'fiction' || selected === 'note' || items.some(item => item.expression === selected)) source.value = selected;
  }

  function showTask() {
    const notes = mode === 'note';
    modes[0].parentElement.hidden = notes;
    result.hidden = notes;
    form.querySelector('a').hidden = notes;
    form.querySelector('label[for="cauldron-command"]').textContent = notes ? 'Note title' : 'Story detail · edit or replace';
    form.querySelector('label[for="cauldron-answer"]').textContent = notes ? 'Your notes' : 'Your scene';
    answer.placeholder = notes ? 'What do you want to remember?' : 'Write a line of your story…';
    save.textContent = notes ? 'Save note' : 'Save scene';
    copy.textContent = notes ? 'Copy note' : 'Copy scene';
    preview();
  }

  // Keep unfinished writing in memory when browsing the collection.
  const drafts = new Map();
  let current = 'note';
  listen(source, 'change', () => {
    drafts.set(current, { value: field.value, answer: answer.value, mode, seed, saved });
    current = source.value;
    const draft = drafts.get(current);
    if (draft) {
      field.value = draft.value;
      answer.value = draft.answer;
      ({ mode, seed, saved } = draft);
      showTask();
      return;
    }
    const item = held.find(i => i.expression === source.value);
    saved = item?.scene;
    seed = dailyScene(page);
    mode = current === 'note' ? 'note' : saved?.mode || seed.mode;
    field.value = saved?.detail || item?.label || (mode === 'note' ? '' : seed.detail);
    answer.value = saved?.answer || '';
    showTask();
  });
  listen(field, 'input', preview);
  listen(answer, 'input', () => { status.textContent = ''; });
  for (const button of modes) listen(button, 'click', () => {
    if (scene) field.value = scene.detail;
    mode = button.value;
    preview();
  });
  listen(form, 'submit', event => {
    event.preventDefault();
    preview();
    if (!scene) return;
    const items = read();
    const text = sceneText(scene, answer.value);
    if (items.some(item => item.scene && sceneText(item.scene, item.scene.answer) === text)) {
      status.textContent = 'Already saved in this browser.';
      return;
    }
    if (items.length >= capacity()) {
      status.textContent = 'Your cauldron is full. Remove a detail or copy your writing.';
      return;
    }
    const slug = scene.detail.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '');
    const expression = '~' + (slug || 'scene') + '_' + scene.mode + '_' + Date.now().toString(36);
    const note = { ...scene, answer: answer.value };
    try {
      keep({ expression, label: scene.detail, scene: note, deepLink: location.pathname,
        originLabel: document.querySelector('main h1')?.textContent.trim() });
      drafts.delete(current);
      current = expression;
      saved = note;
      source.value = expression;
      status.textContent = 'Saved in this browser. Reopen it under “Start or reopen”.';
    } catch {
      status.textContent = 'Couldn’t save in this browser. Copy your writing instead.';
    }
  });
  listen(copy, 'click', async () => {
    try {
      const kind = mode === 'note' ? 'Note' : 'Fiction';
      await navigator.clipboard.writeText(kind + ' · ' + sceneText(scene, answer.value));
      status.textContent = kind + ' copied.';
    } catch {
      status.textContent = 'Select your text to copy it.';
    }
  });
  showTask();
  form.hidden = false;
  return { refresh, destroy() { controller.abort(); form.hidden = true; } };
}
