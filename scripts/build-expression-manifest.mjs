/**
 * Build the authored-expression manifest.
 *
 * 441 `data-spw-semantic-expression` values are declared across the routes and
 * the runtime has never known anything about them beyond the string. They are
 * valid Spw — `npm run spw:integrity` confirms all 441 parse into a container
 * sequence — but valid and inert, because the parser lives in the workbench and
 * the workbench parser is not on the critical path.
 *
 * So the parse for kinship happens here, at build time, and the browser
 * receives the result. The page works with none of this. A runtime parser is
 * still available on demand (`__SPW_SITE__.parser.parse`) so rival readings
 * can be checked against the kernel without making every page wait for it.
 *
 * What a parse yields, and why it is more than the string:
 *
 *   subject     the leading identifier — `settings` in settings[tune]{…}
 *   mode        the frame parameter — what the subject is being read as
 *   parts       the body terms — what it is composed of
 *   projection  the capsule — `<publish>`, `<bridge>`, where it goes
 *   scope       the scene, before the subject or between the body and the capsule
 *   charge      a leading valence chain — `boon.honk` — omitted when empty
 *
 * The first version of this also emitted a `rank` — a count of distinct
 * container kinds in the parse tree, meant as a hypergeometric dimension. It
 * was measured and dropped: 425 of 441 expressions scored identically, and max
 * tree depth was 7 for 438 of them. The grammar builds the same containers for
 * every authored expression, so nothing about the *tree* discriminates. A
 * constant presented as a dimension is worse than no dimension.
 *
 * What varies is the content, and it varies a lot: 205 distinct subjects, 292
 * modes, 501 parts, and 423 of 441 expressions share at least one of those with
 * another expression. That sharing is the real higher-order structure — and it
 * is already named in the site's physics. @electrostatic_affordances calls it
 * inductance: "Cluster + :has([data-spw-operator=X]). Kin of the same terminal
 * share momentum." Two expressions that share a subject, a mode, or a body part
 * are kin, and the graph of that kinship is what the runtime can spend.
 *
 * The kin index is deliberately *not* shipped. It is derivable from data already
 * in this file, so emitting it alongside would be duplication that can drift
 * from its source; the runtime builds it on mount instead. Both that build and
 * the 47KB it would have added land off the critical path — expression-resonance
 * mounts at IDLE and imports this manifest dynamically — so the choice is about
 * having one source of truth, not about speed.
 *
 * Route lists are dropped for the same reason: resonance needs the shape, not
 * the provenance. Where each line stands goes to public/data/spw-lines.json
 * instead (scripts/lib/line-index.mjs), read when a line is held or searched for.
 *
 * Handle seeds from the .spw canon (each #>name with its #: claims, and each
 * @name: path) shipped here from d779d339 to 2026-10-25: 195 KB of a 338 KB
 * module, and nothing read them. They stay out until a reader asks, and then
 * they go in that reader's own module, so the routes are this file's only input.
 *
 * Uses parse(), never parseExpression() — see .spw/README.md#known-workbench-gaps
 * for why the two disagree and why the standalone one truncates silently.
 *
 * Usage:
 *   npm run manifest:expressions
 */

import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kernelJoinFromTokens, readBodyJoins, readCompoundJoin, readExpressionSlots, readJoinChain } from '../public/js/semantic/expression-query.js';
import { buildLineIndex, lineIndexText } from './lib/line-index.mjs';
import { computeExpressionSourceStamp } from './lib/manifest-stamp.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/js/generated/spw-expressions.js');
/** The same lines with the rooms that say them, read when a line is held or searched for. */
const LINES = path.join(ROOT, 'public/data/spw-lines.json');

const SKIP = new Set([
  'node_modules', 'dist', 'dist-vite', '.git', '.spw', '.agents', '.references', '.tmp',
  'coverage', 'tmp', 'scripts', 'src',
]);

const HTML_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };

/** Only the entities an attribute value can legally contain. Not a general
 *  HTML decoder — this file reads raw bytes, the one place in the pipeline
 *  that has to undo what every other consumer (DOM parsing) does for free. */
function decodeHtmlEntities(value = '') {
  return value.replace(/&(amp|lt|gt|quot|apos|#39);/g, (_, name) => HTML_ENTITIES[name]);
}

async function collectRoutes(dir = ROOT, out = []) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP.has(entry.name)) continue;
      await collectRoutes(full, out);
    } else if (entry.name === 'index.html') {
      out.push(full);
    }
  }
  return out;
}

/**
 * Pull subject / mode / parts / projection out of the authored form without
 * re-deriving them from the tree. The parse is what proves the expression is
 * well-formed; these are the fields the runtime actually wants, and reading
 * them off the source keeps the manifest small enough to ship.
 *
 * A declared compound (`A ~ B`, `A & B`, `A ^ B`, `A @ B`) is two full
 * operand expressions, not one — compound-expressions.spw's own plan named
 * this exact gap ("readShape does not yet look"). `tokens` covers the whole
 * wrapped `expression = A ~ B` parse, so kernelJoinFromTokens on it would mix
 * identifiers from both operands; the compound case is handled string-only
 * (readJoinChain per operand), matching shapeFromExpression's runtime
 * behavior, before the token-based kernel path ever runs.
 */
function readShape(expression, tokens) {
  const compound = readCompoundJoin(expression);
  if (compound) {
    return {
      ...readShape(compound.left, []),
      compound: {
        operator: compound.operator,
        bond: compound.bond,
        right: readShape(compound.right, []),
      },
    };
  }
  const kernel = kernelJoinFromTokens(tokens);
  const chain = readJoinChain(expression);
  const slots = readExpressionSlots(expression);
  const join = kernel.kind !== 'none' ? kernel : chain;
  const body = readBodyJoins(slots.body);
  // kernelJoinFromTokens scans every IDENTIFIER in the whole wrapped
  // `expression = subject[mode]{body}` parse, not just the body — for
  // crawl/project its returned .parts is that whole token stream (caught
  // 2026-09-03: cauldron[garden]{sow ~> tend ~> harvest} produced
  // ["expression","cauldron","garden","sow","tend","harvest"], not
  // ["sow","tend","harvest"]). chain (readJoinChain, string-only) captures
  // just the {...} body via captureGroup before splitting, so it is body-
  // scoped by construction regardless of which of kernel/chain won the kind
  // above. ident is unaffected — it finds the one dotted identifier among
  // the tokens rather than returning the whole scan — so it keeps kernel.
  const parts = join.kind === 'crawl' || join.kind === 'project'
    ? chain.parts
    : join.kind === 'ident'
      ? join.parts
      : body.parts;
  const shape = {
    subject: slots.subject,
    mode: slots.mode,
    parts,
    projection: slots.projection,
    join: join.kind === 'none' ? body.kind : join.kind,
  };
  if (slots.operator) shape.operator = slots.operator;
  if (slots.scope) shape.scope = slots.scope;
  if (slots.postfix) shape.postfix = slots.postfix;
  if (slots.charge.length) shape.charge = slots.charge;
  return shape;
}

async function main() {
  let seed;
  try {
    seed = await import('../.spw/_workbench/packages/spw-seed/src/index.ts');
  } catch (error) {
    console.error('[expressions] parser unavailable — run under the workbench tsx loader');
    process.exitCode = 1;
    return;
  }

  const files = await collectRoutes();
  const seen = new Map();
  const pages = [];
  for (const file of files) {
    const source = await readFile(file, 'utf8');
    pages.push({ route: `/${path.relative(ROOT, file).replace(/index\.html$/, '')}`, html: source });
    for (const match of source.matchAll(/data-spw-semantic-expression="([^"]+)"/g)) {
      // The browser decodes attribute entities before any DOM/runtime code ever
      // sees this string, so parsing the raw file bytes without decoding first
      // is a build-only bug, not a real one — but it is a real one here. Two
      // authored expressions escape their <projection> as &lt;...&gt; rather
      // than a bare <...>, which both drops the projection from the shape
      // (the regex looks for a literal <) and, worse, feeds the literal `;`
      // inside &lt;/&gt; to kernelJoinFromTokens as if it were a real ordinal
      // connector — false-classifying a plain dot-joined body as "ordinal".
      const expression = decodeHtmlEntities(match[1]);
      if (!seen.has(expression)) seen.set(expression, new Set());
      seen.get(expression).add(`/${path.relative(ROOT, file).replace(/index\.html$/, '')}`);
    }
  }

  const manifest = {};
  const skipped = [];
  for (const expression of seen.keys()) {
    const result = seed.parse(`expression = ${expression}\n`);
    if (!result.success || (result.errors || []).length) {
      skipped.push(expression);
      continue;
    }

    const kinds = new Set();
    if (result.ast) seed.walkAST(result.ast, (node) => kinds.add(node.type));
    if (!kinds.has('Capsule') && !kinds.has('Operation')) {
      skipped.push(expression);
      continue;
    }

    // Shape only — see the header on why routes and the kin index are omitted.
    manifest[expression] = readShape(expression, result.tokens);
  }

  // What the harvest read, so the pre-commit check can tell a stale manifest from a current one.
  const sourceStamp = await computeExpressionSourceStamp();

  await mkdir(path.dirname(OUT), { recursive: true });
  const body = `/**
 * GENERATED by scripts/build-expression-manifest.mjs — do not edit.
 *
 * Parsed shape of every data-spw-semantic-expression authored in the routes.
 * The parse happened at build time in the workbench; the browser only reads.
 * See .spw/conventions/arrival-electrostatics.spw and runtime/expression-hypergeometry.js.
 */

export const SPW_EXPRESSION_MANIFEST = Object.freeze(${JSON.stringify(manifest, null, 0)});

export const SPW_EXPRESSION_MANIFEST_META = Object.freeze({
  expressions: ${Object.keys(manifest).length},
  sourceStamp: '${sourceStamp}',
  builtBy: 'scripts/build-expression-manifest.mjs',
  parser: 'spw-seed parse() — not parseExpression(), which truncates',
});
`;
  await writeFile(OUT, body, 'utf8');
  const placed = buildLineIndex(pages, manifest);
  await writeFile(LINES, lineIndexText(placed), 'utf8');

  console.log(`[expressions] ${Object.keys(manifest).length} parsed expressions → ${path.relative(ROOT, OUT)}`);
  console.log(`[expressions] ${placed.lines.length} lines in ${Object.keys(placed.rooms).length} rooms → ${path.relative(ROOT, LINES)}`);
  if (skipped.length) {
    console.log(`[expressions] ${skipped.length} skipped (did not structure):`);
    for (const expression of skipped.slice(0, 5)) console.log(`  ${expression}`);
  }
}

main().catch((error) => {
  console.error('[expressions]', error);
  process.exitCode = 1;
});
