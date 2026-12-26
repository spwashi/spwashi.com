/**
 * Sigil Anatomy — hydration pass that separates sigils from operands.
 *
 * Raw authored HTML keeps the fused, readable form ("$ now"); hydration
 * wraps the sigil and operand in distinct elements so CSS, capture, and
 * gesture code can address them separately:
 *   <a class="spw-chip">$ now</a>
 *     -> <a class="spw-chip" data-spw-sigil-anatomy="hydrated"
 *           data-spw-op="operator:substrate operand:now position:prefix dispatch:forward">
 *          <span class="spw-sigil">$</span><span class="spw-operand"> now</span></a>
 * The no-JS reading is the fused text — that IS the graceful degradation
 * (Spwashi direction, 2026-07-03). Spacing is preserved exactly so
 * hydration causes zero layout shift.
 */

import { composeOpBundle, splitOperatorExpression } from '/public/js/kernel/shared.js';

const HOST_SELECTOR = '.spw-chip:not([data-spw-sigil-anatomy])';

function hydrateHost(host) {
  /* Only anatomize simple hosts: a single fused text node. Nested markup
     means an author already chose an anatomy; leave it alone. */
  if (host.childNodes.length !== 1 || host.firstChild.nodeType !== Node.TEXT_NODE) {
    host.dataset.spwSigilAnatomy = 'authored';
    return;
  }
  const raw = host.firstChild.nodeValue || '';
  const split = splitOperatorExpression(raw);
  if (!split.prefix || !split.operand) {
    host.dataset.spwSigilAnatomy = 'bare';
    return;
  }

  const sigil = document.createElement('span');
  sigil.className = 'spw-sigil';
  const operand = document.createElement('span');
  operand.className = 'spw-operand';

  // Preserve indentation outside the painted mark, even on multiline chips.
  const start = split.position === 'postfix'
    ? raw.trimEnd().length - split.prefix.length
    : raw.length - raw.trimStart().length;
  sigil.textContent = raw.slice(start, start + split.prefix.length);
  if (split.position === 'postfix') {
    operand.textContent = raw.slice(0, start);
    host.replaceChildren(operand, sigil, raw.slice(start + split.prefix.length));
  } else {
    operand.textContent = raw.slice(start + split.prefix.length);
    host.replaceChildren(raw.slice(0, start), sigil, operand);
  }
  // A typed space is dropped by the flex row; the class keeps the width it had.
  const typedSpace = split.position === 'postfix' ? /\s$/ : /^\s/;
  host.classList.toggle('spw-chip--spaced', typedSpace.test(operand.textContent));

  /* Merge bundles: authored axes (e.g. flavor:stream) win; hydration adds
     the grammar axes (operator/operand/position/dispatch) they lack. */
  const authored = (host.dataset.spwOp || '').split(/\s+/).filter(Boolean);
  const authoredAxes = new Set(authored.map((t) => t.split(':')[0]));
  const derived = composeOpBundle(raw).split(/\s+/).filter((t) => !authoredAxes.has(t.split(':')[0]));
  host.dataset.spwOp = [...authored, ...derived].join(' ');
  host.dataset.spwSigilAnatomy = 'hydrated';
}

export function initSigilAnatomy() {
  const hydrateAll = (root = document) => {
    root.querySelectorAll(HOST_SELECTOR).forEach(hydrateHost);
  };
  hydrateAll();

  /* Late-rendered surfaces (spell dock, cauldron panels) re-run cheaply:
     the :not() selector keeps the pass idempotent. */
  const onRefresh = () => hydrateAll();
  document.addEventListener('spw:page-extended', onRefresh, { passive: true });
  const timer = window.setTimeout(onRefresh, 1200);

  return () => {
    document.removeEventListener('spw:page-extended', onRefresh);
    window.clearTimeout(timer);
  };
}
