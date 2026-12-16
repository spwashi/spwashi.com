#!/usr/bin/env node
/**
 * What the captures saw the runtime write that no module declares.
 *
 * The runtime atlas and audit:arrival-geometry both read the catalog's
 * `updates`. A write a module leaves off that list is invisible to both: the
 * atlas shows no writer for the CSS that reads it, and a passive write that
 * reflows after first paint never counts as an arrival coupling.
 * audit:module-writers holds root writes to their declarations; nothing holds
 * writes on ordinary elements (root-write-census.mjs follows html and body at
 * runtime). Germs record, per still, which attributes the
 * runtime wrote on the captured subject (assumes.written). This census joins
 * the newest germs run against MODULE_DEFS and the authored CSS:
 *
 *   observed    attributes the runtime wrote on captured subjects
 *   undeclared  observed, but named in no module's `updates`
 *   lays out    undeclared, and read by a rule that changes layout, matched
 *               and gated exactly as audit:arrival-geometry matches them.
 *               Germs see writes on ordinary elements, so a selector that
 *               anchors the attribute on html, body or :root is not counted
 *               here; root writes belong to audit:module-writers.
 *   shared      named in the `updates` of two or more modules
 *
 * Read-only, and it always exits 0: this is a sensor, not a gate.
 *
 *   node --import ./scripts/lib/register-public-imports.mjs scripts/undeclared-write-census.mjs
 *     --list       each undeclared attribute that lays out, with its stills,
 *                  rules and writing files, then the shared names
 *     --json       the whole census, machine-readable
 *     --run <dir>  a germs run directory instead of the newest one
 */

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { MODULE_DEFS } from '../public/js/runtime/catalog/index.js';
import { analyzeCssSource } from './audit-arrival-geometry.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_JS = path.join(ROOT, 'public/js');
const CATALOG_DIR = path.join(PUBLIC_JS, 'runtime/catalog');
const RUNS_DIR = path.join(ROOT, 'design/components/captures/runs');
const LOADER = path.join(PUBLIC_JS, 'runtime/orchestration/loader.js');
const SITE_BOOT = path.join(PUBLIC_JS, 'site.js');

/* Kernel transport every module imports; as in audit:module-writers, its
   helpers carry other modules' writes and own none. */
const SHARED_TRANSPORT = new Set(['kernel/dom-contracts.js', 'kernel/shared.js', 'kernel/bus.js', 'kernel/instrumentation.js']
  .map((file) => path.join(PUBLIC_JS, file)));

const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');

function listDirs(dir) {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  } catch {
    return [];
  }
}

/** Newest germs run: runs/<day>/germs/<time--hash>/germs.json. */
function newestGermsRun() {
  for (const day of listDirs(RUNS_DIR).reverse()) {
    const germsDir = path.join(RUNS_DIR, day, 'germs');
    for (const run of listDirs(germsDir).reverse()) {
      if (existsSync(path.join(germsDir, run, 'germs.json'))) return path.join(germsDir, run);
    }
  }
  return null;
}

function observedWrites(runDir) {
  const doc = JSON.parse(readFileSync(path.join(runDir, 'germs.json'), 'utf8'));
  const germs = doc.germs || [];
  const counts = new Map();
  let stillsWithWrites = 0;
  for (const germ of germs) {
    const assumes = typeof germ.assumes === 'string' ? JSON.parse(germ.assumes) : (germ.assumes || {});
    const written = (assumes.written || []).filter((name) => typeof name === 'string');
    if (written.length) stillsWithWrites += 1;
    for (const name of written) counts.set(name, (counts.get(name) || 0) + 1);
  }
  return { counts, stills: germs.length, stillsWithWrites };
}

function declaredWrites(defs) {
  const owners = new Map();
  for (const def of defs) {
    for (const update of def.updates || []) {
      const name = String(update).match(/(data-[a-z0-9-]+)/)?.[1];
      if (!name) continue;
      if (!owners.has(name)) owners.set(name, new Set());
      owners.get(name).add(`${def.id}(${def.when})`);
    }
  }
  return owners;
}

function walk(dir, keep, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['bundles', 'generated', 'typed'].includes(entry.name)) walk(full, keep, out);
    } else if (keep(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

/** Layout rules per attribute, matched and gated as audit:arrival-geometry does,
    with the values those selectors key on. Matching is by name, as the gate
    matches, so a name with two meanings shows up as one: the values tell them
    apart (route names on data-spw-surface are not what a region is given). */
function layoutReaders(names) {
  const attrOwners = new Map([...names].filter((name) => name.startsWith('data-spw-')).map((name) => [name, ['(undeclared)']]));
  const readers = new Map();
  const values = new Map();
  if (!attrOwners.size) return { readers, values };
  for (const file of walk(path.join(ROOT, 'public/css'), (name) => name.endsWith('.css'))) {
    const elementOnly = readFileSync(file, 'utf8').replace(/(\bhtml|\bbody|:root)\[data-spw-/g, '$1[data-root-spw-');
    for (const row of analyzeCssSource(elementOnly, attrOwners, rel(file))) {
      if (!readers.has(row.attr)) readers.set(row.attr, []);
      readers.get(row.attr).push({ file: row.file.replace(/^public\/css\//, ''), count: row.count, props: row.props });
      if (!values.has(row.attr)) values.set(row.attr, new Set());
      for (const match of elementOnly.matchAll(new RegExp(`\\[${escape(row.attr)}[~|^$*]?=\\s*["']?([^"'\\]]+)`, 'g'))) {
        values.get(row.attr).add(match[1].trim());
      }
    }
  }
  return { readers, values };
}

const IMPORT = /(?:^|\n)\s*(?:import|export)\s[^;]*?from\s*['"]([^'"]+)['"]/g;

function entryFileFor(def) {
  const specifier = String(def.load || '').match(/import\(\s*['"`]([^'"`]+)['"`]\s*\)/)?.[1];
  if (!specifier) return null;
  return specifier.startsWith('/') ? path.join(ROOT, specifier) : path.resolve(CATALOG_DIR, specifier);
}

/** Which modules reach each file through local imports; a module owns its own entry file outright. */
function reachMap(defs, sources) {
  const reach = new Map();
  const entries = new Map();
  const modules = [
    ...defs.map((def) => ({ id: def.id, file: entryFileFor(def) })),
    { id: '(module-loader)', file: LOADER },
    { id: '(site boot)', file: SITE_BOOT },
  ];
  for (const { id, file } of modules) {
    if (!file) continue;
    entries.set(file, id);
    const seen = new Set();
    const stack = [file];
    while (stack.length) {
      const next = stack.pop();
      if (seen.has(next) || !sources.has(next)) continue;
      seen.add(next);
      if (!reach.has(next)) reach.set(next, new Set());
      reach.get(next).add(id);
      for (const match of sources.get(next).matchAll(IMPORT)) {
        const specifier = match[1];
        if (specifier.startsWith('/public/')) stack.push(path.join(ROOT, specifier));
        else if (specifier.startsWith('.')) stack.push(path.resolve(path.dirname(next), specifier));
      }
    }
  }
  return { reach, entries };
}

const datasetKey = (name) => name.replace(/^data-/, '').replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Whether source writes an attribute: setAttribute, dataset assignment, or a
    dataset key handed to a write helper. Reads and comparisons do not count. */
export function writesAttribute(name, source) {
  const key = escape(datasetKey(name));
  return [
    new RegExp(`(?:setAttribute|toggleAttribute)\\(\\s*['"\`]${escape(name)}['"\`]`),
    new RegExp(`dataset\\??\\.${key}\\s*=(?!=)`),
    new RegExp(`dataset\\[\\s*['"\`]${key}['"\`]\\s*\\]\\s*=(?!=)`),
    new RegExp(`\\b(?:writeDataset\\w*|setDataset\\w*|writeData\\w*|setOrReplace|setIfMissing|writer|write)\\(\\s*(?:[\\w.]+\\s*,\\s*)?['"\`]${key}['"\`]`),
  ].some((pattern) => pattern.test(source));
}

function writersOf(name, sources, { reach, entries }) {
  const out = [];
  for (const [file, source] of sources) {
    if (SHARED_TRANSPORT.has(file) || !writesAttribute(name, source)) continue;
    const owner = entries.get(file);
    const reachedBy = [...(reach.get(file) || [])].sort();
    out.push({
      file: rel(file).replace(/^public\/js\//, ''),
      owner: owner || (reachedBy.length === 1 ? reachedBy[0] : null),
      reachedBy: owner || reachedBy.length === 1 ? [] : reachedBy,
    });
  }
  return out;
}

export function takeCensus({ runDir = newestGermsRun(), defs = MODULE_DEFS } = {}) {
  if (!runDir) return null;
  const { counts, stills, stillsWithWrites } = observedWrites(runDir);
  const declared = declaredWrites(defs);
  const undeclared = [...counts.keys()].filter((name) => !declared.has(name));
  const { readers, values } = layoutReaders(undeclared);
  const sources = new Map(walk(PUBLIC_JS, (name) => name.endsWith('.js')).map((file) => [file, readFileSync(file, 'utf8')]));
  const graph = reachMap(defs, sources);
  const laysOut = undeclared
    .filter((name) => readers.has(name))
    .map((name) => ({
      name,
      stills: counts.get(name),
      rules: readers.get(name).reduce((sum, row) => sum + row.count, 0),
      readers: readers.get(name),
      keyedOn: [...(values.get(name) || [])].sort(),
      writers: writersOf(name, sources, graph),
    }))
    .sort((a, b) => b.stills - a.stills || b.rules - a.rules);
  const shared = [...declared.entries()]
    .filter(([, owners]) => owners.size > 1)
    .map(([name, owners]) => ({ name, owners: [...owners].sort(), stills: counts.get(name) || 0 }))
    .sort((a, b) => b.stills - a.stills || a.name.localeCompare(b.name));
  return {
    run: rel(runDir),
    stills,
    stillsWithWrites,
    observed: counts.size,
    declared: counts.size - undeclared.length,
    undeclared: undeclared.length,
    laysOut,
    shared,
  };
}

function headline(census) {
  const rules = census.laysOut.reduce((sum, row) => sum + row.rules, 0);
  return `[audit:undeclared-writes] ${census.observed} attributes written on ${census.stillsWithWrites} of ${census.stills} stills`
    + ` · ${census.declared} declared · ${census.undeclared} undeclared, ${census.laysOut.length} of them in layout rules (${rules} rules)`
    + ` · ${census.shared.length} names declared by two or more modules · ${census.run.replace(/^design\/components\/captures\/runs\//, '')}`;
}

function listing(census) {
  const lines = ['', 'undeclared, in layout rules (stills · rules · where · written by):'];
  for (const row of census.laysOut) {
    const where = row.readers.map((reader) => `${reader.file}×${reader.count}`).join(', ');
    const props = [...new Set(row.readers.flatMap((reader) => reader.props))].join(', ');
    const writers = row.writers.length
      ? row.writers.map((writer) => `${writer.file} → ${writer.owner || `shared: ${writer.reachedBy.join(', ') || 'no module reaches it'}`}`).join('; ')
      : 'no static writer found';
    lines.push(`  ${row.name}  ${row.stills} stills · ${row.rules} rules (${props})`);
    const keyed = row.keyedOn.length
      ? ` · keyed on ${row.keyedOn.slice(0, 6).join(', ')}${row.keyedOn.length > 6 ? ` and ${row.keyedOn.length - 6} more` : ''}`
      : ' · keyed on presence';
    lines.push(`      read in ${where}${keyed}`);
    lines.push(`      written by ${writers}`);
  }
  lines.push('', 'declared by two or more modules (stills it was seen on):');
  for (const row of census.shared) lines.push(`  ${row.name}  ${row.stills} · ${row.owners.join(', ')}`);
  return lines.join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const runArg = args.includes('--run') ? path.resolve(args[args.indexOf('--run') + 1] || '') : null;
  const census = takeCensus(runArg ? { runDir: runArg } : {});
  if (!census) {
    console.log('[audit:undeclared-writes] no germs run under design/components/captures/runs; npm run visual:germs makes one');
  } else if (args.includes('--json')) {
    console.log(JSON.stringify(census, null, 2));
  } else {
    console.log(headline(census));
    if (args.includes('--list')) console.log(listing(census));
  }
}
