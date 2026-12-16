import { PATHS, PATH_KEY, createPathMemory } from './story-paths.js';

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** The choices remain readable and navigable without JavaScript. */
export function renderStoryPaths(slug, stories) {
  const options = PATHS[slug];
  if (!options) return '';
  const titles = Object.fromEntries(stories.map(({ slug: key, title }) => [key, title]));
  const profiles = Object.fromEntries(stories.filter((story) => story.gradient).map(({ slug: key, gradient }) => [key, gradient]));
  const gradientOf = (room) => (profiles[room] ? ` data-gradient="${escape(JSON.stringify(profiles[room]))}"` : '');
  return `<section class="story-paths" aria-labelledby="story-paths-title" data-path-room="${escape(slug)}">
    <h2 id="story-paths-title" class="kicker">Where does this moment go?</h2>
    <p class="note">Choose a thread to read what follows. Every door stays open.</p>
    <div class="path-choices">${options.map((choice) => `<details data-path-choice="${escape(choice.key)}"${gradientOf(choice.to)}><summary>${escape(choice.label)}</summary><p>${escape(choice.beat)}</p><p><a class="read-link" href="/${escape(choice.to)}/">Continue to ${escape(titles[choice.to] || choice.to)} →</a></p></details>`).join('')}</div>
    <div class="path-memory" hidden>
      <label><input type="checkbox" data-path-keep> Remember my choices for seven days on this device</label>
      <p class="note" data-path-status aria-live="polite">Nothing is remembered unless you choose it.</p>
      <button type="button" class="cta cta-quiet" data-path-forget>Forget this week</button>
    </div>
  </section>`;
}

export const RETURN_PATH = `<section class="story-paths" id="path-return" aria-labelledby="path-return-title" hidden>
  <h2 id="path-return-title" class="kicker">A thread to return to</h2>
  <p data-path-reason></p><p><a class="read-link" data-path-next href="/">Open the next door →</a></p>
  <p class="note">A suggestion from choices you asked this device to remember. The other doors are still yours.</p>
  <button type="button" class="cta cta-quiet" data-path-forget>Forget this week</button>
</section>`;

/** Executed only in the reader's browser; no choice is sent with a request. */
function startStoryPaths(modelFactory, paths, storageKey, titles) {
  const model = modelFactory();
  const date = () => {
    const now = new Date();
    const n = (value) => String(value).padStart(2, '0');
    return `${now.getFullYear()}-${n(now.getMonth() + 1)}-${n(now.getDate())}`;
  };
  const fresh = () => ({ version: 1, enabled: false, choices: [] });
  let raw;
  try { raw = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { raw = null; }
  let state = model.read(raw, date());
  const checkbox = document.querySelector('[data-path-keep]');
  const status = document.querySelector('[data-path-status]');
  const panel = document.querySelector('.story-paths[data-path-room]');
  const returned = document.getElementById('path-return');
  const save = () => {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); return true; } catch { return false; }
  };
  const forget = () => {
    let removed = true;
    try { localStorage.removeItem(storageKey); } catch { removed = false; }
    state = fresh();
    if (checkbox) checkbox.checked = false;
    if (returned) returned.hidden = true;
    if (status) status.textContent = removed ? 'This week is forgotten on this device.' : 'This browser could not clear the saved choices.';
  };
  if (state.enabled && !save()) state = fresh(); // Prune expired choices on access.
  if (checkbox) {
    checkbox.closest('.path-memory').hidden = false;
    checkbox.checked = state.enabled;
    if (state.enabled && status) status.textContent = 'Choices stay on this device for seven days.';
    checkbox.addEventListener('change', () => {
      if (!checkbox.checked) { forget(); return; }
      state = { version: 1, enabled: true, choices: [] };
      panel?.querySelectorAll('details[data-path-choice][open]').forEach((choice) => {
        state = model.remember(state, date(), panel.dataset.pathRoom, choice.dataset.pathChoice);
      });
      if (!save()) {
        state = fresh();
        checkbox.checked = false;
        if (status) status.textContent = 'This browser could not save a preference; you can still choose a path.';
      } else if (status) status.textContent = 'Choices stay on this device for seven days.';
    });
  }
  panel?.querySelectorAll('details[data-path-choice]').forEach((choice) => {
    choice.addEventListener('toggle', () => {
      if (!choice.open) return;
      panel.querySelectorAll('details[data-path-choice]').forEach((other) => { if (other !== choice) other.open = false; });
      if (!state.enabled) return;
      state = model.remember(state, date(), panel.dataset.pathRoom, choice.dataset.pathChoice);
      if (!save()) {
        state = fresh();
        if (checkbox) checkbox.checked = false;
        if (status) status.textContent = 'This browser could not save that choice; the path is still open.';
      }
    });
  });
  document.querySelectorAll('[data-path-forget]').forEach((button) => button.addEventListener('click', forget));
  document.querySelector('form.settle button[name="forget"]')?.addEventListener('click', forget);
  if (returned && state.enabled) {
    const key = model.preference(state, date());
    const last = [...state.choices].reverse().find((item) => item.key === key);
    const path = last && paths[last.room]?.find((item) => item.key === key);
    if (path) {
      const names = { near: 'connection', wonder: 'curiosity', motion: 'movement' };
      returned.querySelector('[data-path-reason]').textContent = `You have chosen ${names[key]} this week. From ${titles[last.room]}, there is a door to ${titles[path.to]}.`;
      const link = returned.querySelector('[data-path-next]');
      link.href = `/${path.to}/`;
      link.textContent = `Continue to ${titles[path.to]} →`;
      returned.hidden = false;
    }
  }
}

export function storyPathsClient(stories) {
  const titles = Object.fromEntries(stories.map(({ slug, title }) => [slug, title]));
  return `(${startStoryPaths.toString()})(${createPathMemory.toString()}, ${JSON.stringify(PATHS)}, ${JSON.stringify(PATH_KEY)}, ${JSON.stringify(titles)});`;
}
