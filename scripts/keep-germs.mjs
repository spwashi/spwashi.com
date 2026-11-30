#!/usr/bin/env node
/**
 * Shelve chosen germs in the site: design/components/germs.spw.
 *
 *   npm run visual:keep -- region/home-hook@pocket
 *   npm run visual:keep -- home-hook --note "the entry spine, as a link preview"
 *   npm run visual:keep -- --list
 *
 * A germ id is <flow>/<still id>@<frame>; a bare still id keeps every flow and frame of it.
 * Draws from the ledger (every germ's latest stable reading, across runs and
 * profiles) with the newest run's reading on top, or only from --from <run dir>.
 * Only the stable reading is shelved; a re-keep without --note keeps the old note.
 */

import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { LEDGER_DIR, SHELF_PATH, siteStamp, stableGerm, upsertKeptBlock } from './lib/visual-capture-germ-keeping.mjs';
import { ROOT } from './lib/chrome-headless-harness.mjs';

const PACK_ROOT = path.join(ROOT, 'design/components/captures');

function parseArgs(argv) {
  const options = { ids: [], note: '', from: null, list: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--list') options.list = true;
    else if (arg === '--note' && argv[i + 1] != null) options.note = argv[++i];
    else if (arg.startsWith('--note=')) options.note = arg.slice(7);
    else if (arg === '--from' && argv[i + 1]) options.from = argv[++i];
    else if (arg.startsWith('--from=')) options.from = arg.slice(7);
    else if (!arg.startsWith('-')) options.ids.push(...arg.split(',').filter(Boolean));
  }
  return options;
}

async function readJson(file) {
  try { return JSON.parse(await readFile(file, 'utf8')); } catch { return null; }
}

async function runGerms(runDir) {
  const pack = await readJson(path.join(runDir, 'germs.json'));
  return (pack?.germs || []).map((germ) => stableGerm(germ));
}

/** Stable readings by germ id: the ledger's, then the newest run's on top (or one run, with --from). */
async function candidates(from) {
  if (from) return { source: path.relative(ROOT, from), entries: await runGerms(from) };
  const byId = new Map();
  let ledgerFiles = [];
  try { ledgerFiles = (await readdir(path.join(PACK_ROOT, LEDGER_DIR))).filter((name) => name.endsWith('.json')); } catch { /* no ledger yet */ }
  for (const name of ledgerFiles) {
    const ledger = await readJson(path.join(PACK_ROOT, LEDGER_DIR, name));
    for (const entry of ledger?.germs || []) byId.set(entry.germId, entry);
  }
  const latest = await readJson(path.join(PACK_ROOT, 'runs', 'latest.json'));
  if (latest?.path) {
    for (const entry of await runGerms(path.join(PACK_ROOT, latest.path))) byId.set(entry.germId, entry);
  }
  const source = `the germ ledger${latest?.path ? ` and ${latest.path}` : ''}`;
  return { source, entries: [...byId.values()].sort((a, b) => a.germId.localeCompare(b.germId)) };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help || (!options.list && !options.ids.length)) {
    process.stdout.write(`visual:keep — shelve chosen germs in ${SHELF_PATH}

  npm run visual:keep -- <germ id | still id> [more] [--note "why"] [--from <run dir>]
  npm run visual:keep -- --list      germ ids in the latest run

A germ id is <flow>/<still id>@<frame> (region/home-hook@pocket); a bare still id keeps
every flow and frame of it. Run npm run visual:germs first.
`);
    return options.help ? 0 : 1;
  }
  const { source, entries: germs } = await candidates(options.from ? path.resolve(options.from) : null);
  if (!germs.length) {
    process.stderr.write(`[visual:keep] no germs in ${source}; run npm run visual:germs first\n`);
    return 1;
  }
  if (options.list) {
    process.stdout.write(germs.map((germ) => `${germ.germId}\t${germ.line}`).join('\n') + '\n');
    return 0;
  }

  const chosen = [];
  const missing = [];
  for (const id of options.ids) {
    const hits = germs.filter((germ) => germ.germId === id || germ.subjectId === id);
    if (hits.length) chosen.push(...hits);
    else missing.push(id);
  }
  if (missing.length) {
    process.stderr.write(`[visual:keep] not in ${source}: ${missing.join(', ')} (npm run visual:keep -- --list)\n`);
    if (!chosen.length) return 1;
  }

  const shelfPath = path.join(ROOT, SHELF_PATH);
  let shelf = '';
  try { shelf = await readFile(shelfPath, 'utf8'); } catch { /* first keep */ }
  const kept = `${new Date().toISOString().slice(0, 10)} at ${siteStamp(ROOT).split(' ')[0]}`;
  for (const germ of chosen) {
    shelf = upsertKeptBlock(shelf, germ, { note: options.note, kept });
  }
  await writeFile(shelfPath, shelf);
  process.stdout.write(`[visual:keep] ${chosen.length} germ${chosen.length === 1 ? '' : 's'} on ${SHELF_PATH}: ${chosen.map((g) => g.germId).join(', ')}\n`);
  return 0;
}

// A reader that stops early (--list | head) closes the pipe; that is not an error.
process.stdout.on('error', (error) => {
  if (error.code === 'EPIPE') process.exit(0);
  throw error;
});

main().then((code) => {
  process.exitCode = code ?? 0;
});
