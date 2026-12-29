/**
 * modules/services/shop-cart-link.js
 *
 * Cross-site add-to-cart control with live cross-page resonance.
 * Delegates storage, selection parsing, and Spw expression formatting to
 * `cart-store.js`, skipping buttons inside `[data-bundle-composer]` hosts.
 */
import { emitSpwAction } from '/public/js/kernel/shared.js';
import { paintSpw } from '/public/js/semantic/spw-inline-paint.js';
import {
  CART_CHANGE_EVENT,
  CART_KEY,
  addedExpression,
  cartExpression,
  formatSelection,
  heldExpression,
  mergeCartTokens,
  parseSelection,
  readCart,
  syncCartBadges,
  totalCartUnits,
  writeCart,
} from './cart-store.js';

export { CART_KEY, addedExpression, cartExpression, formatSelection, heldExpression, mergeCartTokens };

const SELECTOR = '[data-cart-add]';

export function initShopCartLinks(ctx, root = document) {
  const scope = root instanceof Element || root instanceof Document ? root : document;
  const candidates = [
    ...(scope instanceof Element && scope.matches(SELECTOR) ? [scope] : []),
    ...scope.querySelectorAll(SELECTOR),
  ].filter((el) => !el.closest('[data-bundle-composer]'));

  if (!candidates.length) return () => {};

  const cleanups = [];
  const originals = new Map();

  const syncResonance = (picks) => {
    const count = totalCartUnits(picks);
    const expr = cartExpression(formatSelection(picks));
    syncCartBadges(document, picks);

    for (const control of candidates) {
      const original = originals.get(control) || control.textContent;
      const tokens = parseSelection(control.dataset.cartAdd || '');
      let heldQty = 0;
      for (const id of tokens.keys()) {
        if (picks.has(id)) heldQty += picks.get(id);
      }

      const card = control.closest('article, .spw-panel, .frame-card');
      if (heldQty > 0) {
        control.dataset.cartKin = 'held';
        if (card instanceof HTMLElement) card.dataset.cartKin = 'held';
        if (control.dataset.cartState !== 'added') {
          paintSpw(control, heldExpression(original, heldQty));
        }
      } else {
        delete control.dataset.cartKin;
        delete control.dataset.cartState;
        if (card instanceof HTMLElement) delete card.dataset.cartKin;
        paintSpw(control, original);
      }

      const nextLink = control.nextElementSibling;
      if (nextLink instanceof HTMLAnchorElement && nextLink.getAttribute('href')?.startsWith('/shop/')) {
        nextLink.textContent = count > 0 ? `$cart(${count})` : '$cart';
        nextLink.title = count > 0 ? `${expr} — open studio shop cart` : 'Open studio shop cart';
        nextLink.hidden = count <= 0;
      }
    }
  };

  for (const control of candidates) {
    if (control.dataset.shopCartReady === 'true') continue;
    control.dataset.shopCartReady = 'true';
    control.hidden = false;
    originals.set(control, control.textContent);

    const onClick = (event) => {
      event.preventDefault();
      const current = readCart();
      const incoming = parseSelection(control.dataset.cartAdd || '');
      if (!incoming.size) return;
      for (const [id, qty] of incoming) {
        current.set(id, (current.get(id) || 0) + qty);
      }
      const saved = writeCart(current);
      const count = totalCartUnits(current);
      const expr = cartExpression(formatSelection(current));

      if (saved) {
        const added = addedExpression(formatSelection(current));
        control.dataset.cartState = 'added';
        paintSpw(control, added);
        syncResonance(current);
        emitSpwAction('!shop.add', `${expr} (${count} in cart)`);
      } else {
        window.location.href = `/shop/?bundle=${encodeURIComponent(control.dataset.cartAdd || '')}#cart`;
      }
    };

    control.addEventListener('click', onClick);
    cleanups.push(() => {
      control.removeEventListener('click', onClick);
      control.textContent = originals.get(control) || control.textContent;
      delete control.dataset.shopCartReady;
      delete control.dataset.cartState;
      delete control.dataset.cartKin;
      const card = control.closest('article, .spw-panel, .frame-card');
      if (card instanceof HTMLElement) delete card.dataset.cartKin;
    });
  }

  syncResonance(readCart());

  const onSync = (event) => {
    if (event.type === 'storage' && event.key !== CART_KEY) return;
    syncResonance(readCart());
  };
  window.addEventListener?.(CART_CHANGE_EVENT, onSync);
  window.addEventListener?.('storage', onSync);
  cleanups.push(() => {
    window.removeEventListener?.(CART_CHANGE_EVENT, onSync);
    window.removeEventListener?.('storage', onSync);
  });

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}

export function unmount() {}
