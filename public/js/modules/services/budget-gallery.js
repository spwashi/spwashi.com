/** Compare published recipes and remix them through the shop's existing draft. */
import { copySeed } from '../../interface/seed-exits.js';
import { compareDrafts, projectBrief } from './draft-comparison.js';
import { priceDial, tokenIcon } from './catalog-icons.js';
import { paths } from './bundle-tiers.js';
import { families } from './catalog-modes.js';
import { cartToken, formatSelection, parseSelection, toSpwId } from './cart-store.js';

const money = (value) => '$' + value.toLocaleString('en-US', { maximumFractionDigits: 2 });
const balance = (left) => left === Infinity ? 'No limit' : left < 0 ? money(-left) + ' over budget' : money(left) + ' left';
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

// A tier replaces a draft, never the cart. Credit only the quantities already
// in the cart. A completion, by contrast, extends both the cart and the draft.
function remaining(picks, held) {
  const missing = new Map();
  for (const [id, qty] of picks) {
    const need = qty - (held.get(id) || 0);
    if (need > 0) missing.set(id, need);
  }
  return missing;
}

export function tierOptions(catalog, budget, saved = new Map()) {
  const available = budget - budgetTotal(catalog, saved).cost;
  return paths.map(([id, goal, ...steps]) => {
    const scope = new Map();
    const offers = [];
    for (const [index, [items, label, description]] of steps.entries()) {
      for (const [id, qty] of parseSelection(items)) scope.set(id, (scope.get(id) || 0) + qty);
      const picks = remaining(scope, saved);
      const { cost, separate } = budgetTotal(catalog, picks);
      if (separate || budgetTotal(catalog, saved, picks).conflict) break;
      const tier = ['Budget', 'Standard', 'Premium'][index];
      const extra = cost - (offers.at(-1)?.cost || 0);
      // The cart can already contain a later step (e.g. the image).
      // Keep one card per distinct addition.
      if (picks.size && !extra) continue;
      offers.push({ tier, label, description, picks, cost, left: available - cost, extra });
    }
    return { id, goal, offers };
  });
}

const cardDetails = {
  trace: 'Reproduction attempt and evidence',
  'page-check': 'Accessibility, phone use and speed',
  'ai-check': 'Three examples and a checklist',
  epub: 'One reflowable EPUB',
  'share-images': 'Three images for sharing a link',
  'single-page': 'One new page on your site',
  signup: 'A form linked to your mailing list',
  'text-link-kit': 'Link preview and icons',
  'phone-feel': 'Tap targets, links and loading speed',
  handoff: 'Written guide and recorded tour',
};

// Links contain a stable catalog key only. No sender budget, private discount,
// draft or saved-cart credits belong on a public price comparison.
export function comparisonFor(catalog, id) {
  const list = new Map();
  for (const [key, item] of catalog) {
    list.set(key, item.off ? { ...item, min: item.listMin, max: item.listMax } : item);
  }
  const group = tierOptions(list, Infinity).find((entry) => entry.id === id);
  if (group?.offers.length !== 3) return null;
  const url = new URL('https://spwashi.com/shop/');
  url.searchParams.set('goal', id);
  url.hash = 'shop-budget';
  const tiers = group.offers.map(({ tier, picks, cost, label }, i) => {
    const added = remaining(picks, group.offers[i - 1]?.picks || new Map());
    const details = [...added].map(([key, qty]) => {
      const item = list.get(toSpwId(key));
      if (item.platform) return money(ceiling(item)) + ' in ads, management & report';
      if (key === 'half-hour') return i === 1 ? '30-minute call with notes' : '30 more minutes to practice';
      if (key === 'caption' && !i && added.size === 1) return 'Up to 100 words for one audience';
      if (key === 'caption' && i && group.offers[i - 1].picks.has(key)) return 'Second post version';
      return (qty > 1 ? qty + ' × ' : '') + (cardDetails[key] || item.label);
    });
    return { tier, label, price: money(cost), detail: details.join(' + '), icon: added.keys().next().value };
  });
  return { id, goal: group.goal, url: url.href, tiers };
}

// Only complete recipes the customer has already started. A shared item
// counts toward every comparison, but is never added again by a suggestion.
export function completions(catalog, recipes, budget, combined) {
  const base = budgetTotal(catalog, combined).cost;
  const results = new Map();
  for (const { label, picks } of recipes) {
    if (![...picks.keys()].some((id) => combined.has(id))) continue;
    const missing = remaining(picks, combined);
    if (!missing.size) continue;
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

export function mountBudget(root, { panel, gallery, catalog, current, on, commit, card, openOfferCard, state, change, edit }) {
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
  const tiersTab = find('.view-tiers');
  const picker = find('.tier-picker');
  const goalList = find('.tier-list');
  const openCard = find('.tier-card-open');
  const copyLink = find('.tier-link');
  const range = find('.tier-range');
  const nextTier = find('.tier-next');
  const resize = find('.mix-budget');
  const search = new URLSearchParams(window.location.search);
  const incomingGoal = paths.find(([id]) => id === search.get('goal'))?.[0];
  let goalId = incomingGoal || paths[0][0];
  let chosenGoal = !!incomingGoal;
  let rangeValue = incomingGoal ? 'all' : '50';
  let groups = [];
  function selectGoal(id) {
    goalId = id;
    chosenGoal = true;
    view = 'tiers';
    picker.open = false;
    update();
    picker.querySelector('summary').focus({ preventScroll: true });
  }
  goalList.replaceChildren(...paths.map(([id, goal, first]) => {
    const button = action(goal, goal, () => selectGoal(id));
    button.value = id;
    button.prepend(tokenIcon(first[0].split(',')[0]));
    return button;
  }));
  on(picker, 'keydown', (event) => {
    if (event.key === 'Escape' && picker.open) {
      picker.open = false;
      picker.querySelector('summary').focus();
    }
  });
  on(document, 'click', (event) => {
    if (picker.open && !picker.contains(event.target)) picker.open = false;
  });
  on(openCard, 'click', () => {
    const comparison = comparisonFor(catalog, goalId);
    if (comparison) void openOfferCard(comparison, openCard);
  });
  on(copyLink, 'click', () => {
    const comparison = comparisonFor(catalog, goalId);
    if (comparison) void copySeed(comparison.url, copyLink);
  });
  let shown;
  const add = find('.mix-add');
  const keep = find('.mix-keep');
  const savedDraft = find('.budget-comparison');
  const swap = find('.mix-swap');
  const brief = find('.mix-brief');
  let kept;
  const draftNote = panel.querySelector('.draft-balance');
  const cartNote = document.querySelector('#bundle-summary .cart-balance');
  const recipes = readRecipes(gallery);
  let view = incomingGoal || !search.has('budget') ? 'tiers' : 'bundles';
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
    if (offer.tier) {
      const step = offer.extra < offer.cost ? ' · +' + money(offer.extra) : '';
      article.append(element('div', offer.tier + step, 'tier-label'));
      article.classList.add('tier-card');
      if (offer.left < 0) article.classList.add('tier-over');
    }
    const platform = [...picks.keys()].map((id) => catalog.get(toSpwId(id)).platform).find(Boolean);
    const head = element('div', '', 'budget-print');
    const kind = platform || catalog.get(toSpwId(picks.keys().next().value)).lane;
    head.dataset.lane = kind;
    const category = { small: 'Web', engineering: 'Software', media: 'Social' };
    head.append(element('span', category[kind] || kind), element('strong', money(cost)), element('span', offer.left === Infinity ? 'USD' : balance(offer.left)));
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
    const preview = offer.left < 0;
    const remix = action(preview ? 'Preview draft' : 'Remix ↗', (preview ? 'Preview draft · ' : 'Remix ') + label, () => {
      if (offer.tier && !kept && !state().editing) kept = state().draft;
      change(picks, true);
      view = 'tokens';
      update();
      mix.focus({ preventScroll: true });
      (summary.hidden ? mix : summary).scrollIntoView({ block: 'start' });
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
    const active = Number.isFinite(amount.valueAsNumber) && amount.validity.valid;
    const budget = active ? amount.valueAsNumber : Infinity;
    results.hidden = !amount.validity.valid;
    summary.hidden = draftNote.hidden = cartNote.hidden = !active;
    for (const quick of root.querySelectorAll('.budget-choices button')) {
      quick.setAttribute('aria-pressed', String(active && Number(quick.value) === budget));
    }
    if (results.hidden) {
      commit.disabled = true;
      return;
    }

    const saved = current();
    const { draft, text, editing, message } = state();
    const pending = text && !draft;
    if (!text && message) kept = null;
    const cart = budgetTotal(catalog, saved);
    const projection = budgetTotal(catalog, saved, draft?.picks, !!editing && !!draft);
    const left = budget - projection.cost;
    const qualifier = projection.separate ? ' · Other charges separate' : '';
    if (active) {
      const total = editing && draft ? 'Replacement' : draft ? 'Cart + draft' : 'Cart';
      const status = `${total} · ${money(projection.cost)} of ${money(budget)}${qualifier}`;
      summary.querySelector('strong').textContent = balance(left);
      summary.querySelector('span').textContent = status;
      summary.classList.toggle('is-over', left < 0);
      find('meter').value = budget ? Math.min(1, projection.cost / budget) : Number(projection.cost > 0);
      draftNote.textContent = status + ' · ' + balance(left);
      cartNote.textContent = 'One-time cart · ' + balance(budget - cart.cost) + ' of ' + money(budget)
        + (cart.separate ? ' · Other charges separate' : '');
    }

    const focused = root.contains(document.activeElement) && document.activeElement.dataset.budgetFocus;
    const selection = budget + '/' + formatSelection(saved);
    if (previousSelection !== selection) {
      previousSelection = selection;
      bundles = withinBudget(catalog, recipes, budget, saved).filter(({ picks }) => picks.size > 1 || [...picks.values()][0] > 1);
      groups = tierOptions(catalog, budget, saved);
      if (!chosenGoal && active) {
        // Open on the closest affordable scope. Keep a deliberate choice
        // stable while the visitor changes the budget or saves work.
        let best = Infinity;
        for (const { id, offers } of groups) {
          for (const offer of offers) {
            if (offer.picks.size && offer.left >= 0 && offer.left < best) {
              best = offer.left;
              goalId = id;
            }
          }
        }
        if (best === Infinity) goalId = paths[0][0];
      }
      if (view !== 'tiers') view = bundles.length && !text ? 'bundles' : 'tokens';
      shown = null;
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
    resize.hidden = !draft || left >= 0 || !!projection.conflict || projection.cost > Number(amount.max);
    resize.textContent = 'Set budget to ' + money(projection.cost);
    find('.mix-card').disabled = !draft;
    const error = editing && formatSelection(saved) !== editing ? 'Cart changed. Reload it before replacing.' : projection.conflict;
    const videoInCart = draft && !editing && (saved.has('clip') || saved.has('video'))
      && draft.skills.some((item) => item.platform) && !draft.picks.has('clip') && !draft.picks.has('video');
    find('.budget-mix small').textContent = error || (videoInCart
      ? 'Promotion for the video in your cart · ' + money(projection.cost - cart.cost) + ' in additional one-time charges.'
      : pending ? message || 'Reading Spw…' : message);
    if (error) add.disabled = true;
    // The Spw editor and gallery commit the same draft.
    commit.disabled = add.disabled;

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
    bundlesTab.replaceChildren('Bundles', element('span', ' · ' + bundles.length));
    tokensTab.replaceChildren('Tokens', element('span', ' · ' + fitting.length + (active ? ' fit' : '')));
    bundlesTab.setAttribute('aria-pressed', String(view === 'bundles'));
    tokensTab.setAttribute('aria-pressed', String(view === 'tokens'));
    const tiers = view === 'tiers';
    tiersTab.setAttribute('aria-pressed', String(tiers));
    find('.tier-options').hidden = !tiers;
    cards.hidden = view === 'tokens';
    tokens.hidden = view !== 'tokens';
    const guide = find('.budget-guide');
    nextTier.hidden = true;
    range.hidden = !active;
    for (const button of range.children) button.setAttribute('aria-pressed', String(button.value === rangeValue));
    const limit = rangeValue === 'all' ? Infinity : Number(rangeValue);
    const visible = (offer) => offer.picks.size && offer.left >= -limit;
    const group = groups.find((entry) => entry.id === goalId);
    if (!tiers) picker.open = false;
    find('.tier-goal').textContent = group.goal;
    for (const button of goalList.children) button.setAttribute('aria-pressed', String(button.value === goalId));
    const choicesKey = tiers ? goalId + '/' + rangeValue : 'bundles';
    if (!cards.hidden && shown !== choicesKey) {
      shown = choicesKey;
      cards.replaceChildren(...(tiers ? group.offers.filter(visible) : bundles).map(showRecipe));
    }
    if (tiers) {
      const outside = group.offers.find((offer) => offer.left < -limit && offer.picks.size);
      const note = !cards.childElementCount
        ? (outside ? 'No option in this range.' : 'Your cart already covers these options.')
        : 'Each tier includes the previous one. Remix changes only your draft.';
      guide.textContent = note + (saved.size ? ' Prices cover only items missing from your cart.' : '')
        + (outside ? ' ' + outside.tier + ' is ' + balance(outside.left) + '. Choose All to see it.' : '');
    } else if (view === 'bundles') {
      guide.textContent = bundles.length
        ? 'Compare what each bundle would leave after your cart. Remix replaces only the draft.'
        : 'No bundle fits the remaining amount. Choose Tokens to start smaller.';
    } else if (!fitting.length) {
      guide.textContent = 'No more tokens fit. Remove an item or increase your budget.';
    } else {
      guide.textContent = 'Pick a deliverable and quantity to see the price, or add one token below.';
    }
    if (!tiers && !text && limit > 0) {
      const near = groups.flatMap(({ id, offers }) => offers
        .filter((offer) => visible(offer) && offer.left < 0)
        .map((offer) => ({ id, ...offer }))).sort((a, b) => b.left - a.left)[0];
      if (near) {
        nextTier.hidden = false;
        nextTier.value = near.id;
        nextTier.textContent = 'Compare ' + near.label + ' · ' + balance(near.left) + ' ↗';
      }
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
  on(tiersTab, 'click', () => { view = 'tiers'; update(); });
  on(nextTier, 'click', () => selectGoal(nextTier.value));
  for (const button of range.children) on(button, 'click', () => {
    rangeValue = button.value;
    update();
  });
  on(resize, 'click', () => {
    const { draft, editing } = state();
    if (!draft) return;
    amount.value = budgetTotal(catalog, current(), draft.picks, !!editing).cost;
    update();
    add.focus({ preventScroll: true });
  });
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
  const initial = search.get('budget');
  if (initial && /^\d{1,7}(\.\d{1,2})?$/.test(initial)) amount.value = initial;
  root.hidden = false;
  if (incomingGoal && !search.has('spw')) root.scrollIntoView({ block: 'start' });
  return {
    update,
    dispose() {
      root.hidden = draftNote.hidden = cartNote.hidden = true;
      for (const list of [lines, cards, tokens, pairs.querySelector('div')]) list.replaceChildren();
    },
  };
}
