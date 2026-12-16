// How the attribute index sorts what it found: which prefix an attribute carries, which family it
// joins, and whether the workspace both sets it and reads it.

/** data-spw-*, aria-* and other data-* names are three namespaces; a family never spans two. */
export function stemOf(name) {
  if (name.startsWith('data-spw-')) return 'data-spw-';
  if (name.startsWith('aria-')) return 'aria-';
  if (name.startsWith('data-')) return 'data-';
  return '';
}

/**
 * The family is the prefix plus the next word: data-spw-care-handle → data-spw-care. ARIA names
 * are one word each, so every aria-* attribute shares the family aria-.
 */
export function familyOf(name) {
  const stem = stemOf(name);
  return stem === 'aria-' ? stem : stem + name.slice(stem.length).split('-')[0];
}

const SETS = new Set(['setAttribute', 'removeAttribute', 'toggleAttribute', 'dataset write']);

/**
 * Whether a reference sets the attribute, reads it, only mentions it, or could do either. Markup sets it by
 * carrying it; a CSS selector or a script lookup reads it; a Spw file names it. A text match
 * (an imported file the parser could not read) goes by its file kind and its write guess.
 */
export function roleOf(ref) {
  if (ref.kind === 'spw') return 'mention';
  if (ref.syntax === 'dataset key' || ref.syntax === 'attribute name') return 'unknown';
  if (ref.kind === 'html') return 'set';
  if (ref.kind === 'css') return 'read';
  return ref.write || SETS.has(ref.syntax) ? 'set' : 'read';
}

/**
 * 'unset' when something reads it and nothing sets it by name, 'unread' for the reverse, else ''. A
 * dataset key or attribute name passed through a helper could do either, so it leaves the
 * attribute unflagged.
 */
export function usageOf(refs) {
  let set = false, read = false;
  for (const ref of refs) {
    const role = roleOf(ref);
    if (role === 'unknown') return '';
    if (role === 'set') set = true;
    else if (role === 'read') read = true;
    if (set && read) return '';
  }
  return read ? 'unset' : set ? 'unread' : '';
}

/**
 * Families taken from the whole scope, so an attribute keeps its family heading whatever the
 * search or the Show limit leaves on screen. A family with one member stays loose.
 */
export function familySizes(names) {
  const sizes = new Map();
  for (const name of names) {
    const family = familyOf(name);
    sizes.set(family, (sizes.get(family) || 0) + 1);
  }
  return sizes;
}

/**
 * The visible entries in reading order: families by their busiest member, members by count,
 * loose attributes where their count puts them. Each block is [family or '', entries].
 */
export function arrange(entries, sizes) {
  const blocks = new Map();
  for (const entry of entries) {
    const family = familyOf(entry[0]);
    const key = (sizes.get(family) || 0) > 1 ? family : '\0' + entry[0];
    if (!blocks.has(key)) blocks.set(key, []);
    blocks.get(key).push(entry);
  }
  const weight = list => Math.max(...list.map(([, refs]) => refs.length));
  return [...blocks]
    .map(([key, list]) => [key.startsWith('\0') ? '' : key, list.sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))])
    .sort((a, b) => weight(b[1]) - weight(a[1]) || a[1][0][0].localeCompare(b[1][0][0]));
}
