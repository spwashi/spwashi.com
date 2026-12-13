/**
 * Progressive operator learning for discoverability and learning science.
 */

import { applyFieldAttrs, resolveSemanticMeta } from './semantic-meta.js';
import { createMemoPresenter } from './memo-surface.js';

function learningMemo(meta) {
  if (meta.target.dataset.spwReadingCue) {
    return [meta.question, meta.target.getAttribute('aria-keyshortcuts')].filter(Boolean).join(' · ');
  }
  const base = `${meta.operatorLabel}: ${meta.intent}`;
  if (meta.targetKind === 'delimiter') {
    return `${base} · delimiter grammar for ${meta.context}`;
  }
  if (meta.affordances.includes('swap')) {
    return `${base} · this handle can cycle instantiation`;
  }
  if (meta.affordances.includes('pin')) {
    return meta.question || base;
  }
  return base;
}

export function initOperatorLearning(options = {}) {
  const presentMemo = createMemoPresenter(options);

  const onOperatorLearn = (event) => {
    const target = event.target instanceof Element
      ? event.target.closest('.frame-sigil, .spw-chip, [data-spw-operator], .spw-delimiter')
      : null;

    if (!target) return;

    // Moving from the sign to its operand stays on the same handle.
    if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
    const meta = resolveSemanticMeta(target);
    if (!meta.operator) return;

    applyFieldAttrs(meta);
    presentMemo(meta, learningMemo(meta));
  };

  document.addEventListener('mouseover', onOperatorLearn, true);
  document.addEventListener('focusin', onOperatorLearn, true);
}
