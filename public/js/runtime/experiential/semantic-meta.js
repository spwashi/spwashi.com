/**
 * Semantic meta resolution for handles: infer operator, wonder, affordances,
 * and context from a DOM target so gesture consumers share one reading.
 */

import { isNavigationChrome } from '/public/js/kernel/navigation-chrome.js';
import { detectOperatorFromElement } from '/public/js/kernel/operator-detection.js';
import { OPERATOR_INFO } from './operator-info.js';
import { FRAME_SELECTOR } from '/public/js/kernel/dom-contracts.js';

function inferTargetKind(target) {
  if (target.matches('.frame-sigil')) return 'frame-sigil';
  if (target.matches('.frame-card-sigil')) return 'frame-card-sigil';
  if (target.matches('.spw-chip')) return 'chip';
  if (target.matches('.spw-delimiter')) return 'delimiter';
  if (target.matches(FRAME_SELECTOR)) return 'frame';
  if (target.matches('.frame-card')) return 'card';
  return 'handle';
}

function inferWonder(target) {
  if (target.matches('.spw-delimiter')) return 'orientation';
  if (target.matches('.spw-chip')) return 'inquiry';
  if (target.matches('.frame-sigil, .frame-card-sigil')) return 'memory';
  return 'orientation';
}

function inferContext(target) {
  return (
    target.dataset.spwContext
    || target.closest('[data-spw-context]')?.dataset.spwContext
    || target.closest('.spw-frame')?.dataset.spwRole
    || document.body?.dataset.spwSurface
    || 'surface'
  );
}

function normalizeAffordances(detailAffordances, target, opInfo) {
  if (Array.isArray(detailAffordances) && detailAffordances.length) {
    return detailAffordances;
  }

  const attrs = target.dataset.spwResolvedAffordance || target.dataset.spwAffordance || '';
  if (attrs) return attrs.split(/\s+/).filter(Boolean);

  const out = [];
  if (target.matches('a[href], .spw-chip[href], .frame-sigil[href]')) out.push('navigate');
  if (opInfo?.type === 'wonder') out.push('explore');
  if (opInfo?.type === 'action') out.push('commit');
  if (target.closest('[data-spw-swappable]') || target.hasAttribute('data-spw-swappable')) out.push('swap');
  if (target.matches('.spw-frame, .frame-card, .spw-panel, .frame-panel, .frame-sigil, .frame-card-sigil')) out.push('pin');
  if (!out.length) out.push('hint');
  return [...new Set(out)];
}

export function resolveSemanticMeta(target, detail = {}) {
  const detected = detectOperatorFromElement(target);
  const opInfo = OPERATOR_INFO[detail.operator]
    || OPERATOR_INFO[detected?.prefix]
    || OPERATOR_INFO[target.dataset.spwOperator];
  const affordances = normalizeAffordances(detail.affordances, target, opInfo);
  const label =
    target.querySelector?.('.frame-sigil, .frame-card-sigil')?.textContent?.trim()
    || target.textContent?.trim()
    || opInfo?.label
    || 'handle';

  return {
    target,
    targetKind: detail.targetKind || inferTargetKind(target),
    operator: opInfo?.type || detail.operator || target.dataset.spwOperator || '',
    operatorLabel: opInfo?.label || detail.operator || target.dataset.spwOperator || 'operator',
    question: target.dataset.spwReadingCue || opInfo?.question || '',
    intent: opInfo?.intent || 'make structure inspectable',
    wonder: detail.wonder || opInfo?.wonder || inferWonder(target),
    affordances,
    context: detail.context || inferContext(target),
    label,
  };
}

export function applyFieldAttrs(meta) {
  // Header and floating chrome have no field of their own; falling through to
  // body made every route-link focus restyle the page.
  if (isNavigationChrome(meta.target) || meta.target.closest('.site-header, body > header')) return;
  const root =
    meta.target.closest('.spw-frame')
    || meta.target.closest('main')
    || document.body;

  if (!(root instanceof HTMLElement)) return;

  const next = {
    spwInspectFieldWonder: meta.wonder,
    spwInspectFieldOperator: meta.operator || '',
    spwInspectFieldContext: meta.context || '',
  };
  for (const [key, value] of Object.entries(next)) {
    if (root.dataset[key] !== value) root.dataset[key] = value;
  }
}
