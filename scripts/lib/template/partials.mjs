/** Partial caching, attribute parsing, escaping, and <spw-include> expansion for template.mjs. */

import { promises as fs } from 'node:fs';
import path from 'node:path';

import {
  ATTR_RE,
  MAX_INCLUDE_DEPTH,
  PARTIALS_DIR,
  REPO_ROOT,
  SPW_INCLUDE_RE,
  SPW_PAGE_RE,
  VAR_RE,
} from './constants.mjs';

/** mtime-keyed partial body cache — multi-page builds re-read the same chrome partials. */
const partialCache = new Map();
export const templateStats = {
  renders: 0,
  passthrough: 0,
  includes: 0,
  partialHits: 0,
  partialMisses: 0,
  renderMs: 0,
};

export function cloneRegex(pattern) {
  return new RegExp(pattern.source, pattern.flags);
}

export function htmlEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function attrEscape(value) {
  return htmlEscape(value);
}

export function decodeHtmlEntities(value = '') {
  return String(value).replace(
    /&(?:amp|lt|gt|quot|#39|#x27|#(\d+)|#x([0-9a-f]+));/gi,
    (entity, decimal, hex) => {
      if (decimal) return String.fromCodePoint(Number(decimal));
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      const named = {
        '&amp;': '&',
        '&lt;': '<',
        '&gt;': '>',
        '&quot;': '"',
        '&#39;': "'",
        '&#x27;': "'",
      };
      return named[entity.toLowerCase()] ?? entity;
    },
  );
}

export function parseAttrs(attrString) {
  const out = {};
  const attrRe = cloneRegex(ATTR_RE);
  let match;
  while ((match = attrRe.exec(attrString)) !== null) {
    const name = match[1];
    const value = match[2] ?? match[3] ?? match[4] ?? '';
    out[name] = decodeHtmlEntities(value);
  }
  return out;
}

export function extractPageVars(source) {
  const match = source.match(SPW_PAGE_RE);
  if (!match) return { vars: {}, rest: source };
  const attrs = parseAttrs(match[1]);
  const before = source.slice(0, match.index);
  const after = source.slice(match.index + match[0].length);
  const rest = (before + after).replace(/^\s*\n/, '');
  return { vars: attrs, rest };
}

export function resolvePartialPath(name) {
  const normalized = name.endsWith('.html') ? name : `${name}.html`;
  const abs = path.resolve(PARTIALS_DIR, normalized);
  const partialsRoot = PARTIALS_DIR.endsWith(path.sep) ? PARTIALS_DIR : PARTIALS_DIR + path.sep;
  if (!abs.startsWith(partialsRoot)) {
    throw new Error(`[template] partial path escapes _partials/: ${name}`);
  }
  return abs;
}

/**
 * Read a partial with mtime cache so multi-route builds reuse chrome HTML.
 * @param {string} partialPath absolute path under _partials/
 */
export async function readPartialCached(partialPath) {
  let st;
  try {
    st = await fs.stat(partialPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      partialCache.delete(partialPath);
      throw err;
    }
    throw err;
  }
  const mtimeMs = st.mtimeMs;
  const cached = partialCache.get(partialPath);
  if (cached && cached.mtimeMs === mtimeMs) {
    templateStats.partialHits += 1;
    return cached.body;
  }
  const body = await fs.readFile(partialPath, 'utf8');
  partialCache.set(partialPath, { mtimeMs, body });
  templateStats.partialMisses += 1;
  return body;
}

export function clearTemplatePartialCache() {
  partialCache.clear();
}

export function getTemplateStats() {
  return { ...templateStats, partialCacheSize: partialCache.size };
}

export function resetTemplateStats() {
  templateStats.renders = 0;
  templateStats.passthrough = 0;
  templateStats.includes = 0;
  templateStats.partialHits = 0;
  templateStats.partialMisses = 0;
  templateStats.renderMs = 0;
}

export async function expandIncludes(text, scopeVars, depth, seen, warnings) {
  if (depth > MAX_INCLUDE_DEPTH) {
    throw new Error(`[template] include depth exceeded ${MAX_INCLUDE_DEPTH} (cycle?)`);
  }
  const parts = [];
  let lastIndex = 0;
  const includeRe = cloneRegex(SPW_INCLUDE_RE);
  let match;
  while ((match = includeRe.exec(text)) !== null) {
    parts.push(text.slice(lastIndex, match.index));
    const rawAttrs = parseAttrs(match[1]);
    const attrs = {};
    for (const [k, v] of Object.entries(rawAttrs)) {
      attrs[k] = interpolateValue(v, scopeVars, warnings);
    }
    const src = attrs.src;
    if (!src) {
      warnings.push(`<spw-include> without src attribute at offset ${match.index}`);
      parts.push(match[0]);
      lastIndex = match.index + match[0].length;
      continue;
    }
    const partialPath = resolvePartialPath(src);
    if (seen.has(partialPath)) {
      throw new Error(`[template] include cycle at ${path.relative(REPO_ROOT, partialPath)}`);
    }
    templateStats.includes += 1;
    let partial;
    try {
      partial = await readPartialCached(partialPath);
    } catch (err) {
      if (err.code === 'ENOENT') {
        warnings.push(`missing partial: ${path.relative(REPO_ROOT, partialPath)}`);
        parts.push(match[0]);
        lastIndex = match.index + match[0].length;
        continue;
      }
      throw err;
    }
    const nextSeen = new Set(seen);
    nextSeen.add(partialPath);
    const localVars = { ...scopeVars };
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'src') continue;
      localVars[k] = v;
    }
    const expanded = await expandIncludes(partial, localVars, depth + 1, nextSeen, warnings);
    const substituted = substituteVars(expanded, localVars, warnings);
    parts.push(substituted);
    lastIndex = match.index + match[0].length;
  }
  parts.push(text.slice(lastIndex));
  return parts.join('');
}

export async function loadSiteFooterTemplate() {
  return fs.readFile(resolvePartialPath('site-footer'), 'utf8');
}

export function substituteVars(text, vars, warnings) {
  const unknown = new Set();
  const out = text.replace(cloneRegex(VAR_RE), (_m, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      return htmlEscape(vars[key]);
    }
    unknown.add(key);
    return `{{${key}}}`;
  });
  for (const key of unknown) warnings.push(`unknown var: {{${key}}}`);
  return out;
}

export function interpolateValue(text, vars, warnings) {
  const unknown = new Set();
  const out = text.replace(cloneRegex(VAR_RE), (_m, key) => {
    if (Object.prototype.hasOwnProperty.call(vars, key)) {
      return String(vars[key] ?? '');
    }
    unknown.add(key);
    return `{{${key}}}`;
  });
  for (const key of unknown) warnings.push(`unknown var in include attribute: {{${key}}}`);
  return out;
}

export function shouldProcess(text) {
  return /<spw-page\b/i.test(text)
    || /<spw-include\b/i.test(text)
    || /<spw-site-head\b/i.test(text)
    || /<spw-site-header\b/i.test(text)
    || /<spw-site-footer\b/i.test(text);
}
