#!/usr/bin/env node
/**
 * Design catalog — traceability across site-specific surfaces.
 *
 * Scans:
 *   every *.css  (CSS selectors reading data-spw-*, --token defs, var() reads)
 *   every *.html (data-spw-* attribute usages with literal values)
 *   every *.js / *.mjs outside scripts/ (dataset.spw* writes, setAttribute)
 *   every *.spw  (prose that names attributes or tokens — philosophy links)
 *
 * Emits:
 *   design/catalog/catalog.json   machine-readable cross-reference
 *   design/catalog/catalog.css    catalog-only chrome (added to style)
 *   design/catalog/index.html     literate, navigable view
 *
 * Output lives under design/ because that's the design hub; the scan stays
 * scoped to the site rather than the installed workbench/tooling subtree.
 * Zero deps.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import {
  CATALOG_CSS,
  CATALOG_FIELD_GUIDE_CSS,
  CATALOG_JS,
} from './lib/catalog/assets.mjs';
import {
  renderAssetIndex,
  renderCatalogOverview,
  renderSystemsIndex,
  renderTokenIndex,
} from './lib/catalog/render.mjs';
import {
  ROOT_DIR,
  buildFileToLayer,
  collectImageAssets,
  collectImageUsage,
  computeOrphans,
  generatedAtForRun,
  parseArgs,
  parseCss,
  printHelp,
  readOptionalTextFile,
  relRepo,
  scanHtml,
  scanJs,
  scanSpwDocs,
  serializeAttributes,
  serializeTokens,
  walk,
} from './lib/catalog/scanners.mjs';

export {
  catalogGeneratedAtFromText,
  collectHtmlImageReferences,
  createLineLocator,
  routeHrefForHtmlFile,
  shouldIgnoreRelativePath,
} from './lib/catalog/scanners.mjs';

const __filename = fileURLToPath(import.meta.url);

async function writeOrCheckFile(filePath, contents, options) {
  if (!options.check) {
    await fs.writeFile(filePath, contents);
    return false;
  }

  let existing = null;

  try {
    existing = await fs.readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
  }

  return existing !== contents;
}

async function writeOutputs(outputDir, outputEntries, options) {
  await fs.mkdir(outputDir, {recursive: true});

  const changed = [];

  for (const [filename, renderContents] of outputEntries) {
    const filePath = path.join(outputDir, filename);
    await fs.mkdir(path.dirname(filePath), {recursive: true});
    const contents = typeof renderContents === 'function' ? renderContents() : renderContents;
    const differs = await writeOrCheckFile(filePath, contents, options);

    if (differs) {
      changed.push(relRepo(filePath));
    }
  }

  if (options.check && changed.length) {
    throw new Error(`[catalog] --check failed; generated files differ: ${changed.join(', ')}`);
  }

  return changed;
}

async function main() {
  const options = parseArgs(process.argv.slice(2));

  if (options.help) {
    printHelp();
    return;
  }

  const outputRelativePath = relRepo(options.outDir);
  const styleCssText = await readOptionalTextFile(path.join(ROOT_DIR, 'public/css/style.css'));
  const fileToLayer = buildFileToLayer(styleCssText);

  const allFiles = await walk(ROOT_DIR, {outputRelativePath});

  const cssFiles = allFiles.filter((filePath) => filePath.endsWith('.css'));
  const htmlFiles = allFiles.filter((filePath) => filePath.endsWith('.html'));
  const jsFiles = allFiles.filter((filePath) => {
    const rel = relRepo(filePath);
    return (filePath.endsWith('.js') || filePath.endsWith('.mjs')) && !rel.startsWith('scripts/');
  });
  const spwFiles = allFiles.filter((filePath) => filePath.endsWith('.spw'));
  const imageUsage = await collectImageUsage(htmlFiles);
  const imageAssets = await collectImageAssets(allFiles, imageUsage);

  const {attributes, cssFiles: cssFileInfo, tokens} = await parseCss(cssFiles, fileToLayer);
  await scanHtml(htmlFiles, attributes);
  await scanJs(jsFiles, attributes);

  const docs = await scanSpwDocs(spwFiles, attributes, tokens);
  const attrs = serializeAttributes(attributes);
  const orphans = computeOrphans(attrs);
  const tokensSerialized = serializeTokens(tokens);

  const counts = {
    attributes: Object.keys(attrs).length,
    cssFiles: Object.keys(cssFileInfo).length,
    tokens: tokensSerialized.length,
    docs: Object.keys(docs).length,
    htmlFilesScanned: htmlFiles.length,
    jsFilesScanned: jsFiles.length,
    imageAssets: imageAssets.length,
    imageBuckets: new Set(imageAssets.map((asset) => asset.bucket)).size,
  };

  const generatedAt = await generatedAtForRun(options);
  attributes.clear();

  const outputEntries = [
    ['catalog.json', () => `${JSON.stringify({ generatedAt, counts, attributes: attrs, cssFiles: cssFileInfo, tokens: tokensSerialized, docs, orphans, imageAssets }, null, 2)}\n`],
    ['catalog.css', () => `${CATALOG_CSS.trim()}\n\n${CATALOG_FIELD_GUIDE_CSS.trim()}\n`],
    ['catalog.js', () => `${CATALOG_JS.trim()}\n`],
    ['index.html', () => renderCatalogOverview({
      attrs,
      cssFiles: cssFileInfo,
      tokens,
      docs,
      orphans,
      imageAssets,
      generatedAt,
      counts,
    })],
    ['assets/index.html', () => renderAssetIndex({
      imageAssets,
      generatedAt,
      counts,
    })],
    ['tokens/index.html', () => renderTokenIndex({
      tokens,
      generatedAt,
      counts,
    })],
    ['systems/index.html', () => renderSystemsIndex({
      attrs,
      cssFiles: cssFileInfo,
      docs,
      orphans,
      generatedAt,
      counts,
    })],
  ];

  await writeOutputs(options.outDir, outputEntries, options);

  if (!options.quiet) {
    console.log(`[catalog] ${options.check ? 'checked' : 'wrote'} ${relRepo(path.join(options.outDir, 'index.html'))}`);
    console.log(`[catalog] ${counts.attributes} attributes • ${counts.tokens} tokens • ${counts.cssFiles} css files • ${counts.docs} spw docs • ${counts.imageAssets} images`);
    console.log(`[catalog] scanned ${counts.htmlFilesScanned} html • ${counts.jsFilesScanned} js • ${cssFiles.length} css • ${spwFiles.length} spw`);
    console.log(`[catalog] orphans: css-only=${orphans.attrsInCssNotHtml.length} html-only=${orphans.attrsInHtmlNotCss.length} no-doc=${orphans.attrsWithNoDoc.length}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
