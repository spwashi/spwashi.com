/**
 * Attention posture preview panel and header action sync.
 */

import {
  annotateFloatingChromeElement,
  requestFloatingChromeSync,
  writeDatasetValue,
  writeTextContent,
} from '/public/js/kernel/dom-contracts.js';
import { readJson } from '/public/js/kernel/storage-utils.js';

const HEADER_CART_KEY = 'spw.services.cart.v1';
const HEADER_CART_EVENT = 'spw:cart:change';
const wiredCartHeaders = new WeakSet();

function readHeaderCartSummary() {
  let raw = '';
  try {
    raw = readJson(HEADER_CART_KEY, '');
  } catch {
    return { count: 0, expression: '^cart[]{}' };
  }
  if (!raw || typeof raw !== 'string') return { count: 0, expression: '^cart[]{}' };
  let count = 0;
  const items = [];
  for (const part of raw.split(',')) {
    const match = /^([a-z0-9-]+)(?::([1-9]\d*))?$/.exec(part.trim());
    if (!match) continue;
    const qty = Number(match[2] || 1);
    count += qty;
    const id = match[1].replace(/-/g, '_');
    items.push(qty > 1 ? `${id}:${qty}` : id);
  }
  return {
    count,
    expression: items.length ? `^cart{ ${items.join(', ')} }` : '^cart[]{}',
  };
}

export function syncHeaderCartAction(header) {
  if (!(header instanceof HTMLElement)) return;
  const actions = header.querySelector('.spw-header-actions');
  if (!(actions instanceof HTMLElement)) return;

  if (!wiredCartHeaders.has(header)) {
    wiredCartHeaders.add(header);
    const refresh = () => syncHeaderCartAction(header);
    window.addEventListener?.(HEADER_CART_EVENT, refresh);
    window.addEventListener?.('storage', (event) => {
      if (event.key === HEADER_CART_KEY) refresh();
    });
  }

  const { count, expression } = readHeaderCartSummary();
  let link = actions.querySelector('.spw-header-action--cart');
  if (count <= 0) {
    if (link instanceof HTMLElement) link.hidden = true;
    return;
  }
  if (!(link instanceof HTMLAnchorElement)) {
    link = document.createElement('a');
    link.className = 'spw-header-action spw-header-action--cart';
    link.href = '/shop/#cart';
    link.dataset.spwOperator = 'substrate';
    link.dataset.spwTarget = 'shop-cart';
    actions.prepend(link);
  }
  link.hidden = false;
  writeTextContent(link, `$cart(${count})`);
  const title = `${expression} — open studio shop cart`;
  if (link.title !== title) link.title = title;
  const ariaLabel = `Open studio cart (${count} ${count === 1 ? 'item' : 'items'})`;
  if (link.getAttribute('aria-label') !== ariaLabel) link.setAttribute('aria-label', ariaLabel);
}

const ATTENTION_RELATION_LABELS = Object.freeze({
  breath: 'breath',
  'inner-weather': 'inner weather',
  'dimensional-scan': 'dimensional scan',
  'immediate-field': 'immediate field',
  witness: 'witness',
  'reciprocity-proof': 'reciprocity / proof',
  'horizon-systems': 'horizon systems',
  'cultural-fermentation': 'cultural fermentation',
  stewardship: 'stewardship',
});

export function getAttentionRelationLabel(value, fallback) {
  const normalized = String(value || fallback || '').trim();
  if (!normalized) return '';
  return ATTENTION_RELATION_LABELS[normalized] || normalized.replace(/-/g, ' ');
}

export function getCurrentAttentionPosture() {
  const settings = window.spwSettings?.get?.() || {};
  const root = document.documentElement.dataset || {};
  const self = settings.attentionSelfRelation || root.spwAttentionSelfRelation || 'breath';
  const local = settings.attentionLocalRelation || root.spwAttentionLocalRelation || 'immediate-field';
  const global = settings.attentionGlobalRelation || root.spwAttentionGlobalRelation || 'horizon-systems';

  return {
    self,
    local,
    global,
    label: [
      getAttentionRelationLabel(self, 'breath'),
      getAttentionRelationLabel(local, 'immediate-field'),
      getAttentionRelationLabel(global, 'horizon-systems'),
    ].filter(Boolean).join(' / '),
  };
}

export function syncAttentionPosturePanel(panel, posture = getCurrentAttentionPosture()) {
  if (!(panel instanceof HTMLElement)) return;

  const self = panel.querySelector('[data-spw-attention-panel-self]');
  const local = panel.querySelector('[data-spw-attention-panel-local]');
  const global = panel.querySelector('[data-spw-attention-panel-global]');
  const summary = panel.querySelector('[data-spw-attention-panel-summary]');

  if (self) writeTextContent(self, getAttentionRelationLabel(posture.self, 'breath'));
  if (local) writeTextContent(local, getAttentionRelationLabel(posture.local, 'immediate-field'));
  if (global) writeTextContent(global, getAttentionRelationLabel(posture.global, 'horizon-systems'));
  if (summary) {
    writeTextContent(summary, `${posture.label}. Media Cauldron reads this posture when shaping seed prompts.`);
  }
}

export function syncHeaderActions(header) {
  if (!(header instanceof HTMLElement)) return;
  const posture = getCurrentAttentionPosture();
  const pill = header.querySelector('.spw-attention-posture-pill');
  const label = pill?.querySelector('[data-spw-attention-posture-label]');
  const panel = header.querySelector('.spw-attention-posture-panel');

  // The utility row's measured sync calls this every pass: write only what moved.
  if (pill instanceof HTMLElement) {
    writeDatasetValue(pill, 'spwAttentionPosture', `${posture.self} ${posture.local} ${posture.global}`);
    writeDatasetValue(pill, 'spwAttentionSelfRelation', posture.self);
    writeDatasetValue(pill, 'spwAttentionLocalRelation', posture.local);
    writeDatasetValue(pill, 'spwAttentionGlobalRelation', posture.global);
    const ariaLabel = `Preview attention posture. Current posture: ${posture.label}.`;
    if (pill.getAttribute('aria-label') !== ariaLabel) pill.setAttribute('aria-label', ariaLabel);
    const title = `Preview attention posture: ${posture.label}.`;
    if (pill.title !== title) pill.title = title;
  }

  if (label) {
    writeTextContent(label, posture.label || 'self / local / global');
  }

  syncAttentionPosturePanel(panel, posture);
  syncHeaderCartAction(header);
}

export function ensureAttentionPosturePanel(header, pill) {
  if (!(header instanceof HTMLElement) || !(pill instanceof HTMLElement)) return null;
  let panel = header.querySelector('.spw-attention-posture-panel');
  if (panel instanceof HTMLElement) return panel;

  const panelId = 'spw-attention-posture-panel';
  panel = document.createElement('div');
  panel.id = panelId;
  panel.className = 'spw-attention-posture-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Attention posture preview');
  panel.dataset.spwFeature = 'attention-posture-preview';
  panel.dataset.spwPopupState = 'closed';
  annotateFloatingChromeElement(panel, {
    role: 'attention-posture-panel',
    island: 'attention-posture-preview',
    tier: 'header',
    mutator: 'shell-disclosure',
    reason: 'attention-posture-preview',
    stylingAxis: 'shell-popup',
  });
  panel.innerHTML = `
    <div class="spw-attention-posture-panel__topline">
      <strong>Attention posture</strong>
    </div>
    <p class="spw-attention-posture-panel__summary" data-spw-attention-panel-summary></p>
    <dl class="spw-attention-posture-panel__values">
      <div><dt>Self</dt><dd data-spw-attention-panel-self></dd></div>
      <div><dt>Local</dt><dd data-spw-attention-panel-local></dd></div>
      <div><dt>Global</dt><dd data-spw-attention-panel-global></dd></div>
    </dl>
    <a class="spw-attention-posture-panel__action" href="/settings/dials/#attention-posture-settings">Open settings</a>
    <button type="button" class="spw-attention-posture-panel__close" data-spw-attention-panel-close aria-label="Close attention posture preview">Close</button>
  `;

  pill.setAttribute('aria-haspopup', 'dialog');
  pill.setAttribute('aria-expanded', 'false');
  pill.setAttribute('aria-controls', panelId);
  pill.insertAdjacentElement('afterend', panel);
  syncAttentionPosturePanel(panel);
  return panel;
}

export function setAttentionPosturePanelOpen(header, open, { focusPill = false } = {}) {
  if (!(header instanceof HTMLElement)) return;
  const pill = header.querySelector('.spw-attention-posture-pill');
  const panel = header.querySelector('.spw-attention-posture-panel');
  if (!(pill instanceof HTMLElement) || !(panel instanceof HTMLElement)) return;

  const nextOpen = !!open;
  panel.hidden = !nextOpen;
  pill.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
  header.dataset.spwAttentionPosturePanel = nextOpen ? 'open' : 'closed';
  writeDatasetValue(panel, 'spwPopupState', nextOpen ? 'open' : 'closed');
  syncAttentionPosturePanel(panel);
  requestFloatingChromeSync({
    source: 'shell-disclosure',
    reason: nextOpen ? 'attention-posture-opened' : 'attention-posture-closed',
  });

  if (!nextOpen && focusPill) {
    pill.focus();
  }
}
