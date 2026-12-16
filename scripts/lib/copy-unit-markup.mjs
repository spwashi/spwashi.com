/**
 * Copy-unit markup, as string work: the attribute run, the copy-unit start
 * tag, reading a data-spw-* attribute, the close that balances a host, and
 * copy units that are also places.
 *
 * Its own module so the site search index, which reads two of these, does not
 * hash the page copy audit (and the headless harness it drives) into its
 * source stamp. page-copy-audit.mjs re-exports all of it.
 */

export const ATTR_RUN = String.raw`(?:[^>"']|"[^"]*"|'[^']*')*`;
export const COPY_UNIT_START_RE = new RegExp(String.raw`<([a-z][a-z0-9]*)\b(${ATTR_RUN}?data-spw-copy-unit\s*=\s*"[^"]+"${ATTR_RUN})>`, 'gi');

export function decodeSpwAttr(value = '') {
  return String(value || '')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

export function readSpwAttr(attrs = '', name) {
  const key = String(name || '').replace(/^data-spw-/i, '');
  if (!key) return '';
  const match = new RegExp(`data-spw-${key}\\s*=\\s*"([^"]*)"`, 'i').exec(String(attrs));
  return match ? decodeSpwAttr(match[1].trim()) : '';
}

// Index of the close tag that balances an open host, or -1. Counting depth
// lets a unit hold other units (home.hook.lede around home.hook.lede.atlas)
// and same-name children without ending at the first inner close.
export function closeOfHost(html, tag, from) {
  const tagRe = new RegExp(String.raw`<(/?)${tag}\b${ATTR_RUN}>`, 'gi');
  tagRe.lastIndex = from;
  let depth = 1;
  for (let match = tagRe.exec(html); match; match = tagRe.exec(html)) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) return match.index;
  }
  return -1;
}

/**
 * Copy units that are also places: a key on a host with an id, in document
 * order, with the offset of the host's start tag. Search reads these so a
 * typed key lands on its sentence.
 */
export function copyUnitPlaces(html = '') {
  return [...String(html).matchAll(COPY_UNIT_START_RE)]
    .map((match) => ({
      copyUnit: readSpwAttr(match[2], 'copy-unit'),
      id: /\sid\s*=\s*"([^"]+)"/.exec(match[2])?.[1] || '',
      at: match.index,
    }))
    .filter((unit) => unit.copyUnit && unit.id);
}
