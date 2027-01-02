/**
 * knowledge-map.js
 * ---------------------------------------------------------------------------
 * Read the page's gained knowledge handles without loading cognitive-core.js.
 *
 * A leaf on purpose: smart-console mounts at VISIBLE on /settings/, while
 * cognitive-core rides in idle-lab. Keeping the DOM query in a leaf lets
 * visible-smart-console mount without pulling idle-lab ahead of idle.
 */

export function getKnowledgeMap() {
  return Array.from(
    document.querySelectorAll('[data-spw-knowledge="gained"]'),
  ).map((el) => el.id || el.textContent.trim());
}
