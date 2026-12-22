#!/usr/bin/env node
/**
 * Do the agent files stay short, tracked, loaded and in one vocabulary?
 *
 * AGENTS.md is the gate. An adapter adds one focus; where a host reads only
 * its own file, the adapter must import AGENTS.md, or the gate never loads.
 * The words AGENTS.md retires in its Words table are refused in every file
 * an agent reads first, so the table is the only list.
 *
 * Prints near-budget files and a verdict. `--spend` adds the table of words
 * and lines per file.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, '..');

export const SHARED_EMPHASIS = 'This adapter emphasizes one focus. AGENTS.md is the gate. Any model still follows Open first.';
export const SHARED_WRITE_DENY = 'Explore/plan do not write';

/**
 * Do not Read a PLAN.md over this many lines unless Open first named that file.
 * Enforced here as the default line budget for every file the AGENTS.md
 * "Open first" tables route to: following Open first must never force an
 * over-budget read.
 */
export const SHUNT_MIN_LINES = 200;

/**
 * The line budget for a .spw open-first target. A .spw line is usually one
 * key, one value, or a frame's brace, so the same reading costs about twice
 * the lines it takes in a PLAN.md; the prose budget left the .spw
 * conventions at their caps with room for nothing (creator, 2026-10-06:
 * "the .spw budget needs to be longer").
 */
export const SPW_OPEN_FIRST_LINES = 400;

/** The default line budget for an open-first target, by what it is. */
export const openFirstLineBudget = (file) => (String(file).endsWith('.spw') ? SPW_OPEN_FIRST_LINES : SHUNT_MIN_LINES);

/**
 * Open-first targets already measured above their default budget. A
 * ratchet, not amnesty: each cap sits just above today's count, so growth
 * fails. Reduce toward the default; delete the entry once the file fits.
 */
export const OPEN_FIRST_LINE_OVERRIDES = Object.freeze({
  '.agents/plans/css-architecture-readability/PLAN.md': 405,
});

export const ADAPTER_MAX_WORDS = 120;

/** `imports` is the line a host needs when it does not read AGENTS.md itself. */
export const MODEL_SPECS = Object.freeze([
  { name: 'Claude', file: 'CLAUDE.md', imports: '@AGENTS.md', focus: 'Semantic and Interaction Coherence' },
  { name: 'Gemini', file: 'GEMINI.md', imports: '@./AGENTS.md', focus: 'Multimodal Synthesis' },
  { name: 'GPT', file: 'GPT.md', focus: 'Systems Integration and Empirical Verification' },
  { name: 'Grok', file: 'GROK.md', focus: 'Conceptual Economy' },
  { name: 'Cursor', file: '.cursorrules' },
  { name: 'GitHub Copilot', file: '.github/copilot-instructions.md' },
].map((spec) => Object.freeze({
  ...spec,
  maxWords: ADAPTER_MAX_WORDS,
  requiredPhrases: Object.freeze([SHARED_EMPHASIS, ...(spec.focus ? [spec.focus] : [])]),
})));

/** Read early by an agent and held to the same vocabulary, without a budget of their own here. */
export const VOCABULARY_FILES = Object.freeze(['.agents/README.md', '.agents/skills/_shared/site-workflow.md']);

export const HARNESS_SPECS = Object.freeze([
  {
    file: '.spw/conventions/agent-ecology.spw',
    requiredPhrases: ['^"harness"', SHARED_WRITE_DENY, 'visual:checks -- --ids', 'Do not add ASTRA.md', 'npm run sense'],
  },
  {
    file: '.claude/settings.json',
    requiredPhrases: ['Bash(git stash*)', 'harness-write-gate.mjs', 'Write|Edit'],
  },
  {
    file: 'scripts/harness-write-gate.mjs',
    requiredPhrases: [SHARED_WRITE_DENY],
  },
]);

export const ALWAYS_ON_SPECS = Object.freeze([
  {
    file: 'AGENTS.md',
    maxWords: 1500,
    kind: 'gate',
    requiredPhrases: ['## Sense first', '## Open first', '## Words', SHARED_WRITE_DENY, 'npm run sense', '#[episode]{', 'Others are working here'],
  },
  { file: '.agents/MEMORY.md', maxWords: 700, kind: 'memory' },
  {
    file: '.agents/plans/agent-optimization/PLAN.md',
    maxWords: 1500,
    maxLines: 120,
    kind: 'open-first-gate',
  },
]);

export function countWords(text) {
  return String(text).trim().split(/\s+/).filter(Boolean).length;
}

export function countLines(text) {
  if (text == null || text === '') return 0;
  return String(text).replace(/\n$/, '').split(/\n/).length;
}

export function inspectWordBudget(spec, content) {
  const issues = [];
  const words = countWords(content);
  const lines = countLines(content);
  if (spec.maxWords != null && words > spec.maxWords) {
    issues.push(`${words} words exceeds budget ${spec.maxWords}`);
  }
  if (spec.maxLines != null && lines > spec.maxLines) {
    issues.push(`${lines} lines exceeds budget ${spec.maxLines}`);
  }
  return { ok: issues.length === 0, issues, words, lines };
}

export function isGitTracked(relPath, root = REPO_ROOT) {
  try {
    const out = execFileSync('git', ['ls-files', '--', relPath], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out.split('\n').map((line) => line.trim()).filter(Boolean).includes(relPath.replace(/\\/g, '/'));
  } catch {
    return false;
  }
}

function readSpecFile(spec, root) {
  const filePath = path.join(root, spec.file);
  if (!fs.existsSync(filePath)) {
    return { content: '', missing: true };
  }
  return { content: fs.readFileSync(filePath, 'utf8'), missing: false };
}

export function inspectAgentAdapter(spec, { root = REPO_ROOT, requireTracked = true } = {}) {
  const issues = [];
  const { content, missing } = readSpecFile(spec, root);
  if (missing) {
    issues.push(`missing file ${spec.file}`);
    return { ok: false, issues, content: '', words: 0, lines: 0 };
  }
  const haystack = content.toLowerCase();
  for (const phrase of spec.requiredPhrases || []) {
    if (!haystack.includes(String(phrase).toLowerCase())) {
      issues.push(`missing phrase "${phrase}"`);
    }
  }
  // The import must stand on its own line to be read as one.
  if (spec.imports && !content.split('\n').some((line) => line.trim() === spec.imports)) {
    issues.push(`does not import AGENTS.md: ${spec.name} reads only this file, so it needs the line ${spec.imports}`);
  }
  if (requireTracked && !isGitTracked(spec.file, root)) {
    issues.push(`untracked ${spec.file} — a green check on an untracked adapter is a lie`);
  }
  const budget = inspectWordBudget(spec, content);
  issues.push(...budget.issues);
  return { ok: issues.length === 0, issues, content, words: budget.words, lines: budget.lines };
}

export function inspectAgentAdapters(options = {}) {
  return MODEL_SPECS.map((spec) => ({ spec, ...inspectAgentAdapter(spec, options) }));
}

export function inspectAlwaysOnFile(spec, { root = REPO_ROOT, requireTracked = true } = {}) {
  const issues = [];
  const { content, missing } = readSpecFile(spec, root);
  if (missing) {
    issues.push(`missing file ${spec.file}`);
    return { ok: false, issues, content: '', words: 0, lines: 0 };
  }
  if (requireTracked && !isGitTracked(spec.file, root)) {
    issues.push(`untracked ${spec.file} — a green check on an untracked gate is a lie`);
  }
  const haystack = content.toLowerCase();
  for (const phrase of spec.requiredPhrases || []) {
    if (!haystack.includes(String(phrase).toLowerCase())) {
      issues.push(`missing phrase "${phrase}"`);
    }
  }
  const budget = inspectWordBudget(spec, content);
  issues.push(...budget.issues);
  return { ok: issues.length === 0, issues, content, words: budget.words, lines: budget.lines };
}

export function inspectAlwaysOnFiles(options = {}) {
  return ALWAYS_ON_SPECS.map((spec) => ({ spec, ...inspectAlwaysOnFile(spec, options) }));
}

export function inspectHarnessFile(spec, options = {}) {
  return inspectAgentAdapter(spec, options);
}

export function inspectHarnessFiles(options = {}) {
  return HARNESS_SPECS.map((spec) => ({ spec, ...inspectHarnessFile(spec, options) }));
}

/** A backticked cell token worth resolving: not a command, not a `<placeholder>`. */
function isPathLikeToken(token) {
  if (!token) return false;
  if (/^(npm|node|git|bash|rg)\b/.test(token)) return false;
  if (token.includes('<') || token.includes('>')) return false;
  const bare = token.replace(/[#?].*$/, '');
  return bare.includes('/') || /\.(md|spw)$/.test(bare);
}

/**
 * Resolve an Open-first token to a repo-relative file, or null when it does not
 * exist. Anchors are stripped, a bare `name.spw` is looked up under
 * `.spw/conventions/`, and a directory resolves to its PLAN.md.
 */
function resolveOpenFirstToken(token, root) {
  const bare = token.replace(/[#?].*$/, '').replace(/^\.\//, '').replace(/\/$/, '');
  if (!bare) return null;
  const candidates = bare.includes('/') ? [bare] : [bare, `.spw/conventions/${bare}`];
  for (const candidate of candidates) {
    const abs = path.join(root, candidate);
    if (!fs.existsSync(abs)) continue;
    if (!fs.statSync(abs).isDirectory()) return candidate;
    const plan = path.join(abs, 'PLAN.md');
    if (fs.existsSync(plan)) return `${candidate}/PLAN.md`;
  }
  return null;
}

/**
 * The files the AGENTS.md "Open first" tables route to. Derived from the gate,
 * not hand-listed, so a new routing row is budgeted the moment it lands.
 * Files already covered by MODEL_SPECS / ALWAYS_ON_SPECS / HARNESS_SPECS are
 * left to those groups. `unresolved` holds path-shaped tokens that no longer
 * exist — a stale citation in the gate itself.
 */
export function collectOpenFirstTargets({ root = REPO_ROOT, gate = 'AGENTS.md' } = {}) {
  const gatePath = path.join(root, gate);
  if (!fs.existsSync(gatePath)) return { targets: [], unresolved: [] };
  const text = fs.readFileSync(gatePath, 'utf8');
  const start = text.search(/^##\s+Open first\s*$/im);
  if (start < 0) return { targets: [], unresolved: [] };
  const rest = text.slice(start);
  const nextHeading = rest.slice(1).search(/^##\s+/m);
  const section = nextHeading < 0 ? rest : rest.slice(0, nextHeading + 1);

  const covered = new Set([
    ...MODEL_SPECS.map((spec) => spec.file),
    ...ALWAYS_ON_SPECS.map((spec) => spec.file),
    ...HARNESS_SPECS.map((spec) => spec.file),
  ]);

  const targets = [];
  const unresolved = [];
  const seen = new Set();
  for (const line of section.split('\n')) {
    if (!line.trim().startsWith('|')) continue;
    const cells = line.split('|').slice(1, -1);
    if (cells.length < 2) continue;
    for (const match of cells[1].matchAll(/`([^`]+)`/g)) {
      const token = match[1].trim();
      if (!isPathLikeToken(token)) continue;
      const resolved = resolveOpenFirstToken(token, root);
      if (!resolved) {
        if (!unresolved.includes(token)) unresolved.push(token);
        continue;
      }
      if (covered.has(resolved) || seen.has(resolved)) continue;
      seen.add(resolved);
      targets.push(resolved);
    }
  }
  return { targets, unresolved };
}

export function openFirstSpecs(options = {}) {
  const { targets, unresolved } = collectOpenFirstTargets(options);
  const specs = targets.map((file) => ({
    file,
    maxLines: OPEN_FIRST_LINE_OVERRIDES[file] ?? openFirstLineBudget(file),
    kind: 'open-first',
  }));
  return { specs, unresolved };
}

export function inspectOpenFirstFile(spec, { root = REPO_ROOT, requireTracked = true } = {}) {
  const issues = [];
  const { content, missing } = readSpecFile(spec, root);
  if (missing) {
    issues.push(`missing file ${spec.file}`);
    return { ok: false, issues, content: '', words: 0, lines: 0 };
  }
  if (requireTracked && !isGitTracked(spec.file, root)) {
    issues.push(`untracked ${spec.file} — Open first must not route to an untracked file`);
  }
  const budget = inspectWordBudget(spec, content);
  issues.push(...budget.issues);
  return { ok: issues.length === 0, issues, content, words: budget.words, lines: budget.lines };
}

export function inspectOpenFirstFiles(options = {}) {
  const { specs, unresolved } = openFirstSpecs(options);
  const reports = specs.map((spec) => ({ spec, ...inspectOpenFirstFile(spec, options) }));
  for (const token of unresolved) {
    reports.push({
      spec: { file: `AGENTS.md → ${token}`, kind: 'open-first' },
      ok: false,
      issues: [`Open first routes to \`${token}\`, which does not resolve`],
      content: '',
      words: 0,
      lines: 0,
    });
  }
  return reports;
}

/** The words AGENTS.md retires: the quoted entries in its Words table, each with the word to use. */
export function retiredTerms(markdown) {
  const section = String(markdown).split(/^## Words\s*$/m)[1]?.split(/^## /m)[0] || '';
  return section.split('\n').filter((line) => line.startsWith('|')).flatMap((line) => {
    const [word, , retired] = line.split('|').slice(1, -1).map((cell) => cell.trim());
    return [...(retired || '').matchAll(/"([^"]+)"/g)].map((match) => ({ term: match[1].toLowerCase(), use: word }));
  });
}

/** Lines of a file that still use a retired word. The Words table itself is where they are named. */
export function findRetired(file, content, terms) {
  return String(content).split('\n').flatMap((line, index) => {
    if (file === 'AGENTS.md' && line.startsWith('|')) return [];
    const said = line.toLowerCase();
    return terms.filter(({ term }) => said.includes(term)).map(({ term, use }) => `line ${index + 1} says "${term}"; the word is ${use}`);
  });
}

export function inspectVocabulary({ root = REPO_ROOT } = {}) {
  const read = (file) => (fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '');
  const terms = retiredTerms(read('AGENTS.md'));
  const files = [...ALWAYS_ON_SPECS, ...MODEL_SPECS].map((spec) => spec.file).concat(VOCABULARY_FILES);
  return files.map((file) => ({ file, issues: findRetired(file, read(file), terms) })).filter(({ issues }) => issues.length);
}

function formatSpendLine(reports) {
  return reports
    .map((report) => {
      const cap = report.spec.maxWords;
      return `${path.basename(report.spec.file)} ${report.words}/${cap}w`;
    })
    .join(' ');
}

/** Find the heaviest `##` Markdown section in `content`, or null if none. */
export function heaviestMarkdownSection(content) {
  if (!content) return null;
  const lines = String(content).split('\n');
  let current = null;
  let heaviest = null;
  const flush = () => {
    if (!current) return;
    const words = countWords(current.lines.join('\n'));
    if (!heaviest || words > heaviest.words) {
      heaviest = { heading: current.heading, words };
    }
  };
  for (const line of lines) {
    const match = line.match(/^##\s+(.+?)\s*$/);
    if (match) {
      flush();
      current = { heading: match[1], lines: [line] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  flush();
  return heaviest;
}

/** Files within 5% of a word or line cap: the next edit there is the one that fails. */
export function nearBudget(reports, share = 0.95) {
  const near = [];
  for (const report of reports) {
    if (!report.ok) continue;
    const { maxWords, maxLines } = report.spec;
    const parts = [];
    if (maxWords && report.words >= maxWords * share) parts.push(`${report.words}/${maxWords}w`);
    if (maxLines && report.lines >= maxLines * share) parts.push(`${report.lines}/${maxLines}L`);
    if (parts.length) {
      let label = `${report.spec.file} ${parts.join(' ')}`;
      if (String(report.spec.file).endsWith('.md') && report.content) {
        const heaviest = heaviestMarkdownSection(report.content);
        if (heaviest) label += ` (heaviest: ${heaviest.heading} ${heaviest.words}w)`;
      }
      near.push(label);
    }
  }
  return [...new Set(near)];
}

function printSpendTable(adapterReports, alwaysOnReports, harnessReports = [], openFirstReports = []) {
  const rows = [...alwaysOnReports, ...adapterReports, ...harnessReports, ...openFirstReports];
  process.stdout.write('[check:agents] spend\n');
  for (const report of rows) {
    const wordCap = report.spec.maxWords != null ? String(report.spec.maxWords) : '—';
    const lineCap = report.spec.maxLines != null ? String(report.spec.maxLines) : '—';
    process.stdout.write(
      `  ${report.spec.file}: ${report.words}/${wordCap}w ${report.lines}/${lineCap}L ${report.ok ? 'ok' : 'FAIL'}\n`,
    );
  }
}

function main() {
  const spend = process.argv.includes('--spend');
  const adapterReports = inspectAgentAdapters();
  const alwaysOnReports = inspectAlwaysOnFiles();
  const harnessReports = inspectHarnessFiles();
  const openFirstReports = inspectOpenFirstFiles();
  const reports = [...adapterReports, ...alwaysOnReports, ...harnessReports, ...openFirstReports];
  let failed = false;
  for (const report of reports) {
    if (report.ok) continue;
    failed = true;
    for (const issue of report.issues) {
      process.stderr.write(`[check:agents] ${report.spec.file}: ${issue}\n`);
    }
  }
  for (const { file, issues } of inspectVocabulary()) {
    failed = true;
    for (const issue of issues) process.stderr.write(`[check:agents] ${file}: ${issue}\n`);
  }
  if (spend) {
    printSpendTable(adapterReports, alwaysOnReports, harnessReports, openFirstReports);
  }
  const near = nearBudget(reports);
  if (near.length) process.stdout.write(`[check:agents] near budget: ${near.join(', ')}\n`);
  if (failed) {
    process.stderr.write('[check:agents] FAILED\n');
    process.exit(1);
  }
  process.stdout.write(
    `[check:agents] PASSED (${MODEL_SPECS.length} adapters; ${HARNESS_SPECS.length} harness; ${openFirstReports.length} open-first ≤${SHUNT_MIN_LINES}L, .spw ≤${SPW_OPEN_FIRST_LINES}L; always-on ${formatSpendLine(alwaysOnReports)})\n`,
  );
}

const isMain = process.argv[1]
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) main();
