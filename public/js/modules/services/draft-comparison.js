/** One reversible comparison in this page. Neither side writes to the cart. */
import { cartExpression, formatSelection } from './cart-store.js';

export function compareDrafts(kept, draft) {
  const before = kept?.picks || new Map();
  const after = draft?.picks || new Map();
  const changes = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const by = (after.get(id) || 0) - (before.get(id) || 0);
    if (by) changes.push({ id, by });
  }
  return changes;
}

export function projectBrief(draft) {
  const has = (id) => draft.picks.has(id);
  const notes = [
    'Who should this reach?',
    'What should they be able to do next?',
  ];
  if (has('caption')) {
    notes.push(draft.picks.get('caption') > 1
      ? 'Write a first line for someone new. What can you skip when writing to a regular customer?'
      : 'Describe the offer as you would to one customer. Include a date, location or link.');
  }
  if (has('preview') || has('share-images')) notes.push('Choose an image you can share. What needs to stay visible in a small crop?');
  if (has('clip')) notes.push('Mark the moment in your footage that shows the result. What should viewers see first?');
  if (draft.skills.some((s) => s.platform)) notes.push('Choose one outcome to check against ad spend. Agree on the dates and who will approve the post.');
  if (has('page-check') || has('trace')) notes.push('Share the page link, the device and the step where the result surprised you.');
  if (has('epub') || has('plate') || has('cover')) notes.push('Pick a passage or visual reference. What should a reader notice first?');
  notes.push('What would count as a useful result?');
  return [
    'Project brief · Spwashi',
    cartExpression(formatSelection(draft.picks)),
    'Draft estimate · ' + draft.range + ' USD',
    ...draft.skills.map((s) => `${s.qty} × ${s.label} · ${s.price}`),
    '',
    ...notes.map((line) => '□ ' + line),
  ].join('\n');
}
