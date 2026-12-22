import { annotateFloatingChromeElement } from '/public/js/kernel/dom-contracts.js';
import { appendToDocument, guardCall } from '/public/js/kernel/dom-render.js';
import { readViewportBox } from '/public/js/kernel/viewport.js';
import { applyCauldronState, computeCauldronPhase } from '/public/js/semantic/cauldron/contract.js';
import { getCauldron } from '/public/js/semantic/cauldron/storage.js';
import { composeLiveExpression } from '/public/js/interface/cauldron/live-expression.js';
import { landOn } from '/public/js/kernel/landing.js';
import { bus } from '/public/js/kernel/bus.js';

const CHIP_SELECTOR = '.spw-cauldron-chip';
const PANEL_QUERY = '.site-footer__cauldron, [data-spw-cauldron]';
const GATHERABLE_SELECTOR = '[data-spw-living-term], [data-spw-concept], [data-spw-semantic-expression]';
const HERE_MAX = 4;
let cauldronDialog = null;
let restorePanel = null;
// The section the dialog was opened over; once the modal is up, the page can't be probed.
let openedFrom = null;

/** The dialog's header line: where it was opened, and what is already held. */
export function describeCauldronPlace({ route = '/', room = '', lens = '', held = 0, fromHere = 0 } = {}) {
  const parts = [];
  const cleanRoom = String(room || '').trim().replace(/\s+/g, ' ').replace(/[.:,;]+$/, '');
  parts.push(cleanRoom ? `In ${cleanRoom}` : `On ${route}`);
  const cleanLens = String(lens || '').trim();
  if (cleanLens && cleanLens !== 'all') parts.push(`${cleanLens} lens`);
  const count = Number(held) || 0;
  if (count === 0) {
    parts.push('nothing held yet');
  } else {
    const here = Math.min(Number(fromHere) || 0, count);
    parts.push(here ? `${count} held, ${here === count ? 'all' : here} from this page` : `${count} held`);
  }
  return parts.join(' · ');
}

/**
 * Up to `max` gatherable expressions from one room, the room's own line first.
 * Skips floating chrome, repeats, and a bare head of a line already taken
 * (`#>home_frame` beside `#>home_frame{…}`). The element travels with each entry
 * so what is gathered links back to its place on the page.
 */
export function harvestRoomGatherables(room, max = HERE_MAX) {
  if (!room || typeof room.querySelectorAll !== 'function') return [];
  const seen = new Set();
  const out = [];
  const take = (el, preferExpression = false) => {
    if (out.length >= max || !el) return;
    if (el.closest?.('[data-spw-floating-chrome="true"]')) return;
    const text = String(el.textContent || '').trim().replace(/\s+/g, ' ');
    const line = el.getAttribute?.('data-spw-semantic-expression') || '';
    const expression = String(
      // link-copy.js stamps nav[…]{…} on every plain link: that says where a link
      // goes, not what the section holds, so its own words stand in.
      (line.startsWith('nav[') ? '' : line)
      || el.getAttribute?.('data-spw-concept')
      || text,
    ).trim();
    if (!expression || seen.has(expression) || expression.length > 96) return;
    if (out.some((entry) => /^[{[(<]/.test(entry.expression.slice(expression.length)) && entry.expression.startsWith(expression))) return;
    seen.add(expression);
    const concept = el.getAttribute?.('data-spw-concept') || '';
    const shortText = text.length <= 28 ? text : '';
    out.push({ expression, label: preferExpression ? expression : (concept || shortText || expression), element: el });
  };
  if (room.hasAttribute?.('data-spw-semantic-expression')) take(room, true);
  room.querySelectorAll(GATHERABLE_SELECTOR).forEach((el) => take(el));
  return out;
}

function readActiveRoom() {
  const id = document.documentElement?.dataset?.spwPageSectionCurrent || '';
  const byId = id ? document.getElementById(id) : null;
  if (byId) return byId;
  const probe = document.elementFromPoint?.(innerWidth / 2, innerHeight / 2);
  const near = probe?.closest?.('main section, main article');
  return near || document.querySelector('main section, main article');
}

function roomLabel(room) {
  return String(room?.querySelector?.('h1, h2, h3')?.textContent || room?.getAttribute?.('aria-label') || '')
    .trim().replace(/\s+/g, ' ').slice(0, 48);
}

function syncCauldronHere(dialog, room) {
  if (!dialog) return;
  const ingredients = getCauldron();
  const route = globalThis.location?.pathname || '/';
  const purpose = dialog.querySelector('#spw-cauldron-purpose');
  if (purpose) {
    const fromHere = ingredients.filter((ing) => (ing?.provenance?.route || '') === route).length;
    purpose.textContent = describeCauldronPlace({
      route,
      room: roomLabel(room),
      lens: document.documentElement?.dataset?.spwActiveLensMode || '',
      held: ingredients.length,
      fromHere,
    });
  }
  const shelf = dialog.querySelector('.spw-cauldron-dialog__here');
  const chips = shelf?.querySelector('.spw-cauldron-dialog__here-chips');
  if (!shelf || !chips) return;
  const held = new Set(ingredients.map((ing) => ing.expression));
  const gatherables = harvestRoomGatherables(room);
  shelf.hidden = gatherables.length === 0;
  chips.replaceChildren(...gatherables.map(({ expression, label }) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'spw-chip spw-cauldron-dialog__here-chip';
    button.dataset.cauldronGather = expression;
    button.dataset.spwOperator = 'potential';
    button.title = expression;
    const isHeld = held.has(expression);
    button.setAttribute('aria-pressed', isHeld ? 'true' : 'false');
    button.disabled = isHeld;
    button.textContent = `${isHeld ? '*' : '~'} ${label}`;
    return button;
  }));
}

function gatherFromHere(button, dialog) {
  const expression = button.dataset.cauldronGather || '';
  if (!expression) return;
  const room = openedFrom;
  const entry = harvestRoomGatherables(room).find((item) => item.expression === expression);
  // Link to the piece itself, or to its section when it has no address.
  const place = entry?.element?.id || room?.id || '';
  bus.emit('spell:capture', {
    expression,
    label: entry?.label || expression,
    element: entry?.element || null,
    deepLink: `${globalThis.location?.pathname || '/'}${place ? `#${place}` : ''}`,
    origin: document.body?.dataset?.spwSurface || globalThis.location?.pathname || 'page',
    originLabel: roomLabel(room) || globalThis.location?.pathname || 'page',
  });
  syncCauldronHere(dialog, room);
  // The shelf is rebuilt, so hand focus to the next thing to gather.
  (dialog.querySelector('[data-cauldron-gather]:not(:disabled)') || dialog.querySelector('#spw-cauldron-title'))
    ?.focus({ preventScroll: true });
}

function ensureCauldronDialog() {
  if (cauldronDialog) return cauldronDialog;
  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return null;
  dialog.id = 'spw-cauldron-dialog';
  dialog.className = 'spw-cauldron-dialog';
  annotateFloatingChromeElement(dialog, {
    role: 'cauldron-dialog', island: 'cauldron-dialog', tier: 'drawer',
    mutator: 'cauldron-chrome', reason: 'cauldron-open', stylingAxis: 'cauldron',
  });
  dialog.setAttribute('aria-labelledby', 'spw-cauldron-title');
  dialog.setAttribute('aria-describedby', 'spw-cauldron-purpose');
  dialog.innerHTML = `
    <header class="spw-cauldron-dialog__header">
      <div><h2 id="spw-cauldron-title" tabindex="-1" autofocus>Cauldron</h2>
      <p id="spw-cauldron-purpose">Spw register · held in this browser</p></div>
      <button type="button" class="spw-cauldron-dialog__close" aria-label="Close cauldron">Close <span aria-hidden="true">×</span></button>
    </header>
    <section class="spw-cauldron-dialog__here" aria-labelledby="spw-cauldron-here-title" hidden>
      <p class="spw-cauldron-dialog__here-title" id="spw-cauldron-here-title">Gather from here</p>
      <div class="spw-cauldron-dialog__here-chips"></div>
    </section>`;
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    const gather = event.target.closest?.('[data-cauldron-gather]');
    if (gather instanceof HTMLElement && !gather.disabled) gatherFromHere(gather, dialog);
  });
  let backdropPress = false;
  const outside = (event) => {
    const rect = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right
      || event.clientY < rect.top || event.clientY > rect.bottom);
  };
  dialog.addEventListener('pointerdown', (event) => { backdropPress = outside(event); });
  dialog.addEventListener('click', (event) => {
    if (backdropPress && outside(event)) dialog.close();
    backdropPress = false;
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return; // Ignore a queued close from an earlier opening.
    restorePanel?.();
    restorePanel = null;
    safeSyncFloatingChip();
  });
  // A source link must leave the modal before the page can receive focus.
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('a[href]')) closeCauldronDialog();
  });
  document.body.append(dialog);
  cauldronDialog = dialog;
  return dialog;
}

export function openCauldronDialog(trigger = document.activeElement) {
  const host = document.querySelector(PANEL_QUERY);
  if (!(host instanceof HTMLElement)) return;
  const dialog = ensureCauldronDialog();
  if (!dialog) {
    host.closest('details')?.setAttribute('open', '');
    host.dataset.spwCauldronPanel = 'open';
    syncPanelToggleLabels(host);
    landOn(host, { block: 'center' });
    return;
  }
  if (dialog.open) return;
  // Read the room before the modal covers the page.
  openedFrom = readActiveRoom();
  restorePanel?.();
  restorePanel = null;
  const placeholder = document.createComment('cauldron home');
  const previousPanel = host.dataset.spwCauldronPanel;
  host.before(placeholder);
  restorePanel = () => {
    placeholder.replaceWith(host);
    host.dataset.spwCauldronPanel = previousPanel;
    syncPanelToggleLabels(host);
    footerPanelVisible = measureFooterPanelVisible(host);
    safeSyncFloatingChip();
    if (trigger instanceof HTMLElement && trigger.isConnected) {
      // Clearing can empty the chip while its modal is open. Keep the opener
      // available through focus restoration; it may yield after focus leaves.
      if (trigger === document.querySelector(CHIP_SELECTOR)) trigger.hidden = false;
      trigger.focus({ preventScroll: true });
    }
  };
  host.dataset.spwCauldronPanel = 'open';
  dialog.append(host);
  guardCall(syncCauldronHere, 'cauldron:here')(dialog, openedFrom);
  dialog.showModal();
  dialog.scrollTop = 0;
  safeSyncFloatingChip();
}

export function closeCauldronDialog() {
  if (!cauldronDialog?.open) return;
  cauldronDialog.close();
  // Restore synchronously so a source-jump can focus the page in this event.
  restorePanel?.();
  restorePanel = null;
}

let chipScrollBound = false;
let pendingChip = null;

function createFloatingChip() {
  const chip = document.createElement('a');
  chip.className = 'spw-cauldron-chip';
  chip.href = '#memory-garden-cauldron';
  chip.id = 'spw-cauldron-chip';
  chip.dataset.spwHypermediaExtension = 'state resume';
  chip.setAttribute('aria-label', 'Open the cauldron — what you are holding');
  chip.setAttribute('aria-haspopup', 'dialog');
  chip.setAttribute('aria-controls', 'spw-cauldron-dialog');
  chip.hidden = true;
  // The chip writes the live expression the panel writes: the prefix is the state
  // (. ~ * ^), the braces hold what is held. No verb rides beside it; the
  // operator is the move (.spw/conventions/word-sets.spw#cauldron_progress).
  chip.innerHTML = `
    <span class="spw-cauldron-chip__expression" aria-hidden="true"><span class="spw-cauldron-chip__sigil" data-spw-cauldron-chip-op data-spw-operator="ground">.</span><span class="spw-cauldron-chip__word">cauldron</span><span class="spw-cauldron-chip__mode" data-spw-cauldron-chip-mode hidden></span><span class="spw-cauldron-chip__word">{</span><span class="spw-cauldron-chip__parts" data-spw-cauldron-chip-parts></span><span class="spw-cauldron-chip__word">}</span></span>
  `;
  annotateFloatingChromeElement(chip, {
    role: 'cauldron-chip',
    tier: 'docked',
    mutator: 'cauldron-chrome',
    reason: 'floating-cauldron-chip',
    stylingAxis: 'page-locomotion',
  });
  chip.addEventListener('click', (event) => {
    event.preventDefault();
    openCauldronDialog(chip);
  });
  chip.addEventListener('blur', () => safeSyncFloatingChip());
  return chip;
}

function ensureFloatingChip() {
  const existing = document.querySelector(CHIP_SELECTOR);
  if (existing instanceof HTMLElement) return existing;

  const chip = pendingChip instanceof HTMLElement ? pendingChip : createFloatingChip();
  pendingChip = chip;

  if (!chip.isConnected) {
    appendToDocument(chip);
  }

  return chip;
}

function syncFloatingChip() {
  const chip = ensureFloatingChip();
  if (!(chip instanceof HTMLElement)) return;

  const ingredients = getCauldron();
  const count = ingredients.length;
  const phase = computeCauldronPhase(ingredients);
  const intent = document.getElementById?.('cauldron-compose-intent')?.value || 'connect';
  const lens = document.documentElement?.dataset?.spwActiveLensMode || '';
  const expression = composeLiveExpression(ingredients, { intent, lens });
  const opNode = chip.querySelector('[data-spw-cauldron-chip-op]');
  const modeNode = chip.querySelector('[data-spw-cauldron-chip-mode]');
  const partsNode = chip.querySelector('[data-spw-cauldron-chip-parts]');
  if (opNode && opNode.textContent !== expression.prefix) opNode.textContent = expression.prefix;
  if (opNode) opNode.dataset.spwOperator = expression.operator;
  if (modeNode) {
    const modeText = expression.mode ? `[${expression.mode}]` : '';
    if (modeNode.textContent !== modeText) modeNode.textContent = modeText;
    modeNode.hidden = !modeText;
  }
  const inner = expression.text.slice(expression.text.indexOf('{') + 1, -1);
  if (partsNode && partsNode.textContent !== inner) partsNode.textContent = inner;
  const name = `Open the cauldron: ${expression.label}`;
  if (chip.getAttribute('aria-label') !== name) chip.setAttribute('aria-label', name);
  if (chip.title !== expression.text) chip.title = expression.text;
  applyCauldronState(chip, { phase, count });

  const hidden = cauldronDialog?.open
    || !(document.activeElement === chip || (count > 0 && !readFooterPanelVisible()));
  if (chip.hidden !== hidden) chip.hidden = hidden;
}

/* The chip yields while the cauldron panel is on screen: its top above 82% of
   the viewport and its bottom below the viewport top. An IntersectionObserver
   with that bottom inset reports the crossing once, so scrolling no longer
   reads layout on every event. */
let footerPanelVisible = false;
let footerPanelObserver = null;

function measureFooterPanelVisible(host) {
  const rect = host.getBoundingClientRect();
  return rect.top < readViewportBox().innerHeight * 0.82 && rect.bottom > 0;
}

function readFooterPanelVisible() {
  if (footerPanelObserver) return footerPanelVisible;
  const host = document.querySelector(PANEL_QUERY);
  return host instanceof HTMLElement ? measureFooterPanelVisible(host) : false;
}

function observeFooterPanel() {
  if (typeof IntersectionObserver !== 'function') return false;
  const host = document.querySelector(PANEL_QUERY);
  if (!(host instanceof HTMLElement)) return false;
  footerPanelVisible = measureFooterPanelVisible(host);
  footerPanelObserver = new IntersectionObserver((entries) => {
    const entry = entries[entries.length - 1];
    if (!entry || entry.isIntersecting === footerPanelVisible) return;
    footerPanelVisible = entry.isIntersecting;
    safeSyncFloatingChip();
  }, { rootMargin: '0px 0px -18% 0px' });
  footerPanelObserver.observe(host);
  return true;
}

const safeSyncFloatingChip = guardCall(syncFloatingChip, 'cauldron:floating-chip');

export function setupCauldronChrome() {
  if (!chipScrollBound) {
    chipScrollBound = true;
    ensureCauldronDialog();
    document.querySelectorAll('a[href="#memory-garden-cauldron"]').forEach((link) => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.setAttribute('aria-controls', 'spw-cauldron-dialog');
    });
    document.addEventListener('click', (event) => {
      const link = event.target.closest('a[href="#memory-garden-cauldron"]');
      if (!link || link.matches(CHIP_SELECTOR) || event.defaultPrevented
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openCauldronDialog(link);
    });
    if (!observeFooterPanel()) {
      window.addEventListener('scroll', safeSyncFloatingChip, { passive: true });
      window.addEventListener('resize', safeSyncFloatingChip, { passive: true });
    }
  }
  safeSyncFloatingChip();
}

function syncPanelToggleLabels(host) {
  const toggle = host.querySelector('[data-spw-cauldron-panel-toggle]');
  if (!(toggle instanceof HTMLButtonElement)) return;
  toggle.removeAttribute('aria-expanded');
  toggle.textContent = 'Open cauldron';
  toggle.title = 'Open the composition palette';
  toggle.setAttribute('aria-label', 'Open cauldron');
}

export function syncCauldronPanelCollapse(count) {
  document.querySelectorAll(PANEL_QUERY).forEach((host) => {
    if (!(host instanceof HTMLElement)) return;
    if (host.closest('dialog[open]')) return;
    // A tap before the idle mount already opened the native footer anchor.
    // Keep it open as the interactive controls replace the first question.
    if (count > 0 || host.matches(':target')) {
      host.dataset.spwCauldronPanel = 'open';
    } else if (host.dataset.spwCauldronPanelUser !== 'open') {
      host.dataset.spwCauldronPanel = 'compact';
    }
    syncPanelToggleLabels(host);
  });
}

export function bindCauldronPanelToggle() {
  document.querySelectorAll('[data-spw-cauldron-panel-toggle]').forEach((button) => {
    if (button.dataset.spwCauldronPanelBound === 'true') return;
    button.dataset.spwCauldronPanelBound = 'true';
    // The partial ships the toggle hidden: without this module it opens nothing.
    button.hidden = false;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', 'spw-cauldron-dialog');
    button.addEventListener('click', () => {
      openCauldronDialog(button);
    });
  });
}

export { safeSyncFloatingChip as syncFloatingChip };
