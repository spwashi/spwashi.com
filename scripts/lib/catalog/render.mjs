/** HTML field-guide page renderers for generate-design-catalog. */

import path from 'node:path';

import {
  esc,
  humanizeBytes,
  slugifyCatalogId,
  titleFromStem,
} from './scanners.mjs';

function isColorCatalogToken(name, value = '') {
  const str = String(value || '').trim();
  return /^#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(str)
    || /^(?:rgb|rgba|hsl|hsla|oklch|color-mix)\(/.test(str)
    || /-(?:color|bg|surface|border|tint|glow|palette|ink|accent|brand)(?:-|$)/.test(name);
}

function uniqueAssetRoutes(asset) {
  return [...new Set((asset.usages || []).map((usage) => usage.route))].sort();
}

function modelBriefForAsset(asset) {
  const routes = uniqueAssetRoutes(asset);
  const routeContext = routes.length ? ` Seen on ${routes.join(', ')}.` : '';
  return `Image reference: ${asset.alt}. Source: /${asset.path}.${routeContext} Study the composition, type hierarchy, spacing, material, and recurring motif. Borrow the visual relationships; write copy for the new page's own purpose.`;
}

function renderImageAssetCard(asset, options = {}) {
  const routes = uniqueAssetRoutes(asset);
  const title = titleFromStem(asset.stem);
  const routeLinks = routes.slice(0, options.routeLimit || 4)
    .map((route) => `<a href="${esc(route)}">${esc(route)}</a>`)
    .join(' ');

  return `
    <article class="catalog-entry catalog-entry--asset" data-catalog-entry data-spw-catalog-kind="image-asset" data-catalog-state="${esc(asset.state)}" id="image-${esc(slugifyCatalogId(asset.path))}">
      <a class="catalog-entry__preview" href="${esc(asset.href)}" aria-label="Open ${esc(title)}">
        <img src="${esc(asset.href)}" alt="${esc(asset.alt)}" loading="lazy" decoding="async">
      </a>
      <div class="catalog-entry__body">
        <header class="catalog-entry__header">
          <div>
            <p class="catalog-entry__eyebrow">${esc(asset.state)} · ${esc(asset.extension)} · ${humanizeBytes(asset.bytes)}</p>
            <h3>${esc(title)}</h3>
          </div>
          <button type="button" class="catalog-copy-btn" data-copy-target="${esc(modelBriefForAsset(asset))}">Copy model brief</button>
        </header>
        <p class="catalog-entry__description">${esc(asset.alt)}</p>
        <p class="catalog-entry__path"><code>/${esc(asset.path)}</code></p>
        ${routeLinks ? `<p class="catalog-entry__routes"><strong>Seen in context</strong> ${routeLinks}${routes.length > 4 ? ` <span>+${routes.length - 4}</span>` : ''}</p>` : '<p class="catalog-entry__routes"><strong>Route context</strong> not yet authored</p>'}
        <div class="catalog-asset-chips">
          <span class="catalog-chip">${esc(asset.bucket)}</span>
          ${asset.sidecars.map((sidecar) => `<a class="catalog-chip catalog-chip--link" href="/${esc(sidecar)}">${esc(path.basename(sidecar))}</a>`).join('')}
        </div>
      </div>
    </article>`;
}

function selectFeaturedAssets(imageAssets, limit = 10) {
  const candidates = imageAssets
    .filter((asset) => asset.state !== 'raw' && uniqueAssetRoutes(asset).length && !/(?:favicon|touch-icon|app-icon)/i.test(asset.path))
    .sort((left, right) => {
      const routeDifference = uniqueAssetRoutes(right).length - uniqueAssetRoutes(left).length;
      if (routeDifference) return routeDifference;
      if (right.sidecars.length !== left.sidecars.length) return right.sidecars.length - left.sidecars.length;
      return left.path.localeCompare(right.path);
    });
  const selected = [];
  const usedBuckets = new Set();

  for (const asset of candidates) {
    if (usedBuckets.has(asset.bucket)) continue;
    selected.push(asset);
    usedBuckets.add(asset.bucket);
    if (selected.length >= limit) return selected;
  }

  for (const asset of candidates) {
    if (selected.includes(asset)) continue;
    selected.push(asset);
    if (selected.length >= limit) break;
  }

  return selected;
}

function renderRoomNav(currentPage) {
  const rooms = [
    ['overview', '/design/catalog/', 'Field guide'],
    ['assets', '/design/catalog/assets/', 'Stills'],
    ['tokens', '/design/catalog/tokens/', 'Tokens'],
    ['systems', '/design/catalog/systems/', 'Systems'],
    ['design', '/design/', 'Design hub'],
  ];

  return `<nav class="catalog-room-nav" aria-label="Design catalog rooms">
    ${rooms.map(([page, href, label]) => `<a href="${href}"${page === currentPage ? ' aria-current="page"' : ''}>${label}</a>`).join('\n    ')}
  </nav>`;
}

function renderCounts(counts) {
  const items = [
    [counts.imageAssets, 'images'],
    [counts.attributes, 'attributes'],
    [counts.tokens, 'tokens'],
    [counts.cssFiles, 'CSS files'],
    [counts.docs, 'meaning docs'],
  ];

  return `<dl class="catalog-counts" aria-label="Catalog inventory">
    ${items.map(([value, label]) => `<div><dt>${value}</dt><dd>${label}</dd></div>`).join('\n    ')}
  </dl>`;
}

function renderCatalogPage({page, title, lede, description, counts, generatedAt, body}) {
  const canonicalPath = page === 'overview' ? '/design/catalog/' : `/design/catalog/${page}/`;

  return `<!DOCTYPE html>
<html lang="en" data-spw-page-family="design" data-spw-page-role="catalog">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Spwashi • ${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="https://spwashi.com${canonicalPath}">
  <script type="module" src="/public/js/site.js"></script>
  <link rel="stylesheet" href="/public/css/style.css">
  <link rel="stylesheet" href="/design/catalog/catalog.css">
</head>
<body
  data-spw-surface="design"
  data-spw-route-family="design"
  data-spw-context="analysis"
  data-spw-wonder="traceability composition typography layout"
  data-spw-page-family="design"
  data-spw-page-modes="browse inspect compare reuse"
  data-spw-page-role="catalog"
  data-spw-layout="atlas">
<main class="catalog-main" id="catalog-top" data-catalog-page="${esc(page)}" data-catalog-density="standard">
  ${renderRoomNav(page)}
  <header class="catalog-masthead">
    <div class="catalog-masthead__copy">
      <p class="catalog-kicker">Design field guide · generated evidence</p>
      <h1>${esc(title)}</h1>
      <p class="catalog-masthead__lede">${esc(lede)}</p>
      <p class="catalog-masthead__stamp">Regenerated <time datetime="${esc(generatedAt)}">${esc(generatedAt.slice(0, 10))}</time> from the authored site.</p>
    </div>
    ${renderCounts(counts)}
  </header>
  ${body}
</main>
<button type="button" class="catalog-back-to-top" id="catalog-back-to-top" data-catalog-top-href="${canonicalPath}" aria-label="Back to top" hidden>↑ Top</button>
<script type="module" src="/design/catalog/catalog.js"></script>
</body>
</html>
`;
}

function renderSearchToolbar({counts, total, kinds = [], states = [], overview = false}) {
  return `<aside class="catalog-toolbar" aria-label="Search this catalog room">
    <div class="catalog-toolbar__row">
      <div class="catalog-search-wrap">
        <label class="visually-hidden" for="catalog-search">Search the design catalog</label>
        <input id="catalog-search" type="search" placeholder="${overview ? 'Search the full catalog…' : 'Filter this room…'}" autocomplete="off">
        <button id="catalog-search-clear" type="button" class="catalog-search-clear" aria-label="Clear search" hidden>×</button>
      </div>
      <p class="catalog-count-badge" aria-live="polite"><strong id="catalog-visible-count">${overview ? 0 : (total ?? '—')}</strong> <span id="catalog-count-label">${overview ? 'matches' : 'visible'}</span></p>
    </div>
    ${(kinds.length || states.length) ? `<div class="catalog-toolbar__row catalog-toolbar__filters">
      ${kinds.length ? `<div class="catalog-filter-group" role="group" aria-label="Filter by kind">
        <button type="button" class="catalog-filter-chip" data-catalog-filter="all" aria-pressed="true">All</button>
        ${kinds.map(([kind, label, count]) => `<button type="button" class="catalog-filter-chip" data-catalog-filter="${esc(kind)}" aria-pressed="false">${esc(label)}${Number.isFinite(count) ? ` <span>${count}</span>` : ''}</button>`).join('')}
      </div>` : ''}
      ${states.length ? `<div class="catalog-filter-group" role="group" aria-label="Filter stills by state">
        <button type="button" class="catalog-filter-chip" data-catalog-state-filter="all" aria-pressed="true">All states</button>
        ${states.map((state) => `<button type="button" class="catalog-filter-chip" data-catalog-state-filter="${esc(state)}" aria-pressed="false">${esc(state)}</button>`).join('')}
      </div>` : ''}
      <div class="catalog-density-group" role="group" aria-label="View density">
        <button type="button" class="catalog-density-btn" data-catalog-density="standard" aria-pressed="true">Roomy</button>
        <button type="button" class="catalog-density-btn" data-catalog-density="compact" aria-pressed="false">Compact</button>
      </div>
    </div>` : ''}
  </aside>`;
}

function renderStudyCards() {
  const cards = [
    {
      label: '01 · component',
      title: 'What can this still teach about the component?',
      copy: 'Compare slot order, edges, actions, density, and how the card sits in company. Capture the page, the component, and the portable template for three different truths.',
      href: '/design/components/recipes/#component-recipes-capture',
      action: 'Study component captures',
    },
    {
      label: '02 · typography',
      title: 'Does the copy keep its hierarchy when the words change?',
      copy: 'Use repeated stills to notice measure, wrapping, label-to-title contrast, paragraph rhythm, and which lines begin competing at pocket width.',
      href: '/settings/dials/#typography-measurement-preview',
      action: 'Open the type measurement',
    },
    {
      label: '03 · layout',
      title: 'Is this a trend, a breakpoint, or a bug?',
      copy: 'Compare pocket, fold, and broadsheet. Look for clipping, empty tracks, accidental symmetry, duplicated surfaces, and a layout that loses its reason between widths.',
      href: '/design/composition/#spatial-gravity-title',
      action: 'Inspect spatial gravity',
    },
    {
      label: '04 · trope',
      title: 'Which visual relationship is worth carrying forward?',
      copy: 'Name the frame, motif, material, light, and posture before using a still as a model reference. Borrow the relationship; keep the destination’s own meaning and copy.',
      href: '/design/palettes/',
      action: 'Trace palette and material',
    },
  ];

  return cards.map((card) => `<article class="catalog-study-card">
    <p class="catalog-study-card__label">${esc(card.label)}</p>
    <h3>${esc(card.title)}</h3>
    <p>${esc(card.copy)}</p>
    <a href="${esc(card.href)}">${esc(card.action)} <span aria-hidden="true">→</span></a>
  </article>`).join('\n');
}

export function renderCatalogOverview({attrs, cssFiles, tokens, docs, imageAssets, orphans, generatedAt, counts}) {
  const featuredAssets = selectFeaturedAssets(imageAssets, 8);
  const body = `
  <section class="catalog-section catalog-section--opening" id="study">
    <header class="catalog-section__header">
      <p class="catalog-kicker">Four ways to look</p>
      <h2>Read the information. Then read the design carrying it.</h2>
      <p>A still is useful when it preserves a question. These lenses make screenshots and public images into evidence for the next component, type decision, layout repair, or visual direction.</p>
    </header>
    <div class="catalog-study-grid">${renderStudyCards()}</div>
  </section>

  <section class="catalog-section catalog-section--search" id="search">
    <header class="catalog-section__header catalog-section__header--split">
      <div>
        <p class="catalog-kicker">Find a handle</p>
        <h2>Search the complete design graph.</h2>
      </div>
      <p>Results open in the focused still, token, or systems room. Try <code>typography</code>, <code>cards.css</code>, <code>metamaterial</code>, or an image name.</p>
    </header>
    ${renderSearchToolbar({counts, overview: true, kinds: [
      ['image-asset', 'Stills', counts.imageAssets],
      ['attribute', 'Attributes', counts.attributes],
      ['token', 'Tokens', counts.tokens],
      ['css-file', 'CSS', counts.cssFiles],
      ['doc', 'Meaning', counts.docs],
    ]})}
    <div class="catalog-search-results" id="catalog-search-results">
      <p class="catalog-search-prompt">Type two or more characters to search without loading thousands of records into the page.</p>
    </div>
  </section>

  <section class="catalog-section" id="stills">
    <header class="catalog-section__header catalog-section__header--split">
      <div>
        <p class="catalog-kicker">Route-anchored stills</p>
        <h2>Begin with images that already live in context.</h2>
      </div>
      <p>These references are selected by authored route use, not a taste score. Open a route to see what the image is doing around real copy.</p>
    </header>
    <div class="catalog-asset-grid catalog-asset-grid--featured">${featuredAssets.map((asset) => renderImageAssetCard(asset, {routeLimit: 2})).join('\n')}</div>
    <p class="catalog-section__action"><a href="/design/catalog/assets/">Browse all ${counts.imageAssets} stills and image assets <span aria-hidden="true">→</span></a></p>
  </section>

  <section class="catalog-section" id="inventory">
    <header class="catalog-section__header">
      <p class="catalog-kicker">Rooms behind the field guide</p>
      <h2>Go deep only where the question needs it.</h2>
    </header>
    <div class="catalog-room-grid">
      <a class="catalog-room-card" href="/design/components/regions/#regional-component-library"><span>regions</span><strong>Regional component library</strong><em>Six spatial seats, art studies, and live specimens.</em></a>
      <a class="catalog-room-card catalog-room-card--visual" href="/design/catalog/assets/"><span>stills</span><strong>Image &amp; still index</strong><em>Route context, alt text, sidecars, and model briefs.</em></a>
      <a class="catalog-room-card" href="/design/catalog/tokens/"><span>tokens</span><strong>Named design decisions</strong><em>Color, type, spacing, shape, material, and motion handles.</em></a>
      <a class="catalog-room-card" href="/design/catalog/systems/"><span>systems</span><strong>Cross-language trace</strong><em>Attributes, CSS owners, JavaScript writers, and meaning docs.</em></a>
      <a class="catalog-room-card catalog-room-card--friction" href="/design/catalog/systems/#orphans"><span>friction</span><strong>${orphans.attrsInCssNotHtml.length + orphans.attrsInHtmlNotCss.length} trace gaps</strong><em>Useful suspicions, not automatic defects.</em></a>
      <a class="catalog-room-card" href="/design/catalog/catalog.json"><span>machine</span><strong>Canonical JSON graph</strong><em>The complete scan for local tools and language-model analysis.</em></a>
    </div>
  </section>

  <section class="catalog-section" id="tropes">
    <header class="catalog-section__header">
      <p class="catalog-kicker">Recurring design tropes</p>
      <h2>Follow a relation, not a style label.</h2>
      <p>The most useful site motifs connect information and atmosphere: frame as address, field as relation, material as reading condition, and route as room. Each becomes more convincing when it survives another page with different copy.</p>
    </header>
    <nav class="catalog-wander-grid" aria-label="Continue through the design system">
      <a href="/design/components/"><strong>Frame as address</strong><span>Study components and their slots.</span></a>
      <a href="/design/composition/"><strong>Field as relation</strong><span>See how pieces pack and influence one another.</span></a>
      <a href="/design/materials/"><strong>Material as condition</strong><span>Compare glass, matte, paper, and canvas.</span></a>
      <a href="/design/folios/"><strong>Artifact as memory</strong><span>Browse work that keeps a practice visible.</span></a>
      <a href="/play/"><strong>Route as room</strong><span>Meet the grammar under playful pressure.</span></a>
      <a href="/about/website/"><strong>Site as authored surface</strong><span>Read why this place is built this way.</span></a>
    </nav>
  </section>`;

  return renderCatalogPage({
    page: 'overview',
    title: 'Design Catalog',
    lede: 'A field guide to the site’s components, typography, layouts, images, and recurring visual ideas. Use it to notice what works, name what breaks, borrow a relationship, and wander back into the live work.',
    description: 'A visitor-readable field guide to Spwashi components, typography, layouts, stills, tokens, and visual motifs.',
    counts,
    generatedAt,
    body,
  });
}

export function renderAssetIndex({imageAssets, generatedAt, counts}) {
  const imageBucketMap = new Map();
  for (const asset of imageAssets) {
    const bucket = imageBucketMap.get(asset.bucket) || [];
    bucket.push(asset);
    imageBucketMap.set(asset.bucket, bucket);
  }
  const bucketEntries = [...imageBucketMap.entries()].sort(([left], [right]) => left.localeCompare(right));
  const states = [...new Set(imageAssets.map((asset) => asset.state))].sort();
  const bucketNav = bucketEntries.map(([bucket, assets]) => `<a href="#images-${esc(slugifyCatalogId(bucket))}">${esc(bucket)} <span>${assets.length}</span></a>`).join('');
  const buckets = bucketEntries.map(([bucket, assets]) => `<section class="catalog-asset-bucket" data-catalog-group id="images-${esc(slugifyCatalogId(bucket))}">
    <header class="catalog-asset-bucket__header"><h2><code>${esc(bucket)}</code></h2><p>${assets.length} still${assets.length === 1 ? '' : 's'}</p></header>
    <div class="catalog-asset-grid">${assets.map((asset) => renderImageAssetCard(asset)).join('\n')}</div>
  </section>`).join('\n');
  const body = `
  <section class="catalog-section catalog-section--method">
    <header class="catalog-section__header">
      <p class="catalog-kicker">Stills as working evidence</p>
      <h2>Keep the question attached to the image.</h2>
      <p>Public images are curated route material. Local capture packs remain editor-side evidence. Use the four study lenses below before promoting a still or handing it to a model.</p>
    </header>
    <div class="catalog-study-grid">${renderStudyCards()}</div>
  </section>
  <section class="catalog-section catalog-section--controls" id="index">
    <header class="catalog-section__header catalog-section__header--split"><div><p class="catalog-kicker">Image index</p><h2>Search by name, route, alt text, bucket, or state.</h2></div><p>“Copy model brief” carries source and route context with the image’s visible description.</p></header>
    ${renderSearchToolbar({counts, total: imageAssets.length, states})}
    <nav class="catalog-bucket-nav" aria-label="Image buckets">${bucketNav}</nav>
  </section>
  <div class="catalog-asset-buckets">${buckets}</div>`;

  return renderCatalogPage({
    page: 'assets',
    title: 'Image & Still Index',
    lede: 'Study public images as route evidence: where they appear, what their alt text says, which sidecars explain them, and which visual relationships might survive another page.',
    description: 'Public image and still references with route context, alt text, sidecars, and copyable model briefs.',
    counts,
    generatedAt,
    body,
  });
}

function renderTokenCard(token) {
  const color = isColorCatalogToken(token.name, token.initialValue);
  const definitionFiles = [...new Set(token.definitions.map((definition) => definition.file))];
  return `<article class="catalog-entry" data-catalog-entry data-catalog-color="${color}" id="token-${esc(token.name)}" data-spw-catalog-kind="token">
    <header class="catalog-entry__header">
      <div class="catalog-entry__title-wrap">
        ${color ? `<span class="catalog-token-swatch" style="background:var(${esc(token.name)}, ${esc(token.initialValue || 'transparent')})" aria-hidden="true"></span>` : ''}
        <code class="catalog-entry__name">${esc(token.name)}</code>
      </div>
      <button type="button" class="catalog-copy-btn" data-copy-target="${esc(token.name)}">Copy token</button>
    </header>
    <p class="catalog-entry__meta">${token.definitions.length} definition${token.definitions.length === 1 ? '' : 's'} · ${token.consumers.length} reads${token.syntax ? ` · ${esc(token.syntax)}` : ''}</p>
    ${token.initialValue ? `<p class="catalog-entry__line"><strong>Initial</strong> <code>${esc(token.initialValue)}</code></p>` : ''}
    ${definitionFiles.length ? `<p class="catalog-entry__line"><strong>Owned by</strong> ${definitionFiles.map((file) => `<code>${esc(file)}</code>`).join(' ')}</p>` : ''}
  </article>`;
}

export function renderTokenIndex({tokens, generatedAt, counts}) {
  const tokenEntries = [...tokens.values()].sort((left, right) => left.name.localeCompare(right.name));
  const body = `
  <section class="catalog-section catalog-section--opening">
    <header class="catalog-section__header"><p class="catalog-kicker">Tokens are decisions</p><h2>Read the name before the number.</h2><p>A strong token says what a value is for, where it can vary, and which family it belongs to. Compare type, measure, spacing, material, color, and timing without collapsing them into one theme knob.</p></header>
    <nav class="catalog-wander-grid" aria-label="Token study routes">
      <a href="/settings/dials/#typography-measurement-preview"><strong>Typography &amp; measure</strong><span>Test the reading hierarchy with real copy.</span></a>
      <a href="/design/palettes/"><strong>Palette grammar</strong><span>See color tokens acting in a family.</span></a>
      <a href="/design/materials/"><strong>Material conditions</strong><span>See surface tokens change legibility.</span></a>
      <a href="/design/experiments/css/"><strong>CSS rule bench</strong><span>Inspect how tokens meet selectors and layers.</span></a>
    </nav>
  </section>
  <section class="catalog-section catalog-section--controls" id="tokens">
    <header class="catalog-section__header catalog-section__header--split"><div><p class="catalog-kicker">Complete token index</p><h2>${tokenEntries.length} named handles</h2></div><p>Search a purpose such as <code>measure</code>, <code>ink</code>, <code>gap</code>, <code>motion</code>, or <code>material</code>.</p></header>
    ${renderSearchToolbar({counts, total: tokenEntries.length, kinds: [['color', 'Color-like', tokenEntries.filter((token) => isColorCatalogToken(token.name, token.initialValue)).length]]})}
    <div class="catalog-entries">${tokenEntries.map(renderTokenCard).join('\n')}</div>
  </section>`;

  return renderCatalogPage({
    page: 'tokens',
    title: 'Design Token Index',
    lede: 'A complete index of the site’s named design decisions—what defines them, what reads them, and where to see them act on real copy and components.',
    description: 'Design tokens for typography, color, spacing, shape, material, and motion, cross-referenced across the site.',
    counts,
    generatedAt,
    body,
  });
}

export function renderSystemsIndex({attrs, cssFiles, docs, orphans, generatedAt, counts}) {
  const attrRows = Object.values(attrs).sort((left, right) => right.htmlUsageCount - left.htmlUsageCount || left.name.localeCompare(right.name)).map((entry) => {
    const values = entry.valuesInHtml.length ? entry.valuesInHtml : entry.valuesInCss;
    return `<article class="catalog-entry" data-catalog-entry id="attr-${esc(entry.name)}" data-spw-catalog-kind="attribute">
      <header class="catalog-entry__header"><code class="catalog-entry__name">${esc(entry.name)}</code><button type="button" class="catalog-copy-btn" data-copy-target="${esc(entry.name)}">Copy attribute</button></header>
      <p class="catalog-entry__meta">${entry.cssSelectors.length} CSS · ${entry.htmlUsageCount} HTML · ${entry.jsWrites.length} JS · ${entry.docMentions.length} meaning</p>
      ${values.length ? `<p class="catalog-entry__line"><strong>Values</strong> ${values.slice(0, 24).map((value) => `<code>${esc(value)}</code>`).join(' ')}${values.length > 24 ? ` <em>+${values.length - 24}</em>` : ''}</p>` : ''}
      ${entry.cssFiles.length ? `<p class="catalog-entry__line"><strong>CSS</strong> ${entry.cssFiles.map((file) => `<a href="#css-${esc(slugifyCatalogId(file))}"><code>${esc(file)}</code></a>`).join(' ')}</p>` : ''}
      ${entry.jsFiles.length ? `<p class="catalog-entry__line"><strong>Writers</strong> ${entry.jsFiles.map((file) => `<code>${esc(file)}</code>`).join(' ')}</p>` : ''}
    </article>`;
  }).join('\n');
  const cssRows = Object.entries(cssFiles).sort(([left], [right]) => left.localeCompare(right)).map(([file, info]) => `<article class="catalog-entry" data-catalog-entry id="css-${esc(slugifyCatalogId(file))}" data-spw-catalog-kind="css-file">
    <header class="catalog-entry__header"><code class="catalog-entry__name">${esc(file)}</code><button type="button" class="catalog-copy-btn" data-copy-target="${esc(file)}">Copy path</button></header>
    <p class="catalog-entry__meta">layer ${esc(info.layer || 'unassigned')} · ${info.attributesUsed.length} attributes · ${info.tokensDefined.length} definitions</p>
    ${info.header ? `<p class="catalog-entry__doc">${esc(info.header)}</p>` : ''}
  </article>`).join('\n');
  const docRows = Object.entries(docs).sort(([left], [right]) => left.localeCompare(right)).map(([file, info]) => `<article class="catalog-entry" data-catalog-entry id="doc-${esc(slugifyCatalogId(file))}" data-spw-catalog-kind="doc">
    <header class="catalog-entry__header"><code class="catalog-entry__name"><a href="/${esc(file)}">${esc(file)}</a></code><button type="button" class="catalog-copy-btn" data-copy-target="/${esc(file)}">Copy path</button></header>
    <p class="catalog-entry__meta">${info.attributesMentioned.length} attributes · ${info.tokensMentioned.length} tokens</p>
  </article>`).join('\n');
  const orphanGroups = [
    ['CSS without authored HTML', orphans.attrsInCssNotHtml],
    ['HTML without CSS readers', orphans.attrsInHtmlNotCss],
    ['Runtime surface without a meaning doc', orphans.attrsWithNoDoc],
    ['Meaning doc without implementation', orphans.attrsInDocOnly],
  ];
  const body = `
  <section class="catalog-section catalog-section--opening">
    <header class="catalog-section__header"><p class="catalog-kicker">Cross-language trace</p><h2>Follow one name through structure, presentation, behavior, and meaning.</h2><p>Use this room when a visual question becomes architectural: which HTML carries it, which CSS reads it, whether JavaScript writes it, and where the durable idea is explained.</p></header>
  </section>
  <section class="catalog-section catalog-section--controls" id="trace">
    ${renderSearchToolbar({counts, total: counts.attributes + counts.cssFiles + counts.docs, kinds: [['attribute', 'Attributes', counts.attributes], ['css-file', 'CSS', counts.cssFiles], ['doc', 'Meaning', counts.docs]]})}
  </section>
  <details class="catalog-index-group" data-catalog-group open><summary><span>Attributes</span><strong>${counts.attributes}</strong></summary><div class="catalog-entries">${attrRows}</div></details>
  <details class="catalog-index-group" data-catalog-group><summary><span>CSS files</span><strong>${counts.cssFiles}</strong></summary><div class="catalog-entries">${cssRows}</div></details>
  <details class="catalog-index-group" data-catalog-group><summary><span>Meaning docs</span><strong>${counts.docs}</strong></summary><div class="catalog-entries">${docRows}</div></details>
  <section class="catalog-section catalog-section--friction" id="orphans">
    <header class="catalog-section__header"><p class="catalog-kicker">Friction index</p><h2>Trace gaps are questions, not verdicts.</h2><p>A missing edge may be stale code, progressive enhancement, a debug-only state, or an undocumented contract. Inspect context before deleting or promoting anything.</p></header>
    <div class="catalog-friction-grid">${orphanGroups.map(([label, entries]) => `<details><summary><span>${esc(label)}</span><strong>${entries.length}</strong></summary><p>${entries.map((entry) => `<a href="#attr-${esc(entry)}"><code>${esc(entry)}</code></a>`).join(' ') || '<em>none</em>'}</p></details>`).join('')}</div>
  </section>`;

  return renderCatalogPage({
    page: 'systems',
    title: 'Design Systems Trace',
    lede: 'The deep reference layer: attributes, CSS ownership, JavaScript writers, meaning documents, and the gaps that deserve a closer look.',
    description: 'Trace Spwashi design attributes through HTML, CSS, JavaScript, and durable meaning documents.',
    counts,
    generatedAt,
    body,
  });
}
