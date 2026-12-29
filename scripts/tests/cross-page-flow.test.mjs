/**
 * Cross-page flow infrastructure contracts.
 *
 * Holds the structural invariants that prevent cross-page footguns:
 *   1. Single-source route canonicalization in <spw-site-header> (no trailing-slash drift).
 *   2. Paired (label, href) Next-exit resolution shared between build-time footer and runtime,
 *      with every RULE target verified against real routes and static anchors on disk.
 *   3. Symmetric, respectful intent priming in navigation-locomotion.js with clean teardown.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

import {
  ROUTE_EXITS,
  isDistinctDestination,
  labelForRoute,
  normalizeRouteDirectory,
  normalizeRouteHref,
  resolvePageNextExit,
} from '../../public/js/kernel/route-flow.js';
import { clearRoutePrimeState } from '../../public/js/kernel/route-utils.js';
import { initNavigationLocomotion } from '../../public/js/runtime/navigation/navigation-locomotion.js';
import { anchorsOfPage } from '../lib/page-anchors.mjs';
import { renderTemplate } from '../template.mjs';

const ROOT = path.resolve(new URL('../../', import.meta.url).pathname);

describe('route-flow canonicalization and distinctness', () => {
  it('canonicalizes internal route hrefs while preserving queries, hashes, assets, and external URLs', () => {
    assert.equal(normalizeRouteHref('/'), '/');
    assert.equal(normalizeRouteHref('/about'), '/about/');
    assert.equal(normalizeRouteHref('/about/'), '/about/');
    assert.equal(normalizeRouteHref('/services#pricing'), '/services/#pricing');
    assert.equal(normalizeRouteHref('/topics/search?q=spw'), '/topics/search/?q=spw');
    assert.equal(normalizeRouteHref('/public/data/site-search-index.json'), '/public/data/site-search-index.json');
    assert.equal(normalizeRouteHref('#main-content'), '#main-content');
    assert.equal(normalizeRouteHref('https://spw.quest/pivot'), 'https://spw.quest/pivot');
  });

  it('treats same-page named section anchors as distinct destinations, and rejects self-links and noisy hashes', () => {
    assert.equal(isDistinctDestination('/services/#pricing', '/services/'), true);
    assert.equal(isDistinctDestination('/settings/#stored-data', '/settings/'), true);
    assert.equal(isDistinctDestination('#pricing', '/services/'), true);
    assert.equal(isDistinctDestination('/topics/', '/topics/'), false);
    assert.equal(isDistinctDestination('/topics', '/topics/'), false);
    assert.equal(isDistinctDestination('#main-content', '/topics/'), false);
    assert.equal(isDistinctDestination('/topics/#top', '/topics/'), false);
    assert.equal(isDistinctDestination('https://spw.quest/', '/topics/'), false);
  });

  it('every ROUTE_EXITS target points to a real route and static anchor on disk', () => {
    for (const rule of ROUTE_EXITS) {
      assert.ok(rule.label && rule.label.trim().length > 0, `${rule.id} has label`);
      const [rawPath, rawHash = ''] = rule.href.split('#');
      const dir = normalizeRouteDirectory(rawPath);
      const file = dir === '/'
        ? path.join(ROOT, 'index.html')
        : path.join(ROOT, dir.slice(1), 'index.html');
      assert.ok(existsSync(file), `ROUTE_EXITS[${rule.id}] target route exists: ${rule.href}`);
      if (rawHash) {
        const html = readFileSync(file, 'utf8');
        const anchors = anchorsOfPage(html, dir, ROOT);
        assert.ok(anchors.has(rawHash), `ROUTE_EXITS[${rule.id}] target anchor #${rawHash} exists on ${dir}`);
      }
    }
  });

  it('resolves paired Next exits cleanly without self-linking or dropping same-page anchors', () => {
    assert.deepEqual(
      { label: resolvePageNextExit({ pathname: '/' }).label, href: resolvePageNextExit({ pathname: '/' }).href },
      { label: 'Browse topics', href: '/topics/' },
    );
    assert.deepEqual(
      { label: resolvePageNextExit({ pathname: '/topics/' }).label, href: resolvePageNextExit({ pathname: '/topics/' }).href },
      { label: 'Explore software & Spw', href: '/topics/software/' },
    );
    assert.deepEqual(
      { label: resolvePageNextExit({ pathname: '/services/' }).label, href: resolvePageNextExit({ pathname: '/services/' }).href },
      { label: 'Compare offers', href: '/services/#pricing' },
    );
    assert.deepEqual(
      { label: resolvePageNextExit({ pathname: '/settings/' }).label, href: resolvePageNextExit({ pathname: '/settings/' }).href },
      { label: 'Inspect saved data', href: '/settings/#stored-data' },
    );

    const authored = resolvePageNextExit({
      pathname: '/topics/math/',
      authoredHref: '/design/folios',
      authoredLabel: 'See the folios',
    });
    assert.equal(authored.href, '/design/folios/');
    assert.equal(authored.label, 'See the folios');
    assert.equal(authored.source, 'authored');

    const fallback = resolvePageNextExit({
      pathname: '/unmapped-room/',
      relatedRoutes: '/unmapped-room/|/play/rpg-wednesday',
    });
    assert.equal(fallback.href, '/play/rpg-wednesday/');
    assert.equal(fallback.label, labelForRoute('/play/rpg-wednesday/'));
    assert.equal(fallback.source, 'related-routes');
  });
});

describe('template header & footer flow contracts', () => {
  it('renderSiteHeader normalizes trailing slashes on nav_items while keeping aria-current accurate', async () => {
    const source = `<spw-page title="About" description="About" canonical="https://spwashi.com/about/"></spw-page>
<!doctype html>
<html lang="en">
<head><spw-site-head></spw-site-head></head>
<body>
<spw-site-header current="About" nav_items="Home:/|About:/about|Contact:/contact|Pricing:/services#pricing|External:https://spw.quest/pivot"></spw-site-header>
<main></main>
</body>
</html>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-nav-normalize' });
    assert.deepEqual(warnings, []);
    assert.match(output, /aria-current="page"[^>]*href="\/about\/"/);
    assert.match(output, /href="\/contact\/"/);
    assert.match(output, /href="\/services\/#pricing"/);
    assert.match(output, /href="https:\/\/spw\.quest\/pivot"/);
    assert.match(output, /href="\/design\/folios\/"[^>]*>Folios<\/a>/);
    assert.doesNotMatch(output, /href="\/about"/);
    assert.doesNotMatch(output, /href="\/contact"/);
  });

  it('a nav that already points at the shelf names that door Folios', async () => {
    const source = `<spw-page title="Home" description="Home" canonical="https://spwashi.com/"></spw-page>
<body><spw-site-header current="Home" current_href="/" nav_items="Home:/|Art:/design/folios/|Settings:/settings/"></spw-site-header></body>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-nav-folio-name' });
    assert.deepEqual(warnings, []);
    assert.match(output, /href="\/design\/folios\/"[^>]*>Folios<\/a>/);
    assert.doesNotMatch(output, />Art<\/a>/);
    assert.equal(output.match(/href="\/design\/folios\/"/g).length, 1);
  });

  it('a project folio door keeps its name, and the shelf takes the other', async () => {
    const source = `<spw-page title="Projects" description="Projects" canonical="https://spwashi.com/projects/"></spw-page>
<body><spw-site-header current="Projects" current_href="/projects/" nav_items="Home:/|Folios:/projects/folios/|Settings:/settings/"></spw-site-header></body>`;
    const { output, warnings } = await renderTemplate(source, { sourceLabel: 'test-nav-folio-shelf' });
    assert.deepEqual(warnings, []);
    assert.match(output, /href="\/projects\/folios\/"[^>]*>Folios<\/a>/);
    assert.match(output, /href="\/design\/folios\/"[^>]*>Shelf<\/a>/);
  });

  it('spw-site-footer resolves honest scripts-off Next links per route and honors explicit next_href/next_label', async () => {
    const topicsSource = `<spw-page title="Topics" description="Topics" canonical="https://spwashi.com/topics/"></spw-page>
<body><main></main><spw-site-footer></spw-site-footer></body>`;
    const { output: topicsHtml, warnings: w1 } = await renderTemplate(topicsSource, { sourceLabel: 'test-footer-topics' });
    assert.deepEqual(w1, []);
    assert.match(topicsHtml, /data-spw-page-primary-action[^>]*href="\/topics\/software\/"[^>]*>Explore software &amp; Spw<\/a>/);
    assert.doesNotMatch(topicsHtml, /\{\{next_/);

    const servicesSource = `<spw-page title="Services" description="Services" canonical="https://spwashi.com/services/"></spw-page>
<body><main></main><spw-site-footer></spw-site-footer></body>`;
    const { output: servicesHtml, warnings: w2 } = await renderTemplate(servicesSource, { sourceLabel: 'test-footer-services' });
    assert.deepEqual(w2, []);
    assert.match(servicesHtml, /data-spw-page-primary-action[^>]*href="\/services\/#pricing"[^>]*>Compare offers<\/a>/);

    const customSource = `<spw-page title="Room" description="Room" canonical="https://spwashi.com/room/" next_href="/play" next_label="Join a session"></spw-page>
<body><main></main><spw-site-footer></spw-site-footer></body>`;
    const { output: customHtml, warnings: w3 } = await renderTemplate(customSource, { sourceLabel: 'test-footer-custom' });
    assert.deepEqual(w3, []);
    assert.match(customHtml, /data-spw-page-primary-action[^>]*href="\/play\/"[^>]*>Join a session<\/a>/);
  });
});

describe('navigation-locomotion intent priming', () => {
  function makeAnchor(rawHref) {
    const abs = new URL(rawHref, window.location.href).href;
    const anchor = {
      href: abs,
      getAttribute(name) {
        return name === 'href' ? rawHref : null;
      },
      closest(selector) {
        return selector === 'a[href]' ? anchor : null;
      },
      contains(node) {
        return node === anchor;
      },
    };
    return anchor;
  }

  it('primes same-origin links on focusin, pointerdown, and fine-pointer dwell, and tears down cleanly', async () => {
    clearRoutePrimeState();

    const focusLink = makeAnchor('/about/');
    const downLink = makeAnchor('/play/');
    const hoverLink = makeAnchor('/recipes/');
    const cancelLink = makeAnchor('/tools/');
    const externalLink = makeAnchor('https://spw.quest/');

    const cleanup = initNavigationLocomotion({});
    try {
      document.dispatchEvent({ type: 'focusin', target: focusLink });
      assert.equal(document.documentElement.dataset.spwRoutePrimed, '/about/');

      document.dispatchEvent({ type: 'pointerdown', target: downLink, button: 0 });
      assert.equal(document.documentElement.dataset.spwRoutePrimed, '/play/');

      // External links never prime
      document.dispatchEvent({ type: 'focusin', target: externalLink });
      assert.equal(document.documentElement.dataset.spwRoutePrimed, '/play/');

      // Hover cancelled before dwell never primes
      document.dispatchEvent({ type: 'pointerover', target: cancelLink, pointerType: 'mouse' });
      document.dispatchEvent({ type: 'pointerout', target: cancelLink, relatedTarget: null });
      await new Promise((resolve) => setTimeout(resolve, 110));
      assert.equal(document.documentElement.dataset.spwRoutePrimed, '/play/');

      // Sustained fine-pointer hover primes after dwell
      document.dispatchEvent({ type: 'pointerover', target: hoverLink, pointerType: 'mouse' });
      await new Promise((resolve) => setTimeout(resolve, 110));
      assert.equal(document.documentElement.dataset.spwRoutePrimed, '/recipes/');
    } finally {
      cleanup();
      clearRoutePrimeState();
    }
  });
});
