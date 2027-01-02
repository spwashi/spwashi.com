import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { offerQr } from '../../public/js/modules/services/offer-qr.js';
import { families } from '../../public/js/modules/services/catalog-modes.js';
import { cartToken } from '../../public/js/modules/services/cart-store.js';
import { completions, withinBudget, budgetTotal, tierOptions, comparisonFor } from '../../public/js/modules/services/budget-gallery.js';
import { comparisonText } from '../../public/js/modules/services/offer-card.js';
import { cardLink, offerText, readCartSpw } from '../../public/js/modules/services/cart-spw.js';
import { BundleComposer, block, reportTemplate, parseSelection, summarize, initBundleComposers } from '../../public/js/modules/services/bundle-composer.js';

class ComposerHost extends Element {
  constructor(value) {
    super();
    this.dataset = {};
    this.input = { value, checked: false, dataset: { lane: 'engineering', label: value, min: '100', max: '100' }, closest: () => null };
  }
  matches(selector) { return selector === '[data-bundle-composer]'; }
  querySelectorAll(selector) { return selector === 'input[type="checkbox"][name="skill"]' ? [this.input] : []; }
  querySelector() { return null; }
  addEventListener() {}
  removeEventListener() {}
}

test('visible composer host honors the incoming bundle and cleans up only itself', () => {
  const previous = window.location.search;
  window.location.search = '?bundle=diagnostic';
  const first = new ComposerHost('diagnostic');
  const second = new ComposerHost('logo');
  try {
    const disposeFirst = initBundleComposers({}, first);
    assert.equal(first.input.checked, true);
    assert.equal(first.dataset.bundleComposer, 'ready');
    window.location.search = '?bundle=logo';
    const disposeSecond = initBundleComposers({}, second);
    assert.equal(second.input.checked, true);
    disposeFirst();
    assert.equal(first.dataset.bundleComposer, undefined);
    assert.equal(second.dataset.bundleComposer, 'ready');
    disposeSecond();
    assert.equal(second.dataset.bundleComposer, undefined);
  } finally {
    window.location.search = previous;
  }
});

test('every project and preset fits the catalog and uses its item prices', () => {
  const html = readFileSync(new URL('../../services/index.html', import.meta.url), 'utf8');
  const catalog = new Map();
  for (const [line] of html.matchAll(/<label class="bundle-skill">.*?<\/label>/g)) {
    const id = line.match(/value="([^"]+)"/)[1];
    assert.ok(!catalog.has(id), id);
    catalog.set(id, {
      min: Number(line.match(/data-min="(\d+)"/)?.[1] || 0),
      limit: Number(line.match(/ max="(\d+)"/)?.[1] || 1),
    });
  }
  const gallery = [];
  for (const [, kind, selection] of html.matchAll(/data-(cart-add|bundle-preset)="([^"]+)"/g)) {
    const picks = parseSelection(selection);
    assert.equal(picks.size, selection.split(',').length);
    const items = Array.from(picks, ([id, qty]) => {
      const item = catalog.get(id);
      assert.ok(item && item.limit >= qty, id);
      return { ...item, qty };
    });
    if (kind === 'cart-add') gallery.push(summarize(items).min);
  }
  assert.deepEqual(gallery, [225, 360, 500, 420, 825, 1450]);
});

test('invalid quantity tokens cannot alter the estimate', () => {
  assert.deepEqual([...parseSelection('trace:0,clip:-1,caption:2x,preview:1.5,trace:3,logo')], [['trace', 3], ['logo', 1]]);
});

test('estimate separates one-time, monthly and custom work and exports as Spw', () => {
  const skills = [
    { id: 'page', lane: 'design', label: 'Page', qty: 2, min: 100, max: 125, open: true },
    { id: 'care', lane: 'design', label: 'Care', qty: 1, min: 200, unit: 'mo' },
    { id: 'art', lane: 'art', label: 'Art', qty: 1, quoted: true },
  ];
  const summary = summarize(skills);
  assert.deepEqual(summary.parts, ['$200–$250+', '$200/mo', '1 quoted']);
  const text = block(skills, summary);
  assert.match(text, /page:2 care art/);
  assert.match(text, /%estimate\[floor\].*value = 200; unit = "USD"/);
  assert.match(text, /%estimate\[total\].*value = 200; unit = "USD\/mo"/);
  assert.doesNotMatch(text, /%estimate\[high\]/);
  const result = parse(text, { eventPolicy: 'none' });
  assert.ok(result.success);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test('adding a project merges shared items and keeps unrelated quantities', () => {
  const cart = new ComposerHost('trace');
  const composer = new BundleComposer(cart);
  composer.selected = () => [{ id: 'trace', qty: 2 }, { id: 'clip', qty: 3 }];
  composer.qtyInputs.set('trace', { max: '12' });
  let result;
  composer.apply = (picks) => { result = picks; };
  composer.update = (reason) => assert.equal(reason, 'change');
  composer.addItems('page-check,trace');
  assert.deepEqual([...result], [['trace', 3], ['clip', 3], ['page-check', 1]]);
  composer.destroy();
});

test('each customer check survives both catalogs and the structured estimate', () => {
  const shop = readFileSync(new URL('../../shop/index.html', import.meta.url), 'utf8');
  const services = readFileSync(new URL('../../services/index.html', import.meta.url), 'utf8');
  const cards = [...shop.matchAll(/id="check-([\w-]+)" data-spw-semantic-expression="([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, 6);
  const skills = cards.map(([, id, code, card]) => {
    assert.ok(card.includes('data-cart-add="' + id + '"'), id);
    assert.ok(card.includes('>' + code + '</code>'), id);
    for (const page of [shop, services]) {
      assert.ok(page.includes('value="' + id + '" data-spw-semantic-expression="' + code + '"'), id);
    }
    const probe = code.replaceAll('&amp;', '&').replaceAll('&gt;', '>');
    const parsed = parse(probe, { eventPolicy: 'none' });
    assert.equal(parsed.ast.expression.expressions[0].terms[0].type, 'Operation', probe);
    return { id, label: id, probe, min: 100, lane: 'design', qty: 1 };
  });
  const text = block(skills, summarize(skills));
  assert.match(text, /%estimate\[total\].*value = 600; unit = "USD"/);
  for (const skill of skills) assert.ok(text.includes(skill.probe));
  const result = parse(text, { eventPolicy: 'none' });
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.ok(result.success);
  assert.equal(result.ast.expression.expressions[0].terms[0].type, 'Operation');
});

test('video packages include managed ad spend once and reserve actual results for the report', () => {
  const shop = readFileSync(new URL('../../shop/index.html', import.meta.url), 'utf8');
  const options = [...shop.matchAll(/hidden data-bundle-preset="(clip,caption[^"]+)"/g)];
  assert.equal(options.length, 4);
  for (const [, recipe] of options) {
    const skills = [...parseSelection(recipe)].map(([id, qty]) => {
      const input = shop.match(new RegExp('<input [^>]*value="' + id + '"[^>]*>'))[0];
      const platform = input.match(/data-platform="([^"]+)"/)?.[1];
      const min = Number(input.match(/data-min="(\d+)"/)[1]);
      return { id, label: id, qty, min, lane: 'media', platform };
    });
    const summary = summarize(skills);
    const fee = recipe.includes('preview') ? 360 : 220;
    assert.equal(summary.min, fee + 100);
    assert.deepEqual(summary.parts, [`$${fee + 100} (includes $100 for ${recipe.includes('tiktok') ? 'TikTok' : 'X'} promotion)`]);
    const template = reportTemplate(summary.media);
    assert.match(template, /%budget.*value = 100/);
    assert.match(template, /%spend.*value = "unreported"/);
    assert.match(template, /%link_clicks.*value = "unreported"/);
    assert.ok(parse(template, { eventPolicy: 'none' }).success);
    const text = block(skills, summary);
    assert.match(text, /written performance report/);
    assert.doesNotMatch(text, /direct payment by buyer/);
    assert.match(text, /%budget\[\w+\].*value = 100; unit = "USD"/);
    const result = parse(text, { eventPolicy: 'none' });
    assert.ok(result.success);
    assert.deepEqual(result.errors, []);
    assert.deepEqual(result.warnings, []);
  }
});

function shopCatalog() {
  const html = readFileSync(new URL('../../shop/index.html', import.meta.url), 'utf8');
  const catalog = new Map();
  for (const [line] of html.matchAll(/<label class="bundle-skill">.*?<\/label>/g)) {
    const id = line.match(/value="([^"]+)"/)[1];
    const attr = (name) => line.match(new RegExp('data-' + name + '="([^"]+)"'))?.[1];
    catalog.set(id.replaceAll('-', '_'), {
      id, limit: Number(line.match(/ max="(\d+)"/)?.[1] || 1), label: attr('label'),
      min: attr('min') ? Number(attr('min')) : null, max: attr('max') ? Number(attr('max')) : null,
      unit: attr('unit'), open: attr('open') === 'true', quoted: attr('quoted') === 'true', platform: attr('platform'),
    });
  }
  return { catalog, html };
}

test('gallery expressions parse into exactly the selections their buttons add', async () => {
  const { catalog, html } = shopCatalog();
  const cards = [...html.matchAll(/<code class="shop-card-expr">(bundle\[.+?)<\/code><\/div>\s*<button [^>]*data-cart-add="([^"]+)"/g)];
  assert.equal(cards.length, 12);
  for (const [, raw, recipe] of cards) {
    const code = raw.replaceAll('&lt;', '<').replaceAll('&gt;', '>');
    assert.deepEqual(await readCartSpw(code, catalog), parseSelection(recipe), code);
  }
});

test('shared drafts and estimates preserve quantities without trusting pasted prices', async () => {
  const { catalog } = shopCatalog();
  const skills = [
    { id: 'clip', label: 'Short edit', min: 175, qty: 1, lane: 'media' },
    { id: 'caption', label: 'Post caption', min: 45, qty: 2, lane: 'media' },
    { id: 'x-spend', label: 'X promotion', min: 100, qty: 1, lane: 'media', platform: 'X' },
  ];
  const expected = parseSelection('clip,caption:2,x-spend');
  const summary = summarize(skills);
  const text = block(skills, summary).replace('value = 365', 'value = 1');
  assert.deepEqual(await readCartSpw(text, catalog), expected);
  const offer = offerText(skills, summary.parts.join(' + '));
  const url = new URL(offer.split('\n').at(-1));
  assert.equal(url.href, cardLink(skills).url);
  assert.equal(url.pathname, '/shop/');
  assert.deepEqual(await readCartSpw(url.searchParams.get('spw'), catalog), expected);
  assert.deepEqual(await readCartSpw('^cart{ clip & caption[2] & x_spend }', catalog), expected);
  assert.deepEqual(await readCartSpw('^cart{ clip, clip }', catalog), parseSelection('clip:2'));
});

test('unknown, malformed, excessive or ambiguous drafts fail as a whole', async () => {
  const { catalog } = shopCatalog();
  for (const code of ['^cart{ clip, bad }', '^cart{ clip:0 }', '^cart{ clip:-2 }', '^cart{ clip:2.5 }',
    '^cart{ clip:12, clip }', '^cart{ clip } ^cart{ caption }', '^cart{ clip, caption', '^cart{ clip:2 }<usd>',
    '^cart{ clip caption }', '^cart{ clip } ~> !submit', '^cart{}', 'clip', '^cart{ x_spend:2 }']) {
    await assert.rejects(readCartSpw(code, catalog), undefined, code);
  }
});

test('the full catalog round-trips through one mixed estimate and both platform reports', async () => {
  const { catalog, html } = shopCatalog();
  const skills = [...catalog.values()].map(({ id }) => {
    const input = html.match(new RegExp('<input [^>]*value="' + id + '"[^>]*>'))[0];
    const attr = (name) => input.match(new RegExp('data-' + name + '="([^"]+)"'))?.[1];
    return {
      id, qty: 1, lane: attr('lane'), label: attr('label'), min: Number(attr('min') || 0),
      quoted: Boolean(attr('quoted')), unit: attr('unit'), platform: attr('platform'),
      probe: attr('spw-semantic-expression')?.replaceAll('&amp;', '&'),
    };
  });
  const summary = summarize(skills);
  assert.equal(summary.media.length, 2);
  const template = reportTemplate(summary.media);
  assert.match(template, /\^report\[x\]/);
  assert.match(template, /\^report\[tiktok\]/);
  assert.ok(parse(template, { eventPolicy: 'none' }).success);
  assert.deepEqual(await readCartSpw(block(skills, summary), catalog), new Map(skills.map(({ id }) => [id, 1])));
});

test('budget results count ad spend once and exclude estimates that could exceed the limit', () => {
  const catalog = new Map([
    ['clip', { id: 'clip', min: 175, label: 'Edit' }],
    ['caption', { id: 'caption', min: 45, label: 'Caption' }],
    ['x_spend', { id: 'x-spend', min: 100, platform: 'X' }],
    ['care', { id: 'care', min: 100, unit: 'mo' }],
    ['logo', { id: 'logo', quoted: true }],
    ['site', { id: 'site', min: 125, open: true }],
    ['scope', { id: 'scope', min: 125, max: 350, label: 'Scope' }],
  ]);
  const recipes = [{ label: 'Promote', picks: parseSelection('clip,caption,x-spend') }];
  assert.deepEqual(withinBudget(catalog, recipes, 319).map((r) => r.label), ['Edit', 'Caption']);
  assert.deepEqual(withinBudget(catalog, recipes, 320).map((r) => r.cost), [320, 175, 45]);
  assert.equal(withinBudget(catalog, recipes, 350)[0].cost, 350);
  assert.deepEqual(withinBudget(catalog, recipes, 0), []);
});

test('budget through premium are cumulative catalog selections that round-trip as Spw', async () => {
  const { catalog } = shopCatalog();
  const groups = tierOptions(catalog, 300);
  for (const { offers } of groups) {
    assert.deepEqual(offers.map((o) => o.tier), ['Budget', 'Standard', 'Premium']);
    let cost = 0;
    for (const offer of offers) {
      const skills = [...offer.picks].map(([id, qty]) => ({ id, qty }));
      assert.deepEqual(await readCartSpw(cardLink(skills).code, catalog), offer.picks);
      assert.ok(offer.extra > 0);
      cost += offer.extra;
      assert.equal(offer.cost, cost);
      assert.equal(offer.left, 300 - cost);
    }
  }
  for (const platform of ['TikTok', 'X']) {
    const { offers } = groups.find(({ goal }) => goal.endsWith('on ' + platform));
    assert.deepEqual(offers.map((o) => [o.cost, o.left]), [[220, 80], [320, -20], [460, -160]]);
    assert.equal(offers[2].picks.get(platform.toLowerCase() + '-spend'), 1);
  }
});

test('each goal shares a single stable QR link and three complete list prices', () => {
  const { catalog } = shopCatalog();
  const groups = tierOptions(catalog, 0);
  const links = new Set();
  for (const { id, offers } of groups) {
    const card = comparisonFor(catalog, id);
    const url = new URL(card.url);
    assert.equal(url.origin + url.pathname, 'https://spwashi.com/shop/');
    assert.deepEqual([...url.searchParams], [['goal', id]]);
    assert.equal(url.hash, '#shop-budget');
    assert.equal(offerQr(card.url).length, 41);
    const caption = comparisonText(card);
    assert.ok(caption.endsWith(card.url) && caption.length <= 280);
    for (const [i, tier] of card.tiers.entries()) {
      assert.equal(tier.price, '$' + offers[i].cost.toLocaleString('en-US'));
      assert.ok(caption.includes(tier.tier + ' ' + tier.price));
      assert.ok(tier.detail && tier.icon);
    }
    links.add(card.url);
  }
  assert.equal(links.size, 9);
  assert.equal(comparisonFor(catalog, 'unknown'), null);
});

test('comparison prices ignore personal deals and keep the promotion allocation visible', () => {
  const { catalog } = shopCatalog();
  Object.assign(catalog.get('clip'), { off: .2, min: 140, max: 140, listMin: 175, listMax: 175 });
  const comparison = comparisonFor(catalog, 'tiktok');
  assert.deepEqual(comparison.tiers.map((tier) => tier.price), ['$220', '$320', '$460']);
  assert.match(comparison.tiers[1].detail, /\$100 in ads/);
  assert.match(comparison.tiers[2].detail, /Second post version/);
  assert.equal(catalog.get('clip').min, 140);
  catalog.get('clip').open = true;
  assert.equal(comparisonFor(catalog, 'tiktok'), null);
});

test('a near fit credits saved quantities without changing the cart or allowing a quote', () => {
  const { catalog } = shopCatalog();
  const saved = parseSelection('clip,caption,trace');
  const options = () => tierOptions(catalog, 394.99, saved).find(({ goal }) => goal.endsWith('TikTok')).offers;
  const [base, standard, premium] = options();
  assert.equal(base.picks.size, 0);
  assert.deepEqual(standard.picks, parseSelection('tiktok-spend'));
  assert.equal(standard.cost, 100);
  assert.equal(standard.left.toFixed(2), '-0.01');
  assert.deepEqual(premium.picks, parseSelection('caption,preview,tiktok-spend'));
  assert.equal(premium.cost, 240);
  assert.deepEqual(saved, parseSelection('clip,caption,trace'));
  catalog.get('tiktok_spend').quoted = true;
  assert.deepEqual(options(), [base]);
});

test('card links carry only selections, including large carts, and always preview before adding', async () => {
  const { catalog } = shopCatalog();
  for (const count of [1, 12, catalog.size]) {
    const skills = [...catalog.values()].slice(0, count).map(({ id, limit }) => ({ id, qty: limit, label: 'Private' }));
    const { code, url } = cardLink(skills);
    const parsed = new URL(url);
    assert.equal(parsed.origin, 'https://spwashi.com');
    assert.equal(parsed.pathname, '/shop/');
    assert.deepEqual([...parsed.searchParams.keys()], ['spw']);
    assert.ok(!url.includes('Private'));
    const expected = new Map(skills.map(({ id, qty }) => [id, qty]));
    assert.deepEqual(await readCartSpw(code, catalog), expected);
    assert.deepEqual(await readCartSpw(parsed.searchParams.get('spw'), catalog), expected);
    const qr = offerQr(url);
    assert.ok([41, 57, 97].includes(qr.length));
    assert.ok(qr.every((row) => row.length === qr.length && row.every((cell) => typeof cell === 'boolean')));
  }
});

test('platform modes have one catalog identity in drafts, estimates and compact card links', async () => {
  const { catalog } = shopCatalog();
  const picks = parseSelection('clip,caption:2,tiktok-spend,x-spend');
  for (const spend of ['spend[TikTok]', '<TikTok>.spend', 'tiktok_spend']) {
    assert.deepEqual(await readCartSpw(`^cart{clip,caption[2],${spend},spend[X]}`, catalog), picks);
  }
  const skills = [...picks].map(([id, qty]) => ({ id, qty, lane: 'media', min: 100, label: id }));
  const { code, url } = cardLink(skills);
  assert.equal(code, '^cart{ post[edit], post[text]:2, spend[TikTok], spend[X] }');
  assert.equal(new URL(url).searchParams.get('spw'), '^cart{clip,caption:2,tiktok_spend,x_spend}');
  assert.deepEqual(await readCartSpw(new URL(url).searchParams.get('spw'), catalog), picks);
  const estimate = block(skills, summarize(skills));
  assert.match(estimate, /spend\[TikTok\]/);
  assert.deepEqual(await readCartSpw(estimate, catalog), picks);
  for (const item of ['spend[unknown]', '<X>.price', 'spend[X]:2', 'x_spend, <X>.spend', 'spend[TikTok, X]', 'clip[X]']) {
    await assert.rejects(readCartSpw(`^cart{ ${item} }`, catalog), undefined, item);
  }
});

test('a remix counts a saved selection once and keeps recurring, unbounded and quoted amounts separate', () => {
  const catalog = new Map([
    ['clip', { min: 175, limit: 2, label: 'Edit' }],
    ['x_spend', { min: 100, platform: 'X', limit: 1, label: 'X' }],
    ['scope', { min: 50, max: 95, limit: 2 }],
    ['care', { min: 75, unit: 'mo' }],
    ['quote', { quoted: true }],
    ['support', { min: 90, open: true }],
  ]);
  const saved = parseSelection('clip,care,quote,support');
  const draft = parseSelection('scope:2,x-spend');
  const added = budgetTotal(catalog, saved, draft);
  assert.equal(added.cost, 465);
  assert.equal(added.separate, true);
  assert.equal(added.conflict, '');
  const replacement = budgetTotal(catalog, saved, draft, true);
  assert.equal(replacement.cost, 290);
  assert.equal(replacement.separate, false);
  assert.match(budgetTotal(catalog, draft, parseSelection('x-spend')).conflict, /Limit of 1/);
  assert.deepEqual(saved, parseSelection('clip,care,quote,support'));
});

test('comparison cards use remaining capacity and check limits against the saved cart', () => {
  const catalog = new Map([
    ['clip', { id: 'clip', min: 175, limit: 2 }],
    ['caption', { id: 'caption', min: 45, limit: 12 }],
    ['x_spend', { id: 'x-spend', min: 100, limit: 1, platform: 'X' }],
  ]);
  const recipes = [{ label: 'Post', picks: parseSelection('clip,caption,x-spend') }];
  const post = (total, saved) => withinBudget(catalog, recipes, total, parseSelection(saved)).find((entry) => entry.label === 'Post');
  assert.equal(post(364, 'caption'), undefined);
  assert.equal(post(365, 'caption').left, 0);
  assert.equal(post(500.50, 'clip').left, 5.50);
  assert.equal(post(900, 'x-spend'), undefined);
});

test('each priced mode selects exactly one existing catalog rate and respects its count limit', async () => {
  const { catalog } = shopCatalog();
  const ids = Object.values(families).flatMap((group) => Object.values(group));
  assert.deepEqual(ids.sort(), [...catalog.values()].map(({ id }) => id).sort());
  for (const { id, limit } of catalog.values()) {
    const token = cartToken(id);
    assert.match(token, /^\w+\[\w+\]$/);
    assert.deepEqual(await readCartSpw(`^cart{ ${token}:${limit} }`, catalog), new Map([[id, limit]]));
    await assert.rejects(readCartSpw(`^cart{ ${token}:${limit + 1} }`, catalog));
  }
  const picks = await readCartSpw('^cart{ post[text], caption, page[check]:2 }', catalog);
  assert.deepEqual(picks, parseSelection('caption:2,page-check:2'));
  assert.equal(budgetTotal(catalog, picks).cost, 390);
  for (const term of ['post[edit,5]', 'post[price]', 'post[edit]:0', 'post[text]:20,caption', 'page[text]', 'page[check]:1.5']) {
    await assert.rejects(readCartSpw(`^cart{ ${term} }`, catalog), undefined, term);
  }
});

test('owner bundles match the visible rates, and suggestions charge only for missing work', async () => {
  const { catalog, html } = shopCatalog();
  const recipes = [];
  for (const [, label, price, expression, ids] of html.matchAll(/<h4>([^<]+) · \$(\d+)<\/h4>\s*<p>[^<]*<\/p>\s*<code class="shop-card-expr">(\^cart\{[^}]*\})<\/code>\s*<button type="button" hidden data-cart-add="([^"]+)"/g)) {
    const picks = await readCartSpw(expression, catalog);
    assert.deepEqual(picks, parseSelection(ids));
    assert.equal(budgetTotal(catalog, picks).cost, Number(price));
    recipes.push({ label, picks });
  }
  assert.equal(recipes.length, 3);
  const held = parseSelection('caption');
  const options = (budget) => completions(catalog, recipes, budget, held);
  assert.deepEqual(options(89), []);
  assert.deepEqual(options(150).map(({ cost, left, missing }) => [cost, left, [...missing]]),
    [[45, 60, [['caption', 1]]], [95, 10, [['preview', 1]]]]);
  assert.deepEqual(completions(catalog, recipes, 220, parseSelection('clip,caption:2,preview')), []);
  assert.deepEqual(held, parseSelection('caption'));
});

test('draft comparison is reversible and the brief follows the current selection', async () => {
  const { compareDrafts, projectBrief } = await import('../../public/js/modules/services/draft-comparison.js');
  const { catalog } = shopCatalog();
  const draft = (source) => {
    const picks = parseSelection(source);
    const skills = [...picks].map(([id, qty]) => ({ ...catalog.get(id.replaceAll('-', '_')), qty, price: 'catalog price' }));
    return { picks, skills, range: summarize(skills).parts.join(' + ') };
  };
  const a = draft('clip,caption,tiktok-spend');
  const b = draft('clip,caption:2,x-spend');
  const delta = compareDrafts(a, b);
  assert.deepEqual(delta, [{ id: 'caption', by: 1 }, { id: 'tiktok-spend', by: -1 }, { id: 'x-spend', by: 1 }]);
  assert.deepEqual(compareDrafts(b, a).map(({ by }) => by), [-1, -1, 1]);
  assert.deepEqual(compareDrafts(a, a), []);
  assert.match(projectBrief(a), /spend\[TikTok\]/);
  assert.match(projectBrief(b), /regular customer/);
  assert.doesNotMatch(projectBrief(b), /TikTok/);
  assert.deepEqual(a.picks, parseSelection('clip,caption,tiktok-spend'));
});

test('local price trials keep platform spend intact and do not change catalog charges', async () => {
  const { trial } = await import('../shop-pricing/trial.mjs');
  const { isServedPath } = await import('../typed/shared/build-topology.mjs');
  assert.equal(isServedPath('scripts/shop-pricing/study.html'), false);
  const parts = [{ cost: 175 }, { cost: 45 }, { cost: 100, platform: 'TikTok' }];
  assert.deepEqual(trial(parts, 150, 10, 80, 10),
    { list: 320, price: 298, ads: 100, saving: 22, available: 188, target: 310, gap: -12 });
  assert.equal(trial(parts, 150, 0, 80, 100).price, 100);
  assert.equal(trial(parts, 150, 0, 80, 0).price, 320);
});
