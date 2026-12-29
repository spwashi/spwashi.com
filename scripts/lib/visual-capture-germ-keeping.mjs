/**
 * Where germs are kept.
 *
 * Ledger (local): the capture pack root, which the site repository ignores, is
 * its own git repository. Each run commits its germs' stable reading to
 * germs/<profile>.spw and .json, so `git log -p germs/germs.spw` there shows
 * how a component's connections moved. Stills and run folders stay loose.
 * Nothing here touches the site repository or leaves the machine.
 *
 * Shelf (public): germs the creator chooses, written as Spw blocks to
 * design/components/germs.spw with an optional note. Only stable fields go
 * there; a run's timing (attribute counts, slides) never does.
 */

import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { germName } from './visual-capture-germs.mjs';

export const LEDGER_DIR = 'germs';
export const SHELF_PATH = 'design/components/germs.spw';

const LEDGER_IGNORE = [
  '# Only the germ ledger is history; stills and run folders stay loose.',
  '/*',
  '!/.gitignore',
  `!/${LEDGER_DIR}/`,
  '',
].join('\n');

/**
 * What a germ is and how it connects, without this run's timing. The run
 * lives in the ledger's commit message, so an unchanged reading makes no commit.
 */
export function stableGerm(germ = {}) {
  const subject = germ.subject || {};
  const ref = (entry) => entry.germId || entry.label || entry.name;
  return {
    germId: germ.germId,
    subjectId: germ.subjectId,
    flow: germ.flow,
    frame: germ.frame,
    route: germ.route,
    selector: germ.selector || null,
    line: germ.line,
    own: subject.authoredLine?.text || null,
    ownFrom: subject.authoredLine?.from || null,
    copyUnit: subject.copyUnit || null,
    destinations: (subject.destinations || []).map(({ operator, href }) => ({ operator, href })),
    subject: {
      kind: subject.kind || null,
      seat: subject.seat || null,
      operator: subject.operator || null,
      harmony: subject.harmony || null,
      tempo: subject.tempo || null,
      canopy: subject.canopy || null,
      ownMaterial: subject.ownMaterial || null,
    },
    within: (germ.within || []).map(ref),
    holds: (germ.holds || []).map(ref),
    kin: (germ.kin || []).map((k) => ({ germId: k.germId, shared: k.shared })),
    leans: {
      scripts: germ.assumes?.scripts || null,
      runtimeMade: Boolean(germ.assumes?.runtimeMade),
      pseudo: germ.assumes?.pseudo || [],
      contain: germ.assumes?.contain || null,
    },
    free: [...new Set((germ.free || []).map((f) => f.reality))],
    restage: germ.prompts?.restage || null,
    connect: germ.prompts?.connect || null,
  };
}

/** A full run replaces the ledger; a partial one (--ids, --changed) updates its own germs. */
export function mergeLedger(previous = [], next = [], { replace = false } = {}) {
  const byId = new Map(replace ? [] : previous.map((entry) => [entry.germId, entry]));
  for (const entry of next) byId.set(entry.germId, entry);
  return [...byId.values()].sort((a, b) => a.germId.localeCompare(b.germId));
}

export function formatLedgerSpw(entries = [], { profile = 'capture' } = {}) {
  const lines = [
    `# Germ ledger — ${profile}`,
    '# One line per still: ~subject[flow]{what it holds}<the realities that may re-stage it>',
    '',
    `#>germ_ledger_${germName(profile)}`,
    '#:operation #!cache',
    '#:fixity #!experimental',
    '',
  ];
  for (const entry of entries) {
    lines.push(`${germName(entry.germId)} = ${entry.line}  # ${entry.route}${entry.own ? ` · ${entry.own}` : ''}`);
  }
  return `${lines.join('\n')}\n`;
}

function ledgerGit(root, args) {
  // GIT_DIR pins every call to the ledger's own repository, never an enclosing one.
  return spawnSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, GIT_DIR: path.join(root, '.git'), GIT_WORK_TREE: root },
  });
}

export async function ensureLedgerRepo(root) {
  await mkdir(root, { recursive: true });
  if (!existsSync(path.join(root, '.git'))) {
    const init = ledgerGit(root, ['init', '-q']);
    if (init.status !== 0) throw new Error(`ledger init failed: ${init.stderr.trim()}`);
  }
  const ignorePath = path.join(root, '.gitignore');
  const current = existsSync(ignorePath) ? await readFile(ignorePath, 'utf8') : '';
  if (current !== LEDGER_IGNORE) await writeFile(ignorePath, LEDGER_IGNORE);
}

/** The site commit a run captured, and whether the tree had uncommitted work. */
export function siteStamp(siteRoot) {
  const head = spawnSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: siteRoot, encoding: 'utf8' });
  const dirty = spawnSync('git', ['status', '--porcelain'], { cwd: siteRoot, encoding: 'utf8' });
  const sha = head.status === 0 ? head.stdout.trim() : 'unknown';
  const changed = dirty.status === 0 ? dirty.stdout.split('\n').filter(Boolean).length : 0;
  return changed ? `${sha} +${changed} uncommitted` : sha;
}

/**
 * Write the run's stable germs into the ledger and commit if anything moved.
 * Returns { committed, sha, entries }.
 */
export async function recordGermLedger(root, {
  profile = 'capture',
  run = null,
  germs = [],
  replace = false,
  stamp = '',
} = {}) {
  await ensureLedgerRepo(root);
  const dir = path.join(root, LEDGER_DIR);
  await mkdir(dir, { recursive: true });
  const name = germName(profile, 'capture');
  const jsonPath = path.join(dir, `${name}.json`);
  let previous = [];
  try {
    previous = JSON.parse(await readFile(jsonPath, 'utf8')).germs || [];
  } catch { /* first run for this profile */ }
  const entries = mergeLedger(previous, germs.map((germ) => stableGerm(germ)), { replace });
  await writeFile(jsonPath, `${JSON.stringify({ kind: 'germ-ledger', profile, germs: entries }, null, 2)}\n`);
  await writeFile(path.join(dir, `${name}.spw`), formatLedgerSpw(entries, { profile }));

  const add = ledgerGit(root, ['add', '.gitignore', LEDGER_DIR]);
  if (add.status !== 0) throw new Error(`ledger add failed: ${add.stderr.trim()}`);
  const staged = ledgerGit(root, ['diff', '--cached', '--quiet']);
  if (staged.status === 0) return { committed: false, sha: null, entries };
  const message = `germs ${profile}: ${run || 'rebuild'}${stamp ? ` at ${stamp}` : ''}`;
  const commit = ledgerGit(root, ['commit', '-q', '-m', message]);
  if (commit.status !== 0) throw new Error(`ledger commit failed: ${(commit.stderr || commit.stdout).trim()}`);
  const sha = ledgerGit(root, ['rev-parse', '--short', 'HEAD']).stdout.trim();
  return { committed: true, sha, entries };
}

function spwText(value) {
  return String(value ?? '').replace(/`/g, "'").replace(/\s+/g, ' ').trim();
}

/** One kept germ as a Spw block for the public shelf. */
export function formatKeptBlock(entry, { note = '', kept = '' } = {}) {
  const sits = [
    entry.within?.length && `inside ${entry.within.join(', ')}`,
    entry.holds?.length && `holds ${entry.holds.join(', ')}`,
    entry.kin?.length && `kin ${entry.kin.map((k) => `${k.germId} (${k.shared.join(', ')})`).join('; ')}`,
  ].filter(Boolean).join('; ');
  const rows = [
    `  line = ${entry.line}`,
    entry.copyUnit && '  copy = ' + JSON.stringify(entry.copyUnit),
    entry.ownFrom && '  source = ' + JSON.stringify(entry.ownFrom),
    ...(entry.destinations || []).map(({ operator, href }, index) =>
      '  link_' + (index + 1) + ' = path[' + germName(operator, 'link') + ']{ ' + JSON.stringify(href) + ' }'),
    entry.own && `  own = \`${spwText(entry.own)}\``,
    `  route = \`${spwText(`${entry.route}${entry.selector ? ` ${entry.selector}` : ''}`)}\``,
    sits && `  sits = \`${spwText(sits)}\``,
    entry.restage && `  restage = \`${spwText(entry.restage)}\``,
    entry.connect && `  connect = \`${spwText(entry.connect)}\``,
    note && `  note = \`${spwText(note)}\``,
    kept && `  kept = \`${spwText(kept)}\``,
  ].filter(Boolean);
  return `${germName(entry.germId)} = .{\n${rows.join('\n')}\n}[reg=facet]\n`;
}

const SHELF_HEADER = [
  '# Kept germs — stills chosen as prompts for connected design',
  '#',
  '# Each block is one still\'s germ: its generated line, its own Spw line, where',
  '# it sits, and the restage and connect prompts. npm run visual:keep writes',
  '# them from a capture run; notes are the keeper\'s. Pixels stay in the local',
  '# capture pack (design/components/captures, ignored here).',
  '',
  '#>kept_germs',
  '#:operation #!cache',
  '#:fixity #!tending',
  '',
].join('\n');

function blockPattern(name) {
  return new RegExp(`^${name} = \\.\\{\\n[\\s\\S]*?\\n\\}\\[reg=facet\\]\\n`, 'm');
}

/** Add or replace a kept germ; a re-keep without a note keeps the old note. */
export function upsertKeptBlock(shelf = '', entry, { note = '', kept = '' } = {}) {
  const text = shelf && shelf.trim() ? shelf : SHELF_HEADER;
  const name = germName(entry.germId);
  const pattern = blockPattern(name);
  const existing = text.match(pattern)?.[0] || '';
  const priorNote = existing.match(/^ {2}note = `(.*)`$/m)?.[1] || '';
  const block = formatKeptBlock(entry, { note: note || priorNote, kept });
  if (existing) return text.replace(pattern, block);
  return `${text.replace(/\n*$/, '\n')}\n${block}`;
}
