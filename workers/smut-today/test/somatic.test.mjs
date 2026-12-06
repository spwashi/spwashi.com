// Somatic architecture, preference gradients, craft & critique lenses, and the
// fantasy lexicon route (/lexicon/) on smut.today.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { STORIES } from '../src/rooms.js';
import {
  CRITIQUE_QUESTIONS,
  GRADIENTS,
  GRADIENT_KEYS,
  LEXICON_FAMILIES,
  PHASE_MAP,
  PHASES,
  SLOT_AXIS,
  gradientFit,
  phaseDelayMs,
  pickSlotForGradient,
  slotDialValue,
  stationWord,
} from '../src/somatic.js';
import { DEFAULT_SPW_PRESETS, evalSpwDynamics, parseSpw } from '../src/spw.js';

const get = (path, init = {}) => worker.fetch(new Request(`https://smut.today${path}`, init));
const plain = (str) => String(str).replace(/\{slot:[^|}]+?\|([^|}]+)(?:\|[^}]*)?\}/g, '$1');

test('six preference gradients map smoothly across five stations and compute honest fit summaries', () => {
  assert.equal(GRADIENTS.length, 6);
  for (const g of GRADIENTS) {
    assert.equal(g.stations.length, 5, g.key);
    assert.equal(stationWord(g.key, 0), g.stations[0]);
    assert.equal(stationWord(g.key, 100), g.stations[4]);
    assert.equal(stationWord(g.key, -20), g.stations[0]);
    assert.equal(stationWord(g.key, 140), g.stations[4]);
  }

  const slowRoom = STORIES.find((s) => s.slug === 'after-hours').gradient;
  const dirtyRoom = STORIES.find((s) => s.slug === 'dispatch').gradient;
  const closeFit = gradientFit(slowRoom, slowRoom);
  const farFit = gradientFit(slowRoom, dirtyRoom);
  assert.equal(closeFit.score, 100);
  assert.ok(farFit.score < closeFit.score);
  assert.match(closeFit.summary, /Sits close to your dial/);
  assert.ok(farFit.contrast, 'far profiles surface a contrast axis');
});

test('somatic phase timing breathes with the scene arc and reader gradients, and never auto-tunes honorifics', () => {
  const buildMs = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'build', words: 42, idx: 0 });
  const brinkMs = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'brink', words: 42, idx: 0 });
  const hingeMs = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'hinge', words: 42, idx: 0 });
  const crestMs = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'crest', words: 42, idx: 0 });
  const landMs = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'land', words: 42, idx: 0 });
  assert.ok(brinkMs > buildMs && hingeMs > buildMs, 'hinge and brink linger longer than build');
  assert.ok(landMs > crestMs, 'landing exhales slower than crest');

  const slowEdged = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'brink', words: 42, idx: 0, dial: { tempo: 10, edge: 95 } });
  const fastDirect = phaseDelayMs({ baseMs: 2000, jitterMs: 0, phase: 'brink', words: 42, idx: 0, dial: { tempo: 95, edge: 10 } });
  assert.ok(slowEdged > fastDirect * 2, 'tempo and edge gradients meaningfully reshape pacing');

  assert.equal(pickSlotForGradient('paceWord', ['steady', 'deep', 'hard', 'fast'], { tempo: 5 }), 'steady');
  assert.equal(pickSlotForGradient('paceWord', ['steady', 'deep', 'hard', 'fast'], { tempo: 95 }), 'fast');
  assert.equal(pickSlotForGradient('honorific', ['please', 'ma’am', 'don’t stop'], { structure: 98, voice: 98 }), 'please');
});

test('every room carries a complete somatic arc, valid gradient profile, critique lens, and verifiable kept phrases', () => {
  const slugs = new Set(STORIES.map((s) => s.slug));
  for (const story of STORIES) {
    for (const key of GRADIENT_KEYS) {
      const val = story.gradient?.[key];
      assert.ok(typeof val === 'number' && val >= 0 && val <= 100, `${story.slug} gradient.${key}`);
    }
    assert.ok(story.critique?.engine && story.critique?.risk && story.critique?.test, `${story.slug} critique lens`);
    assert.ok(slugs.has(story.critique.contrast.slug) && story.critique.contrast.slug !== story.slug, `${story.slug} contrast room`);

    const fullText = story.body.map((item) => plain(typeof item === 'string' ? item : item.text)).join(' ');
    for (const item of story.body) {
      assert.equal(typeof item, 'object', `${story.slug} beat metadata`);
      assert.ok(PHASE_MAP[item.phase], `${story.slug} valid phase ${item.phase}`);
      assert.ok(item.sense && item.craft, `${story.slug} sense and craft gloss`);
    }
    for (const phrase of story.keeps) {
      const inBody = fullText.toLowerCase().includes(phrase.toLowerCase());
      const inBeats = story.body.some((item) => plain(item.beat?.alt || '').toLowerCase().includes(phrase.toLowerCase()));
      assert.ok(inBody || inBeats, `${story.slug} keeps phrase "${phrase}" appears in prose`);
    }
  }
  for (const fam of LEXICON_FAMILIES) {
    for (const entry of fam.entries) {
      assert.ok(slugs.has(entry.room), `lexicon entry room ${entry.room}`);
    }
  }
  assert.ok(CRITIQUE_QUESTIONS.length >= 5);
});

test('Spw evaluator tunes gradients by station word or number and supports craft focus', () => {
  const parsed = parseSpw(DEFAULT_SPW_PRESETS.craft);
  assert.equal(parsed.errors.length, 0);

  const { config, ast } = evalSpwDynamics(`
    @mood{ slow }
    ^tune{ tempo: "unhurried", pressure: 80%, voice: "spare", edge: "held" }
    >focus{ "craft" }
  `);
  assert.equal(ast.errors.length, 0);
  assert.equal(config.mood, 'slow');
  assert.equal(config.focus, 'craft');
  assert.deepEqual(config.gradient, { tempo: 28, pressure: 80, voice: 28, edge: 92 });
});

test('/lexicon/, gradient tuner on /, craft lenses on rooms, SW cache, and today.json all wire cleanly', async () => {
  const lexRes = await get('/lexicon/');
  assert.equal(lexRes.status, 200);
  const lexHtml = await lexRes.text();
  assert.doesNotMatch(lexHtml, /<script>|\son[a-z]+=/i);
  assert.match(lexHtml, /Six preference gradients · thirty stations/);
  assert.match(lexHtml, /Seven phases of a somatic arc/);
  assert.match(lexHtml, /Five questions for the workshop table/);
  for (const phase of PHASES) assert.match(lexHtml, new RegExp(phase.label));

  const homeHtml = await (await get('/')).text();
  assert.match(homeHtml, /id="tune-drawer"/);
  assert.match(homeHtml, /data-gradient-axis="tempo"/);
  assert.match(homeHtml, /data-gradient-axis="edge"/);
  assert.match(homeHtml, /href="\/lexicon\/"/);

  for (const story of STORIES) {
    const html = await (await get(`/${story.slug}/`)).text();
    assert.match(html, /id="craft-toggle"/, story.slug);
    assert.match(html, /id="timed-hold"/, story.slug);
    assert.match(html, /id="craft-drawer"/, story.slug);
    assert.match(html, /id="beat-1" data-phase="arrive"/, story.slug);
    assert.match(html, /class="craft-gloss"/, story.slug);
    assert.match(html, /id="align-slots-btn"/, story.slug);
  }

  const sw = await (await get('/sw.js')).text();
  assert.match(sw, /\/lexicon\//);

  const today = await (await get('/today.json')).json();
  assert.equal(today.gradients.length, 6);
  assert.equal(today.phases.length, 7);
  for (const s of today.stories) {
    assert.ok(s.gradient && s.critique && Array.isArray(s.arc) && s.arc.length === 7, s.slug);
  }
});

test('sentences carry rich discoverable gradient slots and bedside dock pacing controls', async () => {
  assert.equal(slotDialValue(0, 4), 0);
  assert.equal(slotDialValue(3, 4), 100);
  assert.equal(slotDialValue(1, 3), 50);

  for (const story of STORIES) {
    const html = await (await get(`/${story.slug}/`)).text();
    const axisSlots = [...html.matchAll(/class="word-slot" data-axis="([a-z]+)"/g)].map((m) => m[1]);
    assert.ok(axisSlots.length >= 10, `${story.slug} exposes >=10 gradient-linked sentence slots (found ${axisSlots.length})`);
    for (const axis of axisSlots) {
      assert.ok(GRADIENT_KEYS.includes(axis), `${story.slug} valid slot axis ${axis}`);
    }
    assert.match(html, /id="dock-pace-toggle"/, story.slug);
    assert.match(html, /id="dock-slower"/, story.slug);
    assert.match(html, /id="dock-hold"/, story.slug);
    assert.match(html, /id="dock-faster"/, story.slug);
    assert.match(html, /id="dock-next"/, story.slug);
    assert.match(html, /id="dock-breath-fill"/, story.slug);
  }
  assert.equal(SLOT_AXIS.honorific, undefined, 'honorific remains excluded from automatic gradient scaling');
});
