/** Compare published recipes and remix them through the shop's existing draft. */
import { copySeed } from '../../interface/seed-exits.js';
import { compareDrafts, projectBrief } from './draft-comparison.js';
import { priceDial, tokenIcon } from './catalog-icons.js';
import { families } from './catalog-modes.js';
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

// Only complete recipes the customer has already started. A shared item
// counts toward every comparison, but is never added again by a suggestion.
export function completions(catalog, recipes, budget, combined) {
  const base = budgetTotal(catalog, combined).cost;
  const results = new Map();
  for (const { label, picks } of recipes) {
    const missing = new Map();
    let overlap = false;
    for (const [id, qty] of picks) {
      const held = combined.get(id) || 0;
      if (held) overlap = true;
      if (qty > held) missing.set(id, qty - held);
    }
    if (!overlap || !missing.size) continue;
    const { cost, separate } = budgetTotal(catalog, missing);
    if (separate || cost > budget - base || budgetTotal(catalog, combined, missing).conflict) continue;
    const key = formatSelection(missing);
    if (!results.has(key)) results.set(key, { label, missing, cost, left: budget - base - cost });
  }
  return [...results.values()].sort((a, b) => a.cost - b.cost);
}

const eligible = (item, held) => (item.id !== 'extra-page' || held.has('single-page'))
  && (!item.platform || held.has('clip') || held.has('video'));

function mountPriceFields(box, catalog, on, adjust) {
  const family = box.querySelector('.price-family');
  const mode = box.querySelector('.price-mode');
  const count = box.querySelector('.price-count');
  const button = box.querySelector('button');
  const detail = box.querySelector('p');
  const price = box.querySelector('strong');
  const item = () => catalog.get(toSpwId(mode.value));
  let context;
  family.replaceChildren();
  const labels = {
    post: 'Social post', spend: 'Paid promotion', page: 'Web page', review: 'Review',
    site: 'Website', improve: 'Site improvements', link: 'Link sharing', feature: 'Site features',
    session: 'Working session', guide: 'Documentation', art: 'Art & design', book: 'Publishing',
    sprint: 'Software sprint', care: 'Site maintenance', advisory: 'Advisory', media: 'Media & community',
    network: 'Introductions',
  };
  for (const name of Object.keys(families)) family.add(new Option(labels[name], name));

  function changeFamily() {
    mode.replaceChildren();
    for (const id of Object.values(families[family.value])) {
      const option = catalog.get(toSpwId(id));
      if (option) mode.add(new Option(option.label, id));
    }
  }
  const inDraft = () => context?.draft?.picks.get(item().id) || 0;
  function calculate() {
    const { combined, left, pending } = context;
    const skill = item();
    const qty = count.valueAsNumber;
    const held = inDraft();
    count.max = skill.limit;
    const valid = count.validity.valid && Number.isInteger(qty);
    box.querySelector('code').textContent = cartToken(skill.id) + (valid && qty > 1 ? ':' + qty : '');
    detail.textContent = skill.description.charAt(0).toUpperCase() + skill.description.slice(1);
    button.disabled = true;
    button.textContent = held ? (qty === held ? 'In draft' : 'Update draft') : 'Add to draft';
    if (!valid) {
      price.textContent = `Enter a whole number from 1 to ${skill.limit}.`;
    } else if (!bounded(skill)) {
      price.textContent = skill.price + ' · Separate from this budget';
    } else {
      const delta = qty - held;
      const available = skill.limit - (combined.get(skill.id) || 0) + held;
      const allowed = eligible(skill, combined);
      const after = left - ceiling(skill) * delta;
      const label = !allowed ? (skill.platform ? 'Add a video first' : 'Add a new page first')
        : qty > available ? `Draft limit · ${available} after your cart` : balance(after);
      const subtotal = qty === 1 ? skill.price : `${qty} × ${skill.price} = ${money(ceiling(skill) * qty)}`;
      price.textContent = subtotal + ' · ' + label;
      button.disabled = !!pending || !delta || !allowed || qty > available || (after < 0 && delta > 0);
    }
  }

  function resetCount() {
    count.value = inDraft() || 1;
    calculate();
  }
  changeFamily();
  on(family, 'change', () => { changeFamily(); resetCount(); });
  on(mode, 'change', resetCount);
  on(count, 'input', calculate);
  on(button, 'click', () => { if (!button.disabled) adjust(item(), count.valueAsNumber - inDraft()); });
  return (data) => {
    const previous = inDraft();
    context = data;
    if (inDraft() !== previous) resetCount();
    else calculate();
  };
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
  return Array.from(gallery.querySelectorAll('[data-cart-add], [data-bundle-preset]'), (button) => {
    const picks = parseSelection(button.dataset.cartAdd || button.dataset.bundlePreset);
    const article = button.closest('article');
    const heading = article.querySelector('h4').textContent.split(' · ')[0];
    const platform = button.dataset.bundlePreset ? ' · ' + button.textContent.replace('+ ', '').trim() : '';
    return { label: heading + platform, picks, description: article.querySelector('p')?.textContent };
  });
}

export function mountBudget(root, { panel, gallery, catalog, current, on, commit, card, state, change, edit }) {
  const find = (selector) => root.querySelector(selector);
  const amount = find('.budget-head input');
  const results = find('.budget-results');
  const summary = find('.budget-balance');
  const mix = find('.budget-mix');
  const lines = find('.budget-lines');
  const cards = find('.budget-cards');
  const tokens = find('.budget-tokens');
  const params = find('.budget-parameters');
  const pairs = find('.budget-pairs');
  const priceFields = mountPriceFields(params, catalog, on, adjust);
  const bundlesTab = find('.view-bundles');
  const tokensTab = find('.view-tokens');
  const add = find('.mix-add');
  const keep = find('.mix-keep');
  const savedDraft = find('.budget-comparison');
  const swap = find('.mix-swap');
  const brief = find('.mix-brief');
  let kept;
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
    const category = { small: 'Web', engineering: 'Software', media: 'Social' };
    head.append(element('span', category[kind] || kind), element('strong', money(cost)), element('span', balance(offer.left)));
    const body = element('div', '', 'budget-body');
    body.append(element('h3', label), element('p', offer.description));
    const breakdown = element('div', '', 'budget-breakdown');
    const parts = [];
    const colors = ['#183766', '#12765e', '#7951a8', '#906400'];
    for (const [id, qty] of picks) {
      const item = catalog.get(toSpwId(id));
      const color = item.platform ? '#c3451b' : colors[parts.length % colors.length];
      const icon = tokenIcon(id);
      icon.style.color = color;
      parts.push({ id, cost: ceiling(item) * qty, color });
      const token = cartToken(id) + (qty > 1 ? ':' + qty : '');
      breakdown.append(icon, element('code', token), element('span', money(ceiling(item) * qty)));
    }
    head.append(priceDial(parts));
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

  function updateComparison(draft, editing, pending) {
    brief.hidden = !draft;
    brief.querySelector('pre').textContent = draft ? projectBrief(draft) : '';
    // Replacing a saved cart is a separate intent from trying two additions.
    keep.hidden = !!editing || !!kept;
    keep.disabled = !draft;
    savedDraft.hidden = !!editing || !kept;
    if (savedDraft.hidden) return;
    const changes = compareDrafts(kept, draft);
    const label = savedDraft.querySelector('div');
    label.replaceChildren(element('strong', 'Kept on this page · ' + kept.range),
      element('span', kept.skills.map((s) => s.qty + ' × ' + s.label).join(' + ')));
    swap.disabled = !!pending || !changes.length;
    swap.textContent = draft ? 'Swap drafts' : 'Restore draft';
    if (!draft || !changes.length) {
      label.append(element('span', 'Try another bundle or adjust a quantity. Your cart stays as it is.'));
      return;
    }
    const from = budgetTotal(catalog, kept.picks);
    const to = budgetTotal(catalog, draft.picks);
    const delta = to.cost - from.cost;
    const gap = from.separate || to.separate ? 'Compare separate charges in each estimate'
      : !delta ? 'Same price' : money(Math.abs(delta)) + (delta > 0 ? ' more' : ' less');
    const items = changes.map(({ id, by }) => (by > 0 ? '+' : '−') + Math.abs(by) + ' ' + catalog.get(toSpwId(id)).label);
    label.append(element('span', 'Current draft · ' + gap + ' · ' + items.join(', ')));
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
    if (!text && message) kept = null;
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
      bundles = withinBudget(catalog, recipes, budget, saved).filter(({ picks }) => picks.size > 1 || [...picks.values()][0] > 1);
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
      row.append(tokenIcon(item.id), element('code', cartToken(item.id)), less, element('span', item.qty), more, element('b', item.price));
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
    updateComparison(draft, editing, pending);
    find('.budget-actions').hidden = !text;
    add.textContent = commit.textContent;
    add.disabled = !draft || !!projection.conflict || left < 0;
    find('.mix-card').disabled = !draft;
    const error = editing && formatSelection(saved) !== editing ? 'Cart changed. Reload it before replacing.' : projection.conflict;
    find('.budget-mix small').textContent = error || (pending ? message || 'Reading Spw…' : message);
    if (error) add.disabled = true;

    params.hidden = view !== 'tokens';
    priceFields({ combined: projection.combined, left, pending, draft });
    const suggestions = !pending && !error && view === 'tokens'
      ? completions(catalog, recipes, budget, projection.combined).slice(0, 3) : [];
    pairs.hidden = !suggestions.length;
    const choices = pairs.querySelector('div');
    choices.replaceChildren();
    for (const { label, missing, cost, left: remainder } of suggestions) {
      const parts = [...missing].map(([id, qty]) => {
        const item = catalog.get(toSpwId(id));
        return (qty > 1 ? qty + ' × ' : '') + item.label;
      }).join(' + ');
      const button = action('', `Add ${parts} for ${money(cost)}`, () => {
        const picks = new Map(draft?.picks);
        for (const [id, qty] of missing) picks.set(id, (picks.get(id) || 0) + qty);
        change(picks);
        mix.focus({ preventScroll: true });
      });
      button.append(element('b', label), element('span', '+ ' + parts),
        element('span', `${money(cost)} more · ${balance(remainder)}`));
      choices.append(button);
    }
    const options = [...catalog.values()].filter((item) => bounded(item) && ceiling(item) <= budget
      && eligible(item, projection.combined));
    const canAdd = (item) => ceiling(item) <= left && (projection.combined.get(item.id) || 0) < item.limit;
    const fitting = options.filter(canAdd);
    tokens.replaceChildren();
    for (const item of options) {
      const token = action('', 'Add ' + item.label + ' to draft, ' + item.price, () => adjust(item, 1));
      token.dataset.budgetFocus = item.id;
      token.disabled = !!pending || !canAdd(item);
      const atLimit = (projection.combined.get(item.id) || 0) >= item.limit;
      token.append(tokenIcon(item.id), element('code', '+ ' + cartToken(item.id)), element('strong', item.label),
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
      guide.textContent = 'Pick a deliverable and quantity to see the price, or add one token below.';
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
  on(keep, 'click', () => {
    kept = state().draft;
    view = 'bundles';
    update();
    bundlesTab.focus();
  });
  on(swap, 'click', () => {
    const previous = kept;
    kept = state().draft;
    change(previous.picks, true);
    mix.focus({ preventScroll: true });
  });
  on(find('.mix-forget'), 'click', () => {
    kept = null;
    update();
    mix.focus({ preventScroll: true });
  });
  on(brief.querySelector('button'), 'click', (event) => {
    void copySeed(brief.querySelector('pre').textContent, event.currentTarget);
  });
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
      for (const list of [lines, cards, tokens, pairs.querySelector('div')]) list.replaceChildren();
    },
  };
}
