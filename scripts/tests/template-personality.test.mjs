/**
 * Page template personality + normalization contracts.
 * Covers PAGE_FAMILY_PERSONALITY fill, authored-wins, token normalize.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  PAGE_FAMILY_PERSONALITY,
  renderTemplate,
  resolvePageFamilyPersonality,
  TEMPLATE_INTERNALS,
} from '../template.mjs';

const { normalizeTokenList, normalizePageFamily, normalizeRelatedRoutes } = TEMPLATE_INTERNALS;

describe('page family personality map', () => {
  it('exports stable family keys with spatial and editorial dimensions', () => {
    assert.ok(Object.keys(PAGE_FAMILY_PERSONALITY).length >= 20);
    for (const [family, personality] of Object.entries(PAGE_FAMILY_PERSONALITY)) {
      assert.equal(typeof personality.layout, 'string', `${family}.layout`);
      assert.equal(typeof personality.density, 'string', `${family}.density`);
      assert.equal(typeof personality.context, 'string', `${family}.context`);
      assert.equal(typeof personality.wonder, 'string', `${family}.wonder`);
      assert.equal(typeof personality.modes, 'string', `${family}.modes`);
      assert.ok(personality.layout.length > 0);
      assert.ok(personality.wonder.includes(' ') || personality.wonder.length > 3);
    }
  });

  it('resolves known families and rejects unknown', () => {
    assert.equal(resolvePageFamilyPersonality('playfield').layout, 'wide');
    assert.equal(resolvePageFamilyPersonality('Play Field')?.layout, undefined); // normalize collapses
    assert.equal(resolvePageFamilyPersonality('PLAYFIELD').layout, 'wide');
    assert.equal(resolvePageFamilyPersonality('not-a-family'), null);
  });
});

describe('token normalization', () => {
  it('dedupes and lowercases token lists', () => {
    assert.equal(
      normalizeTokenList('  Read  Inspect read COMPARE  inspect '),
      'read inspect compare',
    );
  });

  it('normalizes page-family kebab', () => {
    assert.equal(normalizePageFamily('Kernel Portrait'), 'kernel-portrait');
    assert.equal(normalizePageFamily('runtime_observatory'), 'runtime-observatory');
  });

  it('normalizes related routes with trailing slash', () => {
    const out = normalizeRelatedRoutes('/about|/tools|https://spwashi.com/play|https://texture.website');
    assert.equal(out, '/about/|/tools/|/play/|https://texture.website/');
  });
});

describe('renderTemplate body personality', () => {
  it('fills missing layout/density/context/wonder/modes from page-family', async () => {
    const source = `<spw-page title="T" description="D" canonical="https://spwashi.com/t/" page_family="playfield"></spw-page>
<!DOCTYPE html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body data-spw-page-family="playfield" data-spw-page-role="game-hub">
<main id="main-content"></main>
</body>
</html>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-fill' });
    assert.equal(warnings.length, 0);
    assert.match(output, /data-spw-layout="wide"/);
    assert.match(output, /data-spw-density="balanced"/);
    assert.match(output, /data-spw-context="play"/);
    assert.match(output, /data-spw-wonder="projection resonance consequence"/);
    assert.match(output, /data-spw-page-modes="read play explore"/);
    assert.match(output, /property="og:title"/);
    assert.doesNotMatch(output, /<spw-site-head/);
    assert.doesNotMatch(output, /<spw-page/);
  });

  it('never overwrites authored layout/density/context/wonder/modes', async () => {
    const source = `<spw-page
  title="About"
  description="About the practice"
  canonical="https://spwashi.com/about/"
  page_family="kernel-portrait"
  layout="newspaper"
  wonder="orientation consequence resonance"
  page_modes="reading compare navigate"
></spw-page>
<!DOCTYPE html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body
  data-spw-page-family="kernel-portrait"
  data-spw-layout="newspaper"
  data-spw-density="compact"
  data-spw-context="publishing"
  data-spw-wonder="orientation consequence resonance"
  data-spw-page-modes="reading compare navigate"
  data-spw-page-role="kernel-identity-register">
<main></main>
</body>
</html>`;
    const { output } = await renderTemplate(source, { sourceLabel: 'test-authored' });
    assert.match(output, /data-spw-layout="newspaper"/);
    assert.match(output, /data-spw-density="compact"/);
    assert.match(output, /data-spw-context="publishing"/);
    assert.doesNotMatch(output, /data-spw-density="roomy"/);
    assert.doesNotMatch(output, /data-spw-context="reflection"/);
    assert.doesNotMatch(output, /data-spw-layout="reading"/);
    assert.match(output, /data-spw-wonder="orientation consequence resonance"/);
  });

  it('normalizes duplicate tokens on body during render', async () => {
    const source = `<spw-page title="T" description="D" canonical="https://spwashi.com/x/"></spw-page>
<!DOCTYPE html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body data-spw-page-family="toolbench" data-spw-features="operators operators navigator" data-spw-wonder="Locality locality Consequence">
<main></main>
</body>
</html>`;
    const { output } = await renderTemplate(source, { sourceLabel: 'test-normalize' });
    assert.match(output, /data-spw-features="operators navigator"/);
    assert.match(output, /data-spw-wonder="locality consequence"/);
  });

  it('decodes directive attribute entities before escaping generated metadata', async () => {
    const source = `<spw-page
  title="Spwashi • #&gt; Frame &amp; &lt;Concept&gt;"
  description="Compare frame &amp; concept."
  canonical="https://spwashi.com/operators/frame/"
  surface="software"
  stylesheet_mode="scoped"
  extra_styles="/public/css/effects/cinematic.css"
></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body data-spw-surface="software"><main><h1>Frame</h1></main></body>
</html>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-entities' });
    assert.deepEqual(warnings, []);
    assert.match(output, /<title>Spwashi • #&gt; Frame &amp; &lt;Concept&gt;<\/title>/);
    assert.doesNotMatch(output, /&amp;(?:gt|lt|amp);/);
    assert.equal(
      output.match(/href="\/public\/css\/effects\/cinematic\.css"/g)?.length,
      1,
    );
  });

  it('preserves an explicit robots directive in the shared head', async () => {
    const source = `<spw-page title="QA bench" robots="noindex"></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body><main></main></body>
</html>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-robots' });
    assert.deepEqual(warnings, []);
    assert.match(output, /<meta name="robots" content="noindex" \/>/);
  });

  it('keeps Search beside the brand so pocket toggle chrome can still open it', async () => {
    const source = `<spw-page title="Home" description="Home" canonical="https://spwashi.com/"></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body>
<spw-site-header current="Home"></spw-site-header>
<main></main>
</body>
</html>`;
    const { output } = await renderTemplate(source, { sourceLabel: 'test-search-brand' });
    assert.match(output, /class="header-brand"[\s\S]*data-spw-site-search-open[\s\S]*<\/div>/);
    assert.doesNotMatch(
      output,
      /class="spw-header-actions"[^>]*>[\s\S]*data-spw-site-search-open/,
    );
  });

  it('deduplicates BreadcrumbList JSON-LD on Home and emits mobile-web-app-capable', async () => {
    const homeSource = `<spw-page title="Spwashi" description="Home" canonical="https://spwashi.com/"></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body><main></main></body>
</html>`;
    const { output: homeOut } = await renderTemplate(homeSource, { sourceLabel: 'test-home-breadcrumbs' });
    assert.match(homeOut, /<meta content="yes" name="mobile-web-app-capable" \/>/);
    const homeBreadcrumbs = JSON.parse(homeOut.match(/<script data-spw-generated="breadcrumbs"[^>]*>([\s\S]*?)<\/script>/)[1]);
    assert.equal(homeBreadcrumbs.itemListElement.length, 1);
    assert.equal(homeBreadcrumbs.itemListElement[0].name, 'Home');

    const subSource = `<spw-page title="Spwashi • Play" description="Play" canonical="https://spwashi.com/play/"></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body><spw-site-header current="Play"></spw-site-header><main></main></body>
</html>`;
    const { output: subOut } = await renderTemplate(subSource, { sourceLabel: 'test-play-header' });
    const subBreadcrumbs = JSON.parse(subOut.match(/<script data-spw-generated="breadcrumbs"[^>]*>([\s\S]*?)<\/script>/)[1]);
    assert.equal(subBreadcrumbs.itemListElement.length, 2);
    assert.equal(subBreadcrumbs.itemListElement[1].name, 'Play');
    assert.match(subOut, /class="spw-header-action spw-header-action--cauldron" href="#media-cauldron" aria-current="location"/);
  });
});

describe('site footer', () => {
  it('expands the includes its partial holds', async () => {
    const { output: html } = await renderTemplate('<spw-page title="t"></spw-page><body><main></main><spw-site-footer></spw-site-footer></body>', { sourceLabel: 'test-footer' });
    assert.ok(!html.includes('<spw-include'), 'no include is left for the browser');
    assert.match(html, /class="spw-scripts-off-note"/);
  });
});

describe('renderTemplate body font preload', () => {
  const page = (attrs = '') => `<spw-page title="T" description="D" canonical="https://spwashi.com/t/"${attrs}></spw-page>
<!DOCTYPE html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body><main id="main-content"></main></body>
</html>`;

  it('preloads the body face once, at the address its @font-face asks for', async () => {
    const { readFile } = await import('node:fs/promises');
    const fonts = await readFile(new URL('../../public/css/tokens/fonts.css', import.meta.url), 'utf8');
    const { output } = await renderTemplate(page(), { sourceLabel: 'test-font-preload' });
    const preloads = [...output.matchAll(/<link href="([^"]+)" rel="preload" as="font" type="font\/woff2" crossorigin \/>/g)].map((m) => m[1]);
    assert.deepEqual(preloads, ['/public/fonts/jetbrains-mono-latin.woff2']);
    assert.ok(fonts.includes(`url("${preloads[0]}")`), 'fonts.css loads the same file');
  });

  it('leaves the preload out when the page says font_preload="off"', async () => {
    const { output } = await renderTemplate(page(' font_preload="off"'), { sourceLabel: 'test-font-preload-off' });
    assert.doesNotMatch(output, /as="font"/);
  });
});
