/**
 * The corner of a page's own frame, charged by what you did with its line.
 *
 * css/ornament/charged-edges.css shapes a corner by how the frame's line ends.
 * This adds what only the reader knows: the line is held, and how often it was
 * used. A held line's frame gets a second edge beside its own; use brings the
 * two nearer. Nothing is written until something is held or used, and nothing
 * here changes a size.
 */
import { getCauldron } from '../../semantic/cauldron/storage.js';
import { chargeOf, readUses, usedLines } from '../../semantic/cauldron/uses.js';

const HOST = ':is(.spw-frame, .spw-panel, .frame-card, .topic-reference-card, .spw-wisdom-card)[data-spw-semantic-expression]';
const CHARGED = 'edge-charged';

export function chargeEdges(root = document) {
  const lines = new Set([...getCauldron().map((item) => item.expression), ...usedLines()].filter(Boolean));
  const charged = root.querySelectorAll(`.${CHARGED}`);
  if (!lines.size && !charged.length) return;
  for (const host of root.querySelectorAll(`main ${HOST}`)) {
    const line = host.getAttribute('data-spw-semantic-expression').trim();
    const on = lines.has(line);
    if (on !== host.classList.contains(CHARGED)) host.classList.toggle(CHARGED, on);
    if (on) host.style.setProperty('--edge-charge', chargeOf(readUses(line)).toFixed(2));
    else if (host.style.getPropertyValue('--edge-charge')) host.style.removeProperty('--edge-charge');
  }
}
