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

const STORAGE_PREFIX = 'seed-card:';
const SAVE_DEBOUNCE = 600;

/** Seed card templates — pivot between these */
export const SEED_TEMPLATES = {
  newyear: {
    label: 'new year',
    sigil: '^seed[NewYear.Joy year:',
    fields: [
      { key: 'threshold', op: '>', label: 'threshold', placeholder: 'what you are crossing from → into', hint: 'The boundary. What is behind you, what is ahead.' },
      { key: 'vow',       op: '^', label: 'vow',       placeholder: 'one thing you mean, stated plainly', hint: 'One commitment. Not a resolution list — one load-bearing thing.' },
      { key: 'bundle',    op: '~', label: 'bundle',    placeholder: 'what deserves another cycle', hint: 'Compress: what carries forward. Cull the rest.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how this travels outward', hint: 'How joy spreads. A card, a meal, a message, a practice.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'what should return in March, with more life', hint: 'Revisit after the first charge fades. When? After you have lived with the vow a while.' },
    ],
  },
  session: {
    label: 'session',
    sigil: '^seed[Session year:',
    fields: [
      { key: 'date',      op: '@', label: 'date',      placeholder: 'YYYY-MM-DD', hint: 'The event marker.' },
      { key: 'scene',     op: '^', label: 'scene',     placeholder: 'where and what', hint: 'The setting and circumstance.' },
      { key: 'turn',      op: '>', label: 'turn',      placeholder: 'what shifted', hint: 'The pivot — what changed or was revealed.' },
      { key: 'carry',     op: '~', label: 'carry',     placeholder: 'what continues', hint: 'Open threads, unresolved questions, living arcs.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'return after next session', hint: 'What needs more context before it resolves.' },
    ],
  },
  wonder: {
    label: 'wonder',
    sigil: '^seed[Wonder.Prompt year:',
    fields: [
      { key: 'question',  op: '?', label: 'question',  placeholder: 'the open question', hint: 'The thing you are genuinely uncertain about.' },
      { key: 'tension',   op: '!', label: 'tension',   placeholder: 'what resists the answer', hint: 'The constraint or opposing force.' },
      { key: 'material',  op: '^', label: 'material',  placeholder: 'what substrate could hold this', hint: 'A card, a code experiment, a recipe, a diagram.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'who else should wonder about this', hint: 'Who benefits from this question existing.' },
      { key: 'revisit',   op: '?[', label: 'revisit',  placeholder: 'return when you have more evidence', hint: 'This is a probe — it should come back with more life.' },
    ],
  },

  services: {
    label: 'services',
    sigil: '^seed[Services.Offer ref:',
    fields: [
      { key: 'offer',     op: '>', label: 'offer',     placeholder: 'what you bring', hint: 'State what you do, plainly. Engineering, teaching, systems design, tooling, play facilitation.' },
      { key: 'scope',     op: '^', label: 'scope',     placeholder: 'what a collaboration looks like', hint: 'What is included. What is not. What a good engagement produces.' },
      { key: 'rate',      op: '@', label: 'rate',      placeholder: 'how this is priced or negotiated', hint: 'Rate, range, or trade. Be direct. Context can soften what numbers cannot.' },
      { key: 'context',   op: '~', label: 'context',   placeholder: 'where I already work', hint: 'RPG Wednesday, Pretext.js, spw-workbench, spwashi.com — the work is visible.' },
      { key: 'contact',   op: '>', label: 'contact',   placeholder: 'how to reach me', hint: 'Email, link, or shared context. Make the first step easy.' },
    ],
  },

  folio: {
    label: 'folio order',
    sigil: '^seed[Folio.Order ref:',
    fields: [
      { key: 'piece',     op: '>', label: 'piece',     placeholder: 'which folio, tier, or motif', hint: 'A scan you saw, a new / legacy / integrated starting point, or a motif you want painted.' },
      { key: 'form',      op: '^', label: 'form',      placeholder: 'original, print, collage, or custom', hint: 'The physical form you want. Prints and collages mint from the same scanned source.' },
      { key: 'story',     op: '~', label: 'story',     placeholder: 'a lore.land scene, or your own', hint: 'A chapter, character, or scene the piece should carry. Leave empty if the picture is enough.' },
      { key: 'range',     op: '@', label: 'range',     placeholder: 'what you can put toward it', hint: 'A number or a range. The planning bands sit above this card; commissions live on the services ladder.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how to reach you, roughly where it ships', hint: 'Email, handle, or the chat we already share. A city is enough until packed weight is known. A screenshot of this card is an order.' },
    ],
  },

  ask: {
    label: 'ask',
    sigil: '^seed[Ask.Card ref:',
    fields: [
      { key: 'need',      op: '>', label: 'need',      placeholder: 'what I need right now', hint: 'Be specific. Food, a bill, supplies, time. Vague asks are harder to answer.' },
      { key: 'context',   op: '^', label: 'context',   placeholder: 'why now / what is happening', hint: 'The situation. Enough context to make the ask feel real, not performative.' },
      { key: 'amount',    op: '@', label: 'amount',    placeholder: 'how much / how many', hint: 'A number, if relevant. Or a range. Make it easy to act.' },
      { key: 'offer',     op: '~', label: 'offer',     placeholder: 'what I can offer in return', hint: 'Optional. Time, skills, a session seed, a future exchange. Or just gratitude.' },
      { key: 'relay',     op: '~', label: 'relay',     placeholder: 'how to send or respond', hint: 'A link, an address, a method. Make the path frictionless.' },
    ],
  },

  // Pinned: offered only where a host names it (data-templates="costuming").
  costuming: {
    label: 'costume sheet',
    sigil: '^seed[Costuming.Way year:',
    pinned: true,
    fields: [
      { key: 'appeared',  op: '@', label: 'who you appeared as', placeholder: 'a figure, a character, a name', hint: 'The figure, character, or name. A costume, a character, a voice.' },
      { key: 'affirms',   op: '^', label: 'what it affirms', placeholder: 'what the costume says yes to', hint: 'What the costume says yes to: a self you are growing into, a value, a joy. Name it plainly.' },
      { key: 'source',    op: '~', label: 'where you met it, who taught it', placeholder: 'where it came from', hint: 'Where the costume or the practice came from, and what is not yours to claim.' },
      { key: 'stayed',    op: '.', label: 'what stayed', placeholder: 'what remained after the night', hint: 'What remained after the night. It may be more than you expected.' },
      { key: 'learning',  op: '?[', label: 'what you are still learning', placeholder: 'what you are still working out', hint: 'Change is a practice. Name what you are still working out, and when you will look again.' },
    ],
  },
};

/** Generate the Spw seed block from current field values */
export function buildSeedText(template, year, values) {
  const { sigil, fields } = template;
  const header = `${sigil}${year}]`;
  const lines = fields.map(f => {
    const val = values[f.key] || '';
    return `  ${f.key.padEnd(10)}: ${JSON.stringify(val)}`;
  });
  return `${header}{\n${lines.join('\n')}\n}`;
}

/** Where each template's card lives, so a pasted seed can go home and fill it. */
export const SEED_HOMES = Object.freeze({
  newyear: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  session: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  wonder: { href: '/newyear/#seed-card', card: 'newyear-seed-2026', place: 'New Year' },
  services: { href: '/services/#spw-services-card', card: 'spw-services-card', place: 'Services' },
  ask: { href: '/services/#spw-ask-card', card: 'spw-ask-card', place: 'Services' },
  folio: { href: '/design/folios/#folio-request', card: 'folio-request-2026', place: 'Art' },
  costuming: { href: '/holidays/costuming/#costume-sheet', card: 'costuming-seed-2026', place: 'Costuming' },
});

export const SEED_HANDOFF_KEY = 'spw.seed.handoff';

const ESCAPES = Object.freeze({ n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '/': '/', b: '\b', f: '\f' });

/**
 * Read one quoted value starting at its opening quote. Escapes are honored.
 * Seeds copied before values were escaped can hold a bare quote or a line
 * break, so a quote closes the value only where the rest of its line is empty
 * or closes the block.
 */
function readQuoted(text, quoteAt) {
  let value = '';
  let i = quoteAt + 1;
  for (; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      const next = text[i + 1];
      const hex = text.slice(i + 2, i + 6);
      if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(hex)) {
        value += String.fromCharCode(parseInt(hex, 16));
        i += 5;
      } else {
        value += ESCAPES[next] ?? next;
        i += 1;
      }
      continue;
    }
    if (ch === '"') {
      const lineEnd = text.indexOf('\n', i + 1);
      const rest = text.slice(i + 1, lineEnd < 0 ? text.length : lineEnd);
      if (/^\s*\}?\s*$/.test(rest)) return { value, end: i + 1 };
    }
    value += ch;
  }
  return { value, end: i };
}

/**
 * Read a copied seed back: which template it came from, its year or ref, and
 * the value of each field the template knows. Returns null for text that holds
 * no seed. The earliest seed in the text wins.
 */
export function readSeedText(source) {
  const text = String(source ?? '');
  let found = null;
  for (const [key, template] of Object.entries(SEED_TEMPLATES)) {
    // A seed names its schema key symbolically (^seed[Session] or ^seed[Session year:2026]),
    // and may also quote the schema key (^seed["Session"] / ^seed["Session" year:2026]).
    // Arbitrary free-form titles (^seed["Custom Title"]) are not card templates and return null.
    const unquotedBase = template.sigil.replace(/\s+\w+:$/, '');
    const stem = unquotedBase.slice('^seed['.length);
    const markAttr = template.sigil.slice(unquotedBase.length);
    const bare = `${unquotedBase}]`;
    const quotedBase = `^seed["${stem}"`;
    const quotedMarkedSigil = markAttr ? `${quotedBase}${markAttr}` : '';
    const quotedPlain = `${quotedBase}]`;
    const candidates = [
      [template.sigil, template.sigil.length],
      [bare, bare.length - 1],
      ...(quotedMarkedSigil ? [[quotedMarkedSigil, quotedMarkedSigil.length]] : []),
      [quotedPlain, quotedPlain.length - 1],
    ];
    for (const [needle, head] of candidates) {
      const at = text.indexOf(needle);
      if (at >= 0 && (!found || at < found.at)) found = { at, key, template, head };
    }
  }
  if (!found) return null;
  const { at, key, template, head } = found;
  const close = text.indexOf(']', at + head);
  const open = close < 0 ? -1 : text.indexOf('{', close);
  if (open < 0) return null;
  const known = new Set(template.fields.map((field) => field.key));
  const values = {};
  const line = /([A-Za-z_][\w-]*)\s*:\s*"/g;
  line.lastIndex = open + 1;
  let match;
  while ((match = line.exec(text))) {
    const { value, end } = readQuoted(text, match.index + match[0].length - 1);
    if (known.has(match[1]) && !(match[1] in values)) values[match[1]] = value;
    line.lastIndex = end;
    if (/^\s*\}/.test(text.slice(end))) break;
  }
  const rawMark = text.slice(at + head, close).trim();
  const mark = /^".*"$/.test(rawMark) ? rawMark.slice(1, -1) : rawMark;
  return {
    templateKey: key,
    template,
    mark,
    values,
    filled: Object.values(values).filter((value) => value.trim()).length,
  };
}

/** Carry a seed to the page whose card it belongs to; that card fills itself on arrival. */
export function deliverSeedHome(seed) {
  const home = SEED_HOMES[seed?.templateKey];
  if (!home) return false;
  try {
    sessionStorage.setItem(SEED_HANDOFF_KEY, JSON.stringify({
      templateKey: seed.templateKey, mark: seed.mark, values: seed.values, card: home.card,
    }));
  } catch {
    return false;
  }
  globalThis.location?.assign(home.href);
  return true;
}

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

/**
 * A host names the templates it offers with data-templates="folio,ask"; a host
 * that names none offers every template that is not pinned. A pinned template
 * appears only where a host names it. The pivot only shows when there is a
 * choice to make.
 */
export function readTemplateKeys(el) {
  const named = String(el.dataset.templates || '')
    .split(/[\s,]+/)
    .map((key) => key.trim())
    .filter((key) => key && SEED_TEMPLATES[key]);
  return named.length ? named : Object.keys(SEED_TEMPLATES).filter((key) => !SEED_TEMPLATES[key].pinned);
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
