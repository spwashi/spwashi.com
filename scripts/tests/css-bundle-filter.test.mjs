/**
 * Unit checks for incremental CSS bundle selection (no DOM).
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';

import {
  BEHAVIOR_SCOPES,
  filterBundleTargets,
  listBundleTargets,
  normalizeCssSourceHref,
  onlyTokensForTargets,
  parseStyleImports,
  resolveCanonicalRouteSurface,
  resolveScopedStylesheets,
  ROUTE_SCOPES,
  routeBundleHref,
  targetsForSourcePaths,
} from '../typed/css-manifest.mjs';
import { buildCssBundles, stripManifestAndImports } from '../typed/css-bundle.mjs';

describe('css-manifest incremental filters', () => {
  it('bundle flattening strips layer declarations without consuming layer blocks', () => {
    assert.equal(
      stripManifestAndImports('@layer reset, tokens, routes;\n.example { color: red; }'),
      '.example { color: red; }',
    );
    assert.equal(
      stripManifestAndImports('@layer surface {\n  .example { color: red; }\n}'),
      '@layer surface {\n  .example { color: red; }\n}',
    );
  });

  it('authored container queries use one valid nearest-container condition', async () => {
    const sources = await Promise.all([
      '../../public/css/components/frames.css',
      '../../public/css/components/content.css',
      '../../public/css/routes/surfaces/home.css',
    ].map((file) => readFile(new URL(file, import.meta.url), 'utf8')));

    for (const source of sources) {
      assert.doesNotMatch(source, /@container[^\n{]+,\s*[\w-]+\s*\(/u);
    }
  });

  it('parseStyleImports preserves external query and hash components', () => {
    const imports = parseStyleImports(`
      @import url("https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap");
      @import url("https://fonts.googleapis.com/css2?family=Newsreader:wght@300;600&display=swap#latin");
      @import url('/public/css/tokens/core.css?v=2#tokens') layer(tokens);
    `);

    assert.deepEqual(imports, [
      {
        file: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap',
        layer: null,
        external: true,
      },
      {
        file: 'https://fonts.googleapis.com/css2?family=Newsreader:wght@300;600&display=swap#latin',
        layer: null,
        external: true,
      },
      {
        file: '/public/css/tokens/core.css',
        layer: 'tokens',
        external: false,
      },
    ]);
  });

  it('normalizeCssSourceHref accepts repo-relative and root href', () => {
    assert.equal(normalizeCssSourceHref('public/css/routes/surfaces/home.css'), '/public/css/routes/surfaces/home.css');
    assert.equal(normalizeCssSourceHref('/public/css/tokens/core.css'), '/public/css/tokens/core.css');
  });

  it('filterBundleTargets selects route and skips core', () => {
    const targets = listBundleTargets();
    const filtered = filterBundleTargets(targets, { only: ['home', 'console'], skipCore: true });
    assert.ok(filtered.every((t) => t.kind !== 'core'));
    assert.ok(filtered.some((t) => t.kind === 'route' && t.scope === 'home'));
    assert.ok(filtered.some((t) => t.kind === 'behavior' && t.scope === 'console'));
  });

  it('targetsForSourcePaths maps home surface CSS to home route', () => {
    const affected = targetsForSourcePaths(['public/css/routes/surfaces/home.css'], {
      coreSourceHrefs: ['/public/css/tokens/core.css'],
    });
    assert.equal(affected.length, 1);
    assert.equal(affected[0].kind, 'route');
    assert.equal(affected[0].scope, 'home');
    assert.deepEqual(onlyTokensForTargets(affected), ['route:home']);
  });

  it('targetsForSourcePaths maps core token to core when listed', () => {
    const affected = targetsForSourcePaths(['/public/css/tokens/core.css'], {
      coreSourceHrefs: ['/public/css/tokens/core.css'],
    });
    assert.ok(affected.some((t) => t.kind === 'core'));
  });

  it('targetsForSourcePaths ignores generated bundles', () => {
    const affected = targetsForSourcePaths(['public/css/bundles/routes/home.css'], {
      coreSourceHrefs: [],
    });
    assert.equal(affected.length, 0);
  });

  it('software surface aliases to topics route CSS', () => {
    assert.equal(resolveCanonicalRouteSurface('software'), 'topics');
    assert.equal(routeBundleHref('software'), '/public/css/bundles/routes/topics.css');
    const sheets = resolveScopedStylesheets({
      surface: 'software',
      features: ['metrics', 'console'],
    });
    assert.ok(sheets.some((s) => s.href === '/public/css/bundles/core.css'));
    assert.ok(sheets.some((s) => s.kind === 'route' && s.scope === 'topics'));
    assert.ok(sheets.some((s) => s.kind === 'behavior' && s.scope === 'metrics'));
  });

  it('the three services offer surfaces share one route bundle', () => {
    for (const surface of ['services-creator', 'services-ecosystem', 'services-systems']) {
      assert.equal(resolveCanonicalRouteSurface(surface), 'services-surface');
      assert.equal(routeBundleHref(surface), '/public/css/bundles/routes/services-surface.css');
    }
    assert.equal(routeBundleHref('services-care'), '/public/css/bundles/routes/services-care.css');
  });

  it('folios surface aliases to website route CSS', () => {
    assert.equal(resolveCanonicalRouteSurface('folios'), 'website');
    assert.equal(routeBundleHref('folios'), '/public/css/bundles/routes/website.css');
    const sheets = resolveScopedStylesheets({ surface: 'folios' });
    assert.ok(sheets.some((s) => s.kind === 'route' && s.scope === 'website'));
  });

  it('literal parser tool owns a route-scoped proof bundle', () => {
    assert.equal(
      routeBundleHref('tools-spw-parser'),
      '/public/css/bundles/routes/tools-spw-parser.css',
    );
    const sheets = resolveScopedStylesheets({
      surface: 'tools-spw-parser',
      features: ['console'],
    });
    assert.ok(sheets.some((s) => s.kind === 'route' && s.scope === 'tools-spw-parser'));
  });

  it('filterBundleTargets resolves software alias to topics bundle', () => {
    const filtered = filterBundleTargets(listBundleTargets(), {
      only: ['software'],
      skipCore: true,
    });
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].scope, 'topics');
  });

  it('play owns the kinetic hero CSS instead of charging every route', () => {
    const sheets = resolveScopedStylesheets({ surface: 'play' });
    assert.ok(sheets.some((sheet) => sheet.kind === 'route' && sheet.scope === 'play'));
    assert.ok(
      targetsForSourcePaths(['public/css/components/spw-hero-kinetic-stage.css'], {
        coreSourceHrefs: [],
      }).some((target) => target.kind === 'route' && target.scope === 'play'),
    );
  });

  it('seed-card CSS follows the two route surfaces that host its module', () => {
    const targets = targetsForSourcePaths(['public/css/components/cards/seed-card.css'], {
      coreSourceHrefs: [],
    });
    assert.deepEqual(
      targets
        .filter((target) => target.kind === 'route')
        .map((target) => target.scope)
        .sort(),
      ['newyear', 'services'],
    );
  });

  it('payment-card CSS follows the services support surface', () => {
    const targets = targetsForSourcePaths(['public/css/components/cards/payment-card.css'], {
      coreSourceHrefs: [],
    });
    assert.deepEqual(
      targets
        .filter((target) => target.kind === 'route')
        .map((target) => target.scope)
        .sort(),
      ['services'],
    );
  });

  it('a scope listing is delivery; route-owned CSS may omit style.css', async () => {
    const styleSource = await readFile(new URL('../../public/css/style.css', import.meta.url), 'utf8');
    const imported = new Set(parseStyleImports(styleSource).map((item) => item.file));

    assert.equal(imported.has('/public/css/components/cards/payment-card.css'), false);
    assert.equal(imported.has('/public/css/components/cards/profile-card.css'), false);
    assert.ok(
      targetsForSourcePaths(['public/css/components/cards/payment-card.css'], {
        coreSourceHrefs: [],
      }).some((target) => target.kind === 'route' && target.scope === 'services'),
    );
    assert.ok(
      targetsForSourcePaths(['public/css/components/cards/profile-card.css'], {
        coreSourceHrefs: [],
      }).some((target) => target.kind === 'route' && target.scope === 'tools-profile'),
    );
    assert.ok(
      targetsForSourcePaths(['public/css/components/cards/profile-card.css'], {
        coreSourceHrefs: [],
      }).some((target) => target.kind === 'route' && target.scope === 'tools-character-sheet'),
    );
  });

  it('style.css extras still need a scope so payload can attach them', async () => {
    const styleSource = await readFile(new URL('../../public/css/style.css', import.meta.url), 'utf8');
    const scoped = new Set([...Object.values(ROUTE_SCOPES), ...Object.values(BEHAVIOR_SCOPES)].flat());
    const extras = parseStyleImports(styleSource)
      .map((item) => item.file)
      .filter((file) => file !== '/public/css/style-core.css' && !/^https?:\/\//i.test(file));

    for (const file of extras) {
      assert.ok(scoped.has(file), `${file} is imported by style.css but has no route/behavior scope`);
    }
  });

  it('soft budgets evaluate delivered bytes (comments stripped) rather than committed source bytes', async () => {
    const results = await buildCssBundles({
      check: true,
      only: ['route:website', 'behavior:console'],
    });
    assert.equal(results.length, 2);
    for (const result of results) {
      assert.ok(result.deliveredBytes > 0 && result.deliveredBytes < result.bytes, `${result.scope} strips prose for delivery`);
      assert.ok(result.deliveredGzipBytes > 0 && result.deliveredGzipBytes < result.deliveredBytes, `${result.scope} reports wire gzip bytes`);
      assert.equal(result.overBudget, result.deliveredBytes > result.budgetBytes, `${result.scope} compares budget against deliveredBytes`);
      assert.equal(result.overBudget, false, `${result.scope} stays under delivered soft budget`);
    }
  });
});
