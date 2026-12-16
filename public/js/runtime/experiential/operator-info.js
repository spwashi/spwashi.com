/**
 * Operator vocabulary for experiential learning, contextual memos, and
 * inspection fields: a view of the canon in kernel/operator-detection.js.
 *
 * The canon names each operator's type and label, and the keys it resolves:
 * every prefix, type and alias. This file adds only what a memo says the
 * operator does and the wonder it opens, keyed by canon type.
 */

import { OPERATOR_DEFINITIONS, OPERATOR_TYPE_ALIASES } from '/public/js/kernel/operator-detection.js';

const MEMO_BY_TYPE = Object.freeze({
  frame: { intent: 'name a resonance handle', wonder: 'resonance', question: 'What would you want to find again?' },
  layer: { intent: 'name a resonance field', wonder: 'resonance', question: 'What else becomes visible on this layer?' },
  vibration: { intent: 'make resonance recognizable', wonder: 'resonance', question: 'Where have you heard this name before?' },
  ground: { intent: 'settle to local ground', wonder: 'memory', question: 'What are you taking as given?' },
  integration: { intent: 'lift parts into relation', wonder: 'comparison', question: 'What changes when you read the parts together?' },
  potential: { intent: 'hold possibility open', wonder: 'projection', question: 'What could you leave undecided?' },
  wonder: { intent: 'open curiosity', wonder: 'inquiry', question: 'What made you ask that question?' },
  perspective: { intent: 'situate a viewpoint', wonder: 'orientation', question: 'Whose view is missing?' },
  value: { intent: 'mark material salience', wonder: 'memory', question: 'What caught your attention first?' },
  subject: { intent: 'name the relational focus', wonder: 'comparison', question: 'What can these two things do together?' },
  binding: { intent: 'name or pin a local value', wonder: 'constraint', question: 'What stays put when the value changes?' },
  substrate: { intent: 'reveal the support layer', wonder: 'comparison', question: 'What did the medium keep?' },
  normalize: { intent: 'scale into comparability', wonder: 'constraint', question: 'What are you measuring against?' },
  action: { intent: 'commit a visible move', wonder: 'projection', question: 'What would change if you did this?' },
  'concept-edge': { intent: 'close a concept bracket', wonder: 'orientation', question: 'Where could this thought go next?' },
  concept: { intent: 'open a concept boundary', wonder: 'orientation', question: 'What belongs inside this idea?' },
  scene: { intent: 'stage a context', wonder: 'projection', question: 'What changes if you move the scene?' },
  mode: { intent: 'select a posture', wonder: 'constraint', question: 'How else could you read this?' },
  direction: { intent: 'hold bounded motion', wonder: 'orientation', question: 'What happens inside these braces?' },
});

const INFO_BY_TYPE = Object.fromEntries(OPERATOR_DEFINITIONS.map(({ type, label }) => [
  type,
  Object.freeze({ type, label, ...MEMO_BY_TYPE[type] }),
]));

export const OPERATOR_INFO = Object.freeze({
  ...Object.fromEntries(OPERATOR_DEFINITIONS.map(({ prefix, type, label }) => [
    prefix,
    Object.freeze({ type, label, ...MEMO_BY_TYPE[type] }),
  ])),
  ...INFO_BY_TYPE,
  ...Object.fromEntries(Object.entries(OPERATOR_TYPE_ALIASES)
    .filter(([, type]) => INFO_BY_TYPE[type])
    .map(([alias, type]) => [alias, INFO_BY_TYPE[type]])),
});
