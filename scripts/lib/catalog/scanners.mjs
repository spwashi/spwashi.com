/** Source scanners, path filters, and serializers for generate-design-catalog. */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
export const DEFAULT_OUT_DIR = path.join(ROOT_DIR, 'design', 'catalog');

const IGNORED_SEGMENTS = new Set([
  '.agents',
  '.claude',
  '.git',
  '.github',
  '.idea',
  '.references',
  '.tmp',
  '.wrangler',
  '00.unsorted',
  'dist',
  'dist-vite',
  'node_modules',
  'scripts',
  'src',
  'types',
  'workers',
]);

const IGNORED_PREFIXES = [
  '.spw/_workbench',
  '.spw/gen',
  'design/catalog',
  'design/components/captures',
  'public/css/bundles',
  'public/images/renders/_raw',
  'public/images/renders/_raw-2x2',
  'public/js/generated',
  'public/js/typed',
  'public/ts',
];

const CSS_SELECTOR_ATTR_RE = /\[data-spw-([a-z0-9-]+)(?:(~|\||\*|\^|\$)?=\s*("([^"]*)"|'([^']*)'|([^\]\s]+)))?\s*(?:i|s)?\s*\]/g;
const CSS_VAR_DEF_RE = /^\s*(--[a-z0-9-]+)\s*:/gim;
const CSS_VAR_REF_RE = /var\(\s*(--[a-z0-9-]+)/g;
const AT_PROPERTY_RE = /@property\s+(--[a-z0-9-]+)\s*\{([^}]*)\}/g;
const LAYER_IMPORT_RE = /@import\s+(?:url\(\s*)?['"]([^'"]+)['"]\s*\)?\s+layer\(([a-z0-9_-]+)\)/g;

const DATA_SPW_ATTR_NAME_RE = /^data-spw-[a-z0-9-]+$/;
const DOC_ATTR_RE = /data-spw-([a-z0-9-]+)/g;
const DOC_TOKEN_RE = /(--[a-z][a-z0-9-]{2,})/g;
const IMAGE_ASSET_EXTENSIONS = new Set(['.avif', '.gif', '.ico', '.jpeg', '.jpg', '.png', '.svg', '.webp']);

function toPosix(value) {
  return value.split(path.sep).join('/');
}

export function relRepo(absPath) {
  return toPosix(path.relative(ROOT_DIR, absPath));
}

export function humanizeBytes(bytes) {
  if (!Number.isFinite(bytes)) return '—';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${bytes} B`;
}

export function titleFromStem(stem) {
  return stem
    .split('/')
    .pop()
    ?.replace(/[-_]+/g, ' ')
    .trim() || stem;
}

export function slugifyCatalogId(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function parseArgs(argv) {
  const options = {
    outDir: DEFAULT_OUT_DIR,
    check: false,
    quiet: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--out' && argv[index + 1]) {
      options.outDir = path.resolve(argv[index + 1]);
      index += 1;
      continue;
    }

    if (arg.startsWith('--out=')) {
      options.outDir = path.resolve(arg.slice('--out='.length));
      continue;
    }

    if (arg === '--check') {
      options.check = true;
      continue;
    }

    if (arg === '--quiet') {
      options.quiet = true;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }

    throw new Error(`[catalog] unknown argument: ${arg}`);
  }

  return options;
}

export function printHelp() {
  console.log(`Usage: node scripts/generate-design-catalog.mjs [options]

Options:
  --out <dir>     Output directory. Default: design/catalog
  --check         Do not write files; fail if generated files differ.
  --quiet         Suppress summary output.
  -h, --help      Show this help.
`);
}

function imageBucketForPath(relativePath) {
  const normalized = toPosix(relativePath).replace(/^\/+/, '');
  const parts = normalized.split('/');
  const imageRootIndex = parts.indexOf('images');
  const imageParts = imageRootIndex >= 0 ? parts.slice(imageRootIndex + 1) : [];
  const family = imageParts[0] || 'images';
  const bucketParts = imageParts.slice(0, -1);

  if (!bucketParts.length) return 'root';

  if (bucketParts.length > 1) {
    return bucketParts.join('/');
  }

  return family;
}

function imageStateForBucket(bucket) {
  if (bucket === 'renders/_raw' || bucket === 'renders/_raw-2x2') return 'raw';
  if (bucket === 'renders/unsorted-curation') return 'review';
  if (bucket.startsWith('renders/')) return 'generated';
  return 'published';
}

export function routeHrefForHtmlFile(relativePath) {
  const normalized = toPosix(relativePath).replace(/^\/+/, '');
  if (normalized === 'index.html') return '/';
  if (normalized.endsWith('/index.html')) return `/${normalized.slice(0, -'index.html'.length)}`;
  return `/${normalized}`;
}

function normalizedPublicImagePath(src) {
  const normalized = decodeHtmlAttribute(src || '')
    .split(/[?#]/, 1)[0]
    .replace(/^\/+/, '');

  return normalized.startsWith('public/images/') ? normalized : null;
}

export function collectHtmlImageReferences(html, relativeFile) {
  const references = [];
  const lineAt = createLineLocator(html);
  const route = routeHrefForHtmlFile(relativeFile);

  for (const tag of findStartTags(html)) {
    if (tag.name !== 'img' && tag.name !== 'source') continue;
    const attrs = parseTagAttributes(tag.source);
    const sources = [];

    if (attrs.get('src')) sources.push(attrs.get('src'));
    if (attrs.get('srcset')) {
      for (const candidate of attrs.get('srcset').split(',')) {
        const source = candidate.trim().split(/\s+/, 1)[0];
        if (source) sources.push(source);
      }
    }

    for (const source of sources) {
      const assetPath = normalizedPublicImagePath(source);
      if (!assetPath) continue;
      references.push({
        alt: attrs.get('alt') || '',
        file: relativeFile,
        line: lineAt(tag.index),
        path: assetPath,
        route,
      });
    }
  }

  return references;
}

export async function collectImageUsage(htmlFiles) {
  const usageByPath = new Map();

  for (const filePath of htmlFiles) {
    const relativeFile = relRepo(filePath);
    const html = await readTextFile(filePath);

    for (const reference of collectHtmlImageReferences(html, relativeFile)) {
      const existing = usageByPath.get(reference.path) || [];
      if (!existing.some((usage) => usage.file === reference.file && usage.line === reference.line)) {
        existing.push(reference);
      }
      usageByPath.set(reference.path, existing);
    }
  }

  return usageByPath;
}

export async function collectImageAssets(filePaths, imageUsage = new Map()) {
  const assets = [];

  for (const filePath of filePaths) {
    const relativePath = relRepo(filePath);
    if (!relativePath.startsWith('public/images/')) continue;

    const extension = path.extname(relativePath).toLowerCase();
    if (!IMAGE_ASSET_EXTENSIONS.has(extension)) continue;

    const stat = await fs.stat(filePath);
    const stem = relativePath.slice(0, -extension.length);
    const bucket = imageBucketForPath(relativePath);
    const state = imageStateForBucket(bucket);
    const sidecarCandidates = [`${stem}.spw`, `${stem}.json`];
    const sidecars = [];

    for (const candidate of sidecarCandidates) {
      try {
        await fs.access(path.join(ROOT_DIR, candidate));
        sidecars.push(candidate);
      } catch {
        // Ignore missing sidecars.
      }
    }

    const usages = imageUsage.get(relativePath) || [];
    const authoredAlt = usages.find((usage) => usage.alt.trim())?.alt.trim();

    assets.push({
      alt: authoredAlt || titleFromStem(stem),
      bucket,
      bytes: stat.size,
      extension: extension.slice(1),
      family: bucket.split('/')[0],
      href: `/${relativePath}`,
      path: relativePath,
      sidecars,
      state,
      stem,
      usages,
    });
  }

  return assets.sort((a, b) => a.path.localeCompare(b.path));
}

function getGeneratedAt() {
  const epoch = process.env.SOURCE_DATE_EPOCH;
  if (epoch && /^\d+$/.test(epoch)) {
    return new Date(Number(epoch) * 1000).toISOString();
  }

  return new Date().toISOString();
}

export function catalogGeneratedAtFromText(catalogText) {
  if (!catalogText) return null;

  try {
    const generatedAt = JSON.parse(catalogText)?.generatedAt;
    return typeof generatedAt === 'string' && Number.isFinite(Date.parse(generatedAt))
      ? generatedAt
      : null;
  } catch {
    return null;
  }
}

export async function generatedAtForRun(options) {
  if (!options.check) return getGeneratedAt();

  const existingCatalog = await readOptionalTextFile(path.join(options.outDir, 'catalog.json'));
  return catalogGeneratedAtFromText(existingCatalog) || getGeneratedAt();
}

export function esc(value) {
  return String(value).replace(/[&<>"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
  }[char]));
}

function decodeHtmlAttribute(value) {
  const named = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };

  return String(value).replace(/&(#x[\da-f]+|#\d+|[a-z][a-z0-9]+);/gi, (match, entity) => {
    const normalized = entity.toLowerCase();

    if (normalized.startsWith('#x')) {
      const codepoint = Number.parseInt(normalized.slice(2), 16);
      return Number.isFinite(codepoint) ? String.fromCodePoint(codepoint) : match;
    }

    if (normalized.startsWith('#')) {
      const codepoint = Number.parseInt(normalized.slice(1), 10);
      return Number.isFinite(codepoint) ? String.fromCodePoint(codepoint) : match;
    }

    return Object.prototype.hasOwnProperty.call(named, normalized)
      ? named[normalized]
      : match;
  });
}

export function shouldIgnoreRelativePath(relativePath, outputRelativePath = 'design/catalog') {
  const normalizedPath = toPosix(relativePath).replace(/^\/+/, '');
  if (!normalizedPath) return false;

  const segments = normalizedPath.split('/');
  if (segments.some((segment) => IGNORED_SEGMENTS.has(segment))) return true;
  if (IGNORED_PREFIXES.some((prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`))) {
    return true;
  }

  if (
    outputRelativePath
    && (normalizedPath === outputRelativePath || normalizedPath.startsWith(`${outputRelativePath}/`))
  ) {
    return true;
  }

  return false;
}

export async function walk(dir, options = {}) {
  const entries = await fs.readdir(dir, {withFileTypes: true});
  entries.sort((a, b) => a.name.localeCompare(b.name));

  const files = [];

  for (const entry of entries) {
    const abs = path.join(dir, entry.name);
    const rel = relRepo(abs);

    if (shouldIgnoreRelativePath(rel, options.outputRelativePath)) continue;
    if (entry.name.startsWith('.') && entry.name !== '.spw') continue;
    if (entry.isSymbolicLink()) continue;

    if (entry.isDirectory()) {
      files.push(...await walk(abs, options));
    } else if (entry.isFile()) {
      files.push(abs);
    }
  }

  return files;
}

export function createLineLocator(text) {
  const lineStarts = [0];

  for (let cursor = 0; cursor < text.length; cursor += 1) {
    if (text.charCodeAt(cursor) === 10) lineStarts.push(cursor + 1);
  }

  return (index = 0) => {
    const target = Math.max(0, Math.min(Number(index) || 0, text.length));
    let low = 0;
    let high = lineStarts.length;

    while (low < high) {
      const middle = (low + high) >>> 1;
      if (lineStarts[middle] <= target) low = middle + 1;
      else high = middle;
    }

    return low;
  };
}

function camelSpwToDataAttr(camel) {
  const rest = camel.slice(3);
  const dashed = rest.replace(/([A-Z])/g, '-$1').toLowerCase();
  return `data-spw${dashed.startsWith('-') ? dashed : `-${dashed}`}`;
}

function extractFileHeaderDoc(text) {
  const match = text.match(/^\s*\/\*([\s\S]*?)\*\//);
  if (!match) return null;

  return match[1]
    .split('\n')
    .map((line) => line.replace(/^\s*\*+\s?/, '').replace(/^\s*={3,}.*$/, '').trim())
    .filter(Boolean)
    .join(' ')
    .slice(0, 600);
}

async function readTextFile(absPath) {
  return fs.readFile(absPath, 'utf8');
}

export async function readOptionalTextFile(absPath, fallback = '') {
  try {
    return await readTextFile(absPath);
  } catch (error) {
    if (error?.code === 'ENOENT') return fallback;
    throw error;
  }
}

export function buildFileToLayer(styleCss) {
  const map = new Map();

  for (const match of styleCss.matchAll(LAYER_IMPORT_RE)) {
    const [, url, layer] = match;
    const rel = url.replace(/^\//, '');
    map.set(rel, layer);
  }

  return map;
}

function ensureAttr(attributes, name) {
  let entry = attributes.get(name);

  if (!entry) {
    entry = {
      name,
      cssSelectors: [],
      valuesInCss: new Set(),
      htmlUsage: [],
      valuesInHtml: new Set(),
      jsWrites: [],
      docMentions: [],
    };
    attributes.set(name, entry);
  }

  return entry;
}

function ensureToken(tokens, name) {
  let tokenEntry = tokens.get(name);

  if (!tokenEntry) {
    tokenEntry = {
      name,
      definitions: [],
      consumers: [],
      syntax: null,
      initialValue: null,
      inherits: null,
    };
    tokens.set(name, tokenEntry);
  }

  return tokenEntry;
}

function findStartTags(html) {
  const tags = [];
  const openTagRe = /<\s*([a-z][a-z0-9:-]*)\b/gi;

  let match;
  while ((match = openTagRe.exec(html))) {
    const start = match.index;
    const tagName = match[1].toLowerCase();
    let index = openTagRe.lastIndex;
    let quote = null;

    for (; index < html.length; index += 1) {
      const char = html[index];

      if (quote) {
        if (char === quote) quote = null;
        continue;
      }

      if (char === '"' || char === "'") {
        quote = char;
        continue;
      }

      if (char === '>') break;
    }

    if (index >= html.length) break;

    tags.push({
      name: tagName,
      source: html.slice(start, index + 1),
      index: start,
    });

    openTagRe.lastIndex = index + 1;
  }

  return tags;
}

function parseTagAttributes(tagSource) {
  const attrs = new Map();
  let index = 0;

  if (tagSource[index] === '<') index += 1;
  while (index < tagSource.length && /\s/.test(tagSource[index])) index += 1;

  while (index < tagSource.length && !/[\s/>]/.test(tagSource[index])) index += 1;

  while (index < tagSource.length) {
    while (index < tagSource.length && /\s/.test(tagSource[index])) index += 1;
    if (tagSource[index] === '>' || (tagSource[index] === '/' && tagSource[index + 1] === '>')) break;

    const nameStart = index;
    while (index < tagSource.length && !/[\s=/>]/.test(tagSource[index])) index += 1;

    const name = tagSource.slice(nameStart, index).trim().toLowerCase();
    if (!name) break;

    while (index < tagSource.length && /\s/.test(tagSource[index])) index += 1;

    let value = '';

    if (tagSource[index] === '=') {
      index += 1;
      while (index < tagSource.length && /\s/.test(tagSource[index])) index += 1;

      const quote = tagSource[index];

      if (quote === '"' || quote === "'") {
        index += 1;
        const valueStart = index;
        while (index < tagSource.length && tagSource[index] !== quote) index += 1;
        value = tagSource.slice(valueStart, index);
        if (tagSource[index] === quote) index += 1;
      } else {
        const valueStart = index;
        while (index < tagSource.length && !/[\s>]/.test(tagSource[index])) index += 1;
        value = tagSource.slice(valueStart, index);
      }
    }

    attrs.set(name, decodeHtmlAttribute(value));
  }

  return attrs;
}

function collectHtmlDataSpwAttributes(html) {
  const usages = [];
  const lineAt = createLineLocator(html);

  for (const tag of findStartTags(html)) {
    const attrs = parseTagAttributes(tag.source);

    for (const [name, value] of attrs.entries()) {
      if (!DATA_SPW_ATTR_NAME_RE.test(name)) continue;

      usages.push({
        name,
        value: value || null,
        line: lineAt(tag.index),
      });
    }
  }

  return usages;
}

function collectJsDataSpwWrites(text) {
  const writes = [];
  const lineAt = createLineLocator(text);

  const dotDatasetRe = /\.dataset\.(spw[A-Za-z0-9]+)\s*=/g;
  for (const match of text.matchAll(dotDatasetRe)) {
    writes.push({
      name: camelSpwToDataAttr(match[1]),
      line: lineAt(match.index),
      snippet: match[0],
    });
  }

  const bracketDatasetRe = /\.dataset\[\s*['"](spw[A-Za-z0-9]+)['"]\s*\]\s*=/g;
  for (const match of text.matchAll(bracketDatasetRe)) {
    writes.push({
      name: camelSpwToDataAttr(match[1]),
      line: lineAt(match.index),
      snippet: match[0],
    });
  }

  const setAttributeRe = /setAttribute\(\s*['"](data-spw-[a-z0-9-]+)['"]\s*,/g;
  for (const match of text.matchAll(setAttributeRe)) {
    writes.push({
      name: match[1],
      line: lineAt(match.index),
      snippet: match[0],
    });
  }

  return writes;
}

export async function parseCss(files, fileToLayer) {
  const attributes = new Map();
  const cssFiles = {};
  const tokens = new Map();

  for (const abs of files) {
    const rel = relRepo(abs);
    const text = await readTextFile(abs);
    const lineAt = createLineLocator(text);
    const layer = fileToLayer.get(rel) || null;
    const header = extractFileHeaderDoc(text);
    const attrsHere = new Set();
    const tokensDefinedHere = [];
    const tokensConsumedHere = new Set();

    for (const match of text.matchAll(CSS_SELECTOR_ATTR_RE)) {
      const name = `data-spw-${match[1]}`;
      const value = match[4] ?? match[5] ?? match[6] ?? null;

      attrsHere.add(name);

      const entry = ensureAttr(attributes, name);
      entry.cssSelectors.push({
        file: rel,
        layer,
        line: lineAt(match.index),
        snippet: match[0],
        value,
      });

      if (value) entry.valuesInCss.add(decodeHtmlAttribute(value));
    }

    for (const match of text.matchAll(CSS_VAR_DEF_RE)) {
      const name = match[1];
      tokensDefinedHere.push(name);

      ensureToken(tokens, name).definitions.push({
        file: rel,
        layer,
        line: lineAt(match.index),
      });
    }

    for (const match of text.matchAll(AT_PROPERTY_RE)) {
      const [, name, body] = match;
      const tokenEntry = ensureToken(tokens, name);
      const syntaxMatch = body.match(/syntax\s*:\s*["']([^"']+)["']/);
      const initialMatch = body.match(/initial-value\s*:\s*([^;]+);?/);
      const inheritsMatch = body.match(/inherits\s*:\s*(true|false)/);

      tokenEntry.syntax = syntaxMatch ? syntaxMatch[1] : tokenEntry.syntax;
      tokenEntry.initialValue = initialMatch ? initialMatch[1].trim() : tokenEntry.initialValue;
      tokenEntry.inherits = inheritsMatch ? inheritsMatch[1] === 'true' : tokenEntry.inherits;

      const atPropLine = lineAt(match.index);
      if (!tokenEntry.definitions.some((definition) => definition.file === rel && definition.line === atPropLine)) {
        tokenEntry.definitions.push({file: rel, layer, line: atPropLine, registered: true});
      }
    }

    for (const match of text.matchAll(CSS_VAR_REF_RE)) {
      tokensConsumedHere.add(match[1]);
    }

    for (const tokenName of tokensConsumedHere) {
      ensureToken(tokens, tokenName).consumers.push({file: rel, layer});
    }

    cssFiles[rel] = {
      layer,
      header,
      attributesUsed: [...attrsHere].sort(),
      tokensDefined: [...new Set(tokensDefinedHere)].sort(),
      tokensConsumed: [...tokensConsumedHere].sort(),
    };
  }

  return {attributes, cssFiles, tokens};
}

export async function scanHtml(files, attributes) {
  for (const abs of files) {
    const rel = relRepo(abs);
    const text = await readTextFile(abs);

    for (const usage of collectHtmlDataSpwAttributes(text)) {
      const entry = ensureAttr(attributes, usage.name);
      entry.htmlUsage.push({file: rel, line: usage.line, value: usage.value});

      if (usage.value) {
        for (const value of usage.value.split(/\s+/).filter(Boolean)) {
          entry.valuesInHtml.add(value);
        }
      }
    }
  }
}

export async function scanJs(files, attributes) {
  for (const abs of files) {
    const rel = relRepo(abs);
    const text = await readTextFile(abs);

    for (const write of collectJsDataSpwWrites(text)) {
      const entry = ensureAttr(attributes, write.name);
      entry.jsWrites.push({
        file: rel,
        line: write.line,
        snippet: write.snippet,
      });
    }
  }
}

export async function scanSpwDocs(files, attributes, tokens) {
  const docs = {};

  for (const abs of files) {
    const rel = relRepo(abs);
    const text = await readTextFile(abs);
    const lineAt = createLineLocator(text);
    const attrsMentioned = new Set();
    const tokensMentioned = new Set();

    for (const match of text.matchAll(DOC_ATTR_RE)) {
      const name = `data-spw-${match[1]}`;
      attrsMentioned.add(name);

      const entry = attributes.get(name);
      if (entry) {
        entry.docMentions.push({file: rel, line: lineAt(match.index)});
      }
    }

    for (const match of text.matchAll(DOC_TOKEN_RE)) {
      const name = match[1];
      if (tokens.has(name)) tokensMentioned.add(name);
    }

    const titleMatch = text.match(/^#>([a-z0-9_]+)/m);

    docs[rel] = {
      title: titleMatch ? titleMatch[1] : path.basename(rel, path.extname(rel)),
      attributesMentioned: [...attrsMentioned].sort(),
      tokensMentioned: [...tokensMentioned].sort(),
    };
  }

  return docs;
}

export function serializeAttributes(attributes) {
  const out = {};

  for (const [name, entry] of [...attributes.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    out[name] = {
      name: entry.name,
      cssSelectors: entry.cssSelectors,
      valuesInCss: [...entry.valuesInCss].sort(),
      htmlUsage: entry.htmlUsage,
      htmlUsageCount: entry.htmlUsage.length,
      valuesInHtml: [...entry.valuesInHtml].sort(),
      jsWrites: entry.jsWrites,
      docMentions: entry.docMentions,
      cssFiles: [...new Set(entry.cssSelectors.map((selector) => selector.file))].sort(),
      docFiles: [...new Set(entry.docMentions.map((doc) => doc.file))].sort(),
      htmlFiles: [...new Set(entry.htmlUsage.map((usage) => usage.file))].sort(),
      jsFiles: [...new Set(entry.jsWrites.map((write) => write.file))].sort(),
    };
  }

  return out;
}

export function computeOrphans(attrs) {
  const attrsInCssNotHtml = [];
  const attrsInHtmlNotCss = [];
  const attrsWithNoDoc = [];
  const attrsInDocOnly = [];

  for (const [name, entry] of Object.entries(attrs)) {
    const hasCss = entry.cssSelectors.length > 0;
    const hasHtml = entry.htmlUsage.length > 0;
    const hasDoc = entry.docMentions.length > 0;
    const hasJs = entry.jsWrites.length > 0;

    if (hasCss && !hasHtml) attrsInCssNotHtml.push(name);
    if (hasHtml && !hasCss) attrsInHtmlNotCss.push(name);
    if ((hasCss || hasHtml || hasJs) && !hasDoc) attrsWithNoDoc.push(name);
    if (hasDoc && !hasCss && !hasHtml && !hasJs) attrsInDocOnly.push(name);
  }

  return {
    attrsInCssNotHtml,
    attrsInHtmlNotCss,
    attrsWithNoDoc,
    attrsInDocOnly,
  };
}


export function serializeTokens(tokens) {
  return [...tokens.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((token) => ({
      name: token.name,
      syntax: token.syntax,
      initialValue: token.initialValue,
      inherits: token.inherits,
      definitions: token.definitions,
      consumerCount: token.consumers.length,
      consumerFiles: [...new Set(token.consumers.map((consumer) => consumer.file))].sort(),
    }));
}
