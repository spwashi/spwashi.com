/** Compare published recipes and remix them through the shop's existing draft. */
import { cartToken, formatSelection, parseSelection, toSpwId } from './cart-store.js';

const money = (value) => '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const balance = (left) => left < 0 ? money(-left) + ' over budget' : money(left) + ' left';
const bounded = (item) => item && !item.quoted && !item.open && !item.unit && item.min != null;
const ceiling = (item) => item.max ?? item.min;

// The combined cart is a projection. Only the editor commits it.
export function budgetTotal(catalog, picks, draft = new Map(), replacing = false) {
  const combined = replacing ? new Map() : new Map(picks);
  for (const [id, qty] of draft) combined.set(id, (combined.get(id) || 0) + qty);
  let cost = 0, separate = false, conflict = '';
  for (const [id, qty] of combined) {
    const item = catalog.get(toSpwId(id));
    if (!bounded(item)) separate = true;
    else cost += ceiling(item) * qty;
    if (qty > item?.limit) conflict = `Limit of ${item.limit} for ${item.label} across cart and draft.`;
  }
  return { cost, separate, conflict, combined };
}

export function withinBudget(catalog, recipes, budget, saved = new Map()) {
  const base = budgetTotal(catalog, saved).cost;
  const candidates = [...recipes];
  for (const item of catalog.values()) {
    if (!item.platform && item.id !== 'extra-page') {
      candidates.push({ label: item.label, picks: new Map([[item.id, 1]]) });
    }
  }
  const results = new Map();
  for (const offer of candidates) {
    const { cost, separate, conflict } = budgetTotal(catalog, offer.picks);
    const key = formatSelection(offer.picks);
    if (separate || conflict || cost > budget - base || results.has(key)) continue;
    if (saved.size && budgetTotal(catalog, saved, offer.picks).conflict) continue;
    results.set(key, { ...offer, cost, left: budget - base - cost });
  }
  return [...results.values()].sort((a, b) => b.cost - a.cost);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function action(label, title, click) {
  const node = element('button', label);
  node.type = 'button';
  node.setAttribute('aria-label', title);
  node.addEventListener('click', click);
  return node;
}

function readRecipes(gallery) {
  const recipes = Array.from(gallery.querySelectorAll('[data-cart-add], [data-bundle-preset]'), (button) => {
    const picks = parseSelection(button.dataset.cartAdd || button.dataset.bundlePreset);
    const article = button.closest('article');
    const heading = article.querySelector('h4').textContent.split(' · ')[0];
    const platform = button.dataset.bundlePreset ? ' · ' + button.textContent.replace('+ ', '').trim() : '';
    return { label: heading + platform, picks, description: article.querySelector('p')?.textContent };
  });
  recipes.push({
    label: 'Caption & preview', picks: parseSelection('caption,preview'),
    description: 'Pair a post caption with a preview image for a clip you already have.',
  });
  return recipes;
}

export function mountBudget(root, { panel, gallery, catalog, current, on, commit, card, state, change, edit }) {
  const find = (selector) => root.querySelector(selector);
  const amount = find('input');
  const results = find('.budget-results');
  const summary = find('.budget-balance');
  const mix = find('.budget-mix');
  const lines = find('.budget-lines');
  const cards = find('.budget-cards');
  const tokens = find('.budget-tokens');
  const bundlesTab = find('.view-bundles');
  const tokensTab = find('.view-tokens');
  const add = find('.mix-add');
  const draftNote = panel.querySelector('.draft-balance');
  const cartNote = document.querySelector('#bundle-summary .cart-balance');
  const recipes = readRecipes(gallery);
  let view = 'bundles';
  let previousSelection;
  let bundles = [];

  function adjust(item, delta) {
    const { draft, text } = state();
    if (text && !draft) return;
    const picks = new Map(draft?.picks);
    const count = (picks.get(item.id) || 0) + delta;
    if (count < 0 || count > item.limit) return;
    if (count) picks.set(item.id, count);
    else picks.delete(item.id);
    change(picks);
  }

  function showRecipe(offer) {
    const { picks, cost, label } = offer;
    const article = element('article', '');
    const platform = [...picks.keys()].map((id) => catalog.get(toSpwId(id)).platform).find(Boolean);
    const head = element('div', '', 'budget-print');
    const kind = platform || catalog.get(toSpwId(picks.keys().next().value)).lane;
    head.dataset.lane = kind;
    const category = { small: 'Web', engineering: 'Software', media: 'Video' };
    head.append(element('span', category[kind] || kind), element('strong', money(cost)), element('span', balance(offer.left)));
    const body = element('div', '', 'budget-body');
    body.append(element('h3', label), element('p', offer.description));
    const breakdown = element('div', '', 'budget-breakdown');
    for (const [id, qty] of picks) {
      const item = catalog.get(toSpwId(id));
      const token = cartToken(id) + (qty > 1 ? ':' + qty : '');
      breakdown.append(element('code', token), element('span', money(ceiling(item) * qty)));
    }
    body.append(breakdown);
    const remix = action('Remix ↗', 'Remix ' + label, () => {
      change(picks, true);
      view = 'tokens';
      update();
      mix.focus({ preventScroll: true });
      summary.scrollIntoView({ block: 'start' });
    });
    body.append(remix);
    article.append(head, body);
    return article;
  }

  function update() {
    const budget = amount.valueAsNumber;
    const active = Number.isFinite(budget) && amount.validity.valid;
    summary.hidden = results.hidden = !active;
    draftNote.hidden = !active;
    cartNote.hidden = !active;
    for (const quick of root.querySelectorAll('.budget-choices button')) {
      quick.setAttribute('aria-pressed', String(active && Number(quick.value) === budget));
    }
    if (!active) return;

    const saved = current();
    const { draft, text, editing, message } = state();
    const pending = text && !draft;
    const cart = budgetTotal(catalog, saved);
    const projection = budgetTotal(catalog, saved, draft?.picks, !!editing && !!draft);
    const left = budget - projection.cost;
    const qualifier = projection.separate ? ' · Other charges separate' : '';
    const total = editing && draft ? 'Replacement' : draft ? 'Cart + draft' : 'Cart';
    const status = `${total} · ${money(projection.cost)} of ${money(budget)}${qualifier}`;
    summary.querySelector('strong').textContent = balance(left);
    summary.querySelector('span').textContent = status;
    summary.classList.toggle('is-over', left < 0);
    find('meter').value = budget ? Math.min(1, projection.cost / budget) : Number(projection.cost > 0);
    draftNote.textContent = status + ' · ' + balance(left);
    cartNote.textContent = 'One-time cart · ' + balance(budget - cart.cost) + ' of ' + money(budget)
      + (cart.separate ? ' · Other charges separate' : '');

    const focused = root.contains(document.activeElement) && document.activeElement.dataset.budgetFocus;
    const selection = budget + '/' + formatSelection(saved);
    if (previousSelection !== selection) {
      previousSelection = selection;
      bundles = withinBudget(catalog, recipes, budget, saved).filter((choice) => choice.picks.size > 1);
      cards.replaceChildren(...bundles.map(showRecipe));
      view = bundles.length && !text ? 'bundles' : 'tokens';
    }
    lines.replaceChildren();
    for (const item of draft?.skills || []) {
      const row = element('div', '', 'budget-item');
      const less = action('−', 'Remove one ' + item.label, () => adjust(item, -1));
      const more = action('+', 'Add one ' + item.label, () => adjust(item, 1));
      more.disabled = projection.combined.get(item.id) >= item.limit || (bounded(item) && ceiling(item) > left);
      more.dataset.budgetFocus = '+' + item.id;
      less.dataset.budgetFocus = '-' + item.id;
      row.append(element('code', cartToken(item.id)), less, element('span', item.qty), more, element('b', item.price));
      if (item.platform) {
        const alternative = [...catalog.values()].find((other) => other.platform && other.platform !== item.platform
          && !projection.combined.has(other.id) && ceiling(other) <= left + ceiling(item));
        if (alternative) {
          const swap = action('↔ ' + alternative.platform, 'Switch promotion to ' + alternative.platform, () => {
            const picks = new Map(draft.picks);
            picks.delete(item.id);
            picks.set(alternative.id, 1);
            change(picks);
          });
          swap.dataset.budgetFocus = 'platform';
          row.append(swap);
        }
      }
      lines.append(row);
    }
    find('.budget-actions').hidden = !text;
    add.textContent = commit.textContent;
    add.disabled = !draft || !!projection.conflict || left < 0;
    find('.mix-card').disabled = !draft;
    const error = editing && formatSelection(saved) !== editing ? 'Cart changed. Reload it before replacing.' : projection.conflict;
    find('.budget-mix small').textContent = error || (pending ? message || 'Reading Spw…' : message);
    if (error) add.disabled = true;

    const hasVideo = projection.combined.has('clip') || projection.combined.has('video');
    const options = [...catalog.values()].filter((item) => bounded(item) && ceiling(item) <= budget
      && (item.id !== 'extra-page' || projection.combined.has('single-page'))
      && (!item.platform || hasVideo));
    const canAdd = (item) => ceiling(item) <= left && (projection.combined.get(item.id) || 0) < item.limit;
    const fitting = options.filter(canAdd);
    tokens.replaceChildren();
    for (const item of options) {
      const token = action('', 'Add ' + item.label + ' to draft, ' + item.price, () => adjust(item, 1));
      token.dataset.budgetFocus = item.id;
      token.disabled = !!pending || !canAdd(item);
      const atLimit = (projection.combined.get(item.id) || 0) >= item.limit;
      token.append(element('code', '+ ' + cartToken(item.id)), element('strong', item.label),
        element('span', item.price + ' · ' + (atLimit ? 'At limit' : balance(left - ceiling(item)))));
      tokens.append(token);
    }
    bundlesTab.textContent = 'Bundles · ' + bundles.length;
    tokensTab.textContent = 'Tokens · ' + fitting.length + ' fit';
    bundlesTab.setAttribute('aria-pressed', String(view === 'bundles'));
    tokensTab.setAttribute('aria-pressed', String(view === 'tokens'));
    cards.hidden = view !== 'bundles';
    tokens.hidden = view !== 'tokens';
    const guide = find('.budget-guide');
    if (view === 'bundles') {
      guide.textContent = bundles.length
        ? 'Compare what each bundle would leave after your cart. Remix replaces only the draft.'
        : 'No bundle fits the remaining amount. Choose Tokens to start smaller.';
    } else if (!fitting.length) {
      guide.textContent = 'No more tokens fit. Remove an item or increase your budget.';
    } else {
      guide.textContent = 'Each token shows what you’d have left after adding it.'
        + (hasVideo ? '' : ' Add a short edit to include promotion.');
    }
    if (focused) {
      const next = [...root.querySelectorAll('[data-budget-focus]')].find((el) => el.dataset.budgetFocus === focused && !el.disabled);
      (next || mix).focus({ preventScroll: true });
    }
  }

  on(amount, 'input', update);
  for (const quick of root.querySelectorAll('.budget-choices button')) on(quick, 'click', () => {
    amount.value = quick.value;
    update();
  });
  on(bundlesTab, 'click', () => { view = 'bundles'; update(); });
  on(tokensTab, 'click', () => { view = 'tokens'; update(); });
  on(find('.mix-reset'), 'click', () => { change(new Map(), true); tokensTab.focus(); });
  on(find('.mix-edit'), 'click', edit);
  on(find('.mix-card'), 'click', () => card.click());
  on(add, 'click', () => { commit.click(); if (!state().text) tokensTab.focus(); });
  const initial = new URLSearchParams(window.location.search).get('budget');
  if (initial && /^\d{1,7}(\.\d{1,2})?$/.test(initial)) amount.value = initial;
  root.hidden = false;
  return {
    update,
    dispose() {
      root.hidden = draftNote.hidden = cartNote.hidden = true;
      for (const list of [lines, cards, tokens]) list.replaceChildren();
    },
  };
}
