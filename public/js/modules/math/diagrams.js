/**
 * modules/math/diagrams.js
 * --------------------------------------------------------------------------
 * Lightweight page-scoped interactivity for the math field-guide routes.
 * It reads a lab's controls, writes its values and its status sentence, and asks
 * plates.js for the drawing. The page already carries each drawing at rest.
 * --------------------------------------------------------------------------
 */

import {
  VOICES, choose, curve, drawPlate, flowAt, growth, slopeAt, stepGrowth, surface, traceFlow,
} from '/public/js/modules/math/plates.js';

function safeQuery(selector, root = document) {
  try {
    return root.querySelector(selector);
  } catch {
    return null;
  }
}

function safeQueryAll(selector, root = document) {
  try {
    return [...root.querySelectorAll(selector)];
  } catch {
    return [];
  }
}

/** Draw a lab's plate again, keeping the title and description its page gave it. */
function redraw(svg, plate, state) {
  const named = [...svg.children].filter((node) => node.localName === 'title' || node.localName === 'desc');
  svg.innerHTML = drawPlate(plate, state);
  svg.prepend(...named);
}

/** For a drawing whose meaning changes with its state: say so in its name too. */
function rename(svg, title, description) {
  const titleNode = safeQuery('title', svg);
  const descriptionNode = safeQuery('desc', svg);
  if (titleNode) titleNode.textContent = title;
  if (descriptionNode) descriptionNode.textContent = description;
}

/** Write each value everywhere the lab names it: beside its control and in the readout. */
function show(root, values) {
  for (const [name, value] of Object.entries(values)) {
    const text = typeof value === 'number' ? formatNumber(value) : value;
    safeQueryAll(`[data-output="${name}"]`, root).forEach((node) => { node.textContent = text; });
  }
}

/**
 * setMeasuredValue
 * Helper to update a status or value element with a % measure.
 * Aligns with .spw operator-site-projection for the % operator (subjective vs objective).
 * Sets data-spw-measure-kind, data-spw-measure-source, and data-spw-measure-scale
 * so the value participates in the queryable attention field and design catalog.
 */
function setMeasuredValue(el, valueText, opts = {}) {
  if (!el) return;
  const { kind = 'objective', source = '', scale = '', unit = '' } = opts;
  el.textContent = valueText;
  el.setAttribute('data-spw-measure-kind', kind);
  if (source) el.setAttribute('data-spw-measure-source', source);
  if (scale) el.setAttribute('data-spw-measure-scale', scale);
  if (unit) el.setAttribute('data-spw-measure-unit', unit);
  el.setAttribute('data-spw-measure', 'true'); // for general queryability per measurement-contract
  // Future / phase integration: when a measurement update should be treated as a deliberate
  // expressive "phase" or layout trope (e.g. inside an active frame during climate/author change),
  // callers or a wrapper can call markLayoutTrope(el, 'phase-transition' or 'fidget-parameter')
  // from instrumentation.js. This makes dynamic % measures first-class participants in the
  // layout + interactivity audit and the "fidget toys for game devs / magic manuscript" vision.
  // Future: emit via bus when in scope, e.g. bus.emit('spw:value-updated', { kind, source, value: valueText })
}

function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

function isPrime(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i += 1) {
    if (n % i === 0) return false;
  }
  return true;
}

function formatNumber(value, digits = 2) {
  return Number(value).toFixed(digits).replace(/\.?0+$/, '');
}

function setNextRoute(root, href, label, reason) {
  const link = safeQuery('[data-role="next"]', root);
  const why = safeQuery('[data-role="next-reason"]', root);
  if (link) {
    link.setAttribute('href', href);
    link.textContent = label;
    link.setAttribute('data-spw-consequence', 'entry');
  }
  if (why) why.textContent = reason;
  const host = link?.closest?.('[data-spw-semantic-expression]')
    || why?.closest?.('[data-spw-semantic-expression]')
    || safeQuery('[data-spw-semantic-expression]', root);
  const expression = host?.getAttribute('data-spw-semantic-expression') || '';
  if (host) {
    host.setAttribute('data-spw-projection', 'channel');
    host.setAttribute('data-spw-channel', 'live');
  }
  const detail = { href, label, reason, expression };
  // The document event is enough: expression-resonance owns this document-local
  // residue. Mirroring it to the bus would process the same change twice and
  // suggest that a temporary lab choice should travel between routes.
  (host || root).dispatchEvent(new CustomEvent('spw:expression-channel', { bubbles: true, detail }));
}

function initModClock(root) {
  const modulusInput = safeQuery('[data-control="modulus"]', root);
  const multiplierInput = safeQuery('[data-control="multiplier"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!modulusInput || !multiplierInput || !svg || !status) return;

  function render() {
    const modulus = Math.max(5, Number.parseInt(modulusInput.value, 10) || 12);
    modulusInput.value = String(modulus);

    multiplierInput.max = String(Math.max(2, modulus - 1));
    let multiplier = Number.parseInt(multiplierInput.value, 10) || 5;
    if (multiplier >= modulus) {
      multiplier = modulus - 1;
      multiplierInput.value = String(multiplier);
    }
    multiplier = Math.max(2, multiplier);

    show(root, { modulus, multiplier });
    redraw(svg, 'mod-clock', { modulus, multiplier });

    const divisor = gcd(modulus, multiplier);
    if (divisor === 1) {
      status.textContent = isPrime(modulus)
        ? `Every mark moves, but nothing collapses: multiplication by ${multiplier} simply permutes the residues mod ${modulus}. Because ${modulus} is prime, the nonzero residues keep a clean inverse structure as well.`
        : `Every mark still moves to its own destination because gcd(${multiplier}, ${modulus}) = 1, but mod ${modulus} is composite overall. The picture stays orderly here without gaining the full field behavior that prime moduli support.`;
      return;
    }

    status.textContent = `Some marks now collapse into the same sectors because gcd(${multiplier}, ${modulus}) = ${divisor}. That overlap is divisibility made visible: the motion is still there, but shared factors keep different residues from staying distinct.`;
  }

  modulusInput.addEventListener('input', render);
  multiplierInput.addEventListener('input', render);
  render();
}

function initCategorySquare(root) {
  const buttons = safeQueryAll('[data-category-path]', root);
  const status = safeQuery('[data-role="status"]', root);
  const segments = safeQueryAll('[data-segment]', root);
  if (!buttons.length || !status || !segments.length) return;

  const states = {
    upper: 'Follow the top path first: one local change feeds the next. Category theory remembers that this whole walk can be treated as a single composite move.',
    lower: 'Follow the side path first: the intermediate object changes, but the promised destination should still agree with the other route.',
    both: 'The real invariant is the end result. A commuting square is satisfying because two different journeys are identified as one dependable composite effect.',
  };

  function setState(nextState) {
    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.categoryPath === nextState));
    });

    segments.forEach((segment) => {
      const kind = segment.dataset.segment;
      const isActive =
        nextState === 'both'
        || (nextState === 'upper' && kind === 'upper')
        || (nextState === 'lower' && kind === 'lower');
      segment.dataset.segmentState = isActive ? 'active' : 'muted';
    });

    status.textContent = states[nextState] || states.both;
  }

  buttons.forEach((button) => {
    button.addEventListener('click', () => setState(button.dataset.categoryPath || 'both'));
  });

  setState('both');
}

function initTrigUnitCircle(root) {
  const angleInput = safeQuery('[data-control="angle"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!angleInput || !svg || !status) return;

  function quadrantName(angle) {
    if (angle === 0 || angle === 90 || angle === 180 || angle === 270) return 'axis';
    if (angle > 0 && angle < 90) return 'quadrant I';
    if (angle > 90 && angle < 180) return 'quadrant II';
    if (angle > 180 && angle < 270) return 'quadrant III';
    return 'quadrant IV';
  }

  function render() {
    const angleDegrees = ((Number.parseInt(angleInput.value, 10) || 0) % 360 + 360) % 360;
    const angleRadians = (angleDegrees * Math.PI) / 180;
    const x = Math.cos(angleRadians);
    const y = Math.sin(angleRadians);

    show(root, {
      angleDegrees,
      angleRadians: formatNumber(angleRadians, 3),
      cosine: x,
      sine: y,
      tangent: Math.abs(x) < 0.0001 ? 'undefined' : formatNumber(y / x, 3),
      identity: formatNumber((x * x) + (y * y), 4),
    });
    redraw(svg, 'trig-unit-circle', { degrees: angleDegrees });

    status.textContent = `${angleDegrees}° sits in ${quadrantName(angleDegrees)}. The radius stays length 1, while sine and cosine behave like reusable coordinate handles for the same rotation.`;
  }

  angleInput.addEventListener('input', render);
  render();
}

function initCalculusRelationships(root) {
  const xInput = safeQuery('[data-control="position"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!xInput || !svg || !status) return;

  function render() {
    const x = Number.parseFloat(xInput.value) || 0;
    const slope = curve.slope(x);
    const area = curve.area(x);

    show(root, { position: x, height: curve.height(x), slope, area });
    redraw(svg, 'calculus-relationships', { x });

    setMeasuredValue(status, `At x = ${formatNumber(x, 2)}, the derivative is the local slope ${formatNumber(slope, 2)} while the integral tracks accumulated area ${formatNumber(area, 2)} from the left boundary. Calculus becomes readable when rate and accumulation stay on the same picture.`, {
      kind: 'objective',
      source: 'calculus-rate-area',
      scale: 'local',
      unit: 'rate / area'
    });
  }

  xInput.addEventListener('input', render);
  render();
}

function initIntegrationByParts(root) {
  const upperInput = safeQuery('[data-control="upperBound"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!upperInput || !svg || !status) return;

  function render() {
    const a = Number.parseFloat(upperInput.value) || 4;
    const triangleArea = 0.5 * a * a;
    const boundaryTerm = a * a;

    show(root, { upperBound: a, triangleArea, boundaryTerm });
    redraw(svg, 'integration-by-parts', { a });

    status.textContent = `Integration by parts is the product rule run backward. Here the boundary term is the full square area ${formatNumber(boundaryTerm, 2)}, and the swapped integral is the matching triangle, so the original integral must be half the square: ${formatNumber(triangleArea, 2)}.`;
  }

  upperInput.addEventListener('input', render);
  render();
}

function initPartialDerivatives(root) {
  const xInput = safeQuery('[data-control="surfaceX"]', root);
  const yInput = safeQuery('[data-control="surfaceY"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!xInput || !yInput || !svg || !status) return;

  function render() {
    const x = Number.parseFloat(xInput.value) || 0;
    const y = Number.parseFloat(yInput.value) || 0;
    const z = surface.height(x, y);
    const fx = surface.alongX(x, y);
    const fy = surface.alongY(x, y);

    show(root, { surfaceX: x, surfaceY: y, surfaceHeight: z, partialX: fx, partialY: fy });
    redraw(svg, 'partial-derivatives', { x, y });

    setMeasuredValue(status, `At (${formatNumber(x, 2)}, ${formatNumber(y, 2)}), ∂f/∂x = ${formatNumber(fx, 2)} measures slope if y stays fixed, while ∂f/∂y = ${formatNumber(fy, 2)} measures slope if x stays fixed. Partial derivatives are slice-specific rates, not competing truths.`, {
      kind: 'objective',
      source: 'partial-derivative-calc',
      scale: 'local-slope',
      unit: 'rate'
    });
    const ax = Math.abs(fx);
    const ay = Math.abs(fy);
    if (ax < 0.35 && ay < 0.35) {
      setNextRoute(root, '/topics/math/vector-calculus/#vector-field-lab', 'vector field lab', 'Both slices are quiet — a local critical region. Follow the field, not a single slope.');
    } else if (ax > 2 * ay || ay > 2 * ax) {
      setNextRoute(root, '/topics/math/combinatorics/#combinatorics-lab', 'combinatorics lab', 'One axis dominates, like a right-heavy path count. Discrete preference is the combinatoric twin of a gradient.');
    } else {
      setNextRoute(root, '/about/#boonhonk-register', 'boonhonk mix', 'The slices are in harmony — two voices loud together. A pair, not a single currency.');
    }
  }

  xInput.addEventListener('input', render);
  yInput.addEventListener('input', render);
  render();
}

function initDiffEqSlopeField(root) {
  const y0Input = safeQuery('[data-control="initialY"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!y0Input || !svg || !status) return;

  function render() {
    const y0 = Number.parseFloat(y0Input.value) || 0;
    const slope0 = slopeAt(0, y0);

    show(root, { initialY: y0, initialSlope: slope0, constant: y0 + 1 });
    redraw(svg, 'diff-eq-slope-field', { y0 });

    status.textContent = `The slope field shows the local direction before you solve the equation. The initial condition y(0) = ${formatNumber(y0, 2)} selects one solution curve, and the starting slope is ${formatNumber(slope0, 2)}. Differential equations become friendlier when field, condition, and family stay visible at once.`;
  }

  y0Input.addEventListener('input', render);
  render();
}

function initVectorFieldLab(root) {
  const fieldTypeSelect = safeQuery('[data-control="field-type"]', root);
  const pxInput = safeQuery('[data-control="probe-x"]', root);
  const pyInput = safeQuery('[data-control="probe-y"]', root);
  const hInput = safeQuery('[data-control="step-size"]', root);
  const stepsInput = safeQuery('[data-control="euler-steps"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!svg || !status) return;

  const typeLabels = { vortex: 'Vortex (Stir)', source: 'Source (Spring)', sink: 'Sink (Drain)', saddle: 'Saddle (Pass)' };

  function render() {
    const type = fieldTypeSelect ? fieldTypeSelect.value : 'vortex';
    const px = pxInput ? Number.parseFloat(pxInput.value) : 1.0;
    const py = pyInput ? Number.parseFloat(pyInput.value) : 1.0;
    const h = hInput ? Number.parseFloat(hInput.value) : 0.05;
    const steps = stepsInput ? Number.parseInt(stepsInput.value, 10) : 40;
    const probeField = flowAt(type, px, py);
    const state = { type, x: px, y: py, h, steps };

    show(root, {
      'field-type': typeLabels[type] || type,
      'probe-x': px,
      'probe-y': py,
      'step-size': formatNumber(h, 3),
      'euler-steps': steps,
      'flow-x': probeField.dx,
      'flow-y': probeField.dy,
      divergence: formatNumber(probeField.div, 1),
      curl: formatNumber(probeField.curl, 1),
      trace: traceFlow(state).length - 1,
    });
    redraw(svg, 'vector-field-lab', state);

    const descMetaphors = {
      vortex: `Pure rotational flow (curl = 2.0, divergence = 0). Like stirring soup, a dust devil in RPG world building, or angular momentum in game physics.`,
      source: `Pure outward flow (divergence = 2.0, curl = 0). Like a spring bubbling water, a magical mana portal spawning monsters, or heat radiating from a burner.`,
      sink: `Pure inward flow (divergence = -2.0, curl = 0). Like a sink drain, a gravity well, or a localized threat/danger gradient pulling characters in.`,
      saddle: `Saddle flow (divergence = 0, curl = 0). Air passing over a mountain ridge, showing hyperbolic trade paths and unstable routing seams.`
    };
    status.textContent = `Field type is ${typeLabels[type]}. At (${formatNumber(px, 2)}, ${formatNumber(py, 2)}), the flow vector is (${formatNumber(probeField.dx, 2)}, ${formatNumber(probeField.dy, 2)}). ${descMetaphors[type]} Euler stepping uses local flow vectors to trace a path step-by-step.`;
    if (type === 'saddle') {
      setNextRoute(root, '/topics/math/combinatorics/#combinatorics-lab', 'path count lab', 'A saddle is two pressures at once. Count the discrete paths before you pick a trade.');
    } else if (type === 'source' || type === 'sink') {
      setNextRoute(root, '/topics/math/calculus/#multivariable-shape', 'partial derivatives', 'Inward or outward flow is a gradient with a sign. Read the slices.');
    } else {
      setNextRoute(root, '/about/#boonhonk-register', 'boonhonk register', 'Rotation keeps every voice in play — a mix, not a single ticker.');
    }
  }

  if (fieldTypeSelect) fieldTypeSelect.addEventListener('change', render);
  [pxInput, pyInput, hInput, stepsInput].forEach((input) => input?.addEventListener('input', render));
  render();
}

function initNumericalSteppingLab(root) {
  const hInput = safeQuery('[data-control="step-size"]', root);
  const y0Input = safeQuery('[data-control="initial-y"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!svg || !status) return;

  function render() {
    const h = hInput ? Number.parseFloat(hInput.value) : 0.5;
    const y0 = y0Input ? Number.parseFloat(y0Input.value) : 0.5;
    const { steps, diverged } = stepGrowth({ h, y0 });
    const finalExact = growth(6, y0);
    const finalEuler = diverged ? NaN : steps[steps.length - 1][1];
    const finalError = diverged ? Infinity : Math.abs(finalEuler - finalExact);

    show(root, {
      'step-size': h,
      'initial-y': y0,
      'exact-end': formatNumber(finalExact, 3),
      'euler-end': diverged ? 'diverged, unstable step' : formatNumber(finalEuler, 3),
      'final-error': diverged ? 'h > 2.0 causes growth' : formatNumber(finalError, 4),
    });
    redraw(svg, 'numerical-stepping-lab', { h, y0 });

    let statusMsg = '';
    if (isNaN(finalEuler)) {
      statusMsg = `DIVERGENCE! Step size h = ${formatNumber(h, 2)} is too coarse (h > 2.0 near carrying capacity), causing the Euler approximation to overshoot stable limits and explode. This is why numerical stability analysis is practiced.`;
    } else if (h > 1.0) {
      statusMsg = `Step size h = ${formatNumber(h, 2)} is stable but causes oscillations: the Euler path overshoots the carrying capacity K = 4 before converging. This mimics game loop jitter or temperature overshoot in a stove burner.`;
    } else {
      statusMsg = `Step size h = ${formatNumber(h, 2)} is small, producing a smooth monotonic approximation that tracks the exact logistic S-curve closely. Truncation error at t=6 is ${formatNumber(finalError, 4)}.`;
    }
    status.textContent = statusMsg;
  }

  if (hInput) hInput.addEventListener('input', render);
  if (y0Input) y0Input.addEventListener('input', render);
  render();
}

function initLatticePaths(root) {
  const rightInput = safeQuery('[data-control="rightSteps"]', root);
  const upInput = safeQuery('[data-control="upSteps"]', root);
  const countOutput = safeQuery('[data-output="pathCount"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!rightInput || !upInput || !svg || !status) return;

  function render() {
    const right = Math.max(1, Math.min(6, Number.parseInt(rightInput.value, 10) || 3));
    const up = Math.max(1, Math.min(6, Number.parseInt(upInput.value, 10) || 3));
    rightInput.value = String(right);
    upInput.value = String(up);

    const count = choose(right + up, right);
    show(root, { rightSteps: right, upSteps: up, pathCount: count, choice: `C(${right + up}, ${right}) = ${count}` });
    if (countOutput) {
      setMeasuredValue(countOutput, String(count), {
        kind: 'objective',
        source: 'lattice-path-count',
        scale: 'count',
      });
    }
    redraw(svg, 'lattice-paths', { right, up });
    rename(
      svg,
      `Lattice path count: ${count} monotone paths`,
      `A ${right}-by-${up} grid with two highlighted monotone paths from southwest to northeast. The total is the binomial coefficient C(${right + up}, ${right}) = ${count}.`,
    );

    const phrase = `paths[grid]{east.${right}.north.${up}}`;
    if (right === up) {
      status.textContent = `${phrase} — ${count} possible orders of the steps. Only two paths are drawn. Predict the count after adding one east step, then try it.`;
      setNextRoute(root, '#cue-orders', 'Count the cue-card orders', 'Compare repeated step types with distinct cue cards: state what can repeat before you count.');
    } else if (count > 70) {
      status.textContent = `${phrase} — ${count} paths. The total is larger than the two examples drawn. Record the inputs and compare with a smaller grid you can list.`;
      setNextRoute(root, '/topics/math/complexity/', 'The cost of listing every option', 'Counting possibilities and generating every possibility require different amounts of work.');
    } else {
      status.textContent = `${phrase} — ${count} possible orders of the steps. Swap the east and north values: predict whether the total changes.`;
      setNextRoute(root, '#cue-orders', 'List a small set of orders', 'A small complete list helps reveal which arrangements your rule treats as different.');
    }
  }

  rightInput.addEventListener('input', render);
  upInput.addEventListener('input', render);
  render();
}

function initBoonhonkCount(root) {
  const firstInput = safeQuery('[data-control="firstVoice"]', root);
  const secondInput = safeQuery('[data-control="secondVoice"]', root);
  const svg = safeQuery('svg', root);
  const status = safeQuery('[data-role="status"]', root);
  if (!firstInput || !secondInput || !svg || !status) return;

  const voice = (id) => ({ id, label: id, gloss: VOICES[id].gloss });

  function render() {
    const firstId = VOICES[firstInput.value] ? firstInput.value : 'boon';
    const secondId = VOICES[secondInput.value] ? secondInput.value : 'honk';
    firstInput.value = firstId;
    secondInput.value = secondId;

    const first = voice(firstId);
    const second = voice(secondId);
    const unary = firstId === secondId;

    show(root, {
      firstVoice: first.label,
      secondVoice: second.label,
      sceneKind: unary ? 'unary (5)' : 'ordered pair (20)',
      expression: unary ? `${first.label}[${first.gloss}]` : `${first.label}[${second.label}]{${first.gloss}.${second.gloss}}`,
    });
    redraw(svg, 'boonhonk-count', { first: firstId, second: secondId });
    rename(
      svg,
      unary ? `Boonhonk unary: ${first.label}` : `Boonhonk ordered pair: ${first.label} then ${second.label}`,
      unary
        ? `Five possible unary scenes. ${first.label} is selected twice as one close.`
        : `Five voices on a field. ${first.label} followed by ${second.label} is one of twenty ordered pairs.`,
    );

    if (unary) {
      status.textContent = `Selected: ${first.label} → ${second.label} (${first.gloss}). One of 5 matching selections, shown here as a single held voice. Choose a different second voice to make an ordered pair.`;
      setNextRoute(root, '/play/#tiny-show-rehearsal', 'Give the held voice a duration', 'Write when the action begins and ends so another person can perform your choice.');
    } else {
      status.textContent = `Selected: ${first.label} → ${second.label} (${first.gloss} → ${second.gloss}), one of 20 selections with different voices. Reverse the order: the selected scene changes, but the total remains 20.`;
      setNextRoute(root, '/play/#tiny-show-rehearsal', 'Rehearse both orders', 'Keep the actions fixed and change only their order. Record what the change suggests to a performer.');
    }
  }

  firstInput.addEventListener('change', render);
  secondInput.addEventListener('change', render);
  render();
}

function init() {
  safeQueryAll('[data-math-visual="mod-clock"]').forEach(initModClock);
  safeQueryAll('[data-math-visual="commuting-square"]').forEach(initCategorySquare);
  safeQueryAll('[data-math-visual="trig-unit-circle"]').forEach(initTrigUnitCircle);
  safeQueryAll('[data-math-visual="calculus-relationships"]').forEach(initCalculusRelationships);
  safeQueryAll('[data-math-visual="integration-by-parts"]').forEach(initIntegrationByParts);
  safeQueryAll('[data-math-visual="partial-derivatives"]').forEach(initPartialDerivatives);
  safeQueryAll('[data-math-visual="diff-eq-slope-field"]').forEach(initDiffEqSlopeField);
  safeQueryAll('[data-math-visual="vector-field-lab"]').forEach(initVectorFieldLab);
  safeQueryAll('[data-math-visual="numerical-stepping-lab"]').forEach(initNumericalSteppingLab);
  safeQueryAll('[data-math-visual="lattice-paths"]').forEach(initLatticePaths);
  safeQueryAll('[data-math-visual="boonhonk-count"]').forEach(initBoonhonkCount);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
