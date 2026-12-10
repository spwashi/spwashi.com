/**
 * A handle for a feeling.
 *
 * Four choices fill the four slots of one Spw expression, and the same
 * choices precipitate into two other forms a person can use the same day:
 *
 *   subject     the state, in the smallest honest word
 *   [mode]      the practice: notice, name, hold, share, practice, rest
 *   {direction} where it is heading, when there is a word for that
 *   <projection> who it is for
 *
 *   ?overloaded[notice]{steady}<myself>          the handle
 *   "Note to self: I am noticing that I feel…"   a line to say
 *   steady-one-walk                               a name to type
 *
 * The prefix is the practice, in the operator canon: ? opens curiosity,
 * = pins a name, ~ holds a possibility open, @ situates a viewpoint,
 * ! commits a visible move, . settles to ground.
 *
 * The name is the third form because a person types the names they choose
 * for years: a branch, a folder, a package. A name can be an affirmation.
 *
 * A practitioner can hand someone their own words in the address:
 * /care/?states=the star,the tower&toward=rest replaces the first and third
 * rows, so a tarot reader's cards or a coach's terms fill the same slots.
 *
 * Nothing leaves the page. A handle is stored only when the person keeps it,
 * and then in this browser's cauldron, where kept handles read as an arc.
 * The form is readable with scripts off; this module keeps the outputs in
 * step with it.
 */

// Workbench relation: mutation, via the kernel. Each practice keys a kernel type to the sentence it says.
export const CARE_PRACTICES = Object.freeze({
  notice: { prefix: '?', operator: 'wonder', say: (state) => `I am noticing that I feel ${state}.` },
  name: { prefix: '=', operator: 'binding', say: (state) => `The closest word I have is ${state}.` },
  hold: { prefix: '~', operator: 'potential', say: (state) => `I feel ${state}, and I am not fixing it yet.` },
  share: { prefix: '@', operator: 'perspective', say: (state) => `I feel ${state}. I would like you to hear it before we solve anything.` },
  practice: { prefix: '!', operator: 'action', say: (state, step) => `I feel ${state}. One small thing I will try: ${step || 'one small step'}.` },
  rest: { prefix: '.', operator: 'ground', say: (state) => `I feel ${state}. I am stopping here for now.` },
});

export const CARE_WITNESSES = Object.freeze({
  myself: 'Note to self:',
  friend: 'Can I tell you something?',
  group: 'Checking in:',
  professional: 'Something to bring to our next session:',
});

const clean = (value = '', max = 48) => String(value).replace(/\s+/g, ' ').trim().slice(0, max);

/** A word as an expression part: lower case, joined by underscores. */
export function handlePart(value = '') {
  return clean(value).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

/** A word as a name to type: lower case, joined by hyphens. */
export function namePart(value = '') {
  return clean(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * @param {{ state?: string, practice?: string, toward?: string, witness?: string, step?: string }} choice
 */
export function composeCareHandle(choice = {}) {
  const practiceId = CARE_PRACTICES[choice.practice] ? choice.practice : 'notice';
  const practice = CARE_PRACTICES[practiceId];
  const witnessId = CARE_WITNESSES[choice.witness] ? choice.witness : 'myself';
  const state = clean(choice.state) || 'not sure yet';
  const toward = clean(choice.toward);
  const step = clean(choice.step, 80).replace(/[.!?]+$/, '');

  const subject = handlePart(state) || 'not_sure_yet';
  const direction = handlePart(toward);
  const expression = `${practice.prefix}${subject}[${practiceId}]${direction ? `{${direction}}` : ''}<${witnessId}>`;

  const sentence = [
    CARE_WITNESSES[witnessId],
    practice.say(state, step),
    toward ? `I am heading toward ${toward}.` : '',
  ].filter(Boolean).join(' ');

  const name = [namePart(toward || state), namePart(step) || practiceId].filter(Boolean).join('-').slice(0, 48).replace(/-+$/, '');

  return { prefix: practice.prefix, operator: practice.operator, practice: practiceId, witness: witnessId, expression, sentence, name };
}

export const CARE_ORIGIN = 'care-handle';
const DECK_SIZE = 9;

/**
 * Words a link brings: ?states=a,b&toward=c. Cleaned, de-duplicated, capped.
 * @param {string} search
 */
export function readCareDeck(search = '') {
  const params = new URLSearchParams(search);
  const list = (key) => [...new Set(String(params.get(key) || '').split(',').map((w) => clean(w)).filter(Boolean))].slice(0, DECK_SIZE);
  return { states: list('states'), toward: list('toward') };
}

/**
 * The handles a person kept here, oldest first: the arc so far.
 * @param {Array<{ expression?: string, origin?: string, capturedAt?: number }>} ingredients
 */
export function careArc(ingredients = []) {
  return ingredients
    .filter((item) => item?.origin === CARE_ORIGIN && item.expression)
    .sort((a, b) => (a.capturedAt || 0) - (b.capturedAt || 0))
    .map((item) => item.expression);
}

function fillChoices(fieldset, name, words, { keepEmpty = false } = {}) {
  const box = fieldset?.querySelector('.care-handle__choices');
  const sample = box?.querySelector('.care-handle__choice');
  if (!box || !sample || !words.length) return false;
  const empty = keepEmpty ? box.querySelector('input[value=""]')?.closest('.care-handle__choice') : null;
  box.replaceChildren(...(empty ? [empty] : []), ...words.map((word, i) => {
    const label = sample.cloneNode(true);
    const input = label.querySelector('input');
    input.name = name;
    input.value = word;
    input.checked = !empty && i === 0;
    label.querySelector('span').textContent = word;
    return label;
  }));
  return true;
}

function readChoice(form) {
  const data = new FormData(form);
  const pick = (group) => clean(data.get(`${group}-own`)) || clean(data.get(group));
  return {
    state: pick('care-state'),
    toward: pick('care-toward'),
    practice: clean(data.get('care-practice')),
    witness: clean(data.get('care-witness')),
    step: clean(data.get('care-step'), 80),
  };
}

async function copyText(text, button) {
  const label = button.dataset.label || button.textContent;
  button.dataset.label = label;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = 'copied';
  } catch {
    button.textContent = 'select the text to copy';
  }
  globalThis.setTimeout(() => { button.textContent = label; }, 1600);
}

export function initCareHandle(ctx = {}) {
  const root = ctx.root?.querySelector ? ctx.root : document;
  const host = root.matches?.('[data-care-handle]') ? root : root.querySelector('[data-care-handle]');
  const form = host?.querySelector('form');
  if (!host || !form) return () => {};

  const out = {
    prefix: host.querySelector('[data-care-handle-prefix]'),
    body: host.querySelector('[data-care-handle-body]'),
    sentence: host.querySelector('[data-care-handle-sentence]'),
    name: host.querySelector('[data-care-handle-name]'),
  };
  const arc = {
    box: host.querySelector('[data-care-handle-arc]'),
    steps: host.querySelector('[data-care-handle-steps]'),
  };
  const deck = readCareDeck(globalThis.location?.search || '');
  const fieldsets = form.querySelectorAll('fieldset');
  const brought = fillChoices(fieldsets[0], 'care-state', deck.states)
    + fillChoices(fieldsets[2], 'care-toward', deck.toward, { keepEmpty: true });
  const deckNote = host.parentElement?.querySelector('[data-care-handle-deck]');
  if (brought && deckNote) deckNote.hidden = false;

  let current = composeCareHandle(readChoice(form));
  let store = null;
  let keptTimer = 0;
  const cauldron = async () => (store ||= await import('/public/js/interface/composition.js'));

  const showArc = async () => {
    if (!arc.box || !arc.steps) return;
    const steps = careArc((await cauldron()).getIngredients());
    arc.steps.replaceChildren(...steps.map((expression) => {
      const li = document.createElement('li');
      const code = document.createElement('code');
      code.textContent = expression;
      li.append(code);
      return li;
    }));
    arc.box.hidden = steps.length === 0;
  };

  const keep = async (button) => {
    const { addIngredient } = await cauldron();
    addIngredient({
      expression: current.expression,
      label: current.sentence,
      operator: current.operator,
      origin: CARE_ORIGIN,
      originLabel: 'care',
      capturedAt: Date.now(),
    });
    await showArc();
    const label = button.dataset.label || button.textContent;
    button.dataset.label = label;
    button.textContent = 'kept';
    globalThis.clearTimeout(keptTimer);
    keptTimer = globalThis.setTimeout(() => { button.textContent = label; }, 1600);
  };

  const letGo = async () => {
    const { getIngredients, removeIngredient } = await cauldron();
    const items = getIngredients();
    for (let i = items.length - 1; i >= 0; i -= 1) {
      if (items[i]?.origin === CARE_ORIGIN) removeIngredient(i);
    }
    await showArc();
  };

  const render = () => {
    current = composeCareHandle(readChoice(form));
    if (out.prefix) {
      out.prefix.textContent = current.prefix;
      out.prefix.dataset.spwOperator = current.operator;
    }
    if (out.body) out.body.textContent = current.expression.slice(current.prefix.length);
    if (out.sentence) out.sentence.textContent = current.sentence;
    if (out.name) out.name.textContent = current.name;
    host.dataset.spwSemanticExpression = current.expression;
    host.dataset.careHandleState = 'live';
  };

  const abort = new AbortController();
  const { signal } = abort;
  form.addEventListener('input', render, { signal });
  form.addEventListener('change', render, { signal });
  form.addEventListener('submit', (event) => event.preventDefault(), { signal });
  form.addEventListener('reset', () => globalThis.setTimeout(render, 0), { signal });
  host.addEventListener('click', (event) => {
    if (event.target.closest?.('[data-care-handle-keep]')) { keep(event.target.closest('[data-care-handle-keep]')); return; }
    if (event.target.closest?.('[data-care-handle-letgo]')) { letGo(); return; }
    const button = event.target.closest?.('[data-care-handle-copy]');
    if (!button) return;
    const which = button.dataset.careHandleCopy;
    const text = which === 'all'
      ? `${current.expression}\n${current.sentence}\n${current.name}`
      : current[which] || '';
    if (text) copyText(text, button);
  }, { signal });

  render();
  if (arc.box && (globalThis.localStorage?.getItem('spw-cauldron') || '').includes(CARE_ORIGIN)) showArc();
  return () => abort.abort();
}

export const SPW_MODULE_EXPORT = Object.freeze({
  id: 'care-handle',
  mount: (ctx, root) => initCareHandle({ root: root instanceof Element ? root : ctx?.root }),
  describes: 'care[handle]{state.practice.toward.witness}<form> four choices fill one Spw expression and precipitate a line to say and a name to type; a link can bring its own words; kept handles join the cauldron as an arc',
  updates: ['structural:data-care-handle-state', 'structural:data-spw-semantic-expression'],
  evaluates: [],
  timingArc: 'visible-feature',
  effectScope: ['local-dom', 'element-state', 'listeners', 'storage', 'clipboard'],
  contract: Object.freeze({
    story: 'Four gentle choices synthesize a crisp Spw handle, plain sentence, and filename; a practitioner link can bring its own words, and a kept handle adds a step to an arc in this browser only.',
    wonder: ['orientation', 'projection'],
    host: '[data-care-handle]',
    value: 'Models privacy-first interactive synthesis: forms precipitate portable handles and human words with zero persistence.',
  }),
});

export const spwModule = SPW_MODULE_EXPORT;
