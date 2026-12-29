/**
 * modules/services/bundle-composer.js
 *
 * Compose a bundle: pick the skills you want from one person and a team,
 * read the range the pricing ladder already states for them, and take the
 * bundle away as a Spw block, a file, or a link.
 *
 * HTML holds every skill as a checkbox with its lane and price on the input,
 * so the list reads and prints with JavaScript off. This script only sums,
 * names, serializes, and remembers.
 *
 * Granular items carry a count input (data-qty-for) beside their checkbox;
 * a count above one travels as id:count in presets, links, and the block.
 *
 * Serialization: ^bundle[Services.Bundle ref:YYYY]{ … }
 * Share: /services/?bundle=fix:3,page-check,author-site#compose-a-bundle
 */
import { emitSpwAction } from '/public/js/kernel/shared.js';
import { readJson, writeJson } from '/public/js/kernel/storage-utils.js';
import { copySeed, downloadSpwText } from '/public/js/interface/seed-exits.js';
import { paintSpw } from '/public/js/semantic/spw-inline-paint.js';
import { CART_KEY, cartStateExpression, discoveryForLanes, formatSelection, inferPosture, parseSelection, readCart, syncCartBadges, toSpwId, writeCart } from './cart-store.js';
import { NAME_SETS, SEQUENCE, dealFor, dealRule, dealsVisible, inSeason, isMutated, normalizeMutation, rhythmFor, rhythmLine } from './offer-rhythm.js';

export { CART_KEY, parseSelection };
const HOST_SELECTOR = '[data-bundle-composer]';
const PARAM = 'bundle';

const LANE_LABELS = {
  small: 'Small jobs',
  art: 'Art & illustration',
  design: 'Design & websites',
  engineering: 'Software & advisory',
  qa: 'QA across devices',
  media: 'Video, community & media',
  ecosystem: 'Ecosystem',
};

/* One word per lane for the bundle's name: "Art × Websites × QA bundle". */
const LANE_SHORT = {
  small: 'Small jobs',
  art: 'Art',
  design: 'Websites',
  engineering: 'Software',
  qa: 'QA',
  media: 'Media',
  ecosystem: 'Routing',
};

const MUTATION_KEY = 'spw.services.rhythm-mutation';

// Storage may be inaccessible even before getItem in a restricted browser.
function readSaved(key, fallback) {
  try { return readJson(key, fallback); } catch { return fallback; }
}

function save(key, value) {
  try { return writeJson(key, value); } catch { return false; }
}

function loadMutation() {
  return normalizeMutation(readSaved(MUTATION_KEY, {}));
}

function saveMutation(mutation) {
  save(MUTATION_KEY, mutation);
}

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

const selectionToken = (skill) => (skill.qty > 1 ? `${skill.id}:${skill.qty}` : skill.id);
const spwSelectionToken = (skill) => {
  const id = toSpwId(skill.id);
  return skill.qty > 1 ? `${id}:${skill.qty}` : id;
};

function readSkill(input, qtyInput) {
  const min = Number.parseFloat(input.dataset.min || '');
  const max = Number.parseFloat(input.dataset.max || '');
  const qty = Math.min(Math.floor(Number(qtyInput?.value)), Number(qtyInput?.max) || 1);
  return {
    qty: Number.isFinite(qty) && qty > 0 ? qty : 1,
    each: input.dataset.each || '',
    id: input.value,
    label: input.dataset.label || input.value,
    lane: input.dataset.lane || 'ecosystem',
    min: Number.isFinite(min) ? min : null,
    max: Number.isFinite(max) ? max : null,
    open: input.dataset.open === 'true',
    unit: input.dataset.unit || '',
    quoted: input.dataset.quoted === 'true',
    note: input.dataset.note || '',
  };
}

function priceLabel(skill) {
  if (skill.quoted) return 'quoted';
  if (skill.min == null) return 'free';
  const n = skill.qty || 1;
  const lo = skill.min * n;
  const hi = (skill.max ?? skill.min) * n;
  const base = hi !== lo ? `${money(lo)}–${money(hi)}` : money(lo);
  return `${base}${skill.open ? '+' : ''}${skill.unit ? `/${skill.unit}` : ''}`;
}

const itemLabel = (skill) => (skill.qty > 1 ? `${skill.label} ×${skill.qty}` : skill.label);

function rangeText(min, max, open, unit = '') {
  const base = min === max ? money(min) : `${money(min)}–${money(max)}`;
  return `${base}${open ? '+' : ''}${unit ? `/${unit}` : ''}`;
}

export function summarize(skills) {
  const fixed = skills.filter((s) => !s.quoted && !s.unit && s.min != null);
  const recurring = skills.filter((s) => !s.quoted && s.unit);
  const quoted = skills.filter((s) => s.quoted);
  const min = fixed.reduce((sum, s) => sum + s.min * s.qty, 0);
  const max = fixed.reduce((sum, s) => sum + (s.max ?? s.min) * s.qty, 0);
  const open = fixed.some((s) => s.open);
  const parts = [];
  if (fixed.length) parts.push(rangeText(min, max, open));
  /* Monthly lines sum into one rate, so tending + a retainer reads as one bill. */
  const units = [...new Set(recurring.map((s) => s.unit))];
  units.forEach((unit) => {
    const lines = recurring.filter((s) => s.unit === unit);
    const lo = lines.reduce((sum, s) => sum + s.min * s.qty, 0);
    const hi = lines.reduce((sum, s) => sum + (s.max ?? s.min) * s.qty, 0);
    parts.push(rangeText(lo, hi, lines.some((s) => s.open), unit));
  });
  if (quoted.length) parts.push(`${quoted.length} quoted`);
  const lanes = [...new Set(skills.map((s) => s.lane))];
  return { min, max, open, parts, lanes, fixed, recurring, quoted };
}

function bundleName(lanes) {
  if (!lanes.length) return 'an empty bundle';
  const names = lanes.map((lane) => LANE_SHORT[lane] || LANE_LABELS[lane] || lane);
  return `${names.join(' × ')} bundle`;
}

function expression(skills, lanes) {
  if (!skills.length) return '^bundle[]{}';
  return `^bundle[${lanes.map(toSpwId).join(', ')}]{ ${skills.map(spwSelectionToken).join(', ')} }`;
}

/* Today's rhythm deal, applied to the ladder price; the list price stays on the skill. */
function withDeal(skill, rhythm, dealsOn) {
  const off = dealsOn && rhythm ? dealFor(rhythm, skill.id) : 0;
  if (!off || skill.quoted || skill.min == null) return skill;
  const cut = (n) => (n == null ? n : Math.round(n * (1 - off)));
  return { ...skill, off, listMin: skill.min, listMax: skill.max, min: cut(skill.min), max: cut(skill.max) };
}

export function block(skills, summary, rhythm) {
  const year = new Date().getFullYear();
  const items = skills.map((s) => `${itemLabel(s)} ${priceLabel(s)}`).join(' · ');
  const line = (key, value) => `  ${key.padEnd(10)}: "${value}"`;
  return [
    `^bundle[Services.Bundle ref:${year}]{`,
    line('lanes', summary.lanes.join(' ')),
    line('skills', skills.map(selectionToken).join(' ')),
    line('items', items),
    line('range', summary.parts.join(' + ') || 'nothing chosen'),
    ...(skills.some((s) => s.off) ? [line('deal', `${skills.filter((s) => s.off).map((s) => `${s.label} −${Math.round(s.off * 100)}%`).join(' · ')} (rule: ${dealRule()})`)] : []),
    ...(rhythm ? [line('rhythm', rhythmLine(rhythm).expression)] : []),
    line('next', '/contact/ — or reply to this block'),
    '}',
  ].join('\n');
}

function shareHref(skills) {
  const url = new URL(window.location.href);
  const onShop = url.pathname.startsWith('/shop');
  url.pathname = onShop ? '/shop/' : '/services/';
  url.search = '';
  if (dealsVisible()) url.searchParams.set('rhythm', 'deals');
  if (skills.length) url.searchParams.set(PARAM, skills.map(selectionToken).join(','));
  url.hash = onShop ? '#cart' : '#compose-a-bundle';
  return url.toString();
}

export class BundleComposer {
  constructor(host) {
    this.host = host;
    this.inputs = [...host.querySelectorAll('input[type="checkbox"][name="skill"]')];
    this.qtyInputs = new Map(
      [...host.querySelectorAll('input[data-qty-for]')].map((input) => [input.dataset.qtyFor, input]),
    );
    this.presets = [...host.querySelectorAll('[data-bundle-preset], [data-cart-add]')];
    this.lines = host.querySelector('.shop-lines');
    this.tools = host.querySelector('.shop-tools');
    this.filter = () => {
      const term = this.tools.querySelector('input').value.trim().toLowerCase();
      const lane = this.tools.querySelector('select').value;
      let found = false;
      for (const group of host.querySelectorAll('.bundle-lane')) {
        for (const label of group.querySelectorAll('.bundle-skill')) {
          label.hidden = !label.textContent.toLowerCase().includes(term);
        }
        group.hidden = Boolean(lane && lane !== group.dataset.lane) || !group.querySelector('.bundle-skill:not([hidden])');
        found ||= !group.hidden;
      }
      host.querySelector('[data-shop-empty]').hidden = found;
    };
    if (this.tools) {
      this.tools.querySelector('select').options.length = 1;
      for (const group of host.querySelectorAll('.bundle-lane')) {
        this.tools.querySelector('select').add(new Option(group.querySelector('legend').textContent, group.dataset.lane));
      }
      this.tools.addEventListener('input', this.filter);
      this.tools.hidden = false;
    }
    this.rhythmEl = host.querySelector('[data-bundle-rhythm]');
    this.mutationControls = host.querySelector('[data-bundle-rhythm-mutate]');
    this.rhythm = rhythmFor(new Date(), loadMutation());
    this.dealsOn = dealsVisible();
    this.readout = host.querySelector('[data-bundle-readout]');
    this.nameEl = host.querySelector('[data-bundle-name]');
    this.rangeEl = host.querySelector('[data-bundle-range]');
    this.expressionEl = host.querySelector('[data-bundle-expression]');
    this.shapeEl = host.querySelector('[data-bundle-shape]');
    this.blockEl = host.querySelector('[data-bundle-block]');
    this.countEl = host.querySelector('[data-bundle-count]');
    this.statePillEl = host.querySelector('[data-cart-state-pill]');
    this.discoveryEl = host.querySelector('[data-cart-discovery]');
    this.canvasDoorEl = host.querySelector('[data-bundle-door-canvas]');
    this.pivotDoorEl = host.querySelector('[data-bundle-door-pivot]');
    this.lastCleared = null;
    this.pulseTimer = null;
    this.onStorage = (event) => {
      if (event.key !== CART_KEY) return;
      this.apply(readCart());
      this.update('sync');
    };
    this.onChange = (event) => {
      /* Setting a count means you want the item: check it rather than make you click twice. */
      if (this.tools?.contains(event.target)) return;
      const qtyFor = event?.target?.dataset?.qtyFor;
      if (qtyFor) {
        const box = this.inputs.find((input) => input.value === qtyFor);
        if (box) {
          const qty = this.qtyInputs.get(qtyFor);
          qty.value = String(readSkill(box, qty).qty);
          box.checked = true;
        }
      }
      this.update('change');
    };
    this.onClick = (event) => this.handleClick(event);
    host.addEventListener('change', this.onChange);
    host.addEventListener('click', this.onClick);
    window.addEventListener?.('storage', this.onStorage);
    this.paintGallerySpw();
    this.markSeason();
    this.captionPresets();
    this.restore();
    if (this.tools) this.filter();
    this.update('init');
    host.dataset.bundleComposer = 'ready';
  }

  paintGallerySpw() {
    for (const code of this.host.querySelectorAll('.shop-card-expr')) {
      const source = (code.textContent || '').trim();
      if (source) paintSpw(code, source);
    }
  }

  selected() {
    return this.inputs
      .filter((input) => input.checked)
      .map((input) => withDeal(readSkill(input, this.qtyInputs.get(input.value)), this.rhythm, this.dealsOn));
  }

  /* Lanes in season today get a quiet mark; a deal, when the reader asked for deals, says its size. */
  markSeason() {
    this.inputs.forEach((input) => {
      const label = input.closest('label');
      if (!label) return;
      const season = inSeason(this.rhythm, input.value);
      label.toggleAttribute('data-rhythm-season', season);
      const off = this.dealsOn ? dealFor(this.rhythm, input.value) : 0;
      const note = label.querySelector(':scope > small');
      if (note && off) note.dataset.rhythmDeal = `−${Math.round(off * 100)}% today`;
      else if (note) delete note.dataset.rhythmDeal;
    });
    if (this.rhythmEl) {
      const { expression, words } = rhythmLine(this.rhythm);
      this.rhythmEl.hidden = false;
      this.rhythmEl.innerHTML = '';
      const code = document.createElement('code');
      code.textContent = expression;
      this.rhythmEl.append(code, ` ${words} Marked lanes are in season${this.dealsOn ? '; a few carry a small deal' : ''}.`);
    }
    if (this.mutationControls) {
      this.mutationControls.hidden = false;
      const reset = this.mutationControls.querySelector('[data-rhythm-mutate="ground"]');
      if (reset) reset.hidden = !isMutated(this.rhythm);
    }
  }

  /* A reader mutates how the month reads: rotate the thirteen, or name them another way. Emphasis follows; prices do not. */
  mutate(kind) {
    const current = this.rhythm.mutation;
    const sets = Object.keys(NAME_SETS);
    const next = kind === 'rotate'
      ? { ...current, rotate: current.rotate + 1 }
      : kind === 'names'
        ? { ...current, names: sets[(sets.indexOf(current.names) + 1) % sets.length] }
        : { rotate: 0, names: 'canon' };
    this.rhythm = rhythmFor(new Date(), next);
    saveMutation(this.rhythm.mutation);
    this.markSeason();
    this.captionPresets();
    this.update('change');
    const { operator } = this.rhythm;
    emitSpwAction('~bundle.rhythm', `${kind}: today reads as ${operator.sigil} ${operator.name} (${SEQUENCE.length} in the cycle)`);
  }

  apply(picks) {
    this.inputs.forEach((input) => {
      input.checked = picks.has(input.value);
      const qty = this.qtyInputs.get(input.value);
      if (qty) qty.value = String(Math.min(picks.get(input.value) || 1, Number(qty.max) || 99));
    });
  }

  /* Each preset states its own range, read from the same inputs the readout sums. */
  captionPresets() {
    this.presets.forEach((button) => {
      const picks = parseSelection(button.dataset.bundlePreset || button.dataset.cartAdd);
      const skills = this.inputs
        .filter((input) => picks.has(input.value))
        .map((input) => withDeal({ ...readSkill(input), qty: picks.get(input.value) }, this.rhythm, this.dealsOn));
      const range = summarize(skills).parts.join(' + ');
      if (!range) return;
      if (button.dataset.cartAdd) {
        button.querySelector('strong').textContent = range;
        button.hidden = false;
        return;
      }
      button.dataset.presetRange = range;
      button.setAttribute('aria-description', `${button.title || ''} · ${range}`);
    });
  }

  restore() {
    const param = new URLSearchParams(window.location.search).get(PARAM);
    if (param != null) {
      this.apply(parseSelection(param));
      return;
    }
    this.apply(this.lines ? readCart() : new Map());
  }

  addItems(text) {
    const next = new Map(this.selected().map((s) => [s.id, s.qty]));
    for (const [id, count] of parseSelection(text)) {
      const limit = Number(this.qtyInputs.get(id)?.max || 1);
      const total = (next.get(id) || 0) + count;
      if (total > limit) {
        emitSpwAction('^bundle.limit', 'Quantity limit reached. Adjust your cart first.');
        return;
      }
      next.set(id, total);
    }
    this.apply(next);
    this.update('change');
  }

  renderCart(skills, reason) {
    if (!this.lines) return;
    const picks = new Map(skills.map((item) => [item.id, item.qty]));
    const total = skills.reduce((sum, item) => sum + item.qty, 0);
    this.host.querySelector('[data-cart-unit]').textContent = total === 1 ? 'unit' : 'units';
    for (const badge of this.host.querySelectorAll('[data-cart-count]')) badge.textContent = String(total);
    syncCartBadges(document, picks);
    if (reason === 'change' || reason === 'sync') {
      const storageEl = this.host.querySelector('.shop-storage');
      if (reason === 'change') {
        const tokens = formatSelection(picks);
        const saved = writeCart(picks);
        if (storageEl) {
          storageEl.replaceChildren();
          if (!saved) {
            storageEl.textContent = 'Browser storage unavailable. Copy a link to keep your estimate.';
          } else if (tokens) {
            this.lastCleared = null;
            storageEl.textContent = 'Cart saved in this browser.';
          } else {
            storageEl.append('Cart cleared. ');
            if (this.lastCleared?.size) {
              const undo = document.createElement('button');
              undo.type = 'button';
              undo.className = 'shop-undo';
              undo.dataset.bundleAction = 'undo';
              undo.dataset.spwOperator = 'action';
              undo.textContent = '!undo[clear]';
              storageEl.append(undo);
            }
          }
        }
        const url = new URL(window.location.href);
        if (url.searchParams.has(PARAM)) {
          url.searchParams.delete(PARAM);
          window.history.replaceState(window.history.state, '', url);
        }
      } else if (storageEl) {
        storageEl.textContent = 'Synced from another tab.';
      }
      this.pulse(reason === 'sync' ? 'arrived' : 'changed');
    }
    this.lines.replaceChildren();
    for (const skill of skills) {
      const row = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = skill.label;
      const price = document.createElement('span');
      price.textContent = skill.qty > 1 ? `${skill.qty} × ${priceLabel({ ...skill, qty: 1 })} = ${priceLabel(skill)}` : priceLabel(skill);
      row.append(title, price);
      const controls = document.createElement('div');
      const button = (action, label, symbol, disabled = false) => {
        const control = document.createElement('button');
        control.type = 'button';
        control.setAttribute('aria-label', label + ' ' + skill.label);
        control.textContent = symbol;
        control.dataset.cartItem = skill.id;
        control.dataset.cartChange = action;
        control.disabled = disabled;
        controls.append(control);
      };
      const qty = this.qtyInputs.get(skill.id);
      if (qty) {
        button('less', 'Decrease', '−', skill.qty <= 1);
        controls.append(String(skill.qty));
        button('more', 'Increase', '+', skill.qty >= Number(qty.max));
      }
      button('remove', 'Remove', 'Remove');
      row.append(controls);
      this.lines.append(row);
    }
  }

  update(reason) {
    const skills = this.selected();
    const summary = summarize(skills);
    const name = bundleName(summary.lanes);
    const expr = expression(skills, summary.lanes);
    if (this.nameEl) this.nameEl.textContent = skills.length ? name : 'Choose a project or item';
    if (this.rangeEl) this.rangeEl.textContent = skills.length ? summary.parts.join(' + ') : 'No estimate yet';
    if (this.expressionEl) {
      paintSpw(this.expressionEl, expr, { shapeEl: skills.length ? this.shapeEl : null });
      if (!skills.length && this.shapeEl) {
        this.shapeEl.hidden = true;
        this.shapeEl.textContent = '';
      }
    }
    if (this.blockEl) {
      paintSpw(this.blockEl, skills.length ? block(skills, summary, this.rhythm) : '');
    }
    if (this.canvasDoorEl) {
      this.canvasDoorEl.href = `https://factshift.center/?spw=${encodeURIComponent(expr)}`;
    }
    if (this.pivotDoorEl) {
      this.pivotDoorEl.href = `https://spw.quest/pivot?line=${encodeURIComponent(expr)}`;
    }
    if (this.countEl) this.countEl.textContent = String(skills.reduce((n, s) => n + s.qty, 0));
    this.renderCart(skills, reason);
    this.host.dataset.bundleCount = String(skills.length);
    this.host.dataset.bundleLanes = summary.lanes.join(' ');
    const state = skills.length === 0 ? 'empty' : skills.length < 3 ? 'forming' : 'composed';
    const posture = inferPosture(summary.lanes);
    this.host.dataset.bundleState = state;
    this.host.dataset.bundlePosture = posture;
    if (this.statePillEl) {
      paintSpw(this.statePillEl, cartStateExpression(state, posture));
    }
    if (this.discoveryEl) {
      const trail = discoveryForLanes(summary.lanes);
      this.discoveryEl.replaceChildren();
      const note = document.createElement('span');
      note.textContent = trail.prompt;
      this.discoveryEl.append(note);
      for (const item of trail.links) {
        const a = document.createElement('a');
        a.href = item.href;
        a.textContent = item.label;
        this.discoveryEl.append(' ', a);
      }
    }
    this.inputs.forEach((input) => {
      input.closest('label')?.toggleAttribute('data-checked', input.checked);
    });
    this.presets.forEach((button) => {
      const picks = parseSelection(button.dataset.cartAdd || button.dataset.bundlePreset);
      const full = [...picks].some(([id, n]) =>
        (skills.find((s) => s.id === id)?.qty || 0) + n > Number(this.qtyInputs.get(id)?.max || 1));
      button.disabled = full;
      if (button.dataset.cartAdd) {
        button.firstChild.textContent = full ? 'Limit reached ' : '+ Add ';
        button.setAttribute('aria-label', [
          full ? 'Limit reached for' : 'Add', button.closest('article').querySelector('h4').textContent,
          button.querySelector('strong').textContent,
        ].join(' '));
      }
    });
    if (reason === 'change') emitSpwAction('^bundle.compose', `${skills.length} skills · ${name}`);
  }

  handleClick(event) {
    const mutation = event.target.closest('[data-rhythm-mutate]');
    if (mutation instanceof HTMLElement) {
      event.preventDefault();
      this.mutate(mutation.dataset.rhythmMutate);
      return;
    }
    const item = event.target.closest('[data-cart-item]');
    if (item) {
      const { cartItem: id, cartChange: action } = item.dataset;
      const input = this.inputs.find((box) => box.value === id);
      const qty = this.qtyInputs.get(id);
      const index = [...this.lines.children].indexOf(item.closest('li'));
      if (action === 'remove') {
        input.checked = false;
        if (qty) qty.value = '1';
      } else if (action === 'more') qty.stepUp();
      else qty.stepDown();
      this.update('change');
      const row = this.lines.children[Math.min(index, this.lines.children.length - 1)];
      (row?.querySelector('[data-cart-change="' + action + '"]:enabled') || row?.querySelector('button:enabled') || this.readout).focus({ preventScroll: true });
      return;
    }
    const preset = event.target.closest('[data-bundle-preset], [data-cart-add]');
    if (preset instanceof HTMLElement) {
      event.preventDefault();
      this.addItems(preset.dataset.bundlePreset || preset.dataset.cartAdd);
      return;
    }
    const button = event.target.closest('[data-bundle-action]');
    if (!(button instanceof HTMLElement)) return;
    event.preventDefault();
    const action = button.dataset.bundleAction;
    const skills = this.selected();
    const summary = summarize(skills);
    if (action === 'clear') {
      if (skills.length) {
        this.lastCleared = new Map(skills.map((s) => [s.id, s.qty]));
      }
      this.apply(new Map());
      this.update('change');
      return;
    }
    if (action === 'undo') {
      if (!this.lastCleared?.size) return;
      const restored = this.lastCleared;
      this.lastCleared = null;
      this.apply(restored);
      this.update('change');
      emitSpwAction('!bundle.undo', 'restored cleared cart');
      return;
    }
    if (action === 'copy') {
      void copySeed(block(skills, summary, this.rhythm), button);
      emitSpwAction('^bundle.copy', bundleName(summary.lanes));
      return;
    }
    if (action === 'share') {
      void copySeed(shareHref(skills), button, { copied: '✓ link copied' });
      return;
    }
    if (action === 'download') {
      downloadSpwText(block(skills, summary, this.rhythm), `services-bundle-${new Date().getFullYear()}`, button);
    }
  }

  pulse(kind) {
    if (!this.readout) return;
    if (this.pulseTimer) clearTimeout(this.pulseTimer);
    delete this.readout.dataset.cartPulse;
    this.readout.dataset.cartPulse = kind;
    this.pulseTimer = setTimeout(() => {
      delete this.readout.dataset.cartPulse;
      this.pulseTimer = null;
    }, 650);
  }

  destroy() {
    if (this.pulseTimer) clearTimeout(this.pulseTimer);
    window.removeEventListener?.('storage', this.onStorage);
    this.tools?.removeEventListener('input', this.filter);
    this.host.removeEventListener('change', this.onChange);
    this.host.removeEventListener('click', this.onClick);
    delete this.host.dataset.bundleComposer;
  }
}

const instances = new Map();

export function initBundleComposers(ctx, root = document) {
  const scope = root instanceof Element || root instanceof Document ? root : document;
  // Visible feature mounts supply the matched host itself. Document-level
  // callers can still initialize descendants, with independent cleanup.
  const hosts = [
    ...(scope instanceof Element && scope.matches(HOST_SELECTOR) ? [scope] : []),
    ...scope.querySelectorAll(HOST_SELECTOR),
  ];
  const mounted = new Map();
  for (const host of hosts) {
    if (instances.has(host)) continue;
    const instance = new BundleComposer(host);
    instances.set(host, instance);
    mounted.set(host, instance);
  }
  return () => {
    for (const [host, instance] of mounted) {
      if (instances.get(host) !== instance) continue;
      instance.destroy();
      instances.delete(host);
    }
  };
}

export function unmountBundleComposers() {
  instances.forEach((instance) => instance.destroy());
  instances.clear();
}

export { unmountBundleComposers as unmount };
