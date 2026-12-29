/**
 * semantic/spw-inline-paint.js
 *
 * Portable Spw presentation helper: paints any inline or block Spw element
 * with `highlightSpwInline`, ensures deferred `spw-source.css` operator colors
 * are loaded, and attaches the colloquial expression-shape reading (`in company`,
 * `in order`, `a path`) onto `title` and an optional visible shape element.
 */
import { ensureSpwSourceStyles } from '/public/js/kernel/deferred-styles.js';
import { expressionReading } from '/public/js/semantic/expression-places.js';
import { highlightSpwInline } from '/public/js/semantic/spw-highlight.js';

/** Plain-English reading of a Spw expression's shape, e.g. "bundle, in company". */
export function formatSpwReading(source = '') {
  const text = String(source || '').trim();
  if (!text) return '';
  const reading = expressionReading(text);
  return `${reading.who}, ${reading.how}`;
}

/**
 * Paint a DOM element with syntax-highlighted Spw and its colloquial reading.
 * Returns the formatted reading string (or '' when empty).
 */
export function paintSpw(el, source = '', { shapeEl = null, showEmptyShape = false } = {}) {
  const text = String(source ?? '');
  const trimmed = text.trim();
  if (trimmed) ensureSpwSourceStyles?.();
  const label = trimmed ? formatSpwReading(trimmed) : '';

  if (el) {
    el.innerHTML = trimmed ? highlightSpwInline(text) : '';
    if (label) el.title = label;
    else if ('title' in el) el.title = '';
  }

  if (shapeEl) {
    shapeEl.hidden = !trimmed && !showEmptyShape;
    shapeEl.textContent = label;
  }

  return label;
}
