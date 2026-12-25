/**
 * Spw Cauldron — Semantic Ingredient Vessel
 *
 * This module manages the Composition Cauldron: a deliberate gathering space
 * for semantic expressions (Spw "ingredients") before they are mixed/cast into
 * new forms (prompts, seeds, or stabilized spells).
 *
 * Philosophy (aligned with operators-as-forces model):
 * - Operators (#>, ^, ?, ~, @, etc.) are elemental forces.
 * - The cauldron is the phase of *collection and resonance* (gathering forces).
 * - Mixing is the moment of *emergence* — a new semantic form or "cast spell"
 *   arises from the interaction of collected forces.
 * - This directly supports the scientifically-social component taxonomy:
 *   stable, inspectable patterns arise from repeated gathering + casting rhythms.
 *
 * The cauldron is intentionally distinct from (but compatible with):
 * - Haptics grounding (the act of settling attention on something).
 * - Spells/checkpoints (the serialized, replayable results of a cast).
 *
 * Lifecycle + memory gardening (added in this enhancement):
 * - Ingredients and the vessel itself carry phase data attrs (gathering | resonant | mature | decayed | empty)
 *   derived from recency (capturedAt) and context (wonder/operator presence). CSS, runtime mirrors,
 *   and inspectors can react without timers.
 * - Gardening actions (prune stale, nourish/tend, plant as durable spell) turn passive collection
 *   into reflective tending — the "garden" metaphor for long-term semantic memory.
 *
 * Public API kept as stable as possible for existing callers. New actions and phase attrs are additive.
 */

import { composeLensPrompt } from '/public/js/semantic/cauldron/lens.js';
import { bus } from '/public/js/kernel/bus.js';
import { summarizeSpw } from '/public/js/kernel/spw-summary.js';
import { copyWithFallback } from '/public/js/kernel/copy.js';
import { guardCall } from '/public/js/kernel/dom-render.js';
import {
  CAULDRON_CONTRACT,
  CAULDRON_VESSEL_KEY,
  GARDEN_PRUNE_DAYS,
  applyCauldronState,
  cauldronCapacity,
  computeCauldronPhase,
  computeIngredientPhase,
  countPrimeableSources,
  getCauldronStatusCopy,
  getCauldronVesselSpec,
  normalizeCauldronVessel,
} from '/public/js/semantic/cauldron/contract.js';
import { bindSceneForm } from './cauldron/scene.js';
import { composeLiveExpression, readJoin, renderLiveExpression } from '/public/js/interface/cauldron/live-expression.js';
import { askForArt, heldArt, heldSnippet } from '/public/js/interface/cauldron/held-art.js';
import { heldCard, heldNext, heldNextLine } from '/public/js/interface/cauldron/held-card.js';
import { askForLines, heldLines } from '/public/js/interface/cauldron/held-line.js';
import { chargeEdges } from '/public/js/interface/cauldron/edge-charge.js';
import { noteUse, readUses } from '/public/js/semantic/cauldron/uses.js';
import { readTape } from '/public/js/interface/cauldron/tape.js';
import { readEncounter } from '/public/js/semantic/cauldron/rehearsal.js';
import {
  bindCauldronPanelToggle,
  openCauldronDialog,
  closeCauldronDialog,
  setupCauldronChrome,
  syncCauldronPanelCollapse,
  syncFloatingChip,
  onCauldronOpen,
} from './cauldron/chrome.js';
import { deriveNumericityQuantifiers, isNumericalConcept, parseNumericalValue } from '/public/js/semantic/cauldron/helpers.js';
import { broadcastCauldronSync, clusterIngredients, escapeHtml, getCauldron, inferOperator, normalizeIngredient, readSigilPayload, toSpwExpression } from '/public/js/semantic/cauldron/storage.js';
import { composeVisionSeed, enrichCapturePayload, watchVariantSelections } from '/public/js/interface/cauldron/image-ingredient.js';
import { readSpwHydration } from '../semantic/expression-query.js';
import { cauldronTrace, recordGestureTrace, recordPlantedTrail } from './cauldron/trace.js';
import './cauldron/term-note-row.js';
import {
  clearMixOutputState,
  detectIngredientArrival,
  pulseCauldronFeedback,
  pulseNewIngredient,
  setLastMixSignature,
  shouldHideStaleMixOutput,
  syncCollectedSourceMarks,
  syncDiscoverabilityCues,
  syncGardenHealth,
  syncOperatorResonance,
} from './cauldron/resonance.js';
import { canUndo, popUndoSnapshot, pushUndoSnapshot } from './cauldron/undo.js';
import { landOn } from '/public/js/kernel/landing.js';

let initialized = false;
let cleanupHandle = null;
let sceneForm;

/**
 * Initialize the cauldron system.
 * Listens for captures (from region menus, gestures, etc.) and wires footer UI.
 */
export function initCauldron() {
  if (initialized) return cleanupHandle;
  initialized = true;

  const unsubCapture = bus.on('spell:capture', onCapture);
  const unwatchVariants = watchVariantSelections();

  document.body.addEventListener('click', handleCauldronUIActions, true);
  document.body.addEventListener('click', handleIngredientRemoval, true);
  document.body.addEventListener('click', handleIngredientInspect, true);
  document.body.addEventListener('click', handleHeldSnippet);
  const unwatchOpen = onCauldronOpen(sayWhatIsHeld);

  setupCauldronChrome();
  chargeEdges();
  sceneForm = bindSceneForm({ read: getCauldron, keep: addIngredient, capacity: cauldronCapacity });
  const cleanupLens = setupCompositionLens();
  bindCauldronPanelToggle();
  document.addEventListener('spw:settings:changed', syncCauldronState, { passive: true });

  sitCauldronVessel(readStoredCauldronVessel(), { persist: false });
  syncCauldronState();

  cleanupHandle = () => {
    unsubCapture();
    unwatchVariants();
    cleanupLens();
    sceneForm?.destroy();
    sceneForm = null;
    document.body.removeEventListener('click', handleCauldronUIActions, true);
    document.body.removeEventListener('click', handleIngredientRemoval, true);
    document.body.removeEventListener('click', handleIngredientInspect, true);
    document.body.removeEventListener('click', handleHeldSnippet);
    unwatchOpen();
    document.removeEventListener('spw:settings:changed', syncCauldronState);
    initialized = false;
    cleanupHandle = null;
  };

  return cleanupHandle;
}

/* ==========================================================================
   UI Action Handlers (footer + future ingredient list)
   ========================================================================== */

function handleCauldronUIActions(e) {
  if (!(e.target instanceof Element)) return;
  const vesselBtn = e.target.closest('[data-set-cauldron-vessel]');
  if (vesselBtn) {
    sitCauldronVessel(vesselBtn.getAttribute('data-set-cauldron-vessel'));
    flashCauldronAction(vesselBtn, 'sat');
    e.preventDefault();
    return;
  }
  const mixBtn = e.target.closest('[data-spw-cauldron-action="mix"]');
  const clearBtn = e.target.closest('[data-spw-cauldron-action="clear"]');
  const pruneBtn = e.target.closest('[data-spw-cauldron-action="prune"]');
  const nourishBtn = e.target.closest('[data-spw-cauldron-action="nourish"]');
  const plantBtn = e.target.closest('[data-spw-cauldron-action="plant"]');
  const undoBtn = e.target.closest('[data-spw-cauldron-action="undo"]');

  if (mixBtn) {
    const ingredients = getCauldron();
    const mixSignature = ingredients.map((item) => `${item.expression}|${item.capturedAt || 0}`).join('~');
    const result = mixIngredients();
    const html = typeof result === 'string' ? result : result.html || result;
    showOutput(html, mixSignature);
    announceCauldronStatus('It is in words, below.');
    const resultPanel = document.querySelector('.spw-cauldron-dialog[open] [data-cauldron-output]');
    if (resultPanel) {
      resultPanel.focus({ preventScroll: true });
      resultPanel.scrollIntoView({ block: 'nearest' });
    }
    flashCauldronAction(mixBtn, 'cast');
    // Functional result available for agents/spells: result.functional
    e.preventDefault();

  }

  if (clearBtn) {
    clearCauldron();
    hideOutput();
    flashCauldronAction(clearBtn, 'clear');
    e.preventDefault();
  }

  if (undoBtn) {
    undoCauldron();
    hideOutput();
    flashCauldronAction(undoBtn, 'undo');
    e.preventDefault();
  }

  if (pruneBtn) {
    pruneStale();
    hideOutput();
    flashCauldronAction(pruneBtn, 'prune');
    pulseCauldronFeedback('prune');
    e.preventDefault();
  }

  if (nourishBtn) {
    // Nourish the most recent ingredient as a simple "tend" gesture
    const ingredients = getCauldron();
    if (ingredients.length) nourishIngredient(ingredients.length - 1);
    flashCauldronAction(nourishBtn, 'nourish');
    pulseCauldronFeedback('nourish');
    e.preventDefault();
  }

  if (plantBtn) {
    // Memory gardening: "plant" the current gathering as a durable spell/checkpoint
    const ingredients = getCauldron();
    if (ingredients.length >= 1) {
      flashCauldronAction(plantBtn, 'plant');
      pulseCauldronFeedback('plant');
      const expr = ingredients.map(i => i.expression).join(' + ');
      const gestureSummary = ingredients
        .map(i => i.primedBy || i.chargeContext)
        .filter(Boolean)
        .join('·');
      const trailSig = gestureSummary ? `garden{${expr}}·${gestureSummary}` : `garden{${expr}}`;
      // Said as its fractal summary, so a long mix folds inside garden{…} and never drops the closer.
      recordPlantedTrail(summarizeSpw(trailSig, 52));

      bus.emit('spell:capture', {
        expression: `cast[garden]{${expr}}`,
        label: 'Planted garden mix',
        origin: 'cauldron',
        originLabel: 'memory garden',
        wonder: 'cultivation',
        // Deeper composition bridge: carry gesture history from the ingredients
        // so the resulting spell/trail can remember how the forces were gathered.
        gestureHistory: gestureSummary || null,
        ingredientGestures: ingredients.map(i => ({
          expression: i.expression,
          primedBy: i.primedBy,
          chargeContext: i.chargeContext,
        })),
      });
      // Optionally clear after planting to keep the garden cycle clean
      // clearCauldron();

    }
    e.preventDefault();
  }

  if (e.target.closest('[data-spw-cauldron-action="vision"]')) {
    // Prompting UX bridge: turn current cauldron into a Daily Vision Seed packet
    // and navigate toward the Midjourney bench (or open with prefilled context).
    const ingredients = getCauldron();
    if (ingredients.length) {
      const expr = ingredients.map(i => i.expression).join(' + ');
      const gestureHistory = ingredients.map(i => i.primedBy || i.chargeContext).filter(Boolean).join('·');
      // One draft per theme cluster, then the scans/renders the drafts came from.
      const seed = composeVisionSeed(ingredients, {
        lead: 'Daily observation as vision',
        gestureHistory,
        use: 'Use as Library ward or character private vision.',
      });
      // Store a lightweight vision seed for the bench to pick up
      try {
        sessionStorage.setItem('spw-pending-vision-seed', JSON.stringify({
          expression: expr,
          prompt: seed.prompt,
          drafts: seed.drafts,
          provenance: seed.provenance,
          pictures: seed.pictures,
          origin: 'cauldron',
          capturedAt: Date.now(),
          gestureHistory,
        }));
      } catch (_) {}
      // Navigate to Midjourney bench (it will check for the pending seed on load)
      window.location.href = '/tools/midjourney/#reference-packets';
    }
    e.preventDefault();
  }

  const shareBtn = e.target.closest('[data-spw-cauldron-action="share"]');
  const copyBtn = e.target.closest('[data-spw-cauldron-action="copy"]');
  if (shareBtn || copyBtn) {
    const ingredients = getCauldron();
    if (ingredients.length) {
      // What is copied is the line on screen, whole.
      const { line } = composeLiveExpression(ingredients, readLiveExpressionOptions(false));
      if (shareBtn && typeof navigator.share === 'function') {
        navigator.share({ title: 'A line from spwashi.com', text: line, url: window.location.href })
          .then(() => noteUseOf(ingredients.map((item) => item.expression)))
          .catch((error) => { if (error?.name !== 'AbortError') void copyText(line); });
        flashCauldronAction(shareBtn, 'shared');
      } else {
        const button = copyBtn || shareBtn;
        void copyText(line).then(({ ok }) => {
          if (ok) {
            flashCauldronAction(button, 'copied');
            noteUseOf(ingredients.map((item) => item.expression));
          }
          announceCauldronStatus(ok ? 'Copied the line.' : 'This browser would not copy it. The line above can be selected.');
        });
      }

      if (typeof navigator.vibrate === 'function') {
        try { navigator.vibrate([15, 30, 15]); } catch {}
      }

      pulseCauldronFeedback('share');
    }
    e.preventDefault();
  }

  // Re-gather: makes the consequence of a prior hold traversable again — brings the most recent
  // tended material back into immediate view (scrolls to Memory Garden Cauldron + re-syncs mirrors).
  const reGatherBtn = e.target.closest('[data-spw-cauldron-action="re-gather"]');
  if (reGatherBtn) {
    const ingredients = getCauldron();
    if (ingredients.length) {
      const last = ingredients[ingredients.length - 1];
      // Re-render mirrors and list immediately (the data already exists; this gives the "temporal momentum" click)
      renderIngredientsList(ingredients);
      const phase = computeCauldronPhase(ingredients);
      renderCauldronMirrors(ingredients, phase);
      syncCauldronHosts(ingredients, phase);

      // Surface the cauldron in the footer so the full history + re-gather affordances are reachable
      const footerCauldron = document.querySelector('.site-footer__cauldron, [data-spw-cauldron]');
      if (footerCauldron) {
        openCauldronDialog(e.target.closest('button, a'));
        footerCauldron.classList.add('is-recently-tended');
        setTimeout(() => footerCauldron.classList.remove('is-recently-tended'), 1400);
      }

    } else {
      // If nothing in cauldron yet but we have a trace, at least surface the footer as the place consequences live
      const footerCauldron = document.querySelector('.site-footer__cauldron, [data-spw-cauldron]');
      if (footerCauldron) openCauldronDialog(e.target.closest('button, a'));
    }
    e.preventDefault();
  }

  // Spell-side re-gather / vision actions (from the enhanced crystallization output in cauldron-text after plant/mix).
  // Mirrors the Garden State re-gather exactly so the spell (the planted result) has the same traversable momentum.
  const spellReGather = e.target.closest('[data-spw-spell-action="re-gather"]');
  if (spellReGather) {
    const trail = spellReGather.dataset.spwSpellTrail || '';
    const ingredients = getCauldron();
    if (ingredients.length) {
      renderIngredientsList(ingredients);
      const phase = computeCauldronPhase(ingredients);
      renderCauldronMirrors(ingredients, phase);
      syncCauldronHosts(ingredients, phase);

      const footerCauldron = document.querySelector('.site-footer__cauldron, [data-spw-cauldron]');
      if (footerCauldron) {
        openCauldronDialog(e.target.closest('button, a'));
        footerCauldron.classList.add('is-recently-tended');
        setTimeout(() => footerCauldron.classList.remove('is-recently-tended'), 1400);
      }

    }
    e.preventDefault();
  }

  const spellVision = e.target.closest('[data-spw-spell-action="vision-from-spell"]');
  if (spellVision) {
    const ingredients = getCauldron();
    if (ingredients.length) {
      const expr = ingredients.map(i => i.expression).join(' + ');
      const gestureHistory = ingredients.map(i => i.primedBy || i.chargeContext).filter(Boolean).join('·');
      const trail = spellVision.dataset.spwSpellTrail || '';
      const seed = composeVisionSeed(ingredients, {
        lead: 'Spell trail as vision',
        gestureHistory: gestureHistory || trail,
        traceLabel: 'From garden trace',
        use: 'Use as Library ward or character private vision.',
        traceFirst: true,
      });
      try {
        sessionStorage.setItem('spw-pending-vision-seed', JSON.stringify({
          expression: expr,
          prompt: seed.prompt,
          drafts: seed.drafts,
          provenance: seed.provenance,
          pictures: seed.pictures,
          origin: 'spell-trail',
          capturedAt: Date.now(),
          gestureHistory: gestureHistory || trail,
          spellTrail: trail,
        }));
      } catch (_) {}
      window.location.href = '/tools/midjourney/#reference-packets';
    }
    e.preventDefault();
  }
}

function handleIngredientRemoval(e) {
  if (!(e.target instanceof Element)) return;
  const removeBtn = e.target.closest('[data-spw-cauldron-remove]');
  if (!removeBtn) return;

  const index = parseInt(removeBtn.dataset.spwCauldronRemove, 10);
  if (!Number.isNaN(index)) {
    removeIngredient(index);
    hideOutput();
  }
}

function handleIngredientInspect(e) {
  if (!(e.target instanceof Element)) return;
  const ingEl = e.target.closest('.held-card');
  if (!ingEl || e.target.closest('.held-card__remove, .held-card__from, [data-held-snippet]')) return;

  // Category hook: if clicked a wonder/operator meta inside ingredient, highlight all page items of that category (in addition to the main expression jump).
  const metaWonder = e.target.closest('[data-spw-wonder]');
  const metaOp = e.target.closest('[data-spw-operator]');
  if (metaWonder || metaOp) {
    const cat = (metaWonder ? metaWonder.getAttribute('data-spw-wonder') : null) || (metaOp ? metaOp.getAttribute('data-spw-operator') : null);
    if (cat) {
      document.querySelectorAll(`[data-spw-wonder="${CSS.escape(cat)}"], [data-spw-operator="${CSS.escape(cat)}"]`).forEach(n => {
        n.classList.add('is-cauldron-jump-target', 'cauldron-highlight');
        n.dataset.spwCauldronCategory = cat;
        setTimeout(() => {
          n.classList.remove('is-cauldron-jump-target', 'cauldron-highlight');
          delete n.dataset.spwCauldronCategory;
        }, 1800);
      });
    }
  }

  // Lightweight inspectability: surface the full semantic expression + origin for reflection
  // In a fuller system this could open a richer inspector or highlight related operators on page.
  const expr = ingEl.dataset.spwSemanticExpression || ingEl.querySelector('[data-spw-expression]')?.textContent;
  const origin = ingEl.dataset.spwOrigin;

  if (expr) {
    // Emit for any listeners (e.g. future inspectors, console, design hub)
    bus.emit?.('cauldron:ingredient-inspected', { expression: expr, origin, element: ingEl });

    // Gentle visual feedback + console for immediate learning value
    ingEl.dataset.spwIngredientInspect = 'active';

    setTimeout(() => {
      if (ingEl) delete ingEl.dataset.spwIngredientInspect;
    }, 1400);

    // Cauldron hook: jump to + highlight the source/interactable item(s) on page for this ingredient.
    // Supports direct expression match or text/concept fuzzy for living terms, braces, operators (interactables).
    // Categories: if meta wonder/operator present on ingredient, highlight matching category items too.
    const targets = findPageTargetsForCauldronIngredient(ingEl, expr);
    if (targets.length) {
      const first = targets[0];
      const deepLinkState = ensureElementDeepLink(first, expr);
      if (deepLinkState.href) {
        ingEl.dataset.spwDeepLink = deepLinkState.href;
        ingEl.dataset.spwDeepLinkLabel = deepLinkState.label;
        ingEl.dataset.spwSemanticExpression = deepLinkState.semanticExpression || expr;
        if (window.history?.replaceState) {
          window.history.replaceState(window.history.state, '', deepLinkState.href);
        }
      }
      closeCauldronDialog();
      if (!first.hasAttribute('tabindex')) {
        first.setAttribute('tabindex', '-1');
        first.addEventListener('blur', () => first.removeAttribute('tabindex'), { once: true });
      }
      first.focus({ preventScroll: true });
      landOn(first, { block: 'center' });
      first.classList.add('is-cauldron-jump-target', 'cauldron-highlight');
      const cat = ingEl.querySelector('[data-spw-wonder]')?.getAttribute('data-spw-wonder') ||
                  ingEl.querySelector('[data-spw-operator]')?.getAttribute('data-spw-operator');
      if (cat) first.dataset.spwCauldronCategory = cat;
      // Attentional refinement: mark for subvocal rehearsal resonance (ties to attention-architecture handle + probe)
      first.dataset.spwAttention = 'rehearsal';
      setTimeout(() => {
        first.classList.remove('is-cauldron-jump-target', 'cauldron-highlight');
        if (cat) delete first.dataset.spwCauldronCategory;
        if (first.dataset.spwAttention === 'rehearsal') delete first.dataset.spwAttention;
      }, 2400);

      // Learnability/reward using credits architecture (similar to module application credits / film-credits).
      // The jump + highlight + category makes the cauldron's state (collected forces + origins + gestures) traversable and "rehearsable".
      // Reward text teaches the bidirectional contract while surfacing live state (count/phase/primed).
    }

    // Helpful for learning without being noisy
    if (typeof console !== 'undefined') {
      console.info('[Cauldron] Inspected ingredient:', expr, origin ? `(origin: ${origin})` : '');
    }
  }
}

/** Cauldron hook helper: locate interactable page items (living terms, charged braces, operators, etc.)
 *  that match the ingredient's expression or category (wonder/operator) for jump+highlight.
 *  Returns array of elements; caller does scroll + temp class + data-spw-cauldron-category for styling.
 */
function findPageTargetsForCauldronIngredient(ingEl, expr) {
  if (!expr && !ingEl) return [];
  const results = new Set();
  const deepLink = ingEl?.dataset?.spwDeepLink || '';
  const hashId = deepLink.includes('#') ? deepLink.split('#').pop() : '';
  if (hashId) {
    const linkedTarget = document.getElementById(decodeURIComponent(hashId));
    if (linkedTarget) results.add(linkedTarget);
  }
  const escaped = expr ? CSS.escape(expr) : '';
  // Direct matches via data attrs that cauldron/render uses
  if (expr) {
    document.querySelectorAll(`[data-spw-semantic-expression="${escaped}"], [data-spw-expression="${escaped}"]`).forEach(n => results.add(n));
  }
  // Living terms / interactables by concept or text content (common for primed/holdable items)
  const interactables = document.querySelectorAll('.spw-living-term, [data-spw-living-term], [data-spw-form="brace"], [data-spw-operator]');
  interactables.forEach(n => {
    const concept = (n.dataset.spwConcept || n.getAttribute('data-spw-living-term') || n.textContent || '').toLowerCase();
    if (expr && concept.includes(expr.toLowerCase())) results.add(n);
  });
  // Category support: if ingredient has wonder or operator meta, find all matching on page (for "or categories")
  const wonderMeta = ingEl ? ingEl.querySelector('[data-spw-wonder]') : null;
  const opMeta = ingEl ? ingEl.querySelector('[data-spw-operator]') : null;
  if (wonderMeta) {
    const w = wonderMeta.getAttribute('data-spw-wonder');
    if (w) document.querySelectorAll(`[data-spw-wonder="${CSS.escape(w)}"]`).forEach(n => results.add(n));
  }
  if (opMeta) {
    const o = opMeta.getAttribute('data-spw-operator');
    if (o) document.querySelectorAll(`[data-spw-operator="${CSS.escape(o)}"]`).forEach(n => results.add(n));
  }
  return Array.from(results).filter((target) => !target.closest('[data-spw-cauldron], .spw-cauldron-dialog'));
}

function resolveCaptureDeepLink(detail = {}, sourceElement = null, expression = '') {
  if (detail.deepLink) {
    return {
      href: String(detail.deepLink),
      label: detail.deepLinkLabel || detail.label || expression,
      semanticExpression: detail.semanticExpression || detail.semantic?.expression || expression,
    };
  }

  if (detail.href && String(detail.href).includes('#')) {
    return {
      href: String(detail.href),
      label: detail.deepLinkLabel || detail.label || expression,
      semanticExpression: detail.semanticExpression || detail.semantic?.expression || expression,
    };
  }

  if (sourceElement instanceof HTMLElement) {
    return ensureElementDeepLink(sourceElement, expression);
  }

  const currentHash = window.location.hash;
  if (currentHash) {
    return {
      href: `${window.location.pathname}${window.location.search}${currentHash}`,
      label: detail.deepLinkLabel || detail.label || expression || currentHash.slice(1),
      semanticExpression: detail.semanticExpression || detail.semantic?.expression || expression,
    };
  }

  return {
    href: `${window.location.pathname}${window.location.search}`,
    label: detail.deepLinkLabel || detail.label || expression || 'route',
    semanticExpression: detail.semanticExpression || detail.semantic?.expression || expression,
  };
}

function ensureElementDeepLink(element, fallbackLabel = '') {
  if (!(element instanceof HTMLElement)) {
    return { href: '', label: fallbackLabel, semanticExpression: fallbackLabel };
  }

  if (!element.id) {
    const seed = slugForDeepLink(
      fallbackLabel
      || element.dataset.spwSemanticExpression
      || element.dataset.spwFeature
      || element.textContent
      || 'fragment'
    );
    let id = seed;
    let index = 2;
    while (document.getElementById(id)) {
      id = `${seed}-${index}`;
      index += 1;
    }
    element.id = id;
  }

  const href = `${window.location.pathname}${window.location.search}#${element.id}`;
  const label = (
    element.dataset.spwDeepLinkLabel
    || element.getAttribute('aria-label')
    || element.querySelector?.('h1, h2, h3, h4, .frame-sigil, .page-kicker')?.textContent?.trim()
    || fallbackLabel
    || element.id
  );
  const semanticExpression = (
    element.dataset.spwSemanticExpression
    || element.dataset.spwFeature
    || element.dataset.spwKind
    || fallbackLabel
    || element.id
  );

  element.dataset.spwDeepLink = href;
  element.dataset.spwDeepLinkLabel = label;
  if (!element.dataset.spwSemanticExpression && semanticExpression) {
    element.dataset.spwSemanticExpression = semanticExpression;
  }

  return { href, label, semanticExpression };
}

function slugForDeepLink(value = '') {
  const slug = String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);
  return `spw-${slug || 'fragment'}`;
}

function announceCauldronStatus(message) {
  if (!message) return;
  document.querySelectorAll('[data-cauldron-status]').forEach((node) => {
    const target = node.matches('[data-cauldron-status-text]')
      ? node
      : node.querySelector?.('[data-cauldron-status-text]') || node;
    target.textContent = message;
  });
}

/* ==========================================================================
   Output Display
   ========================================================================== */

function readLiveExpressionOptions(mixed = false) {
  return {
    mixed,
    intent: readJoin(),
    lens: document.documentElement?.dataset?.spwActiveLensMode || '',
  };
}

function showOutput(htmlContent, signature = '') {
  const output = document.querySelector('[data-cauldron-output]');
  const textBox = document.querySelector('[data-cauldron-text]');
  if (output && textBox) {
    textBox.innerHTML = htmlContent;
    output.hidden = false;
    output.dataset.spwCauldronOutputState = 'fresh';
    renderLiveExpression(getCauldron(), readLiveExpressionOptions(true));
    setLastMixSignature(signature);
    pulseCauldronFeedback('mix');
  }
}

function hideOutput() {
  const output = document.querySelector('[data-cauldron-output]');
  if (output) {
    output.hidden = true;
    delete output.dataset.spwCauldronOutputState;
    renderLiveExpression(getCauldron(), readLiveExpressionOptions(false));
  }
  clearMixOutputState();
}

/* ==========================================================================
   Core State Management (richer ingredient model)
   ========================================================================== */

function syncIngredientAvailability() {
  const count = countPrimeableSources();
  document.documentElement.dataset.spwIngredientAvailability = count > 0 ? 'available' : 'scarce';
  document.documentElement.dataset.spwIngredientSourceCount = String(count);
}

/* The joiner is the choice: picking one rewrites the line. A page lens is
   picked on the page; the line only wears it as its [mode]. */
function setupCompositionLens() {
  const controls = document.getElementById('cauldron-composition-controls');
  if (!controls) return () => {};
  const change = () => {
    hideOutput();
    renderLiveExpression(getCauldron(), readLiveExpressionOptions(false));
    syncFloatingChip();
  };
  const unsubscribe = bus.on('frame:mode', change);
  controls.addEventListener('change', change);
  change();
  return () => { unsubscribe(); controls.removeEventListener('change', change); };
}

function readStoredCauldronVessel() {
  try {
    return normalizeCauldronVessel(localStorage.getItem(CAULDRON_VESSEL_KEY) || 'register');
  } catch {
    return 'register';
  }
}

function sitCauldronVessel(name, { persist = true } = {}) {
  const id = normalizeCauldronVessel(name);
  const spec = getCauldronVesselSpec(id);
  const root = document.documentElement;
  root.dataset.spwCauldronVessel = id;
  document.querySelectorAll('[data-spw-cauldron]').forEach((host) => {
    if (!(host instanceof HTMLElement)) return;
    host.dataset.spwCauldronVessel = id;
    host.setAttribute('data-spw-semantic-expression', spec.expression);
    applyCauldronState(host, { vessel: id });
    const kicker = host.querySelector('[data-cauldron-vessel-kicker], .site-footer__cauldron-kicker');
    if (kicker) kicker.textContent = spec.kicker;
    const expr = host.querySelector('[data-cauldron-vessel-expression]');
    if (expr) {
      expr.textContent = spec.expression;
      expr.setAttribute('data-spw-semantic-expression', spec.expression);
    }
  });
  document.querySelectorAll('[data-set-cauldron-vessel]').forEach((btn) => {
    const seated = btn.getAttribute('data-set-cauldron-vessel') === id;
    btn.setAttribute('aria-pressed', seated ? 'true' : 'false');
  });
  if (persist) {
    try {
      localStorage.setItem(CAULDRON_VESSEL_KEY, id);
    } catch {
      /* vessel memory is best-effort */
    }
  }
  bus.emit('cauldron:vessel', { vessel: id, expression: spec.expression });
}

function flashCauldronAction(button, state = 'active') {
  if (!(button instanceof HTMLElement)) return;
  button.dataset.spwCauldronActionState = state;
  window.setTimeout(() => {
    if (button.dataset.spwCauldronActionState === state) {
      delete button.dataset.spwCauldronActionState;
    }
  }, 240);
}

/**
 * Prune, and compost what was pruned.
 *
 * Pruning used to delete. In a garden, pruned material becomes mulch and
 * returns to the soil; here it vanished, so the one place the cauldron modelled
 * decomposition was the one place nothing was fed. Eighteen stores accumulate
 * and only this one shrinks, which made shrinking a pure loss.
 *
 * Composted ingredients now emit with the event, so their tokens can return to
 * the substrate at a reduced weight. A fragment that aged out still shaped what
 * the reader travelled through — the material is gone and the nutrients stay.
 */
function pruneStale(days = GARDEN_PRUNE_DAYS) {
  const ingredients = getCauldron();
  const cutoff = Date.now() - (days * 24 * 60 * 60 * 1000);
  const next = ingredients.filter(i => Number(i.capturedAt || 0) >= cutoff);
  if (next.length === ingredients.length) return ingredients; // nothing pruned
  const composted = ingredients.filter(i => Number(i.capturedAt || 0) < cutoff);
  saveCauldron(next);
  bus.emit('cauldron:gardened', {
    action: 'prune',
    pruned: composted.length,
    remaining: next.length,
    composted,
  });
  return next;
}

/** Simple "nourish" — touch the capturedAt of an ingredient to keep it alive in the garden */
function nourishIngredient(index) {
  const ingredients = getCauldron();
  if (index < 0 || index >= ingredients.length) return;
  ingredients[index] = { ...ingredients[index], capturedAt: Date.now() };
  saveCauldron(ingredients);
  bus.emit('cauldron:gardened', { action: 'nourish', index });
}

function saveCauldron(cauldron, options = {}) {
  const { recordUndo = true } = options;
  /* Resolved per save rather than read once at import: capacity is a stat that
     can be granted or reduced while the page is open, and the trim has to
     honour the value in effect at the moment of the save. */
  const trimmed = cauldron.slice(-cauldronCapacity());
  const serialized = JSON.stringify(trimmed);
  const existing = localStorage.getItem(CAULDRON_CONTRACT.storageKey);

  if (recordUndo && existing !== serialized) {
    pushUndoSnapshot(getCauldron());
  }

  localStorage.setItem(CAULDRON_CONTRACT.storageKey, serialized);
  broadcastCauldronSync();

  if (typeof navigator.vibrate === 'function') {
    try { navigator.vibrate(12); } catch {}
  }

  syncCauldronState();
  chargeEdges();
  bus.emit('cauldron:updated', {
    count: trimmed.length,
    items: trimmed,
  });
}

function undoCauldron() {
  const previous = popUndoSnapshot();
  if (!previous) {
    announceCauldronStatus('Nothing to undo yet.');
    return false;
  }

  saveCauldron(previous, { recordUndo: false });
  announceCauldronStatus('Put back the way it was.');
  bus.emit('cauldron:gardened', { action: 'undo', remaining: previous.length });
  return true;
}

function syncCauldronState() {
  const ingredients = getCauldron();
  const count = ingredients.length;

  if (shouldHideStaleMixOutput(ingredients)) {
    hideOutput();
  }

  const root = document.documentElement;

  const phase = computeCauldronPhase(ingredients);
  const availableSources = countPrimeableSources();
  syncIngredientAvailability();
  syncCollectedSourceMarks(ingredients);
  syncOperatorResonance(ingredients);
  syncDiscoverabilityCues(count, phase, availableSources);
  const vessel = readStoredCauldronVessel();
  applyCauldronState(root, { phase, count, vessel });
  syncCauldronHosts(ingredients, phase);

  if (count > 0) {
    const operators = [...new Set(ingredients.map(i => i.operator).filter(Boolean))];
    root.dataset.spwCauldronOperators = operators.join(' ');
  } else {
    delete root.dataset.spwCauldronOperators;
  }

  // Interaction semantics for buttons (existing + new gardening actions)
  const mixBtn = document.querySelector('[data-spw-cauldron-action="mix"]');
  const clearBtn = document.querySelector('[data-spw-cauldron-action="clear"]');
  if (mixBtn) mixBtn.disabled = count < 2;
  if (clearBtn) clearBtn.disabled = count === 0;
  document.querySelectorAll('[data-cauldron-status-text]').forEach((node) => {
    node.textContent = getCauldronStatusCopy(count, phase);
  });
  const mixOutput = document.querySelector('[data-cauldron-output]');
  renderLiveExpression(ingredients, readLiveExpressionOptions(Boolean(mixOutput && !mixOutput.hidden)));
  const lensControls = document.getElementById('cauldron-composition-controls');
  if (lensControls) lensControls.hidden = count < 2;
  document.querySelectorAll('[data-spw-cauldron]').forEach((host) => {
    host.dataset.spwCauldronHeld = count > 0 ? 'true' : 'false';
  });
  document.querySelectorAll('details.site-footer__more').forEach((details) => {
    if (details.dataset.spwFooterMoreBound !== 'true') {
      details.dataset.spwFooterMoreBound = 'true';
      details.addEventListener('toggle', () => {
        if (!details.open) details.dataset.spwFooterMoreUser = 'closed';
        else delete details.dataset.spwFooterMoreUser;
      });
    }
    if (count > 0 && details.dataset.spwFooterMoreUser !== 'closed') details.open = true;
  });
  document.querySelectorAll('[data-spw-cauldron-action="prune"], [data-spw-cauldron-action="nourish"], [data-spw-cauldron-action="plant"], [data-spw-cauldron-action="vision"], [data-spw-cauldron-action="copy"], [data-spw-cauldron-action="share"]')
    .forEach((button) => {
      const action = button.dataset.spwCauldronAction;
      if (action === 'plant' || action === 'vision') {
        button.disabled = count < 1;
      } else {
        button.disabled = count === 0;
      }
    });
  document.querySelectorAll('[data-spw-cauldron-action="undo"]').forEach((button) => {
    button.disabled = !canUndo();
  });

  sceneForm?.refresh(ingredients);
  renderIngredientsList(ingredients);
  renderCauldronMirrors(ingredients, phase);
  syncCauldronPanelCollapse(count);
  syncFloatingChip();
}

function syncCauldronHosts(ingredients, phase) {
  const count = ingredients.length;
  const operators = [...new Set(ingredients.map(i => i.operator).filter(Boolean))].join(' ');
  const hosts = document.querySelectorAll('[data-spw-cauldron]');
  syncGardenHealth(hosts, ingredients);
  hosts.forEach((host) => {
    applyCauldronState(host, { phase, count, vessel: host.dataset.spwCauldronVessel || readStoredCauldronVessel() });
    /* Spatial physics: the vessel is a charging container; sigils inside it
       express accumulation until cast (discharge) or checkpoint (reference). */
    host.dataset.spwOpDisposition = 'charge';
    host.dataset.spwHypermediaExtension = 'state output resume';
    if (operators) {
      host.dataset.spwCauldronOperators = operators;
    } else {
      delete host.dataset.spwCauldronOperators;
    }
  });
}

function renderCauldronMirrors(ingredients, phase) {
  const count = ingredients.length;
  const operators = [...new Set(ingredients.map(i => i.operator).filter(Boolean))].join(' ') || 'none';

  // Build compact temporal trace from ingredients that carry gesture history (the momentum we want visible)
  const traceParts = [];
  ingredients.forEach((ing) => {
    if (ing.gestureHistory) traceParts.push(ing.gestureHistory);
    else if (ing.primedBy) traceParts.push(ing.primedBy);
  });
  const compactTrace = traceParts.length ? traceParts.join(' · ') : (cauldronTrace.lastGesture || '');

  // Last gesture for the "what just happened" immediate signal
  const lastIng = ingredients[ingredients.length - 1];
  const lastGesture = lastIng
    ? (lastIng.gestureHistory || lastIng.primedBy || lastIng.chargeContext || cauldronTrace.lastGesture || 'direct attention')
    : (cauldronTrace.lastGesture || '—');

  document.querySelectorAll('[data-spw-cauldron-mirror]').forEach((mirror) => {
    applyCauldronState(mirror, { phase, count });
    const phaseEl = mirror.querySelector('[data-spw-mirror-label="phase"]');
    const countEl = mirror.querySelector('[data-spw-mirror-label="count"]');
    const operatorsEl = mirror.querySelector('[data-spw-mirror-label="operators"]');
    if (phaseEl) phaseEl.textContent = `phase: ${phase}`;
    if (countEl) countEl.textContent = `count: ${count}`;
    if (operatorsEl) operatorsEl.textContent = `operators: ${operators}`;

    // Numericity visibility in mirrors (keeps numbers + their quantifiers "in mind" for narration/video)
    const numerics = ingredients.filter(i => i.type === 'numerical' && i.quantifiers);
    if (numerics.length) {
      const numMeta = numerics.map(n => `${n.value}${n.unit ? '-' + n.unit : ''} → ${ (n.quantifiers || []).slice(0,2).join('/') }`).join(' · ');
      // Append to an existing or new mirror label if present; otherwise it stays in console/inspector
      const numEl = mirror.querySelector('[data-spw-mirror-label="numericity"]');
      if (numEl) numEl.textContent = `numericity: ${numMeta}`;
    }

    // New consequence labels for temporal momentum (home garden inspector + any other mirror)
    const lastGestureEl = mirror.querySelector('[data-spw-mirror-label="last-gesture"]');
    const traceEl = mirror.querySelector('[data-spw-mirror-label="trace"]');
    const trailEl = mirror.querySelector('[data-spw-mirror-label="trail"]');
    if (lastGestureEl) {
      lastGestureEl.textContent = summarizeSpw(lastGesture, 42);
      lastGestureEl.dataset.spwGestureProvenance = lastGesture;
    }
    if (traceEl) {
      traceEl.textContent = compactTrace ? `trace: ${summarizeSpw(compactTrace, 48)}` : '';
      if (compactTrace) traceEl.dataset.spwGestureTrace = compactTrace;
    }
    if (trailEl) {
      trailEl.textContent = cauldronTrace.lastPlantedTrail ? `trail: ${cauldronTrace.lastPlantedTrail}` : '';
      if (cauldronTrace.lastPlantedTrail) trailEl.dataset.spwSpellTrail = cauldronTrace.lastPlantedTrail;
    }

    // Show re-gather affordance only when there is actually something whose consequence can be traversed
    const reGather = mirror.querySelector('[data-spw-cauldron-action="re-gather"]');
    if (reGather) reGather.hidden = count === 0;
  });

  // Also update the dedicated home KERNEL ENTRY carried value (direct answer to "consequences visible with momentum")
  updateGardenCarriedDisplay(lastGesture, compactTrace);
}

function updateGardenCarriedDisplay(lastGesture, trace) {
  const carriedValue = document.querySelector('[data-spw-garden-carried-value]');
  if (!carriedValue) return;
  const surface = document.body?.dataset?.spwSurface;
  if (surface !== 'home') return;

  const display = lastGesture && lastGesture !== '—' ? lastGesture : (trace || '—');
  carriedValue.textContent = summarizeSpw(display, 36);
  carriedValue.dataset.spwLastCarried = display;
}

/** Every held thing as one card. What is kin stands together, in the order the clusters give. */
function renderHeldCards(ingredients) {
  return clusterIngredients(ingredients).groups
    .flatMap((group) => group.items)
    .map(({ ingredient, index }) => heldCard(ingredient, {
      index,
      phase: computeIngredientPhase(ingredient),
      uses: readUses(ingredient.expression || ''),
      tape: readTape(readEncounter(ingredient.operator || inferOperator(ingredient.expression || '') || ingredient.expression)),
    }))
    .join('');
}

function renderIngredientsList(ingredients) {
  const container = document.querySelector('[data-cauldron-ingredients]');
  if (!container) return;

  if (!ingredients.length) {
    container.innerHTML = '';
    delete container.dataset.lastSignature;
    return;
  }

  const signature = ingredients.map(i => `${i.expression}|${i.deepLink || ''}|${i.capturedAt || 0}`).join('~');
  const previousSignature = container.dataset.lastSignature || '';
  if (previousSignature === signature) return;
  const arrival = detectIngredientArrival(ingredients, previousSignature);
  container.dataset.lastSignature = signature;

  container.innerHTML = renderHeldCards(ingredients)
    + heldNext(ingredients, heldArt())
    + heldNextLine(ingredients, heldLines());

  if (arrival?.expression) {
    pulseNewIngredient(container, arrival.expression);
  }
}

const copyText = (text) => copyWithFallback(text).catch(() => ({ ok: false }));

/** Draws the held things again with what has been learned about them since. */
function redrawHeld() {
  const container = document.querySelector('[data-cauldron-ingredients]');
  if (!container) return;
  delete container.dataset.lastSignature;
  renderIngredientsList(getCauldron());
}

/** Opened over held things, the panel asks for the site's lists of pictures and of lines, and says what they know. */
function sayWhatIsHeld() {
  const held = getCauldron();
  const pictures = held.some((item) => item.payload?.image?.stem);
  const lines = held.some((item) => !item.payload?.image);
  if (pictures && !heldArt()) void askForArt().then((rows) => { if (rows) redrawHeld(); });
  if (lines && !heldLines()) void askForLines().then((known) => { if (known) redrawHeld(); });
}

/** Copied or sent: each line counts one more use, and its corner on this page says so. */
function noteUseOf(lines) {
  noteUse(...lines);
  chargeEdges();
}

/** [line], [caption] or [prompt]: one held picture, written for what it is wanted for. */
function handleHeldSnippet(e) {
  const button = e.target instanceof Element ? e.target.closest('[data-held-snippet]') : null;
  if (!button) return;
  e.preventDefault();
  const item = getCauldron()[Number(button.closest('[data-spw-cauldron-ingredient]')?.dataset.spwCauldronIngredient)];
  if (!item) return;
  const mode = button.dataset.heldSnippet;
  const text = heldSnippet(item, mode);
  void copyText(text).then(({ ok }) => {
    if (ok) noteUseOf([item.expression]);
    announceCauldronStatus(ok ? `Copied its ${mode}: ${text}` : text);
  });
}

/* ==========================================================================
   Public / Semi-public API
   ========================================================================== */

function onCapture(event) {
  const detail = event.detail || {};
  const expression = detail.expression || detail.semantic?.expression;
  if (!expression) return;

  const ingredients = getCauldron();
  const sourceElement = detail.element instanceof HTMLElement
    ? detail.element
    : (detail.target instanceof HTMLElement ? detail.target : null);
  const deepLinkState = resolveCaptureDeepLink(detail, sourceElement, expression);

  // Improve origin context for learning value (where this semantic came from)
  const origin = detail.origin
    || detail.context
    || (typeof document !== 'undefined' ? document.body?.dataset?.spwSurface : null)
    || '';

  const ingredient = {
    expression,
    label: detail.label || detail.rootLabel || expression,
    operator: detail.operator || inferOperator(expression),
    wonder: detail.wonder || detail.semantic?.wonder || '',
    context: detail.context || origin,
    origin: origin,                    // explicit origin for inspectability
    originLabel: detail.originLabel || detail.contextLabel || origin,
    capturedAt: Date.now(),
    // Primed containment alignment (additive): carries the brace charge context
    // so the cauldron can surface "local value gathered from a charged containment".
    primedBy: detail.primedBy || null,
    chargeContext: detail.chargeContext || null,
    // Deeper composition: preserve gesture history when a spell/capture feeds the cauldron
    // (supports re-hydration and prompt enrichment).
    gestureHistory: detail.gestureHistory || detail.gestureChain || null,
    sourceElement: detail.sourceElement || detail.key || null,
    deepLink: deepLinkState.href || null,
    deepLinkLabel: deepLinkState.label || null,
    semanticExpression: deepLinkState.semanticExpression || expression,
    // Sigil payload alignment: the node already carried scope/page/family/role/
    // topic/region and the shell it stood in. Capture kept only `origin`, so a
    // gathered fragment forgot everything about where it was except the surface
    // name. Recording it here makes the ingredient expressible in native Spw
    // (see toSpwExpression) and lets a cast spell honour where it came from.
    // A held picture keeps its key/stem (never a src); a selected component
    // variant keeps its expression. See interface/cauldron/image-ingredient.js.
    payload: enrichCapturePayload(detail.payload || readSigilPayload(sourceElement), sourceElement),
    hydration: detail.hydration || (sourceElement ? readSpwHydration(sourceElement) : null),
    // Filled below: the native-Spw rendering and whether it was read naively
    // (string alone) or integrated against the payload it was taken from.
    spwExpression: '',
    spwParse: 'naive',
  };
  const rendered = toSpwExpression(ingredient);
  ingredient.spwExpression = rendered.text;
  ingredient.spwParse = rendered.depth;

  // Numericity: if this capture is a number concept (from living-term on rhythm text etc.),
  // enrich it so the cauldron can derive responsive quantifiers automatically.
  if (isNumericalConcept(expression)) {
    const parsed = parseNumericalValue(expression);
    if (parsed) {
      ingredient.type = 'numerical';
      ingredient.value = parsed.value;
      ingredient.unit = parsed.unit;
      ingredient.quantifiers = deriveNumericityQuantifiers([ingredient]);
    }
  }

  recordGestureTrace(ingredient);

  const existingIndex = ingredients.findIndex(item => item.expression === expression);
  if (existingIndex >= 0) {
    ingredients[existingIndex] = {
      ...ingredients[existingIndex],
      ...Object.fromEntries(
        Object.entries(ingredient).filter(([, value]) => value !== '' && value != null)
      ),
      capturedAt: Date.now(),
    };
    saveCauldron(ingredients);
    const message = ingredient.primedBy
      ? `Held again, from ${ingredient.originLabel || 'a brace you charged'}: ${ingredient.label}.`
      : `Held again: ${ingredient.label}.`;
    announceCauldronStatus(message);
    bus.emit('cauldron:ingredient-refreshed', {
      expression,
      item: ingredients[existingIndex],
      index: existingIndex,
    });
    pulseCauldronFeedback('refresh', { expression });
    return;
  }

  ingredients.push(ingredient);
  saveCauldron(ingredients);
  const message = ingredient.primedBy
    ? `Put in from ${ingredient.originLabel || 'a brace you charged'}: ${ingredient.label}.`
    : `Put in: ${ingredient.label}.`;
  announceCauldronStatus(message);
  pulseCauldronFeedback('gather', { expression });
}

export function addIngredient(ingredient) {
  if (!ingredient?.expression) return;
  const ingredients = getCauldron();
  if (ingredients.some(i => i.expression === ingredient.expression)) return;

  const normalized = normalizeIngredient(ingredient);
  // Ensure origin is captured when manually added
  if (!normalized.origin && ingredient.context) {
    normalized.origin = ingredient.context;
    normalized.originLabel = ingredient.originLabel || ingredient.context;
  }

  ingredients.push(normalized);
  saveCauldron(ingredients);
}

export function removeIngredient(index) {
  const ingredients = getCauldron();
  if (index < 0 || index >= ingredients.length) return;

  ingredients.splice(index, 1);
  saveCauldron(ingredients);
}

export function getIngredients() {
  return getCauldron();
}

/**
 * Mixing as a learning instrument.
 *
 * The goal is to help the learner develop accurate familiarity with the
 * *specific* semantic forces and expressions that were gathered, rather than
 * treating the resulting mnemonic as inherently valuable or generalizable.
 */
export function mixIngredients() {
  const ingredients = getCauldron();
  if (ingredients.length < 2) {
    return '<p class="cauldron-words">Hold two things first.</p>';
  }

  const expressions = ingredients.map(i => i.expression);
  const operators = [...new Set(ingredients.map(i => i.operator).filter(Boolean))];

  // Functional application support: return structured data for programmatic use (spells, agents, beats)
  const functionalMix = {
    ingredients: ingredients.map(i => ({ ...i })),
    operators,
    expressions,
    composition: {
      intent: readJoin(),
      lens: document.documentElement.dataset.spwActiveLensMode || '',
      group: document.documentElement.dataset.spwActiveLensGroup || '',
      impact: document.documentElement.dataset.spwActiveLensImpact || '',
      page: location.pathname,
    },
    // Brace/physics context for enhanced emergence (reads current site state for "physics" of the cast)
    braceContext: document.documentElement?.dataset?.spwActiveBraceForm || 'brace',
    physicsContext: {
      rhythmTempo: getComputedStyle(document.documentElement).getPropertyValue('--spw-site-rhythm-tempo').trim() || '1',
      climate: document.documentElement?.dataset?.spwDevelopmentalClimate || 'neutral',
    },
  };

  const prompt = `${composeLensPrompt(ingredients.map((i) => i.label), functionalMix.composition)}.`;
  const html = `<p class="cauldron-words">${escapeHtml(prompt)}</p>`;

  // Return both human HTML and functional data for spells/agents/beats
  return { html, functional: functionalMix };
}

export const refreshCauldronState = guardCall(syncCauldronState, 'cauldron:refresh');

export function clearCauldron() {
  // Undo can bring it all back, so the snapshot this save takes is kept.
  saveCauldron([]);
  bus.emit('cauldron:cleared', { count: 0 });
}

/* Backwards-compatible alias for the mounting code in site.js */
export const initCompositionSpell = initCauldron;

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'cauldron',
  mount: () => initCauldron(),
  refresh: refreshCauldronState,
  describes: 'cauldron[gather|mix|garden] force[operator] emergence[composition]',
  timingArc: 'enhance-collectible',
  timingChunk: 'idle-collectible',
  effectScope: ['root-state', 'floating-chrome', 'storage', 'bus'],
});

export const spwModule = SPW_MODULE_EXPORT;

/* Public helpers for runtime mirrors, design labs, and inline instrumentation */
export {
  CAULDRON_CONTRACT,
  computeCauldronPhase,
  computeIngredientPhase,
  pruneStale,
  nourishIngredient,
  getCauldron as getCauldronIngredients,
  sitCauldronVessel,
};

/**
 * Capture current observation beat/artifact as a cauldron ingredient (Phase 3 QA integration).
 * Wires beats directly into spell/cauldron architecture.
 */
export async function captureBeatAsIngredient() {
  try {
    const mod = await import('/public/js/runtime/diagnostics/observation-beats.js');
    const artifact = mod.captureCurrentBeatArtifact({ source: 'cauldron-capture' });
    if (artifact) {
      const ingredients = getCauldron();
      ingredients.push(normalizeIngredient({
        expression: `beat[qa]{${artifact.id || 'current'}}`,
        label: `Observation beat ${artifact.id?.slice(-6) || ''}`,
        operator: '#>',
        wonder: 'trace',
        capturedAt: Date.now(),
        origin: 'qa-beat',
        context: artifact.mode,
        beatArtifact: artifact,  // full functional payload
      }));
      // saveCauldron trims to cauldronCapacity(), records undo like onCapture,
      // and emits cauldron:updated itself.
      saveCauldron(ingredients);
      return artifact;
    }
  } catch (e) {
    console.warn('[cauldron] beat capture failed', e);
  }
  return null;
}
