/**
 * Shared portability & per-file module contract analyzer.
 *
 * Consumed by scripts/portable-audit.mjs (CLI + machine manifest) and
 * scripts/generate-runtime-atlas.mjs (/design/runtime/ explorer + static ratchets).
 */

import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { buildCssReaderIndex } from './css-readers.mjs';
import { parseScript, sourceOf, stringValue } from './js-syntax.mjs';
import { parseBrowserModuleImports } from '../typed/runtime-contracts/imports.mjs';

const CATALOG_DIR = 'public/js/runtime/catalog';

/** Files whose presence in a closure ties a module to this site, and why. */
export const SITE_COUPLED = Object.freeze([
  [/^public\/js\/kernel\/site-settings/, "this site's settings profile"],
  [/^public\/js\/kernel\/grounded-registry\.js$/, "this site's grounded memory"],
  [/^public\/js\/runtime\/shell\//, "this site's chrome"],
  [/^public\/js\/runtime\/orchestration\/(?:loader|scheduler)\.js$/, 'the site loader'],
  [/^public\/js\/interface\//, "this site's interface layer"],
]);

/** Interface primitives whose own closures stay free of site settings, chrome, or memory. */
export const INTERFACE_PORTABLE = new Map([
  ['public/js/interface/arc-lifecycle.js', 'delegated gesture-loop states on semantic elements'],
  ['public/js/interface/cauldron/held-line.js', 'relative spw-lines.json reader and daily kin deal over kernel day-seed'],
  ['public/js/interface/field-composition.js', 'standalone interactive field canvas with lazy ingredient storage'],
  ['public/js/interface/guide-badge.js', 'bus-backed collectible badge tracker over kernel storage'],
  ['public/js/interface/image-discovery-rewards.js', 'sessionStorage image reveal dispatcher over kernel utilities'],
  ['public/js/interface/intake.js', 'namespaced data-<ns>-* intake form primitive'],
  ['public/js/interface/local-memory-controls.js', 'scoped bus reset trigger and status text feedback'],
  ['public/js/interface/local-notes.js', 'per-origin localStorage note rail over kernel utilities'],
  ['public/js/interface/logo-runtime.js', 'measured-frame wordmark mount driven by bus events'],
  ['public/js/interface/pronunciation.js', 'operator pronunciation popover over shared definitions'],
  ['public/js/interface/seed-exits.js', 'clipboard copy, .spw.txt download, and capture toggle'],
  ['public/js/interface/semantic-chrome.js', 'semantic component token chips and inspect popover'],
  ['public/js/interface/spw-expression.js', 'portable <spw-expression> custom element'],
]);

/** Strings that resolve against the host document instead of this module's URL. */
export const DOCUMENT_URLS = Object.freeze([
  [/fetch\(\s*['"`]\/(?!\/)/, 'fetch of a root-relative URL'],
  [/['"`]\/public\/(?:data|images|css)\/[^'"`]*['"`]/, 'a root-relative asset path'],
  [/\blocation\.origin\b/, 'location.origin'],
]);

/** Files whose root-relative strings never reach the page as the host's URL, and why. */
export const URL_SAFE = new Map([
  ['public/js/kernel/deferred-styles.js', 'resolves each href against its own module URL'],
  ['public/js/generated/image-provenance.js', 'stems matched against image sources, never requested'],
  ['public/js/runtime/expression/image-provenance.js', 'folder rules matched against existing img src strings, never requested'],
  ['public/js/runtime/orchestration/behavior-scopes.js', 'bundle hrefs reach the page only through the settings UI, which is site-coupled on its own'],
]);

/** What runtime/orchestration/host.js createHostContext() provides. */
export const HOST_CONTEXT = new Set([
  'version', 'host', 'bus', 'html', 'body', 'main', 'route', 'features', 'regions',
  'runtimePolicy', 'now', 'timers', 'observers', 'addCleanup', 'addTimer', 'addObserver', 'cleanup',
]);

/** What site.js puts on ctx beyond createHostContext(). */
export const SITE_CONTEXT = new Set([
  ...HOST_CONTEXT, 'registry', 'featureLab', 'routeFamily', 'pageCategory', 'debug', 'moduleAudit',
  'moduleSkipAuditKeys', 'resourceHints', 'resourceReadiness', 'pageAttentionTimers', 'cleanupStack',
  'clearTimers', 'destroy', 'disconnectObservers', 'runtimeTokensCleanup', 'pageSettleWatch', 'layoutShiftAudit',
]);

export function loadTargetFromDef(def) {
  const spec = String(def.load).match(/import\(\s*['"]([^'"]+)['"]\s*\)/)?.[1];
  return spec ? path.posix.normalize(path.posix.join(CATALOG_DIR, spec)) : null;
}

function resolveImport(from, specifier) {
  if (!specifier || /^(?:https?:)?\/\//.test(specifier)) return null;
  if (specifier.startsWith('/public/js/')) return specifier.slice(1).split(/[?#]/)[0];
  if (specifier.startsWith('.')) return path.posix.normalize(path.posix.join(path.posix.dirname(from), specifier)).split(/[?#]/)[0];
  return null;
}

function unwrapObjectLiteral(expr) {
  if (!expr) return null;
  if (expr.type === 'ObjectExpression') return expr;
  if (expr.type === 'CallExpression' && expr.arguments.length === 1) {
    return unwrapObjectLiteral(expr.arguments[0]);
  }
  if (expr.type === 'ParenthesizedExpression') return unwrapObjectLiteral(expr.expression);
  return null;
}

function readStaticValue(node) {
  if (!node) return null;
  const text = stringValue(node);
  if (text !== undefined) return text.trim();
  if (node.type === 'ArrayExpression') {
    return node.elements.map(readStaticValue).filter(Boolean);
  }
  if (node.type === 'CallExpression' && node.arguments.length === 1) {
    return readStaticValue(node.arguments[0]);
  }
  return null;
}

/** A property's key as written, quotes dropped: `contract`, `'contract'`, or `["contract"]`. */
const propertyKey = (source, prop) => sourceOf(source, prop.key).replace(/['"]/g, '');

const isPropertyAssignment = (prop) => prop.type === 'Property' && prop.kind === 'init' && !prop.method && !prop.shorthand;

/** Side-effect-free extraction of SPW_MODULE_EXPORT.contract from an ES module file. */
export function extractModuleExportContract(source = '', filename = 'module.js') {
  if (!source.includes('SPW_MODULE_EXPORT') && !source.includes('spwModule')) return null;
  const { program } = parseScript(filename, source, { lang: 'js' });
  for (const stmt of program.body) {
    if (stmt.type !== 'ExportNamedDeclaration' || stmt.declaration?.type !== 'VariableDeclaration') continue;
    for (const decl of stmt.declaration.declarations) {
      const name = decl.id.type === 'Identifier' ? decl.id.name : undefined;
      if (name !== 'SPW_MODULE_EXPORT' && name !== 'spwModule') continue;
      const obj = unwrapObjectLiteral(decl.init);
      if (!obj) continue;
      for (const prop of obj.properties) {
        if (!isPropertyAssignment(prop)) continue;
        if (propertyKey(source, prop) !== 'contract') continue;
        const contractObj = unwrapObjectLiteral(prop.value);
        if (!contractObj) continue;
        const out = {};
        for (const field of contractObj.properties) {
          if (!isPropertyAssignment(field)) continue;
          const fieldName = propertyKey(source, field);
          if (!fieldName) continue;
          const value = readStaticValue(field.value);
          if (value != null) out[fieldName] = value;
        }
        return Object.keys(out).length ? out : null;
      }
    }
  }
  return null;
}

export async function analyzePortableModules({
  root,
  defs,
  readersByToken = buildCssReaderIndex(root),
} = {}) {
  const { describeModuleHost } = await import(path.join(root, 'public/js/runtime/catalog/normalize.js'));
  const { formatModuleContractSpwLines, groupModuleUpdates } = await import(path.join(root, 'public/js/runtime/catalog/contract-spw.js'));

  const fileCache = new Map();
  const read = (file) => {
    if (!fileCache.has(file)) fileCache.set(file, readFileSync(path.join(root, file), 'utf8'));
    return fileCache.get(file);
  };

  const closures = new Map();
  const staticClosure = (entry) => {
    if (closures.has(entry)) return closures.get(entry);
    const seen = new Set();
    const lazy = new Set();
    const visit = (file) => {
      if (seen.has(file)) return;
      let source;
      try { source = read(file); } catch { return; }
      seen.add(file);
      for (const item of parseBrowserModuleImports(source, file)) {
        const target = resolveImport(file, item.specifier);
        if (!target) continue;
        if (item.kind === 'dynamic') lazy.add(target);
        else visit(target);
      }
    };
    visit(entry);
    const result = { files: [...seen].sort(), lazy: [...lazy].filter((file) => !seen.has(file)).sort() };
    closures.set(entry, result);
    return result;
  };

  const documentUrls = (files) => {
    const found = [];
    for (const file of files) {
      if (URL_SAFE.has(file)) continue;
      const lines = read(file).split('\n');
      lines.forEach((line, index) => {
        if (/^\s*(?:\/\/|\*|\/\*)/.test(line)) return;
        for (const [pattern, reason] of DOCUMENT_URLS) {
          if (pattern.test(line)) found.push({ file, line: index + 1, reason });
        }
      });
    }
    return found;
  };

  const exportShape = (entry) => {
    const text = read(entry);
    if (/export\s+const\s+SPW_MODULE_EXPORT\b/.test(text)) return 'SPW_MODULE_EXPORT';
    if (/export\s+const\s+spwModule\b/.test(text)) return 'spwModule';
    const init = text.match(/export\s+(?:async\s+)?function\s+(init[A-Z]\w*)/)?.[1];
    return init || 'none';
  };

  const report = defs.map((def) => {
    const entry = loadTargetFromDef(def);
    const host = describeModuleHost(def);
    if (!entry) return { id: def.id, verdict: 'site-only', declared: host.portability, blockers: ['no load path'], contract: null };
    const entryText = read(entry);
    const closure = staticClosure(entry);
    const coupled = [];
    for (const file of closure.files) {
      if (INTERFACE_PORTABLE.has(file)) continue;
      for (const [pattern, reason] of SITE_COUPLED) if (pattern.test(file)) coupled.push({ file, reason });
    }
    const urls = documentUrls(closure.files);
    const ctxReads = [...new Set([...entryText.matchAll(/\bctx\??\.([A-Za-z_$][\w$]*)/g)].map((match) => match[1]))].sort();
    const extraCtx = ctxReads.filter((field) => SITE_CONTEXT.has(field) && !HOST_CONTEXT.has(field));
    const written = groupModuleUpdates(def.updates).flatMap(({ names }) => names);
    const coverage = new Map();
    for (const name of written) for (const file of readersByToken.get(name) || []) coverage.set(file, (coverage.get(file) || 0) + 1);
    const primary = [...coverage].filter(([, count]) => count * 2 >= written.length).map(([file]) => `/${file}`).sort();
    const alsoRead = [...coverage].filter(([, count]) => count * 2 < written.length).map(([file]) => `/${file}`).sort();
    const bytes = closure.files.reduce((sum, file) => sum + statSync(path.join(root, file)).size, 0);
    const blockers = [
      ...coupled.map(({ file, reason }) => `imports ${file.replace('public/js/', '')} (${reason})`),
      ...urls.map(({ file, line, reason }) => `${reason} at ${file.replace('public/js/', '')}:${line}`),
      ...extraCtx.map((field) => `reads ctx.${field}, which a host context does not provide`),
    ];
    const verdict = blockers.length ? 'site-only' : host.portability;
    return {
      id: def.id,
      verdict,
      declared: host.portability,
      needs: host.needs,
      entry: `/${entry}`,
      export: exportShape(entry),
      contract: extractModuleExportContract(entryText, entry),
      selector: def.selector || null,
      rootMode: def.rootMode || 'single',
      closure: closure.files.length,
      lazy: closure.lazy.length,
      bytes,
      css: { primary, alsoRead },
      blockers,
      describes: def.describes || null,
      spw: formatModuleContractSpwLines(def),
    };
  }).sort((a, b) => a.id.localeCompare(b.id));

  return report;
}
