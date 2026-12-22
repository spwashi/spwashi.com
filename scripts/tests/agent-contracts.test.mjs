import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  ALWAYS_ON_SPECS,
  HARNESS_SPECS,
  MODEL_SPECS,
  OPEN_FIRST_LINE_OVERRIDES,
  SHARED_EMPHASIS,
  SHARED_WRITE_DENY,
  SHUNT_MIN_LINES,
  SPW_OPEN_FIRST_LINES,
  openFirstLineBudget,
  collectOpenFirstTargets,
  countLines,
  countWords,
  findRetired,
  inspectAgentAdapter,
  inspectAgentAdapters,
  inspectAlwaysOnFiles,
  inspectHarnessFiles,
  inspectOpenFirstFiles,
  inspectVocabulary,
  inspectWordBudget,
  openFirstSpecs,
  retiredTerms,
} from '../check-agent-contracts.mjs';

test('agent adapters emphasize named focuses without exclusive ownership', () => {
  assert.equal(
    SHARED_EMPHASIS,
    'This adapter emphasizes one focus. AGENTS.md is the gate. Any model still follows Open first.',
  );
  for (const spec of MODEL_SPECS) assert.ok(spec.requiredPhrases.includes(SHARED_EMPHASIS), spec.file);
  const focuses = MODEL_SPECS.map((spec) => spec.focus).filter(Boolean);
  assert.equal(new Set(focuses).size, 4, 'four models, four focuses');
});

test('a host that reads only its own file imports the gate, on a line of its own', () => {
  const claude = MODEL_SPECS.find((spec) => spec.file === 'CLAUDE.md');
  assert.equal(claude.imports, '@AGENTS.md');
  const root = mkdtempSync(path.join(tmpdir(), 'agents-'));
  try {
    writeFileSync(path.join(root, 'CLAUDE.md'), `Read @AGENTS.md please.\n${SHARED_EMPHASIS}\n${claude.focus}\n`);
    const report = inspectAgentAdapter(claude, { root, requireTracked: false });
    assert.match(report.issues.join('\n'), /does not import AGENTS\.md/);
    writeFileSync(path.join(root, 'CLAUDE.md'), `@AGENTS.md\n\n${SHARED_EMPHASIS}\n${claude.focus}\n`);
    assert.deepEqual(inspectAgentAdapter(claude, { root, requireTracked: false }).issues, []);
  } finally {
    rmSync(root, { recursive: true });
  }
});

test('the Words table is the only list of retired words, and no file read first still uses one', () => {
  const table = '## Words\n\n| Word | Means | Retired |\n|---|---|---|\n| voice | the work | "magic copy" |\n| gate | blocks | |\n\n## Next\n| x | y | "z" |';
  const terms = retiredTerms(table);
  assert.deepEqual(terms, [{ term: 'magic copy', use: 'voice' }]);
  assert.deepEqual(findRetired('AGENTS.md', table, terms), [], 'naming it in the table is not using it');
  assert.deepEqual(findRetired('GPT.md', 'keep\nthe Magic copy', terms), ['line 2 says "magic copy"; the word is voice']);
  assert.ok(retiredTerms(readFileSync(new URL('../../AGENTS.md', import.meta.url), 'utf8')).length >= 3);
  assert.deepEqual(inspectVocabulary(), []);
});

test('adapter files on disk carry the shared emphasis sentence', () => {
  for (const spec of MODEL_SPECS) {
    const report = inspectAgentAdapter(spec, { requireTracked: false });
    assert.equal(report.ok, true, `${spec.file}: ${report.issues.join('; ')}`);
    assert.ok(report.content.includes(SHARED_EMPHASIS));
  }
});

test('inspectAgentAdapters reports every registered surface', () => {
  const reports = inspectAgentAdapters({ requireTracked: false });
  assert.equal(reports.length, 6);
  assert.ok(reports.every((report) => report.ok));
});

test('countWords splits on whitespace and ignores padding', () => {
  assert.equal(countWords('  one two  three\nfour  '), 4);
  assert.equal(countLines('a\nb\nc\n'), 3);
  assert.equal(countLines(''), 0);
});

test('word budgets fail when a gate file is oversize', () => {
  const oversize = inspectWordBudget(
    { file: 'AGENTS.md', maxWords: 10 },
    'one two three four five six seven eight nine ten eleven',
  );
  assert.equal(oversize.ok, false);
  assert.match(oversize.issues[0], /11 words exceeds budget 10/);

  const overLines = inspectWordBudget(
    { file: 'PLAN.md', maxLines: 2 },
    'a\nb\nc\n',
  );
  assert.equal(overLines.ok, false);
  assert.match(overLines.issues[0], /3 lines exceeds budget 2/);
});

test('always-on files on disk fit their word budgets', () => {
  assert.equal(ALWAYS_ON_SPECS.length, 3);
  assert.ok(SHUNT_MIN_LINES >= 200);
  const reports = inspectAlwaysOnFiles({ requireTracked: false });
  assert.equal(reports.length, 3);
  for (const report of reports) {
    assert.equal(report.ok, true, `${report.spec.file}: ${report.issues.join('; ')}`);
    assert.ok(report.words <= report.spec.maxWords);
  }
});

test('open-first targets are derived from the gate and stay inside their line budget', () => {
  const { targets, unresolved } = collectOpenFirstTargets();
  assert.ok(targets.length > 0, 'AGENTS.md Open first named no resolvable file');
  assert.deepEqual(unresolved, [], `Open first cites missing path(s): ${unresolved.join(', ')}`);

  // Files budgeted elsewhere must not be double-reported here.
  const covered = new Set([
    ...MODEL_SPECS.map((spec) => spec.file),
    ...ALWAYS_ON_SPECS.map((spec) => spec.file),
    ...HARNESS_SPECS.map((spec) => spec.file),
  ]);
  for (const target of targets) {
    assert.equal(covered.has(target), false, `${target} is budgeted twice`);
  }

  // A stale override is a lie about debt that is already paid.
  for (const file of Object.keys(OPEN_FIRST_LINE_OVERRIDES)) {
    assert.ok(targets.includes(file), `${file} has a line override but is no longer an Open first target`);
    assert.ok(
      OPEN_FIRST_LINE_OVERRIDES[file] > openFirstLineBudget(file),
      `${file} override is at or under its default budget — drop the entry instead`,
    );
  }

  const { specs } = openFirstSpecs();
  for (const spec of specs) {
    assert.ok(spec.maxLines >= openFirstLineBudget(spec.file), spec.file);
  }

  const reports = inspectOpenFirstFiles({ requireTracked: false });
  assert.equal(reports.length, targets.length);
  for (const report of reports) {
    assert.equal(report.ok, true, `${report.spec.file}: ${report.issues.join('; ')}`);
  }
});

test('adapters on disk stay under the adapter word budget', () => {
  for (const spec of MODEL_SPECS) {
    const report = inspectAgentAdapter(spec, { requireTracked: false });
    assert.ok(spec.maxWords > 0);
    assert.ok(report.words <= spec.maxWords, `${spec.file}: ${report.words}w`);
  }
});

test('harness files carry write-deny and cheap visual', () => {
  assert.equal(SHARED_WRITE_DENY, 'Explore/plan do not write');
  assert.equal(HARNESS_SPECS.length, 3);
  const reports = inspectHarnessFiles({ requireTracked: false });
  assert.equal(reports.length, 3);
  for (const report of reports) {
    assert.equal(report.ok, true, `${report.spec.file}: ${report.issues.join('; ')}`);
  }
});

test('AGENTS.md Sense first is a failing check, not a suggestion', () => {
  const agents = ALWAYS_ON_SPECS.find((spec) => spec.file === 'AGENTS.md');
  assert.ok(agents.requiredPhrases.includes('## Sense first'));
  assert.ok(agents.requiredPhrases.includes(SHARED_WRITE_DENY));
  assert.ok(agents.requiredPhrases.includes('## Words'));
  assert.ok(agents.requiredPhrases.includes('npm run sense'));
});

test('a .spw open-first target gets the longer budget; a plan keeps the prose one', () => {
  assert.equal(openFirstLineBudget('.spw/conventions/css-instruction.spw'), SPW_OPEN_FIRST_LINES);
  assert.equal(openFirstLineBudget('.agents/plans/history-reflow/PLAN.md'), SHUNT_MIN_LINES);
  assert.ok(SPW_OPEN_FIRST_LINES > SHUNT_MIN_LINES);
});
