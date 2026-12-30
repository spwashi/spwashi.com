/** cart-spw.js — read a catalog selection without interpreting pasted prices or actions. */
import { cartExpression, formatSelection, parseSelection, toSpwId } from './cart-store.js';
import { copySeed } from '../../interface/seed-exits.js';
import { paintSpw } from '../../semantic/spw-inline-paint.js';

const example = 'Try ^cart{ clip, caption:2, preview }.';
const limit = 24000;

export async function readCartSpw(source, catalog) {
  const text = source.trim();
  if (!text || text.length > limit) throw new Error('Paste one short bundle or estimate. ' + example);
  const { parse } = await import('../../semantic/spw-workbench-reader.js');
  const result = parse(text, { eventPolicy: 'none' });
  const roots = result.ast?.expression?.expressions;
  if (!result.success || result.errors.length || result.warnings.length || roots?.length !== 1) {
    throw new Error('Check the brackets and use one expression. ' + example);
  }

  // An exported estimate contains one authoritative selection. All other
  // fields (including the human-readable items and totals) are descriptive.
  let root = roots[0];
  const first = root.terms?.[0];
  if (first?.operator?.value === '^' && first.operatorLabel?.value === 'estimate') {
    const bundles = first.body?.sequence?.expressions.filter((entry) =>
      entry.terms?.[0]?.operatorLabel?.value === 'bundle');
    if (bundles?.length !== 1 || root.terms.length !== 1) throw new Error('Expected one bundle in the estimate.');
    root = bundles[0];
  }
  const tokens = result.tokens.filter((token) =>
    token.span.start.offset >= root.span.start.offset && token.span.end.offset <= root.span.end.offset &&
    token.type !== 'WHITESPACE' && token.type !== 'EOF');
  let i = 0;
  const take = (value) => {
    if (tokens[i]?.value !== value) return false;
    i++;
    return true;
  };
  const requireToken = (value) => {
    if (!take(value)) throw new Error(`Expected “${value}”. ${example}`);
  };
  const name = () => {
    if (tokens[i]?.type !== 'IDENTIFIER') throw new Error('Expected an item name. ' + example);
    return tokens[i++].value;
  };
  take('^');
  if (!take('cart') && !take('bundle')) throw new Error('Use cart, bundle or an exported estimate. ' + example);
  if (take('[')) {
    name();
    while (take(',')) name();
    requireToken(']');
  }
  requireToken('{');
  const picks = new Map();
  do {
    const id = name();
    const item = catalog.get(id);
    if (!item) throw new Error(`Unknown token “${id}”. Choose a catalog item below.`);
    const framed = take('[');
    let count = 1;
    if (framed || take(':')) {
      const amount = tokens[i++];
      if (amount?.type !== 'NUMBER' || !/^[1-9]\d*$/.test(amount.value)) {
        throw new Error(`Use a positive whole number for ${id}.`);
      }
      count = Number(amount.value);
      if (framed) requireToken(']');
    }
    const total = (picks.get(item.id) || 0) + count;
    if (total > item.limit) throw new Error(`The limit for ${id} is ${item.limit}.`);
    picks.set(item.id, total);
  } while (take(',') || take(';') || take('&'));
  requireToken('}');
  if (take('<')) {
    requireToken('cart');
    requireToken('>');
  }
  if (i !== tokens.length) throw new Error('Only include the bundle you want to add. ' + example);
  return picks;
}

export function cardLink(skills) {
  const code = cartExpression(formatSelection(new Map(skills.map((s) => [s.id, s.qty]))));
  const url = new URL('https://spwashi.com/shop/');
  url.searchParams.set('spw', code.replaceAll(' ', ''));
  url.hash = 'compose-a-bundle';
  return { code, url: url.href };
}

export function offerText(skills, range) {
  const { code, url } = cardLink(skills);
  const items = skills.map((s) => s.qty === 1 ? s.label : `${s.qty} × ${s.label}`);
  const lines = [items.join(' + '), `Spwashi · USD estimate · ${range}`];
  if (skills.some((s) => s.platform)) lines.push('Spwashi manages the promotion and sends a performance report.');
  return [...lines, code, url].join('\n');
}

// A shared offer opens a draft. Only an explicit Add can write the saved cart.
export function mountCartSpw(panel, { catalog, current, describe, add, replace }) {
  const field = panel.querySelector('textarea');
  const picker = panel.querySelector('select');
  const output = panel.querySelector('ul');
  const notice = panel.querySelector('[role="status"]');
  const code = panel.querySelector('code');
  const commit = panel.querySelector('.cart-commit');
  const share = panel.querySelector('.cart-share');
  const card = panel.querySelector('.cart-card');

  const events = new AbortController();
  const on = (el, type, listener) => el.addEventListener(type, listener, { signal: events.signal });
  let draft, timer, editing, revision = 0;
  function editCart(snapshot) {
    editing = snapshot;
    commit.textContent = editing ? 'Replace cart with draft' : 'Add draft to cart';
  }
  picker.options.length = 1;
  for (const [key, item] of catalog) picker.add(new Option(`${key} · ${item.label} · ${item.price}`, key));
  function reset() {
    revision++;
    clearTimeout(timer);
    draft = null;
    output.replaceChildren();
    notice.textContent = '';
    code.hidden = true;
    commit.disabled = card.disabled = share.disabled = true;
  }
  async function preview() {
    reset();
    if (!field.value.trim()) return;
    const reading = revision;
    try {
      const picks = await readCartSpw(field.value, catalog);
      if (reading !== revision) return;
      draft = describe(picks);
      paintSpw(code, cartExpression(formatSelection(picks)));
      code.hidden = false;
      for (const item of draft.skills) {
        const row = document.createElement('li');
        const token = toSpwId(item.id);
        const title = document.createElement('strong');
        title.textContent = `${token} × ${item.qty} · ${item.label} · ${item.price}`;
        row.append(title, document.createElement('br'), catalog.get(token).description);
        output.append(row);
      }
      notice.textContent = `Draft estimate · ${draft.range} USD`;
      commit.disabled = card.disabled = share.disabled = false;
    } catch (error) {
      if (reading === revision) notice.textContent = error.message;
    }
  }
  on(field, 'input', () => {
    reset();
    if (!field.value.trim()) editCart(null);
    timer = setTimeout(preview, 180);
  });
  on(picker, 'change', () => {
    if (!picker.value) return;
    const id = picker.value;
    picker.value = '';
    if (field.value.trim() && !draft) {
      notice.textContent = 'Finish or clear the expression before inserting a token.';
      return;
    }
    const picks = new Map(draft?.picks);
    const item = catalog.get(id);
    const qty = (picks.get(item.id) || 0) + 1;
    if (qty > item.limit) {
      notice.textContent = `The limit for ${id} is ${item.limit}.`;
      return;
    }
    picks.set(item.id, qty);
    field.value = cartExpression(formatSelection(picks));
    void preview();
  });
  on(panel.querySelector('.cart-load'), 'click', () => {
    const picks = current();
    if (!picks.size) {
      notice.textContent = 'Your cart is empty. Choose a token to start.';
      return;
    }
    editCart(formatSelection(picks));
    field.value = cartExpression(editing);
    void preview();
  });
  on(commit, 'click', () => {
    if (!draft) return;
    const existing = current();
    if (editing && formatSelection(existing) !== editing) {
      notice.textContent = 'The cart changed. Reload it before replacing it.';
      return;
    }
    if (editing) replace(draft.picks);
    else {
      for (const [id, qty] of draft.picks) {
        const item = catalog.get(toSpwId(id));
        if ((existing.get(id) || 0) + qty > item.limit) {
          notice.textContent = `Your cart already contains ${item.label}. Limit ${item.limit}. Adjust the cart first.`;
          return;
        }
      }
      add(draft.picks);
    }
    reset();
    field.value = '';
    notice.textContent = 'Cart updated. Review the estimate in your cart.';
    editCart(null);
  });
  on(card, 'click', () => {
    if (draft) void openOfferCard(draft, card);
  });
  on(share, 'click', () => {
    if (draft) void copySeed(offerText(draft.skills, draft.range), share);
  });
  const openDraft = (source) => {
    if (source) {
      editCart(null);
      field.value = source;
      void preview();
    }
    panel.open = true;
    field.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
  };
  const gallery = panel.closest('.shop-gallery');
  for (const snippet of gallery.querySelectorAll('.shop-shelf .shop-card-expr')) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'cart-remix';
    button.textContent = 'Edit in Spw';
    button.setAttribute('aria-label', 'Edit in Spw · ' + snippet.closest('article').querySelector('h4').textContent);
    on(button, 'click', () => openDraft(snippet.textContent));
    snippet.after(button);
  }
  const budget = document.getElementById('shop-budget');
  if (budget) {
    const amount = budget.querySelector('input');
    const choices = budget.querySelector('select');
    const status = budget.querySelector('small');
    const recipes = Array.from(gallery.querySelectorAll('[data-cart-add], [data-bundle-preset]'), (button) => {
      const picks = parseSelection(button.dataset.cartAdd || button.dataset.bundlePreset);
      const heading = button.closest('article').querySelector('h4').textContent.split(' · ')[0];
      const platform = button.dataset.bundlePreset ? ' · ' + button.textContent.replace('+ ', '') : '';
      return { label: heading + platform, picks };
    });
    const compare = () => {
      choices.hidden = true;
      choices.replaceChildren();
      status.textContent = '';
      if (!amount.value) return;
      if (!amount.validity.valid) {
        status.textContent = 'Enter a nonnegative dollar amount with up to two decimals.';
        return;
      }
      const matches = withinBudget(catalog, recipes, amount.valueAsNumber);
      if (!matches.length) {
        status.textContent = 'No fixed-price options fit. Try a larger amount or build a custom draft.';
        return;
      }
      choices.add(new Option(`Preview one of ${matches.length} options…`, ''));
      for (const match of matches) {
        const cost = match.cost.toLocaleString('en-US');
        choices.add(new Option(`$${cost} · ${match.label}`, cartExpression(formatSelection(match.picks))));
      }
      choices.hidden = false;
      status.textContent = 'Pick one to preview, edit or turn into a card.';
    };
    on(amount, 'input', compare);
    for (const quick of budget.querySelectorAll('button')) on(quick, 'click', () => {
      amount.value = quick.value;
      compare();
      choices.focus({ preventScroll: true });
    });
    on(choices, 'change', () => {
      if (choices.value) openDraft(choices.value);
      choices.selectedIndex = 0;
    });
    const initial = new URLSearchParams(window.location.search).get('budget');
    if (initial && /^\d{1,7}(\.\d{1,2})?$/.test(initial)) amount.value = initial;
    budget.hidden = false;
    compare();
  }
  const incoming = new URLSearchParams(window.location.search).get('spw');
  panel.hidden = false;
  if (incoming) field.value = incoming;
  panel.open = Boolean(incoming) || window.location.hash === '#compose-a-bundle';
  const trigger = document.querySelector('a[href="#compose-a-bundle"]');
  if (trigger) on(trigger, 'click', () => { panel.open = true; });
  void preview();
  return () => {
    reset();
    events.abort();
    gallery.querySelectorAll('.cart-remix').forEach((button) => button.remove());
  };
}

export function withinBudget(catalog, recipes, budget) {
  const candidates = [...recipes];
  for (const item of catalog.values()) {
    if (!item.platform && item.id !== 'extra-page') {
      candidates.push({ label: item.label, picks: new Map([[item.id, 1]]) });
    }
  }
  const results = new Map();
  for (const { label, picks } of candidates) {
    let cost = 0;
    for (const [id, qty] of picks) {
      const item = catalog.get(toSpwId(id));
      if (!item || item.quoted || item.open || item.unit || item.min == null || qty > item.limit) {
        cost = Infinity;
        break;
      }
      cost += (item.max ?? item.min) * qty;
    }
    const key = formatSelection(picks);
    if (cost <= budget && !results.has(key)) results.set(key, { label, picks, cost });
  }
  return [...results.values()].sort((a, b) => b.cost - a.cost);
}

export async function openOfferCard(offer, button) {
  try {
    const { showOfferCard } = await import('./offer-card.js');
    await showOfferCard(offer);
  } catch {
    button.textContent = 'Card unavailable · try again';
  }
}
