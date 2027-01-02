/**
 * modules/cards/seed-card.js
 *
 * Behavior for the annual seed card component.
 *
 * HTML says what each field is (role, operator, placeholder, meaning).
 * CSS says how the card's state manifests materially.
 * This script says when and why state changes.
 *
 * State transitions: empty → filling → complete → sealed
 * Storage: localStorage under key `seed-card:{id}`
 * Serialization: ^seed[Template year:YYYY]{...} Spw block, one `key: "value"`
 * line per field with the value JSON-escaped, so a copied seed reads back
 * exactly. readSeedText reads one back; hydrate fills a card from it.
 */

import { copySeed, downloadSpwText, toggleScreenshotMode } from '/public/js/interface/seed-exits.js';
import { ensureDeferredStyles } from '/public/js/kernel/deferred-styles.js';
import {
  SEED_HANDOFF_KEY,
  SEED_HOMES,
  SEED_TEMPLATES,
  buildSeedText,
  deliverSeedHome,
  readSeedText,
  readTemplateKeys,
} from './seed-text.js';

export {
  SEED_HANDOFF_KEY,
  SEED_HOMES,
  SEED_TEMPLATES,
  buildSeedText,
  deliverSeedHome,
  readSeedText,
  readTemplateKeys,
};

const STORAGE_PREFIX = 'seed-card:';
const SAVE_DEBOUNCE = 600;

function takeSeedHandoff() {
  try {
    const raw = sessionStorage.getItem(SEED_HANDOFF_KEY);
    if (!raw) return null;
    sessionStorage.removeItem(SEED_HANDOFF_KEY);
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/** Compute charge ratio: how many fields have content */
function computeCharge(fields, values) {
  const filled = fields.filter(f => (values[f.key] || '').trim().length > 0).length;
  return filled / fields.length;
}

/** Map charge to named state */
function chargeToState(charge) {
  if (charge === 0) return 'empty';
  if (charge === 1) return 'sealed';
  if (charge >= 0.6) return 'complete';
  return 'filling';
}

export class SeedCard {
  /**
   * @param {HTMLElement} el — the .seed-card element
   */
  constructor(el) {
    this.el = el;
    this.id = el.id || 'seed-card';
    this.storageKey = STORAGE_PREFIX + this.id;
    this.templateKeys = readTemplateKeys(el);
    this.templateKey = this.templateKeys.includes(el.dataset.template) ? el.dataset.template : this.templateKeys[0];
    this.template = SEED_TEMPLATES[this.templateKey];
    this.values = {};
    this._saveTimer = null;

    this._render();
    this._load();
    this._bind();
  }

  /** Build DOM from template */
  _render() {
    const { el, template } = this;
    const year = new Date().getFullYear().toString();

    // Header: sigil with editable year
    let header = el.querySelector('.seed-card-header');
    if (!header) {
      header = document.createElement('div');
      header.className = 'seed-card-header';
      el.prepend(header);
    }
    header.setAttribute('data-spw-region-flow', 'cluster');
    header.setAttribute('data-spw-slot', 'header');
    header.innerHTML = `
      <span class="seed-card-sigil">
        ${template.sigil}<span class="seed-card-year" contenteditable="true" spellcheck="false" aria-label="year">${year}</span>]
      </span>
    `;

    // Pivot selector
    let pivot = el.querySelector('.seed-card-pivot');
    if (!pivot) {
      pivot = document.createElement('div');
      pivot.className = 'seed-card-pivot';
      pivot.setAttribute('role', 'group');
      pivot.setAttribute('aria-label', 'seed template');
      header.after(pivot);
    }
    pivot.setAttribute('data-spw-region-flow', 'cluster');
    pivot.setAttribute('data-spw-slot', 'meta');
    pivot.hidden = this.templateKeys.length < 2;
    pivot.innerHTML = this.templateKeys.map((key) => `
      <button type="button" class="seed-pivot-btn" data-pivot="${key}" aria-pressed="${key === this.templateKey}">
        ${SEED_TEMPLATES[key].label}
      </button>
    `).join('');

    // Fields
    let fieldsEl = el.querySelector('.seed-card-fields');
    if (!fieldsEl) {
      fieldsEl = document.createElement('div');
      fieldsEl.className = 'seed-card-fields';
      pivot.after(fieldsEl);
    }
    fieldsEl.setAttribute('data-spw-region-flow', 'stack');
    fieldsEl.setAttribute('data-spw-slot', 'body');
    fieldsEl.innerHTML = template.fields.map(f => `
      <div class="seed-field" data-field="${f.key}" data-spw-touch="edit" data-spw-expression-atom="${f.op}${f.key}">
        <span class="seed-field-op" aria-hidden="true">${f.op}</span>
        <label class="seed-field-label" title="${f.hint}">${f.label}</label>
        <span
          class="seed-field-value"
          contenteditable="true"
          spellcheck="false"
          data-placeholder="${f.placeholder}"
          data-field-key="${f.key}"
          aria-label="${f.label}"
          role="textbox"
          aria-multiline="true"
        ></span>
      </div>
    `).join('');

    // Footer
    let footer = el.querySelector('.seed-card-footer');
    if (!footer) {
      footer = document.createElement('div');
      footer.className = 'seed-card-footer';
      fieldsEl.after(footer);
    }
    footer.setAttribute('data-spw-region-flow', 'stack');
    footer.setAttribute('data-spw-slot', 'actions');
    footer.innerHTML = `
      <code class="seed-output" aria-live="polite" aria-label="seed notation"></code>
      <div class="seed-card-footer-row" data-spw-region-flow="cluster">
        <div class="seed-card-actions" data-spw-touch="tap" data-spw-region-flow="cluster">
          <button type="button" class="seed-action" data-action="copy">copy seed</button>
          <button type="button" class="seed-action" data-action="download" title="Save the seed as a .spw.txt file you can attach or send">download .txt</button>
          <button type="button" class="seed-action" data-action="screenshot">screenshot</button>
          <button type="button" class="seed-action" data-action="clear">clear</button>
        </div>
        <span class="seed-autosave-status" aria-live="polite" aria-label="save status"></span>
      </div>
    `;
  }

  /** Bind events */
  _bind() {
    const { el } = this;

    // Field input
    el.addEventListener('input', e => {
      const valueEl = e.target.closest('[data-field-key]');
      if (valueEl) {
        const key = valueEl.dataset.fieldKey;
        this.values[key] = valueEl.textContent.trim();
        const fieldEl = valueEl.closest('.seed-field');
        if (fieldEl) {
          fieldEl.toggleAttribute('data-filled', this.values[key].length > 0);
        }
        this._update();
        this._scheduleSave();
      }

      // Year edit
      if (e.target.classList.contains('seed-card-year')) {
        this._update();
        this._scheduleSave();
      }
    });

    // Paste sanitization — plain text only. A whole seed this card can hold fills every field instead.
    el.addEventListener('paste', e => {
      if (!e.target.closest('[data-spw-touch="edit"]')) return;
      e.preventDefault();
      const text = e.clipboardData?.getData('text/plain') || '';
      const seed = readSeedText(text);
      if (seed && this.hydrate(seed)) return;
      document.execCommand('insertText', false, text);
    });

    // Editing state transitions
    el.addEventListener('focusin', e => {
      if (e.target.closest('.seed-field-value')) {
        el.dataset.spwState = 'editing';
      }
    });
    el.addEventListener('focusout', e => {
      if (e.target.closest('.seed-field-value')) {
        // Only clear editing state if focus left the card entirely
        requestAnimationFrame(() => {
          if (!el.contains(document.activeElement)) {
            this._update(); // re-derive state from charge
          }
        });
      }
    });

    // Prevent Enter creating <div> in contenteditable fields
    el.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.classList.contains('seed-field-value') && !e.shiftKey) {
        e.preventDefault();
        // Move to next field
        const allValues = [...el.querySelectorAll('.seed-field-value')];
        const idx = allValues.indexOf(e.target);
        const next = allValues[idx + 1];
        if (next) next.focus();
      }
    });

    // Click field row → focus the value
    el.addEventListener('click', e => {
      const field = e.target.closest('.seed-field');
      if (field && !e.target.isContentEditable) {
        const value = field.querySelector('.seed-field-value');
        if (value) {
          value.focus();
          // move caret to end
          const range = document.createRange();
          range.selectNodeContents(value);
          range.collapse(false);
          const sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
    });

    // Actions
    el.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'copy') this._copy(btn);
      if (action === 'download') this._download(btn);
      if (action === 'screenshot') this._toggleScreenshot();
      if (action === 'clear') this._clear();
      if (action === 'undo-hydrate') this._undoHydrate();
    });

    // Pivot
    el.addEventListener('click', e => {
      const btn = e.target.closest('[data-pivot]');
      if (!btn) return;
      const key = btn.dataset.pivot;
      if (key !== this.templateKey) this._pivot(key);
    });
  }

  /** Recompute state and update DOM */
  _update() {
    const { el, template, values } = this;
    const yearEl = el.querySelector('.seed-card-year');
    const year = yearEl ? yearEl.textContent.trim() : new Date().getFullYear().toString();

    const charge = computeCharge(template.fields, values);
    const state = chargeToState(charge);

    // Only update state if not currently editing
    if (el.dataset.spwState !== 'editing') {
      el.dataset.state = state;
    }
    el.style.setProperty('--card-charge', charge.toFixed(2));

    // Seed output
    const outputEl = el.querySelector('.seed-output');
    if (outputEl) {
      if (state !== 'empty') {
        outputEl.textContent = buildSeedText(template, year, values);
      }
    }
  }

  /** Show autosave status briefly */
  _showSaveStatus(text, durationMs = 1600) {
    const status = this.el.querySelector('.seed-autosave-status');
    if (!status) return;
    clearTimeout(this._statusTimer);
    status.textContent = text;
    this._statusTimer = setTimeout(() => { status.textContent = ''; }, durationMs);
  }

  /** Copy the seed block; the button reports the outcome (interface/seed-exits.js). */
  _copy(btn) {
    void copySeed(this._seedText(), btn);
  }

  /** The seed text as the card would copy it. */
  _seedText() {
    const yearEl = this.el.querySelector('.seed-card-year');
    const year = yearEl ? yearEl.textContent.trim() : new Date().getFullYear().toString();
    return buildSeedText(this.template, year, this.values);
  }

  /**
   * Save the seed as a file. A phone that cannot paste a block into a chat
   * can still attach a file, so the script goes out as `.spw.txt`: the .spw
   * names the grammar, the .txt lets every mail and chat client open it.
   */
  _download(btn) {
    downloadSpwText(this._seedText(), `${this.id}-${this.templateKey}`, btn);
  }

  /** Toggle screenshot mode */
  _toggleScreenshot() {
    toggleScreenshotMode(this.el, { hook: 'seed-card--screenshot' });
    // ensure seed output is visible in screenshot mode
    this._update();
  }

  /** Clear all fields */
  _clear() {
    const { el } = this;
    this.values = {};
    el.querySelectorAll('.seed-field-value').forEach(v => {
      v.textContent = '';
    });
    el.querySelectorAll('.seed-field[data-filled]').forEach(f => {
      f.removeAttribute('data-filled');
    });
    el.querySelector('.seed-output').textContent = '';
    this._update();
    this._save();
  }

  /** Switch to a different template */
  _pivot(key) {
    if (!SEED_TEMPLATES[key] || !this.templateKeys.includes(key)) return;
    this._save(); // save current before switching
    this.templateKey = key;
    this.template = SEED_TEMPLATES[key];
    this.values = {};

    // Update aria-pressed on pivot buttons
    this.el.querySelectorAll('[data-pivot]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.pivot === key);
    });

    // Re-render fields
    this._renderFields();
    this._load(); // try loading saved values for this template
    this._update();

    // Update sigil
    const yearEl = this.el.querySelector('.seed-card-year');
    const year = yearEl ? yearEl.textContent.trim() : new Date().getFullYear().toString();
    const sigilEl = this.el.querySelector('.seed-card-sigil');
    if (sigilEl && yearEl) {
      sigilEl.innerHTML = `${this.template.sigil}<span class="seed-card-year" contenteditable="true" spellcheck="false" aria-label="year">${year}</span>]`;
    }

    // Update storage key for this template
    this.storageKey = STORAGE_PREFIX + this.id + ':' + key;
  }

  _renderFields() {
    const fieldsEl = this.el.querySelector('.seed-card-fields');
    if (!fieldsEl) return;
    fieldsEl.innerHTML = this.template.fields.map(f => `
      <div class="seed-field" data-field="${f.key}" data-spw-touch="edit" data-spw-expression-atom="${f.op}${f.key}">
        <span class="seed-field-op" aria-hidden="true">${f.op}</span>
        <label class="seed-field-label" title="${f.hint}">${f.label}</label>
        <span
          class="seed-field-value"
          contenteditable="true"
          spellcheck="false"
          data-placeholder="${f.placeholder}"
          data-field-key="${f.key}"
          aria-label="${f.label}"
          role="textbox"
          aria-multiline="true"
        ></span>
      </div>
    `).join('');
  }

  /** Load from localStorage */
  _load() {
    try {
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw);
      this.values = saved.values || {};

      // Populate field elements
      this.el.querySelectorAll('.seed-field-value').forEach(el => {
        const key = el.dataset.fieldKey;
        if (key && this.values[key]) {
          el.textContent = this.values[key];
          const fieldEl = el.closest('.seed-field');
          if (fieldEl) fieldEl.setAttribute('data-filled', '');
        }
      });

      // Restore year if saved
      if (saved.year) {
        const yearEl = this.el.querySelector('.seed-card-year');
        if (yearEl) yearEl.textContent = saved.year;
      }

      this._update();
    } catch {
      // ignore parse errors
    }
  }

  /** Persist to localStorage */
  _save() {
    const yearEl = this.el.querySelector('.seed-card-year');
    const year = yearEl ? yearEl.textContent.trim() : '';
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({
        values: this.values,
        year,
        template: this.templateKey,
        savedAt: Date.now(),
      }));
      this._showSaveStatus('saved');
    } catch {
      this._showSaveStatus('!');
    }
  }

  _scheduleSave() {
    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => this._save(), SAVE_DEBOUNCE);
  }

  /**
   * Fill this card from a read seed (readSeedText): switch to its template if
   * the card offers it, write each line through the usual input path, and keep
   * what the card held so one tap can put it back.
   */
  hydrate(seed) {
    if (!seed?.templateKey || !this.templateKeys.includes(seed.templateKey)) return false;
    const yearEl = () => this.el.querySelector('.seed-card-year');
    const before = { templateKey: this.templateKey, values: { ...this.values }, mark: yearEl()?.textContent.trim() ?? '' };
    if (seed.templateKey !== this.templateKey) this._pivot(seed.templateKey);
    for (const field of this.template.fields) this.fill(field.key, seed.values?.[field.key] ?? '');
    if (seed.mark && yearEl()) yearEl().textContent = seed.mark;
    this._update();
    this._save();
    const held = Object.values(before.values).some((value) => String(value).trim());
    this._beforeHydrate = held ? before : null;
    this._showUndoHydrate(held);
    this._showSaveStatus('filled from a pasted seed', 3200);
    return true;
  }

  _showUndoHydrate(show) {
    const row = this.el.querySelector('.seed-card-actions');
    row?.querySelector('[data-action="undo-hydrate"]')?.remove();
    if (!show || !row) return;
    const undo = document.createElement('button');
    undo.type = 'button';
    undo.className = 'seed-action';
    undo.dataset.action = 'undo-hydrate';
    undo.textContent = 'put back what was here';
    row.append(undo);
  }

  _undoHydrate() {
    const before = this._beforeHydrate;
    if (!before) return;
    this._beforeHydrate = null;
    if (before.templateKey !== this.templateKey) this._pivot(before.templateKey);
    for (const field of this.template.fields) this.fill(field.key, before.values[field.key] ?? '');
    const yearEl = this.el.querySelector('.seed-card-year');
    if (yearEl && before.mark) yearEl.textContent = before.mark;
    this._update();
    this._save();
    this._showUndoHydrate(false);
    this._showSaveStatus('put back', 1600);
  }

  /** Write a field as if typed, so charge, output, and autosave follow the usual input path. */
  fill(key, text) {
    const valueEl = this.el.querySelector(`[data-field-key="${key}"]`);
    if (!valueEl) return false;
    valueEl.textContent = text;
    valueEl.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  }
}

/* A link like <a href="#folio-request" data-seed-piece="…"> fills the piece field of the
   card under its target, closes the popover it sits in, and still navigates. JS off, it only navigates. */
function onSeedPieceClick(event) {
  const link = event.target.closest?.('a[data-seed-piece]');
  if (!link) return;
  const targetId = (link.getAttribute('href') || '').split('#')[1];
  const host = targetId && document.getElementById(targetId);
  const cardEl = host?.matches?.('.seed-card[data-seed-card]') ? host : host?.querySelector?.('.seed-card[data-seed-card]');
  cardEl?._seedCardInstance?.fill('piece', link.dataset.seedPiece);
  const popover = link.closest('[popover]');
  if (popover?.matches?.(':popover-open')) popover.hidePopover();
}

const activeInstances = new Set();

/**
 * A card's sheet rides in the route bundles of the surfaces that usually host
 * it. Where a card appears without it (a surface whose bundle is full, or a
 * pasted seed opened on home), --seed-depth, which only that sheet sets, reads
 * empty, and the sheet loads deferred instead of the card collapsing unstyled.
 */
export function ensureSeedCardStyles(el) {
  if (!el || typeof getComputedStyle !== 'function') return false;
  if (getComputedStyle(el).getPropertyValue('--seed-depth').trim()) return true;
  return ensureDeferredStyles(
    'spw-seed-card-styles',
    new URL('../../../css/components/cards/seed-card.css', import.meta.url).href,
  );
}

/** Initialize all .seed-card elements on the page */
export function initSeedCards() {
  document.addEventListener('click', onSeedPieceClick);
  const hosts = document.querySelectorAll('.seed-card[data-seed-card]');
  if (hosts.length) ensureSeedCardStyles(hosts[0]);
  hosts.forEach(el => {
    if (el._seedCardInstance) return;
    const card = new SeedCard(el);
    el._seedCardInstance = card;
    activeInstances.add(card);
  });

  // A seed carried here from a paste fills the card it names, or the first card that offers its template.
  const handoff = takeSeedHandoff();
  if (handoff) {
    const cards = [...activeInstances];
    const target = cards.find((card) => card.id === handoff.card && card.templateKeys.includes(handoff.templateKey))
      || cards.find((card) => card.templateKeys.includes(handoff.templateKey));
    if (target?.hydrate(handoff)) target.el.scrollIntoView?.({ block: 'center' });
  }
}

export function unmountSeedCards() {
  document.removeEventListener('click', onSeedPieceClick);
  document.querySelectorAll('.seed-card[data-seed-card]').forEach(el => {
    if (el._seedCardInstance) {
      try { el._seedCardInstance.destroy?.(); } catch (_) {}
      activeInstances.delete(el._seedCardInstance);
      delete el._seedCardInstance;
    }
  });
}

export { unmountSeedCards as unmount };
