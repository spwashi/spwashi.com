/** cart-spw.js — read a catalog selection without interpreting pasted prices or actions. */
import { cartExpression, cartToken, formatSelection, toSpwId } from './cart-store.js';
import { keyForMode } from './catalog-modes.js';
import { mountBudget } from './budget-gallery.js';
import { copySeed } from '../../interface/seed-exits.js';
import { paintSpw } from '../../semantic/spw-inline-paint.js';

const example = 'Try ^cart{ post[text]:2, post[preview] }.';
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
    let id;
    if (take('<')) {
      id = keyForMode('spend', name());
      requireToken('>');
      requireToken('.');
      requireToken('spend');
    } else {
      id = name();
      // A numeric frame is the legacy quantity spelling, e.g. caption[2].
      if (tokens[i + 1]?.type === 'IDENTIFIER' && take('[')) {
        id = keyForMode(id, name());
        requireToken(']');
      }
    }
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
  const selection = formatSelection(new Map(skills.map((s) => [s.id, s.qty])));
  const code = cartExpression(selection);
  const url = new URL('https://spwashi.com/shop/');
  // Keep QR payloads short and readable by shops predating platform modes.
  url.searchParams.set('spw', cartExpression(selection, { compact: true }));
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
  for (const [key, item] of catalog) picker.add(new Option(`${cartToken(key)} · ${item.label} · ${item.price}`, key));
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
    if (!field.value.trim()) { budget?.update(); return; }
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
        title.textContent = `${cartToken(token)} × ${item.qty} · ${item.label} · ${item.price}`;
        row.append(title, document.createElement('br'), catalog.get(token).description);
        output.append(row);
      }
      notice.textContent = `Draft estimate · ${draft.range} USD`;
      commit.disabled = card.disabled = share.disabled = false;
    } catch (error) {
      if (reading === revision) notice.textContent = error.message;
    } finally {
      if (reading === revision) budget?.update();
    }
  }
  on(field, 'input', () => {
    reset();
    if (!field.value.trim()) editCart(null);
    budget?.update();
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
      budget?.update();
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
    budget?.update();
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
  const root = document.getElementById('shop-budget');
  const budget = root && mountBudget(root, {
    panel, gallery, catalog, current, on, commit, card, openOfferCard,
    state: () => ({ draft, editing, text: field.value.trim(), message: notice.textContent }),
    change(picks, fresh) {
      if (fresh || !picks.size) editCart(null);
      field.value = picks.size ? cartExpression(formatSelection(picks)) : '';
      void preview();
    },
    edit: () => openDraft(),
  });
  const incoming = new URLSearchParams(window.location.search).get('spw');
  panel.hidden = false;
  if (incoming) field.value = incoming;
  panel.open = Boolean(incoming) || window.location.hash === '#compose-a-bundle';
  const trigger = document.querySelector('a[href="#compose-a-bundle"]');
  if (trigger) on(trigger, 'click', () => { panel.open = true; });
  void preview();
  return {
    update: () => budget?.update(),
    dispose() {
      reset();
      events.abort();
      gallery.querySelectorAll('.cart-remix').forEach((button) => button.remove());
      budget?.dispose();
    },
  };
}

export async function openOfferCard(offer, button) {
  try {
    const { showOfferCard } = await import('./offer-card.js');
    await showOfferCard(offer);
  } catch {
    button.textContent = 'Card unavailable · try again';
  }
}
