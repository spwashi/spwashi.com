import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { PATH_KEY } from '../src/story-paths.js';
import { renderStoryPaths, RETURN_PATH, storyPathsClient } from '../src/story-paths-view.js';
import worker from '../src/index.js';

const stories = [
  { slug: 'after-hours', title: 'The press' }, { slug: 'dispatch', title: 'The delivery' },
  { slug: 'threshold', title: 'The kitchen' }, { slug: 'dossier', title: 'The office' },
];

function control(extra = {}) {
  return { ...extra, listeners: {}, addEventListener(type, fn) { this.listeners[type] = fn; }, fire(type) { this.listeners[type]?.(); } };
}

test('the continuations are native disclosures and each has a normal link', () => {
  const html = renderStoryPaths('threshold', stories);
  assert.equal((html.match(/<details /g) || []).length, 3);
  assert.match(html, /href="\/dossier\/"/);
  assert.match(html, /href="\/after-hours\/"/);
  assert.match(html, /href="\/dispatch\/"/);
  assert.match(html, /data-path-keep/);
  assert.match(html, /class="path-memory" hidden/);
  assert.equal(renderStoryPaths('unknown', stories), '');
  assert.match(RETURN_PATH, /id="path-return"[^>]*hidden/);
  assert.doesNotThrow(() => new vm.Script(storyPathsClient(stories)));
});

test('opting in remembers an explicit choice locally and forgetting removes it', () => {
  const store = new Map();
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) };
  const wrap = { hidden: true };
  const check = control({ checked: false, closest: () => wrap });
  const status = { textContent: '' };
  const forget = control();
  const choices = ['near', 'wonder', 'motion'].map((key) => control({ open: false, dataset: { pathChoice: key } }));
  const panel = {
    dataset: { pathRoom: 'threshold' },
    querySelectorAll: (selector) => selector.includes('[open]') ? choices.filter((choice) => choice.open) : choices,
  };
  const document = {
    querySelector: (selector) => ({ '[data-path-keep]': check, '[data-path-status]': status, '.story-paths[data-path-room]': panel }[selector] ?? null),
    querySelectorAll: (selector) => selector === '[data-path-forget]' ? [forget] : [],
    getElementById: () => null,
  };
  vm.runInNewContext(storyPathsClient(stories), { document, localStorage: storage, Date });
  assert.equal(wrap.hidden, false);
  choices[1].open = true;
  choices[1].fire('toggle');
  assert.equal(store.size, 0, 'reading without opting in stores nothing');
  check.checked = true;
  check.fire('change');
  const saved = JSON.parse(store.get(PATH_KEY));
  assert.equal(saved.choices.length, 1);
  assert.equal(saved.choices[0].key, 'wonder');
  assert.equal(saved.choices[0].room, 'threshold');
  forget.fire('click');
  assert.equal(store.size, 0);
  assert.equal(check.checked, false);
  assert.match(status.textContent, /forgotten/);
});

test('a returning reader gets a reasoned suggestion and can forget it', () => {
  const now = new Date();
  const day = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const store = new Map([[PATH_KEY, JSON.stringify({ version: 1, enabled: true, choices: [{ date: day, room: 'threshold', key: 'wonder' }] })]]);
  const storage = { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value), removeItem: (key) => store.delete(key) };
  const reason = { textContent: '' };
  const link = { href: '', textContent: '' };
  const returned = { hidden: true, querySelector: (selector) => selector === '[data-path-reason]' ? reason : link };
  const forget = control();
  const document = {
    querySelector: () => null,
    querySelectorAll: (selector) => selector === '[data-path-forget]' ? [forget] : [],
    getElementById: (id) => id === 'path-return' ? returned : null,
  };
  vm.runInNewContext(storyPathsClient(stories), { document, localStorage: storage, Date });
  assert.equal(returned.hidden, false);
  assert.match(reason.textContent, /curiosity/);
  assert.equal(link.href, '/after-hours/');
  forget.fire('click');
  assert.equal(returned.hidden, true);
  assert.equal(store.size, 0);
});

test('story paths work on a direct arrival and the installed shell keeps their script', async () => {
  const request = (path) => worker.fetch(new Request(`https://smut.today${path}`));
  const story = await (await request('/threshold/')).text();
  assert.match(story, /data-path-room="threshold"/);
  assert.match(story, /<script src="\/story-paths\.js" defer><\/script>/);
  assert.match(story, /href="\/dossier\/"/);
  const home = await (await request('/')).text();
  assert.match(home, /id="path-return"[^>]*hidden/);
  const js = await request('/story-paths.js');
  assert.match(js.headers.get('content-type'), /javascript/);
  const code = await js.text();
  assert.doesNotThrow(() => new vm.Script(code));
  const sw = await (await request('/sw.js')).text();
  assert.match(sw, /\/story-paths\.js/);
});
