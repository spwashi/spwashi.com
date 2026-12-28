// texture.website as files: a vocabulary for material prompts, its readings, and the page every path falls back to.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { carriedShell } from '../carry.mjs';
import { assertIconPng } from '../../lib/png.js';
import { CLASSES, FORMATS, LADDERS, MATERIALS, PHRASES, PIVOTS, POSTURES, RELATIONS, STYLE_REFS, TECHNIQUES, VIEWS, slug } from '../src/vocabulary.js';
import { lightFromVector, stepScale } from '../assets/daily.js';
import { parse } from '../../../public/js/semantic/spw-workbench-reader.js';

const root = path.dirname(fileURLToPath(new URL('../wrangler.jsonc', import.meta.url)));
const assets = path.join(root, 'assets');

test('the unit is files only: no script, and every unknown path falls back to the page', () => {
  const config = JSON.parse(readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.equal(config.main, undefined);
  assert.equal(config.assets.not_found_handling, 'single-page-application');
});

test('each carried file is what carry.mjs writes', async () => {
  for (const [file, body] of await carriedShell()) assert.equal(readFileSync(path.join(assets, file), 'utf8'), body, `assets/${file}: run node workers/texture-website/carry.mjs`);
});

test('every material has a class, a unique slug and its readings; every ladder word has its phrase', () => {
  assert.equal(new Set(MATERIALS.map((m) => m.slug)).size, MATERIALS.length, 'no two materials share a path word');
  for (const m of MATERIALS) {
    assert.ok(CLASSES[m.cls].qualities.length >= 2, m.slug);
    for (const ext of ['txt', 'spw']) assert.ok(existsSync(path.join(assets, `${m.slug}.${ext}`)), `${m.slug}.${ext}`);
  }
  for (const key of ['scale', 'light', 'wear', 'process', 'scene', 'lens', 'beat', 'trace']) for (const word of LADDERS[key]) assert.ok(word in PHRASES[key], `${key} ${word}`);
  for (const word of LADDERS.format) assert.ok(FORMATS[word]?.params, word);
  for (const words of Object.values(LADDERS)) assert.equal(new Set(words.map(slug)).size, words.length, 'ladder words read apart in the address');
  assert.equal(Object.keys(RELATIONS).filter(Boolean).join(''), '.^*~=@?!%');
});

test('every pivot teaches a technique with a source, every technique has a pivot, and every view has a name read as a path word', () => {
  for (const p of PIVOTS) assert.ok(TECHNIQUES[p.technique], p.id);
  const covered = new Set(PIVOTS.map((p) => p.technique));
  for (const id of Object.keys(TECHNIQUES)) assert.ok(covered.has(id), `technique ${id} has a pivot`);
  for (const t of Object.values(TECHNIQUES)) assert.match(t.source, /^https:\/\//, t.name);
  for (const [key, view] of Object.entries(VIEWS)) { assert.equal(slug(key), key); assert.match(view.name, /@$/); }
});

test('the page carries scripts-off pivot links, visual catalog swatches, layer composer hooks, and four-slot Spw parses whole', () => {
  const page = readFileSync(path.join(assets, 'index.html'), 'utf8');
  assert.ok(page.includes('class="tile-toggle"'), '2x2 tile toggle');
  assert.ok(page.includes('class="layer-bar"'), 'inline layer bar');
  assert.ok(page.includes('class="tune"'), 'phone steppers');
  assert.ok(page.includes('class="day-prompt"'), "the day's sentence");
  assert.ok(page.includes('class="panel-line"'), 'the line beside the picture');
  assert.ok(page.includes('rel="manifest"'), 'installable');
  assert.ok(page.includes('class="panel-actions"'), 'copy and studio');
  assert.ok(page.includes('id="material-list"'), 'material datalist');
  assert.ok(page.includes('class="catalog-filters"'), 'class filter bar');
  assert.ok(page.includes('data-catalog-search'), 'catalog instant search');
  assert.ok(page.includes('href="/fonts.css"'), 'carried editorial and mono faces');
  assert.ok(existsSync(path.join(assets, 'fonts.css')), 'fonts.css carried');
  assert.ok(page.includes('class="prompt-dock"'), 'style ref and posture dock');
  assert.ok(page.includes('class="stage-hud"') && page.includes('class="stage-light-ray"'), 'direct stage light-angle and scale HUD');
  assert.ok(page.includes('href="/pinch.css"') && existsSync(path.join(assets, 'pinch.js')), 'ecosystem pinch carried for stage scale');
  assert.equal(stepScale('close', 'in'), 'macro');
  assert.equal(stepScale('macro', 'in'), null);
  assert.equal(stepScale('close', 'out'), "arm's length");
  assert.equal(stepScale('far', 'out'), null);
  assert.equal(lightFromVector(0.8, 0).from, 'right');
  assert.equal(lightFromVector(-0.8, 0).from, 'left');
  assert.equal(lightFromVector(0, -0.8).from, 'above');
  assert.equal(lightFromVector(0, 0.8).from, 'below');
  assert.equal(lightFromVector(0.05, 0.05).from, 'behind');
  assert.ok(Object.keys(STYLE_REFS).includes('self') && Object.keys(POSTURES).includes('potential'), 'curated style refs and optical postures');
  assert.ok(page.includes('class="pivot-link"'), 'scripts-off pivot links');
  assert.ok(page.includes('loading="lazy"'), 'lazy swatch thumbnails');
  assert.doesNotMatch(page, /\sstyle=|<style|<script>|\son[a-z]+=/i, 'no inline style, script or handler');
  const line = '~terrazzo[close, lamplight, worn, riso]{~sea-glass}(wall)<tile>';
  const res = parse(line, { eventPolicy: 'none' });
  assert.ok(res.success && !res.completeness?.proseFallback && res.errors.length === 0, line);
});

test('every material has an image Midjourney can fetch: a small PNG whose hash its manifest holds', () => {
  const manifest = JSON.parse(readFileSync(path.join(assets, 'images.json'), 'utf8'));
  for (const m of MATERIALS) {
    const bytes = readFileSync(path.join(assets, `${m.slug}.png`));
    assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10], `${m.slug}.png is a PNG`);
    assert.ok(bytes.length < 40 * 1024, `${m.slug}.png stays small`);
    assert.ok(manifest.files[m.slug], `${m.slug} is in the manifest`);
  }
  assert.match(readFileSync(path.join(assets, '_headers'), 'utf8'), /^\/\*\.png\n  Cache-Control: public, max-age=86400\n  Cross-Origin-Resource-Policy: cross-origin$/m);
});

test('new style studies have local previews and externally fetchable reference addresses', () => {
  for (const key of ['plum-diffusion', 'tidal-enamel']) {
    const ref = STYLE_REFS[key];
    assert.match(ref.url, /^https:\/\/texture\.website\/.+-style\.jpg$/);
    assert.ok(existsSync(path.join(assets, ref.preview.slice(1))), `${key} preview exists`);
    assert.ok(readFileSync(path.join(assets, ref.preview.slice(1))).length < 10 * 1024);
    assert.ok(readFileSync(path.join(assets, new URL(ref.url).pathname.slice(1))).length < 200 * 1024);
  }
  assert.match(readFileSync(path.join(assets, '_headers'), 'utf8'), /\/\*-style\.jpg\n  Cache-Control: public, max-age=86400\n  Cross-Origin-Resource-Policy: cross-origin\n  Access-Control-Allow-Origin: \*/);
});

test('the page installs: a manifest, a home-screen mark, and a shell that keeps the vocabulary', () => {
  const manifest = JSON.parse(readFileSync(path.join(assets, 'manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.ok(manifest.icons.some((icon) => icon.src === '/icon-192.png' && icon.sizes === '192x192'));
  assert.ok(manifest.icons.some((icon) => icon.src === '/icon-512.png' && icon.sizes === '512x512'));
  for (const size of [192, 512]) {
    const icon = readFileSync(path.join(assets, `icon-${size}.png`));
    assertIconPng(icon, size, `icon-${size}.png`);
  }
  const sw = readFileSync(path.join(assets, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "texture-[0-9a-f]{12}";/);
  assert.ok(sw.includes('"/vocabulary.json"') && sw.includes('"/laws.json"') && sw.includes('"/daily.js"') && sw.includes('"/texture.js"'));
  const laws = JSON.parse(readFileSync(path.join(assets, 'laws.json'), 'utf8'));
  assert.equal(laws.marks.join(''), '.^*~=@?!%');
  assert.deepEqual(laws.plain, RELATIONS['']);
  for (const mark of laws.marks) assert.deepEqual(laws.laws[mark], RELATIONS[mark], `laws.json matches RELATIONS[${mark}]`);
  assert.match(readFileSync(path.join(assets, '_headers'), 'utf8'), /^\/laws\.json\n  Cache-Control: public, max-age=300\n  Access-Control-Allow-Origin: \*$/m);
  assert.match(readFileSync(path.join(assets, 'texture.js'), 'utf8'), /serviceWorker\.register\("\/sw\.js"\)/);
  assert.match(readFileSync(path.join(assets, '_headers'), 'utf8'), /^\/sw\.js\n  Cache-Control: no-cache$/m);
});

test('symmetry rail and shared folio-pattern.js carry cleanly in the shell', async () => {
  const page = readFileSync(path.join(assets, 'index.html'), 'utf8');
  assert.ok(page.includes('class="fold-print"') && page.includes('class="fold-rail"') && page.includes('class="mode-brief"'));
  const sw = readFileSync(path.join(assets, 'sw.js'), 'utf8');
  assert.ok(sw.includes('"/folio-pattern.js"'));
  for (const key of ['pine-resin', 'cicada-wing', 'mycelium-paper', 'honeycomb-wax']) {
    const ref = STYLE_REFS[key];
    assert.ok(ref && existsSync(path.join(assets, ref.preview.slice(1))), `${key} preview carried`);
    assert.ok(readFileSync(path.join(assets, ref.preview.slice(1))).length < 10 * 1024, `${key} preview small`);
    assert.ok(readFileSync(path.join(assets, `${key}-style.jpg`)).length < 200 * 1024, `${key} style small`);
  }
  for (const view of Object.values(VIEWS)) assert.ok(view.brief && view.pace, `${view.name} has brief and pace`);
  const { patternSvg, readPattern } = await import('../assets/folio-pattern.js');
  const spec = readPattern(new URLSearchParams('pattern=cell&order=6&depth=3&seed=991'));
  assert.match(patternSvg({ ...spec, stroke: 'currentColor' }), /stroke="currentColor"/);
});
