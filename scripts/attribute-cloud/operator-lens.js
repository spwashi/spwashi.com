import { OPERATOR_DEFINITIONS, getOperatorDefinition } from '../../public/js/kernel/operator-detection.js';
import { openingOperator } from './expression-lens.js';

// An attribute reads as operator-valued when nearly all of its literal values name a Spw
// operator through the site's own registry (types and aliases: `wonder`, `probe`, `ref`).
// Words like `object` or `route` are aliases too, so one stray match is not enough.
// A value that opens with a sigil (`?topics{…}`, `#>card`) names the operator its sigil binds.
const SHARE = 0.9;
const LEAST = 3;

export function operatorLens(refs = []) {
  const values = refs.map(ref => ref.value).filter(value => typeof value === 'string' && value.trim());
  if (values.length < LEAST) return null;
  const operators = new Map();
  let named = 0;
  for (const value of values) {
    const operator = openingOperator(value) || getOperatorDefinition(value);
    if (!operator) continue;
    named += 1;
    const entry = operators.get(operator.type) || { operator, count: 0 };
    entry.count += 1;
    operators.set(operator.type, entry);
  }
  if (named / values.length < SHARE) return null;
  return [...operators.values()].sort((a, b) => b.count - a.count || a.operator.type.localeCompare(b.operator.type));
}

// One entry per operator type, in the registry's order: `!` and `#!` are both action.
export const operatorTypes = [...new Map(OPERATOR_DEFINITIONS.map(operator => [operator.type, operator])).values()];
