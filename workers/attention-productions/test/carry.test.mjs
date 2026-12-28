// attention.productions as files: a shot composer whose address is the shot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CSP, MATERIALS_MODULE, carried } from '../carry.mjs';
import { DEFAULT_SUBJECT, LADDERS, MATERIAL_OFFER, PHRASES, PLACES, RATIOS, SHAPES, SUBJECTS, TEMPO } from '../src/vocabulary.js';
import { MATERIALS, SURFACE } from '../src/materials.js';
import { FIRST_SHOT, restingSubject, addressOf, beatHrefOf, beatScriptOf, canvasHrefOf, canvasTextOf, dayShot, expressionHtml, geometryOf, nearestFocus, nearestFrom, promptOf, readShot, slug, spwOf, stepKey, tempoAt } from '../src/compose.js';
import { MATERIALS as TEXTURE_MATERIALS } from '../../texture-website/src/vocabulary.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';
import { parse as parsePinned } from '../../spw-quest/assets/parser/2026.10.13/reader.min.js';

const root = path.dirname(fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)));
const assets = path.join(root, 'assets');
const DAY = '2026-11-16';

test('the unit is files only, and every unknown path falls back to the page', () => {
  const config = JSON.parse(readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.main, undefined);
  assert.equal(config.assets.not_found_handling, 'single-page-application');
});

test('each carried file is what carry.mjs writes, and the composer the page imports is the one tested here', async () => {
  for (const [file, body] of await carried()) assert.equal(readFileSync(path.join(assets, file), 'utf8'), body, `assets/${file}: run node workers/attention-productions/carry.mjs`);
  assert.equal(readFileSync(path.join(root, 'src/materials.js'), 'utf8'), MATERIALS_MODULE);
  assert.deepEqual(MATERIALS.map((m) => m.slug), TEXTURE_MATERIALS.map((m) => m.slug), 'the materials are texture.website\'s');
  // The paths the host answered under site-hub-next are files here, so none falls back to the page.
  for (const file of ['favicon.svg', 'robots.txt', 'ecosystem.json', 'registry.json']) assert.ok((await carried()).some(([name]) => name === file), file);
});

test('every word has its phrase and its shape, ratios are whole numbers, and the offered surfaces are texture.website\'s', () => {
  for (const [key, words] of Object.entries(LADDERS)) {
    for (const word of words) assert.ok(word in PHRASES[key], `${key} ${word}`);
    assert.equal(new Set(words.map(slug)).size, words.length, `${key}: words read apart in the address`);
  }
  for (const key of ['shot', 'lens', 'light', 'focus']) for (const word of LADDERS[key]) assert.ok(SHAPES[key][word], `${key} ${word} is drawn`);
  for (const word of LADDERS.ratio) assert.match(RATIOS[word].ar, /^\d+:\d+$/, `${word}: --ar takes whole numbers`);
  for (const s of MATERIAL_OFFER) assert.ok(MATERIALS.some((m) => m.slug === s), s);
});

test('an address reads as a shot and writes back as the same address', () => {
  const shot = readShot('/a-projector-beam', '?shot=wide&lens=anamorphic&light=sodium-night&from=behind&move=dolly-in&ratio=scope&focus=right-third&material=rain-on-glass&tempo=1.43', DAY);
  assert.equal(shot.subject, 'a projector beam');
  assert.deepEqual([shot.shot, shot.lens, shot.light, shot.from, shot.move, shot.ratio, shot.focus, shot.material.slug, shot.tempo, shot.named], ['wide', 'anamorphic', 'sodium night', 'behind', 'dolly-in', 'scope', 'right third', 'rain-on-glass', 1.4, true]);
  assert.deepEqual([readShot('/', '?tempo=9', DAY).tempo, readShot('/', '?tempo=x', DAY).tempo, readShot('/', '', DAY).tempo], [2, 1, 1], 'a tempo is held to its range');
  const again = readShot(...addressOf(shot).split('?').map((part, i) => (i ? `?${part}` : part)), DAY);
  assert.deepEqual({ ...again, day: '' }, { ...shot, day: '' });
  // What the address leaves out, the date picks, and a date can be fixed; with no subject and no place, the subject is the day's open one.
  const day = readShot('/', '', DAY);
  assert.equal(day.subject, restingSubject(DAY));
  assert.ok(SUBJECTS.some((s) => s.subject === day.subject) && day.subject !== DEFAULT_SUBJECT, 'the folio comes where it means something');
  assert.equal(day.named, false);
  for (const key of Object.keys(LADDERS)) assert.equal(day[key], dayShot(DAY)[key]);
  assert.deepEqual(readShot('/', '?day=2026-12-25', DAY).day, '2026-12-25');
  const season = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(dayShot(`2026-12-${String(i + 1).padStart(2, '0')}`))));
  assert.ok(season.size > 25, `each day has its own shot (${season.size} of 30)`);
});

test('a hostile path is words, an unknown word is the day\'s, and an unlisted material carries no --sref', () => {
  const hostile = readShot(`/${encodeURIComponent('<script>alert(1)</script>')}`, '?shot=<b>&material=../../etc', DAY);
  assert.equal(hostile.subject, 'script alert 1 script');
  assert.equal(hostile.shot, dayShot(DAY).shot);
  assert.equal(hostile.material, null);
  assert.doesNotMatch(promptOf(hostile).midjourney, /--sref|</);
  assert.equal(readShot('/%E0%A4%A', '', DAY).subject, restingSubject(DAY), 'a malformed escape is no subject');
  assert.ok(readShot(`/${'a'.repeat(200)}`, '', DAY).subject.length <= 80);
});

test('the prompt is film language with Midjourney\'s parameters, and the plain prompt has none', () => {
  const shot = readShot('/a-laminated-folio', '?shot=close-up&lens=85mm&light=lamplight&from=left&move=still&ratio=scope&focus=left-third&material=vellum&tempo=1.5', DAY);
  const { midjourney, plain } = promptOf(shot);
  assert.equal(plain, 'close-up shot of a laminated folio, subject on the left third, 85mm lens, shallow depth of field, warm practical lamplight, key light from the left, vellum surfaces');
  const bare = readShot('/a-laminated-folio', '?shot=close-up&lens=85mm&light=lamplight&from=left&move=still&ratio=scope&focus=left-third', DAY);
  assert.match(promptOf(bare).plain, /cinematic film still$/);
  assert.equal(midjourney, `${plain} --ar 239:100 --sref https://texture.website/vellum.png --sw 250 --no text, letters, logo, watermark`);
  assert.doesNotMatch(plain, /--/);
  // Superliminal posture, curated style reference, and Midjourney v8.2/raw/seed flags roundtrip through the address.
  const styled = readShot('/a-sealed-teal-egg', '?shot=close-up&posture=potential&sref=teal-glass&sw=350&stylize=250&raw=1&v=8.2&seed=1', DAY);
  const styledPrompt = promptOf(styled);
  assert.match(styledPrompt.plain, /translucent refraction/);
  assert.match(styledPrompt.midjourney, /--sref https:\/\/texture\.website\/stained-glass\.png --sw 350 --stylize 250 --raw --v 8\.2 --seed \d+/);
  const styledAgain = readShot(...addressOf(styled).split('?').map((part, i) => (i ? `?${part}` : part)), DAY);
  assert.deepEqual({ ...styledAgain, day: '' }, { ...styled, day: '' });
});

test('every word of every ladder writes Spw lines that read whole on both readers, with no // in them', () => {
  const read = (line) => [parse(line, { eventPolicy: 'none' }), parsePinned(line)];
  for (const [key, words] of Object.entries(LADDERS)) {
    for (const word of words) {
      const lines = spwOf({ ...FIRST_SHOT, [key]: word, material: MATERIALS.find((m) => m.slug === 'terrazzo') });
      assert.doesNotMatch(lines, /\/\//, 'a // would open a comment');
      for (const result of read(lines)) {
        assert.ok(result.success && !result.completeness?.proseFallback && result.errors.length === 0, `${key} ${word}: ${lines}`);
      }
    }
  }
});

test('the viewfinder\'s geometry keeps the frame in the canvas, the focus on its third, and blur in four levels', () => {
  for (const ratio of LADDERS.ratio) {
    const g = geometryOf({ ...FIRST_SHOT, ratio });
    assert.ok(g.frame.x >= 0 && g.frame.y >= 0 && g.frame.x + g.frame.w <= 1200.1 && g.frame.y + g.frame.h <= 800.1, ratio);
    assert.ok(Math.abs(g.frame.w / g.frame.h - RATIOS[ratio].w / RATIOS[ratio].h) < 0.01, `${ratio} keeps its shape`);
  }
  const g = geometryOf({ ...FIRST_SHOT, lens: 'macro' });
  assert.equal(nearestFocus(g, g.focus.x, g.focus.y), FIRST_SHOT.focus);
  for (const s of g.sheets) assert.ok([0, 1, 2, 3].includes(s.blur));
  assert.equal(g.sheets[2].blur, 0, 'the subject is sharp');
});

test('the page reads with scripts off: the first prompt is written, and nothing inline needs a looser policy', () => {
  const page = readFileSync(path.join(assets, 'index.html'), 'utf8');
  assert.ok(page.includes(promptOf(FIRST_SHOT).midjourney.replace(/&/g, '&amp;')), 'the first prompt is in the page');
  // The page is about the pictures and the shot, not about who makes them (the creator, 2026-11-16).
  assert.doesNotMatch(page, /Spwashi|spwashi\.com|\bI'm\b|\bI\b/, 'no first person and no owner on the page');
  assert.ok(page.includes('<iframe src="https://mutex.buzz/now/"'), 'the frame from mutex.buzz stays');
  for (const href of ['https://autonomous.feedback/attention.productions', 'https://texture.website/', 'https://factshift.center/']) assert.ok(page.includes(`href="${href}"`), href);
  assert.doesNotMatch(page, /\sstyle=|<style|<script>|\son[a-z]+=/i, 'no inline style, script or handler');
  assert.doesNotMatch(CSP, /unsafe-inline/);
  assert.match(CSP, /img-src 'self' https:\/\/texture\.website/);
  assert.match(CSP, /frame-src https:\/\/mutex\.buzz/);
  const words = [...page.matchAll(/<a href="([^"]+)" data-word=/g)].map((m) => m[1]);
  // Each ladder's words, the crop row (none and each ratio), the surface row (none and the offer), and texture.website's wear and process rows (none and each word).
  assert.equal(words.length, Object.values(LADDERS).flat().length + 1 + LADDERS.ratio.length + 1 + MATERIAL_OFFER.length + Object.values(SURFACE).reduce((n, list) => n + list.length + 1, 0), 'each word is a link to its address');
});

test('the handles move the drawing as a hand drags them, and let go on a word or a tempo the address keeps', () => {
  const g = geometryOf(FIRST_SHOT);
  // Dragging the ring places the subject anywhere; letting go snaps it to the nearest third.
  const dragged = geometryOf(FIRST_SHOT, 2, { at: [0.8, 0.3] });
  assert.ok(Math.abs(dragged.focus.x - (g.frame.x + g.frame.w * 0.8)) < 1);
  assert.equal(nearestFocus(g, dragged.focus.x, dragged.focus.y), 'right third', 'in a wide frame, across counts for more than down');
  const up = geometryOf(FIRST_SHOT, 2, { at: [0.5, 0.12] });
  assert.equal(nearestFocus(g, up.focus.x, up.focus.y), 'upper third');
  // The lamp moves the light; let go near a side, it is that side; near the subject, behind it.
  const lit = geometryOf(FIRST_SHOT, 2, { lightAt: [0, 0.4] });
  assert.equal(nearestFrom(lit, lit.light.cx, lit.light.cy), 'left');
  assert.equal(nearestFrom(g, g.focus.x, g.focus.y), 'behind');
  for (const word of LADDERS.from) { const at = geometryOf({ ...FIRST_SHOT, from: word }).lamp; assert.ok(at.x >= g.frame.x && at.x <= g.frame.x + g.frame.w && at.y >= g.frame.y && at.y <= g.frame.y + g.frame.h, `${word}: the lamp stays in the frame`); }
  // The bar's length is the tempo.
  assert.equal(tempoAt(g, g.bar.x1 + 84 * 1.5), 1.5);
  assert.equal(tempoAt(g, g.bar.x1 + 999), 2);
  assert.ok(geometryOf({ ...FIRST_SHOT, tempo: 2 }).bar.x2 > g.bar.x2);
});

test('each bracket steps its own ladder, and the tempo and the surfaces are rings', () => {
  assert.equal(stepKey(FIRST_SHOT, 'shot', 1).shot, 'medium');
  assert.equal(stepKey(FIRST_SHOT, 'shot', -1).shot, 'extreme close-up');
  assert.equal(stepKey({ ...FIRST_SHOT, tempo: 2 }, 'tempo', 1).tempo, TEMPO.min);
  assert.equal(stepKey({ ...FIRST_SHOT, tempo: TEMPO.min }, 'tempo', -1).tempo, 2);
  assert.equal(stepKey(FIRST_SHOT, 'material', 1).material.slug, 'vellum');
  assert.equal(stepKey({ ...FIRST_SHOT, material: MATERIALS.find((m) => m.slug === 'moss') }, 'material', 1).material, null);
  const html = expressionHtml(FIRST_SHOT);
  for (const key of [...Object.keys(LADDERS), 'tempo', 'material']) assert.match(html, new RegExp(`data-key="${key}"`));
  assert.match(html, /!shot/);
  assert.match(html, /close-up/);
  assert.match(html, /@material/);
  assert.doesNotMatch(html, /<script|style=/);
});

test('a link to factshift.center carries the shot: its Spw and its prompt, as text the canvas reads whole', () => {
  const shot = readShot('/a-projector-beam', '?shot=wide&lens=anamorphic&light=neon&from=left&move=rack-focus&ratio=scope&focus=center&material=vellum&tempo=1.4', DAY);
  const href = canvasHrefOf(shot);
  assert.match(href, /^https:\/\/factshift\.center\/#spw64=[A-Za-z0-9_-]+$/);
  const text = Buffer.from(href.split('#spw64=')[1], 'base64url').toString('utf8');
  assert.equal(text, canvasTextOf(shot));
  assert.ok(text.includes(promptOf(shot).midjourney), 'the prompt rides along');
  assert.ok(text.startsWith(spwOf(shot)));
  for (const result of [parse(text, { eventPolicy: 'none' }), parsePinned(text)]) assert.ok(result.success && !result.completeness?.proseFallback && result.errors.length === 0, text);
  const page = readFileSync(path.join(assets, 'index.html'), 'utf8');
  assert.ok(page.includes(`id="canvas" href="${canvasHrefOf(FIRST_SHOT)}"`), 'the page opens its first shot on the canvas');
});

test('the expression names the address\'s subject in its own element, so the page can say it whatever it arrived carrying', async () => {
  const { expressionHtml, readShot } = await import('../src/compose.js');
  const shot = readShot('/a-lamp-through-teal-glass', '?shot=wide', '2026-11-17');
  const html = expressionHtml(shot);
  assert.match(html, /<span class="mark subject">\{a lamp through teal glass\}<\/span>/);
  assert.match(html, /<span class="mark" data-op="action">!shot<\/span>/);
  assert.match(html, /<span class="mark" data-op="perspective">@material<\/span>/);
  assert.match(readFileSync(new URL('../assets/attention.js', import.meta.url), 'utf8'), /querySelector\(".subject"\)/, 'the page repaints it');
});

test('the three-shot beat parses whole on both readers and the page carries inline subject editing and all 91 surfaces', () => {
  const shot = readShot('/a-ceramic-teapot', '?shot=close-up&lens=85mm&light=lamplight&from=right&move=still&ratio=scope&focus=left-third&material=terrazzo', DAY);
  const script = beatScriptOf(shot);
  for (const framing of ['establishing', 'medium', 'close-up']) assert.ok(script.includes(`!shot[${framing}]{a ceramic teapot}`), framing);
  assert.match(beatHrefOf(shot), /^https:\/\/factshift\.center\/#spw64=[A-Za-z0-9_-]+$/);
  for (const result of [parse(script, { eventPolicy: 'none' }), parsePinned(script)]) {
    assert.ok(result.success && !result.completeness?.proseFallback && result.errors.length === 0, script);
  }
  const page = readFileSync(path.join(assets, 'index.html'), 'utf8');
  assert.ok(page.includes('id="subject-input"'), 'inline subject input');
  assert.ok(page.includes('id="vf-hud"'), 'viewfinder live gesture HUD');
  assert.ok(page.includes('id="material-select"'), 'all-materials picker');
  assert.ok(page.includes('id="beat-canvas"'), 'three-shot beat link');
  for (const m of MATERIALS) assert.ok(page.includes(`value="${m.slug}"`), `${m.slug} in picker`);
});

test('a link that says where it came from frames the visit by that place, and its own words still win', () => {
  for (const [via, place] of Object.entries(PLACES)) {
    for (const [key, word] of Object.entries(place)) {
      if (key === 'subject') continue;
      assert.ok(LADDERS[key]?.includes(word), `${via}: ${key} ${word} is a word on its ladder`);
    }
  }
  const held = readShot('/', '?via=bone.land', DAY);
  assert.equal(held.subject, 'the same frame, held still');
  assert.deepEqual([held.shot, held.move, held.light, held.ratio], ['medium', 'still', 'noon', 'square']);
  assert.equal(held.lens, dayShot(DAY).lens, 'what the place leaves, the day picks');
  assert.deepEqual(held.source, { via: 'bone.land', subject: 'the same frame, held still', words: ['medium', 'noon', 'still', 'square'] }, 'the page can say what the place gave, in ladder order');
  const told = readShot('/a-ripple', '?via=bone.land&light=neon', DAY);
  assert.deepEqual([told.subject, told.light, told.ratio], ['a ripple', 'neon', 'square'], "the link's own subject and words win over the place's");
  assert.equal(told.source.subject, '', 'a subject the link named is not the place\'s to say');
  assert.equal(readShot('/', '?via=mutex.buzz', DAY).subject, DEFAULT_SUBJECT, 'the folio comes from mutex.buzz, where a folio rests in the frame');
  assert.equal(readShot('/', '?via=tiktok', DAY).ratio, 'vertical', 'a place may frame without a subject');
  assert.equal(readShot('/', '?via=tiktok', DAY).subject, restingSubject(DAY));
  assert.equal(readShot('/', '?via=elsewhere.example', DAY).source, undefined, 'an unknown place frames nothing');
  // Once a place has framed it, the shot's own address carries every word, so a shared link does not change.
  const again = readShot(...addressOf(held).split('?').map((part, i) => (i ? `?${part}` : part)), '2027-01-02');
  assert.deepEqual([again.subject, again.shot, again.lens, again.ratio], [held.subject, held.shot, held.lens, held.ratio]);
});
