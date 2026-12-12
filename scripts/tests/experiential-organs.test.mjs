// The experiential organs, held to what they do through their public APIs, and
// the contracts they publish held to that. An organ mounts in a page; here a
// hand-made header and dock stand in, and events arrive in the order a
// browser sends them.
import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import * as sampleDock from '../../public/js/runtime/experiential/sample-dock.js';
import * as breadcrumbSpell from '../../public/js/runtime/experiential/breadcrumb-spell.js';
import * as experiential from '../../public/js/runtime/experiential/experiential.js';
import * as regionMenu from '../../public/js/runtime/regions/region-menu.js';
import * as sceneInteraction from '../../public/js/runtime/interaction/scene-interaction.js';
import * as contextualUi from '../../public/js/interface/contextual-ui.js';
import * as resonanceProbe from '../../public/js/runtime/attention/resonance-probe.js';
import * as attentionArchitecture from '../../public/js/runtime/attention/attention-architecture.js';
import { parseRouteList } from '../../public/js/kernel/route-utils.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ORGANS = { sampleDock, breadcrumbSpell, experiential, regionMenu, sceneInteraction, contextualUi, resonanceProbe, attentionArchitecture };
const {
  BREADCRUMB_ROUTE_REGISTRY, describeBreadcrumbRoute, describeBreadcrumbSummary, humanizePathPart, slugify, titleFromPath,
} = breadcrumbSpell;

test('each organ mounts, and a contract it publishes is its own and names a mount it exports', () => {
  for (const [name, organ] of Object.entries(ORGANS)) {
    const exported = organ.SPW_MODULE_EXPORT;
    assert.equal(typeof exported.mount, 'function', `${name} mounts`);
    if (!exported.contract) continue;
    assert.equal(exported.contract.id, exported.id, `${name}'s contract is its own`);
    assert.equal(typeof organ[exported.contract.mount], 'function', `${name}'s contract mounts with ${exported.contract.mount}, which it exports`);
  }
});

test('every organ the experiential orchestrator names is a module beside it, and it imports each', () => {
  const dir = path.join(ROOT, 'public/js/runtime/experiential');
  const source = readFileSync(path.join(dir, 'experiential.js'), 'utf8');
  for (const organ of experiential.SPW_EXPERIENTIAL_CONTRACT.organs) {
    assert.ok(existsSync(path.join(dir, `${organ}.js`)), `${organ}.js sits beside the orchestrator`);
    assert.match(source, new RegExp(`from ['"]\\./${organ}\\.js['"]`), `experiential.js imports ${organ}`);
  }
});

test('the sample dock does what its lead says: hover previews, holding grounds, arrows and swipes cycle, Escape lets go', async (t) => {
  const saved = { querySelector: document.querySelector, querySelectorAll: document.querySelectorAll, createElement: document.createElement, addEventListener: window.addEventListener, assign: window.location.assign };
  t.after(() => {
    Object.assign(document, { querySelector: saved.querySelector, querySelectorAll: saved.querySelectorAll, createElement: saved.createElement });
    window.addEventListener = saved.addEventListener;
    window.location.assign = saved.assign;
  });
  t.mock.timers.enable({ apis: ['setTimeout'] });

  let renders = 0;
  const on = {};
  const after = {};
  const went = [];
  const dock = {
    dataset: {}, hidden: false, html: '',
    setAttribute() {}, querySelector: () => null,
    addEventListener(type, fn) { on[type] = fn; },
    set innerHTML(html) { renders += 1; this.html = html; },
    get innerHTML() { return this.html; },
  };
  document.querySelector = (selector) => (selector === 'header' ? {} : null);
  document.querySelectorAll = () => [];
  document.createElement = () => dock;
  window.addEventListener = (type, fn) => { after[type] = fn; };
  window.location.assign = (href) => went.push(href);
  let routes = [{ href: '/about/', label: 'About' }, { href: '/design/', label: 'Design' }, { label: 'Somewhere' }];
  sampleDock.initSampleDock({ ensureHeaderTraceHost: () => ({ querySelector: () => null, appendChild() {} }), collectRelatedBreadcrumbRoutes: () => routes, titleFromPath: (at) => at });

  // A chip as the dock drew it: its index, its kind, and where a route opens.
  class Chip extends HTMLElement {
    constructor(dataset) {
      super();
      this.dataset = dataset;
    }
    closest() { return this; }
  }
  const chip = (index) => {
    const tag = dock.html.match(new RegExp(`<button[^>]*data-spw-sample-index="${index}"[^>]*>`))[0];
    const read = (name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
    const dataset = { spwSampleIndex: String(index), spwSampleKind: read('data-spw-sample-kind') };
    if (read('data-spw-sample-href')) dataset.spwSampleHref = read('data-spw-sample-href');
    return { target: new Chip(dataset), preventDefault() {}, stopPropagation() {} };
  };
  const pressed = () => Number(dock.html.match(/data-spw-sample-index="(\d+)"[^>]*aria-pressed="true"/)[1]);
  const held = () => dock.dataset.spwSampleState;

  // The page, then its related routes; a route that names no address opens home.
  assert.equal(dock.dataset.spwSampleCount, '4');
  for (const key of sampleDock.SPW_SAMPLE_DOCK_CONTRACT.dataset) assert.ok(key in dock.dataset, `the dock writes ${key}, as its contract says`);
  assert.deepEqual([pressed(), held(), dock.dataset.spwSampleKind], [0, 'preview', 'page']);
  assert.match(dock.html, /Current page context\./, "a page that names no action says it is the page's context");
  assert.match(dock.html, /data-spw-sample-index="3"[^>]*data-spw-sample-href="\/"/);

  // Hover previews without grounding, and choosing what is chosen draws nothing new.
  on.pointerover(chip(2));
  assert.deepEqual([pressed(), held()], [2, 'preview']);
  const drawn = renders;
  on.pointerover(chip(2));
  assert.equal(renders, drawn, 'the same preview twice is one draw');

  // Arrows cycle and wrap.
  on.keydown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(pressed(), 3);
  on.keydown({ key: 'ArrowRight', preventDefault() {} });
  assert.equal(pressed(), 0);
  on.keydown({ key: 'ArrowLeft', preventDefault() {} });
  assert.equal(pressed(), 3);

  // Holding a route grounds it, and the click the hold ends in opens nothing.
  on.pointerdown({ ...chip(1), clientX: 100, clientY: 10, pointerId: 1 });
  t.mock.timers.tick(220);
  assert.deepEqual([pressed(), held(), dock.dataset.spwSamplePinned], [1, 'pinned', 'true']);
  after.pointerup({ clientX: 100, clientY: 10, pointerId: 1 });
  on.click(chip(1));
  assert.deepEqual(went, [], 'a hold is not a tap');
  assert.equal(held(), 'pinned');

  // While something is grounded, hover leaves it; Escape lets it go.
  on.pointerover(chip(3));
  assert.equal(pressed(), 1);
  on.keydown({ key: 'Escape' });
  assert.deepEqual([held(), dock.dataset.spwSamplePinned], ['preview', 'false']);

  // A swipe left moves on, and a swipe right moves back.
  on.pointerdown({ ...chip(1), clientX: 200, clientY: 10, pointerId: 2 });
  after.pointerup({ clientX: 120, clientY: 14, pointerId: 2 });
  assert.equal(pressed(), 2);
  on.pointerdown({ ...chip(2), clientX: 100, clientY: 10, pointerId: 3 });
  after.pointerup({ clientX: 180, clientY: 12, pointerId: 3 });
  assert.equal(pressed(), 1);

  // A tap on a route opens it.
  on.pointerdown({ ...chip(2), clientX: 50, clientY: 10, pointerId: 4 });
  after.pointerup({ clientX: 51, clientY: 10, pointerId: 4 });
  on.click(chip(2));
  assert.deepEqual(went, ['/design/']);

  // Ground the last route, then let the page lose it: the pin goes with it.
  sampleDock.pinSampleIndex(3);
  assert.equal(held(), 'pinned');
  routes = routes.slice(0, 1);
  sampleDock.renderSampleDock();
  assert.deepEqual([dock.dataset.spwSampleCount, held(), pressed()], ['2', 'preview', 0]);
});

test('breadcrumb strings and paths normalize predictably, and every route the registry knows is described as it says', () => {
  assert.equal(slugify('Route Sorter Anchor!'), 'route-sorter-anchor');
  assert.equal(slugify(''), '');
  for (const text of ['Route Sorter Anchor!', '  two  spaces ', 'Ünïcode & more', 'already-a-slug']) assert.equal(slugify(slugify(text)), slugify(text), `a slug of "${text}" is its own slug`);
  assert.equal(humanizePathPart('route_sorter'), 'route sorter');
  assert.equal(humanizePathPart('!special_topic'), 'special topic');
  assert.equal(titleFromPath('/design/folios/'), 'Folios');
  assert.equal(titleFromPath('/curriculum/'), 'Curriculum');
  assert.equal(titleFromPath('/'), 'Home');
  for (const [route, { label }] of Object.entries(BREADCRUMB_ROUTE_REGISTRY)) {
    assert.deepEqual([describeBreadcrumbRoute(route).href, describeBreadcrumbRoute(route).label], [route, label]);
  }

  const summary = (more) => describeBreadcrumbSummary({ surface: 'design', routeParts: ['design', 'folios'], pageResponsibility: 'visual study', pagePrimaryAction: 'explore folios', activeFrameSigil: null, activeMode: null, ...more });
  assert.equal(summary({ activeFrameSigil: '#>folio-hero' }), 'folios · visual study · #>folio-hero');
  assert.equal(summary({}), 'folios · visual study');
  assert.equal(summary({ pageResponsibility: '' }), 'folios · explore folios', 'with no responsibility, the page says its action');
  assert.equal(summary({ pageResponsibility: '', pagePrimaryAction: '' }), 'folios');
  assert.equal(summary({ routeParts: [], surface: '' }), 'home · visual study');
});

// A related route is offered to a reader in the sample dock, so it must be a
// page this site serves. Each owed one says why; the suite fails on a dead
// route not named here, and on one named here that has been fixed.
const OWED_ROUTES = new Map([
  ['/topics/software/memory/', 'the curriculum names a topic page not written yet'],
  ['https://spw.quest', 'a related route is a path on this site: an address on another site reads as Home'],
  ['https://texture.website', 'a related route is a path on this site: an address on another site reads as Home'],
  ['https://wap.mom', 'a related route is a path on this site: an address on another site reads as Home'],
  ['https://trope.wiki', 'a related route is a path on this site: an address on another site reads as Home'],
  ['https://factshift.center', 'a related route is a path on this site: an address on another site reads as Home'],
  ['https://github.com/spwashi/spw-workbench', 'a related route is a path on this site: an address on another site reads as Home'],
]);

test('every route a page offers as related is a page this site serves, or an owed one says why not', () => {
  const pages = execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').filter((file) => !/^(?:workers|node_modules|\.)/.test(file));
  const serves = (route) => (route.endsWith('/') ? existsSync(path.join(ROOT, route, 'index.html')) : ['', '.html', '/index.html'].some((tail) => existsSync(path.join(ROOT, `${route}${tail}`))));
  const dead = new Map();
  let named = 0;
  for (const page of pages) {
    for (const [, list] of readFileSync(path.join(ROOT, page), 'utf8').matchAll(/data-spw-related-routes="([^"]*)"/g)) {
      for (const route of list.split('|').map((one) => one.trim().replace(/[?#].*/, '')).filter(Boolean)) {
        named += 1;
        if (route.startsWith('/') && serves(route)) continue;
        dead.set(route, [...(dead.get(route) ?? []), page]);
      }
    }
  }
  assert.ok(named > 1000, `${named} related routes read`);
  const unnamed = [...dead].filter(([route]) => !OWED_ROUTES.has(route)).map(([route, from]) => `${route} (named by ${from.slice(0, 3).join(', ')})`);
  assert.deepEqual(unnamed, [], 'routes a reader could be offered that open nothing here');
  assert.deepEqual([...OWED_ROUTES.keys()].filter((route) => !dead.has(route)), [], 'owed routes that are fixed: remove them from OWED_ROUTES');
  assert.equal(parseRouteList('https://spw.quest')[0], '/', 'the reason the owed addresses give');
});

test('every attribute the attention architecture names is styled, or read by a script besides its own', () => {
  const read = (pattern) => execFileSync('git', ['ls-files', pattern], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  const css = read('public/css/**').filter((file) => file.endsWith('.css')).map((file) => readFileSync(path.join(ROOT, file), 'utf8')).join('\n');
  const scripts = read('public/js/**').filter((file) => file.endsWith('.js') && !file.endsWith('/attention-architecture.js')).map((file) => readFileSync(path.join(ROOT, file), 'utf8')).join('\n');
  const names = Object.values(attentionArchitecture.ATTENTION_ARCHITECTURE_CONTRACT.attributes);
  assert.ok(names.length > 20, `${names.length} attributes named`);
  for (const name of names) assert.ok(css.includes(`[${name}`) || scripts.includes(name), `${name} is named, and nothing styles or reads it`);
});
